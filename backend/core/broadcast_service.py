"""Configurable rate-limited broadcast email service (default: 15 emails every 5 minutes)."""
from datetime import timedelta
from django.utils import timezone
from core.models import BroadcastSettings, BroadcastCampaign, BroadcastRecipient, User


def get_broadcast_settings() -> BroadcastSettings:
    obj = BroadcastSettings.objects.order_by('created_at').first()
    if obj:
        return obj
    return BroadcastSettings.objects.create(
        batch_size=15,
        batch_delay_minutes=5,
        daily_limit=300,
        max_retries=3,
    )


def get_daily_sent_count() -> int:
    since = timezone.now() - timedelta(hours=24)
    return BroadcastRecipient.objects.filter(status='sent', sent_at__gte=since).count()


def process_due_broadcast_batches() -> int:
    """Send at most batch_size emails per due campaign, then schedule next batch after batch_delay_minutes."""
    from core.mail import send_mail_detailed
    cfg = get_broadcast_settings()
    now = timezone.now()
    processed_total = 0

    due = list(
        BroadcastCampaign.objects.filter(status='running')
        .filter(next_batch_at__isnull=True)
        | BroadcastCampaign.objects.filter(status='running', next_batch_at__lte=now)
    )
    for campaign in due:
        remaining_daily = max(0, int(cfg.daily_limit or 300) - get_daily_sent_count())
        if remaining_daily <= 0:
            break
        batch_limit = min(remaining_daily, max(1, int(campaign.batch_size or cfg.batch_size or 15)))
        delay_mins = max(1, int(campaign.batch_delay_minutes or cfg.batch_delay_minutes or 5))
        batch = list(
            BroadcastRecipient.objects.filter(campaign=campaign, status='pending').order_by('created_at')[:batch_limit]
        )
        if not batch:
            campaign.status = 'completed'
            campaign.completed_at = now
            campaign.next_batch_at = None
            campaign.save(update_fields=['status', 'completed_at', 'next_batch_at', 'updated_at'])
            continue
        for rec in batch:
            rec.attempts += 1
            try:
                res = send_mail_detailed(
                    to=rec.email,
                    subject=campaign.subject,
                    text=campaign.body_text or campaign.subject,
                    html=campaign.body_html,
                )
                if not isinstance(res, dict) or not res.get('sent'):
                    raise RuntimeError(str((res or {}).get('error') or 'Email delivery returned False'))
                rec.status = 'sent'
                rec.sent_at = timezone.now()
                rec.last_error = ''
                campaign.sent_count += 1
                processed_total += 1
            except Exception as exc:
                rec.last_error = str(exc)[:400]
                if rec.attempts >= int(cfg.max_retries or 3):
                    rec.status = 'failed'
                    campaign.failed_count += 1
            rec.save(update_fields=['status', 'attempts', 'sent_at', 'last_error', 'updated_at'])
        still_pending = BroadcastRecipient.objects.filter(campaign=campaign, status='pending').exists()
        if still_pending:
            campaign.next_batch_at = timezone.now() + timedelta(minutes=delay_mins)
        else:
            campaign.status = 'completed'
            campaign.completed_at = timezone.now()
            campaign.next_batch_at = None
        campaign.save(update_fields=['sent_count', 'failed_count', 'status', 'next_batch_at', 'completed_at', 'updated_at'])
    return processed_total
