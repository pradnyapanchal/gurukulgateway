"""Super Admin endpoints for configurable Broadcast Settings (batch size & time interval) and Campaigns."""
import json
from django.http import JsonResponse
from django.utils import timezone
from core.views_leads import _require_admin
from core.models import BroadcastCampaign, BroadcastRecipient, User
from core.broadcast_service import get_broadcast_settings, get_daily_sent_count, process_due_broadcast_batches


def sa_broadcast_settings(request):
    _require_admin(request)
    cfg = get_broadcast_settings()
    if request.method == 'GET':
        return JsonResponse({
            'success': True,
            'data': {
                'batch_size': cfg.batch_size,
                'batch_delay_minutes': cfg.batch_delay_minutes,
                'daily_limit': cfg.daily_limit,
                'max_retries': cfg.max_retries,
                'daily_sent_count': get_daily_sent_count(),
            },
        })
    if request.method in ('PATCH', 'POST', 'PUT'):
        body = json.loads(request.body or '{}')
        if 'batch_size' in body:
            cfg.batch_size = max(1, min(200, int(body['batch_size'])))
        if 'batch_delay_minutes' in body:
            cfg.batch_delay_minutes = max(1, min(1440, int(body['batch_delay_minutes'])))
        if 'daily_limit' in body:
            cfg.daily_limit = max(1, min(10000, int(body['daily_limit'])))
        if 'max_retries' in body:
            cfg.max_retries = max(1, min(10, int(body['max_retries'])))
        cfg.save()
        return JsonResponse({
            'success': True,
            'data': {
                'batch_size': cfg.batch_size,
                'batch_delay_minutes': cfg.batch_delay_minutes,
                'daily_limit': cfg.daily_limit,
                'max_retries': cfg.max_retries,
            },
        })
    return JsonResponse({'error': 'Method not allowed'}, status=405)


def sa_broadcast_campaigns(request):
    admin_u = _require_admin(request)
    if request.method == 'GET':
        items = [
            {
                'id': c.id, 'title': c.title, 'subject': c.subject, 'status': c.status,
                'batch_size': c.batch_size, 'batch_delay_minutes': c.batch_delay_minutes,
                'total_recipients': c.total_recipients, 'sent_count': c.sent_count,
                'failed_count': c.failed_count,
                'next_batch_at': c.next_batch_at.isoformat() if c.next_batch_at else None,
                'created_at': c.created_at.isoformat(),
            }
            for c in BroadcastCampaign.objects.all()[:50]
        ]
        return JsonResponse({'success': True, 'data': items})
    if request.method == 'POST':
        body = json.loads(request.body or '{}')
        cfg = get_broadcast_settings()
        batch_size = max(1, int(body.get('batch_size') or cfg.batch_size or 15))
        delay_mins = max(1, int(body.get('batch_delay_minutes') or cfg.batch_delay_minutes or 5))
        c = BroadcastCampaign.objects.create(
            title=str(body.get('title') or 'Owner Broadcast')[:180],
            subject=str(body.get('subject') or 'GurukulGateway Update')[:255],
            body_html=str(body.get('body_html') or body.get('bodyHtml') or ''),
            body_text=str(body.get('body_text') or ''),
            status='running' if body.get('start_now') else 'draft',
            batch_size=batch_size,
            batch_delay_minutes=delay_mins,
            started_at=timezone.now() if body.get('start_now') else None,
            created_by=admin_u,
        )
        emails = body.get('emails') or list(User.objects.filter(role='school_owner', status='active').values_list('email', flat=True))
        seen = set()
        recs = []
        for em in emails:
            clean = str(em or '').strip().lower()
            if clean and '@' in clean and clean not in seen:
                seen.add(clean)
                recs.append(BroadcastRecipient(campaign=c, email=clean))
        if recs:
            BroadcastRecipient.objects.bulk_create(recs, ignore_conflicts=True)
        c.total_recipients = len(recs)
        c.save(update_fields=['total_recipients'])
        if c.status == 'running':
            process_due_broadcast_batches()
            c.refresh_from_db()
        return JsonResponse({
            'success': True,
            'data': {
                'id': c.id, 'status': c.status, 'batch_size': c.batch_size,
                'batch_delay_minutes': c.batch_delay_minutes,
                'total_recipients': c.total_recipients, 'sent_count': c.sent_count,
            },
        }, status=201)
    return JsonResponse({'error': 'Method not allowed'}, status=405)
