"""Django management command to sweep scheduled blog posts, record any delay, notify bell, and purge expired trash.

Run every 1–5 minutes via Render cron or OS scheduler:
  python manage.py publish_scheduled_blogs
"""
from django.core.management.base import BaseCommand

from core.views_blogs import run_blog_scheduler_sweep


class Command(BaseCommand):
    help = 'Sweep scheduled blog posts that are now live, send admin bell notification, and purge expired trash.'

    def handle(self, *args, **options):
        res = run_blog_scheduler_sweep(actor=None)
        self.stdout.write(
            self.style.SUCCESS(
                f"Blog scheduler checked at {res['checkedAt']}: "
                f"published={res['publishedCount']}, purgedTrash={res['purgedTrash']}"
            )
        )
