"""Fix messy School.state / city / area values: case + spacing variants, '| 57.96 km from X' text, district names in state.

  python manage.py clean_states            # dry run: shows what would change
  python manage.py clean_states --apply    # saves the fixes
The removed '| 126.92 km from Baramati' text is kept in School.mongo_extra['distance_note'] so nothing is lost.
Rows whose state is not a real state are listed so you can fix them by hand in the admin.
"""
from collections import Counter

from django.core.management.base import BaseCommand

from core.models import School
from core.states import clean_text, normalize_state


def _tail(raw) -> str:
    parts = str(raw or '').split('|', 1)
    return parts[1].strip() if len(parts) > 1 else ''


class Command(BaseCommand):
    help = 'Normalise School.state, city and area (removes "| NN km from X", fixes case and spacing).'

    def add_arguments(self, parser):
        parser.add_argument('--apply', action='store_true', help='write the changes (default is a dry run)')

    def handle(self, *a, **o):
        changes, unknown = Counter(), []
        for s in School.objects.all().only('id', 'name', 'state', 'city', 'area', 'mongo_extra'):
            new = {}
            if s.state:
                good = normalize_state(s.state)
                if good is None:
                    unknown.append((s.id, s.name, s.state))
                elif good != s.state:
                    new['state'] = good
            for col in ('city', 'area'):
                val = getattr(s, col) or ''
                if val:
                    good = clean_text(val)
                    if good and good != val:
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
        for (col, old, new), n in sorted(changes.items()):
            self.stdout.write(f'{n:4}  {col}: {old!r}  ->  {new!r}')
        if unknown:
            self.stdout.write(self.style.WARNING(f'\n{len(unknown)} rows need a manual fix (state is not a known state):'))
            for i, name, st in unknown:
                self.stdout.write(f'  id={i}  {name}  state={st!r}')
        self.stdout.write(self.style.SUCCESS('Applied.' if o['apply'] else 'Dry run only. Re-run with --apply to save.'))
