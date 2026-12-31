import json
import random
from django.http import JsonResponse
from django.utils import timezone
from .models import SiteSetting, User, Notification
from .auth import authenticate, load_user
from .errors import ApiError
from .validators import json_body

SETTING_KEY = 'support_tickets'


def _get_all_tickets() -> list:
    setting = SiteSetting.objects.filter(key=SETTING_KEY).first()
    if not setting or not setting.value:
        return []
    try:
        data = json.loads(setting.value)
        return data if isinstance(data, list) else []
    except Exception:
        return []


def _save_tickets(tickets: list) -> None:
    setting, _ = SiteSetting.objects.get_or_create(key=SETTING_KEY)
    setting.value = json.dumps(tickets)
    setting.save()


def owner_support_tickets(request):
    u = getattr(request, 'me', None) or load_user(request)
    if not u:
        raise ApiError(401, 'Authentication required')

    if request.method == 'GET':
        all_tickets = _get_all_tickets()
        user_tickets = [
            t for t in all_tickets
            if str(t.get('userId')) == str(u.pk) or t.get('userEmail') == u.email
        ]
        return JsonResponse({'success': True, 'data': user_tickets})

    elif request.method == 'POST':
        body = json_body(request)
        subject = str(body.get('subject', '')).strip()
        message = str(body.get('message', '')).strip()
        category = str(body.get('category', 'Support')).strip()

        if not subject:
            raise ApiError(400, 'Subject is required')
        if not message:
            raise ApiError(400, 'Message is required')

        user_name = f"{u.first_name} {u.last_name}".strip() or u.email

        ticket_id = f"TICK-{random.randint(1000, 9999)}"
        new_ticket = {
            'id': ticket_id,
            'userId': str(u.pk),
            'userName': user_name,
            'userEmail': u.email,
            'userRole': u.role,
            'subject': subject,
            'category': category,
            'message': message,
            'status': 'open',
            'createdAt': timezone.now().strftime('%d %b %Y, %I:%M %p'),
            'updatedAt': timezone.now().strftime('%d %b %Y, %I:%M %p'),
            'replies': [],
            'lastReply': None,
        }

        tickets = _get_all_tickets()
        tickets.insert(0, new_ticket)
        _save_tickets(tickets)

        return JsonResponse({'success': True, 'data': new_ticket})

    elif request.method == 'DELETE':
        body = json_body(request)
        tid = str(request.GET.get('id') or body.get('id') or body.get('ticketId') or '').strip()
        tickets = _get_all_tickets()
        kept = [t for t in tickets if not (t.get('id') == tid and (str(t.get('userId')) == str(u.pk) or t.get('userEmail') == u.email))]
        _save_tickets(kept)
        return JsonResponse({'success': True, 'deleted': len(tickets) - len(kept)})

    return JsonResponse({'error': 'Method not allowed'}, status=405)


def parent_support_tickets(request):
    """Dedicated Parent/Student support desk endpoint (scoped strictly to the signed-in user)."""
    return owner_support_tickets(request)


def sa_support_tickets(request):
    u = getattr(request, 'me', None) or load_user(request)
    if not u or u.role != 'admin':
        raise ApiError(403, 'Super Admin access required')

    if request.method == 'GET':
        tickets = _get_all_tickets()
        q = request.GET.get('q', '').strip().lower()
        status = request.GET.get('status', '').strip().lower()

        filtered = []
        for t in tickets:
            if status and t.get('status', '').lower() != status:
                continue
            if q:
                search_target = f"{t.get('id', '')} {t.get('subject', '')} {t.get('userName', '')} {t.get('userEmail', '')} {t.get('message', '')}".lower()
                if q not in search_target:
                    continue
            filtered.append(t)

        return JsonResponse({'success': True, 'data': filtered})

    elif request.method == 'POST':
        body = json_body(request)
        action = body.get('action')
        ticket_id = body.get('ticketId')

        if not ticket_id:
            raise ApiError(400, 'ticketId is required')

        tickets = _get_all_tickets()
        target = None
        for t in tickets:
            if t.get('id') == ticket_id:
                target = t
                break

        if not target:
            raise ApiError(404, 'Ticket not found')

        if action == 'status':
            new_status = body.get('status', 'open')
            target['status'] = new_status
            target['updatedAt'] = timezone.now().strftime('%d %b %Y, %I:%M %p')

        elif action == 'reply':
            reply_text = str(body.get('reply', '')).strip()
            if not reply_text:
                raise ApiError(400, 'Reply text is required')

            reply_entry = {
                'id': f"REP-{random.randint(100, 999)}",
                'author': 'Super Admin',
                'authorEmail': u.email,
                'message': reply_text,
                'createdAt': timezone.now().strftime('%d %b %Y, %I:%M %p'),
            }
            if 'replies' not in target or not isinstance(target['replies'], list):
                target['replies'] = []
            target['replies'].append(reply_entry)
            target['lastReply'] = f"Admin: {reply_text[:100]}"
            target['updatedAt'] = timezone.now().strftime('%d %b %Y, %I:%M %p')

            # Notify the ticket owner
            owner_user = User.objects.filter(pk=target.get('userId')).first()
            if not owner_user and target.get('userEmail'):
                owner_user = User.objects.filter(email=target.get('userEmail')).first()
            if owner_user:
                try:
                    target_role = (target.get('userRole') or getattr(owner_user, 'role', '') or '').lower()
                    dest_link = '/account/support' if target_role in ('parent', 'student') else '/owner/support'
                    Notification.objects.create(
                        user=owner_user,
                        type='ticket',
                        title=f"Support Ticket Update: {target.get('id')}",
                        body=f"Admin replied: {reply_text[:100]}",
                        link=dest_link
                    )
                except Exception:
                    pass

        _save_tickets(tickets)
        return JsonResponse({'success': True, 'data': target})

    elif request.method == 'DELETE':
        body = json_body(request)
        tid = str(request.GET.get('id') or body.get('id') or body.get('ticketId') or '').strip()
        tickets = _get_all_tickets()
        kept = [t for t in tickets if not (t.get('id') == tid and (str(t.get('userId')) == str(u.pk) or t.get('userEmail') == u.email))]
        _save_tickets(kept)
        return JsonResponse({'success': True, 'deleted': len(tickets) - len(kept)})

    return JsonResponse({'error': 'Method not allowed'}, status=405)


def parent_support_tickets(request):
    """Dedicated Parent/Student support desk endpoint (scoped strictly to the signed-in user)."""
    return owner_support_tickets(request)
