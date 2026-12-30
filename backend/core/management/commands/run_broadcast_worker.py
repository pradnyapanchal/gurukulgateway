"""Background broadcast email & daily DB cleanup worker for GurukulGateway.

Run periodically (e.g. every 1 minute via cron or systemd timer):
    python manage.py run_broadcast_worker
"""
from datetime import timedelta

from django.core.management.base import BaseCommand
from django.utils import timezone

from core.broadcast_service import process_due_broadcast_batches
from core.email_infra_views import get_cleanup_policy, run_email_db_cleanup


class Command(BaseCommand):
    help = 'Process due rate-limited email broadcast batches and run daily auto-cleanup when due.'

    def handle(self, *args, **options):
        sent = process_due_broadcast_batches()
        self.stdout.write(self.style.SUCCESS(f'Broadcast tick complete: {sent} recipient(s) processed.'))

        pol = get_cleanup_policy()
        if pol.get('auto_cleanup_enabled'):
            last_str = (pol.get('last_cleanup_at') or '').strip()
            should_run = not last_str
            if last_str:
                try:
                    from django.utils.dateparse import parse_datetime
                    last_dt = parse_datetime(last_str)
                    if last_dt is not None:
                        if timezone.is_naive(last_dt):
                            last_dt = timezone.make_aware(last_dt)
                        should_run = (timezone.now() - last_dt) >= timedelta(hours=24)
                    else:
                        should_run = True
                except Exception:
                    should_run = True
            if should_run:
                freed = run_email_db_cleanup()
                self.stdout.write(self.style.SUCCESS(f'Daily email DB cleanup deleted {freed["total_deleted"]} old row(s).'))
