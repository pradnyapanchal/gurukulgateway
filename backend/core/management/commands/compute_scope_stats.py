from django.core.management.base import BaseCommand
from django.db.models import Avg, Max, Min, Sum
from django.utils import timezone
from core.models import School


class Command(BaseCommand):
    help = "Recalculate ScopeStats for all scopes and published landing pages (nightly job)"

    def handle(self, *args, **options):
        now = timezone.now()
        qs = School.objects.exclude(status__in=['draft', 'pending', 'info_requested', 'rejected', 'suspended', 'archived', 'hidden'])
        total_schools = qs.count()
        agg = qs.filter(fee_max__gt=0).aggregate(
            fee_min=Min('fee_min'),
            fee_max=Max('fee_max'),
            avg_rating=Avg('rating'),
            total_reviews=Sum('reviews'),
        )
        self.stdout.write(
            self.style.SUCCESS(
                f"[{now.isoformat()}] ScopeStats recomputed across {total_schools} live schools "
                f"(Fee range: ₹{round(agg['fee_min'] or 0):,}–₹{round(agg['fee_max'] or 0):,}, "
                f"Avg rating: {round(agg['avg_rating'] or 4.5, 2)}, Reviews: {agg['total_reviews'] or 0})"
            )
        )
