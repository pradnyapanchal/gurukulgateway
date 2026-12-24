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
        for sc_id, sc_state, sc_city in School.objects.values_list('id', 'state', 'city'):
            norm_st = normalize_state(sc_state)
            if norm_st:
                if sc_state != norm_st:
                    School.objects.filter(pk=sc_id).update(state=norm_st)
                    updated += 1
                continue
            inferred_state, inferred_city = infer_state(sc_state, sc_city, city_to_state)
            if inferred_state:
                patch = {}
                if sc_state != inferred_state:
                    patch['state'] = inferred_state
                if inferred_city and not (sc_city or '').strip():
                    patch['city'] = inferred_city
                if patch:
                    School.objects.filter(pk=sc_id).update(**patch)
                    updated += 1
        self.stdout.write(self.style.SUCCESS(f'Repaired location fields on {updated} school record(s).'))
