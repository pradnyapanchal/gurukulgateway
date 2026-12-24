from django.core.management.base import BaseCommand
from core.models import School
from core.states import BUILTIN_CITY_TO_STATE, infer_state, normalize_state


class Command(BaseCommand):
    help = 'Repair imported school rows whose state column contains a city name or blank value.'

    def handle(self, *args, **options):
        city_to_state = dict(BUILTIN_CITY_TO_STATE)
        for st_raw, ct_raw in School.objects.exclude(city='').exclude(state='').values_list('state', 'city'):
            norm_st = normalize_state(st_raw)
            ct_key = str(ct_raw or '').strip().casefold()
            if norm_st and ct_key and ct_key not in city_to_state:
                city_to_state[ct_key] = norm_st

        updated = 0
        for sc in School.objects.all().only('id', 'state', 'city'):
            norm_st = normalize_state(sc.state)
            if norm_st:
                if sc.state != norm_st:
                    sc.state = norm_st
                    sc.save(update_fields=['state'])
                    updated += 1
                continue
            inferred_state, inferred_city = infer_state(sc.state, sc.city, city_to_state)
            if inferred_state:
                changed_fields = []
                if sc.state != inferred_state:
                    sc.state = inferred_state
                    changed_fields.append('state')
                if inferred_city and not (sc.city or '').strip():
                    sc.city = inferred_city
                    changed_fields.append('city')
                if changed_fields:
                    sc.save(update_fields=changed_fields)
                    updated += 1
        self.stdout.write(self.style.SUCCESS(f'Repaired location fields on {updated} school record(s).'))
