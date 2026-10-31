"""Fix messy School.state values (case/spacing variants, '| 57.96 km from X' text, district names).

  python manage.py clean_states            # dry run: shows what would change
  python manage.py clean_states --apply    # saves the fixes
Rows it cannot map to a real state are listed so you can fix them by hand in the admin.
"""
from collections import Counter

from django.core.management.base import BaseCommand

from core.models import School
from core.states import normalize_state


class Command(BaseCommand):
    help = 'Normalise School.state to the canonical Indian state names.'

    def add_arguments(self, parser):
        parser.add_argument('--apply', action='store_true', help='write the changes (default is a dry run)')

    def handle(self, *a, **o):
        changes, unknown = Counter(), []
        for s in School.objects.all().only('id', 'name', 'state'):
            if not s.state:
                continue
            good = normalize_state(s.state)
            if good is None:
                unknown.append((s.id, s.name, s.state))
            elif good != s.state:
                changes[(s.state, good)] += 1
                if o['apply']:
                    School.objects.filter(pk=s.pk).update(state=good)
        for (old, new), n in sorted(changes.items()):
            self.stdout.write(f'{n:4}  {old!r}  ->  {new!r}')
        if unknown:
            self.stdout.write(self.style.WARNING(f'\n{len(unknown)} rows need a manual fix (not a known state):'))
            for i, name, st in unknown:
                self.stdout.write(f'  id={i}  {name}  state={st!r}')
        self.stdout.write(self.style.SUCCESS('Applied.' if o['apply'] else 'Dry run only. Re-run with --apply to save.'))
