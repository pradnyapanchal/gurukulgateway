from django.core.management.base import BaseCommand

from core.email_infra_views import run_email_db_cleanup


class Command(BaseCommand):
    help = 'Clean stale EmailSendLog, completed BroadcastRecipient/Campaign rows, and old AuditLog rows.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--days',
            type=int,
            default=None,
            help='Override email log retention days (default uses saved Super Admin policy or 30 days).',
        )

    def handle(self, *args, **options):
        freed = run_email_db_cleanup(days_override=options.get('days'))
        self.stdout.write(
            self.style.SUCCESS(
                f"Cleanup finished: {freed['total_deleted']} rows removed "
                f"(email_logs={freed['email_send_logs']}, recipients={freed['broadcast_recipients']}, "
                f"campaigns={freed['broadcast_campaigns']}, audit_logs={freed['audit_logs']})."
            )
        )
