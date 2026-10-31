# """Fix messy School.state / city / area values: case + spacing variants, '| 57.96 km from X' text, district names in state.

#   python manage.py clean_states            # dry run: shows what would change
#   python manage.py clean_states --apply    # saves the fixes
# The removed '| 126.92 km from Baramati' text is kept in School.mongo_extra['distance_note'] so nothing is lost.
# Rows whose state is not a real state are listed so you can fix them by hand in the admin.
# """
# from collections import Counter

# from django.core.management.base import BaseCommand

# from core.models import School
# from core.states import clean_text, normalize_state


# def _tail(raw) -> str:
#     parts = str(raw or '').split('|', 1)
#     return parts[1].strip() if len(parts) > 1 else ''


# class Command(BaseCommand):
#     help = 'Normalise School.state, city and area (removes "| NN km from X", fixes case and spacing).'

#     def add_arguments(self, parser):
#         parser.add_argument('--apply', action='store_true', help='write the changes (default is a dry run)')

#     def handle(self, *a, **o):
#         changes, unknown = Counter(), []
#         for s in School.objects.all().only('id', 'name', 'state', 'city', 'area', 'mongo_extra'):
#             new = {}
#             if s.state:
#                 good = normalize_state(s.state)
#                 if good is None:
#                     unknown.append((s.id, s.name, s.state))
#                 elif good != s.state:
#                     new['state'] = good
#             for col in ('city', 'area'):
#                 val = getattr(s, col) or ''
#                 if val:
#                     good = clean_text(val)
#                     if good and good != val:
#                         new[col] = good
#             if not new:
#                 continue
#             for col, good in new.items():
#                 changes[(col, getattr(s, col), good)] += 1
#             if o['apply']:
#                 extra = dict(s.mongo_extra or {})
#                 notes = [t for t in (_tail(s.state), _tail(s.city), _tail(s.area)) if t]
#                 if notes:
#                     extra['distance_note'] = '; '.join(notes)
#                 School.objects.filter(pk=s.pk).update(mongo_extra=extra, **new)
#         for (col, old, new), n in sorted(changes.items()):
#             self.stdout.write(f'{n:4}  {col}: {old!r}  ->  {new!r}')
#         if unknown:
#             self.stdout.write(self.style.WARNING(f'\n{len(unknown)} rows need a manual fix (state is not a known state):'))
#             for i, name, st in unknown:
#                 self.stdout.write(f'  id={i}  {name}  state={st!r}')
#         self.stdout.write(self.style.SUCCESS('Applied.' if o['apply'] else 'Dry run only. Re-run with --apply to save.'))







"""Make School.state / city / area strict:
   * state holds ONLY a real Indian state or UT          (never a city, never "| 12 km from X" text)
   * city / area never hold a state name                 (except Delhi, Chandigarh, Puducherry)

  python manage.py clean_states            # dry run: shows what would change
  python manage.py clean_states --apply    # saves the fixes
A city typed into the state column ("Mumbai | 32.01 km from Panvel") is moved to the city column and the real state
is looked up from the other schools in that city. The removed "| 12 km from X" text is kept in
School.mongo_extra['distance_note']. Anything that can not be decided safely is listed for a manual fix in the admin.
"""
from collections import Counter, defaultdict

from django.core.management.base import BaseCommand

from core.models import School
from core.states import clean_text, infer_state, is_city_name, normalize_state


def _tail(raw) -> str:
    parts = str(raw or '').split('|', 1)
    return parts[1].strip() if len(parts) > 1 else ''


class Command(BaseCommand):
    help = 'Make state / city / area strict (real states only in state, no state names in city or area).'

    def add_arguments(self, parser):
        parser.add_argument('--apply', action='store_true', help='write the changes (default is a dry run)')

    def handle(self, *a, **o):
        rows = list(School.objects.all().only('id', 'name', 'state', 'city', 'area', 'mongo_extra'))

        # which state does each city belong to? learned from schools whose state is already valid
        votes: dict[str, Counter] = defaultdict(Counter)
        for s in rows:
            st = normalize_state(s.state)
            c = clean_text(s.city).casefold()
            if st and c and is_city_name(c):
                votes[c][st] += 1
        city_to_state = {c: v.most_common(1)[0][0] for c, v in votes.items()}

        changes, manual = Counter(), []
        for s in rows:
            new = {}
            if s.state or s.city:
                state, moved_city = infer_state(s.state, s.city, city_to_state)
                if state is None and s.state:
                    manual.append((s.id, s.name, f'state={s.state!r} city={s.city!r}', 'state is not a real state and no city could be matched'))
                elif state and state != s.state:
                    new['state'] = state
                    if moved_city and not clean_text(s.city):
                        new['city'] = moved_city   # the city was typed in the state column
            for col in ('city', 'area'):
                val = new.get(col, getattr(s, col) or '')
                if not val:
                    continue
                good = clean_text(val)
                if good and not is_city_name(good):
                    manual.append((s.id, s.name, f'{col}={val!r}', f'{col} holds a state name'))
                    continue
                if good and good != (getattr(s, col) or ''):
                    new[col] = good
            if not new:
                continue
            for col, good in new.items():
                changes[(col, getattr(s, col), good)] += 1
            if o['apply']:
                extra = dict(s.mongo_extra or {})
                notes = [t for t in (_tail(s.state), _tail(s.city), _tail(s.area)) if t]
                if notes:
                    extra['distance_note'] = '; '.join(notes)
                School.objects.filter(pk=s.pk).update(mongo_extra=extra, **new)

        for (col, old, new), n in sorted(changes.items(), key=lambda x: (x[0][0], str(x[0][1]))):
            self.stdout.write(f'{n:4}  {col}: {old!r}  ->  {new!r}')
        if manual:
            self.stdout.write(self.style.WARNING(f'\n{len(manual)} rows need a manual fix in the admin:'))
            for i, name, what, why in manual:
                self.stdout.write(f'  id={i}  {name}  {what}  ({why})')
        self.stdout.write(self.style.SUCCESS('Applied.' if o['apply'] else 'Dry run only. Re-run with --apply to save.'))
