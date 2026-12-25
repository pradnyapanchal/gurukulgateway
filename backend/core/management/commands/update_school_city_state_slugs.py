from django.core.cache import cache
from django.core.management.base import BaseCommand
from django.utils import timezone
from core.helpers import slug_for
from core.models import School, SlugRedirect
from core.serializers import clear_request_display_cache


class Command(BaseCommand):
    help = 'Backfill GurukulGateway School slugs to include city and state and record SlugRedirect rows.'

    def handle(self, *args, **options):
        updated = 0
        redirects = 0
        for s in School.objects.all().order_by('id'):
            old_slug = (s.slug or '').strip()
            base = slug_for(s.name, s.area, s.city or '', s.state or '')
            if not base:
                continue
            cand = base
            n = 2
            while School.objects.filter(slug=cand).exclude(pk=s.pk).exists():
                cand = f'{base[:230]}-{n}'
                n += 1
            if cand != old_slug:
                School.objects.filter(pk=s.pk).update(slug=cand, updated_at=timezone.now())
                SlugRedirect.objects.filter(old_slug=cand).delete()
                if old_slug:
                    SlugRedirect.objects.update_or_create(old_slug=old_slug, defaults={'school_id': s.pk})
                    redirects += 1
                updated += 1
        clear_request_display_cache()
        cache.clear()
        self.stdout.write(
            self.style.SUCCESS(f'GurukulGateway city+state slugs updated: {updated} schools, {redirects} redirects.')
        )
