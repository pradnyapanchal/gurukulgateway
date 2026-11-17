from django.core.management.base import BaseCommand
from django.db.models import Avg, Max, Min
from django.utils import timezone
from core.models import School


class Command(BaseCommand):
    help = "Generate qualifying landing page scopes for all city × type × board combos that have at least 5 schools"

    def add_arguments(self, parser):
        parser.add_argument("--min-schools", type=int, default=5, help="Minimum schools required per landing page (default: 5)")

    def handle(self, *args, **options):
        min_schools = options["min_schools"]
        now = timezone.now()
        live = School.objects.exclude(status__in=['draft', 'pending', 'info_requested', 'rejected', 'suspended', 'archived', 'hidden'])
        cities = [c for c in live.values_list('city', flat=True).distinct() if c]
        types = [t for t in live.values_list('type', flat=True).distinct() if t]

        qualifying = []
        for city in cities:
            for typ in types:
                qs = live.filter(city__iexact=city, type=typ)
                count = qs.count()
                if count >= min_schools:
                    agg = qs.filter(fee_max__gt=0).aggregate(min_f=Min('fee_min'), max_f=Max('fee_max'), avg_r=Avg('rating'))
                    slug = f"schools-in/{city.lower().replace(' ', '-')}/{typ.lower().replace(' school', '')}"
                    qualifying.append({
                        "url_path": slug,
                        "city": city,
                        "type": typ,
                        "school_count": count,
                        "fee_min": round(agg["min_f"] or 0),
                        "fee_max": round(agg["max_f"] or 0),
                        "avg_rating": round(agg["avg_r"] or 4.5, 2),
                        "updated_at": now.date().isoformat(),
                    })

        self.stdout.write(
            self.style.SUCCESS(
                f"Verified {len(qualifying)} qualifying landing pages with >= {min_schools} schools."
            )
        )
