"""
OTP-verified Owner Change Approval workflow & Super Admin Notification Controls for GurukulGateway.

Statuses: PENDING_OTP -> PENDING_APPROVAL -> APPROVED / REJECTED / EXPIRED
Rules:
  - Owner edits -> saved as PENDING_OTP (NOT applied yet), 6-digit OTP emailed (5 min expiry, max 5 attempts).
  - OTP email to owner can NEVER be turned off.
  - Owner verifies OTP -> PENDING_APPROVAL (item locked until Super Admin decision), Super Admin notified (if enabled).
  - Even if Super Admin notifications are OFF, PENDING_APPROVAL requests ALWAYS appear in the approval queue.
  - Super Admin approves -> applied to live School DB record + owner notified (in-app + email).
  - Super Admin rejects -> discarded + owner notified (in-app + email) with rejection reason; item unlocks.
"""
import hashlib
import json
import secrets
from datetime import datetime, timedelta, timezone as dt_tz

from django.db import transaction
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt

from .auth import require_auth, require_roles
from .errors import ApiError
from .helpers import snake
from .mail import send_mail
from .models import Notification, School, SiteSetting, User
from .panel_services import audit
from .serializers import clear_request_display_cache
from .validators import json_body
from .views_superadmin import sa_view


OTP_EXPIRY_MINUTES = 5
OTP_MAX_ATTEMPTS = 5
REQUESTS_SETTING_KEY = 'gg_otp_change_requests'

DEFAULT_EVENT_PREFS = {
    'new_approval_request': {'in_app': True, 'email': True},
    'request_approved': {'in_app': True, 'email': True},
    'request_rejected': {'in_app': True, 'email': True},
    'otp_failed_or_expired': {'in_app': True, 'email': False},
    'new_owner_registration': {'in_app': True, 'email': True},
    'profile_change': {'in_app': True, 'email': True},
    'other_events': {'in_app': True, 'email': False},
}

ALLOWED_SCHOOL_FIELDS = {
    'description', 'about', 'fee_min', 'fee_max', 'application_fee', 'fees_note',
    'phone', 'email', 'website', 'address', 'area', 'locality', 'pincode',
    'classes', 'gender', 'medium', 'hostel', 'boarding_type', 'admissions_open',
    'founded', 'student_teacher_ratio', 'campus_size', 'academic_session',
    'school_timing', 'affiliation_no', 'student_count', 'teacher_count',
}


def _ok(data, status=200):
    resp = JsonResponse({'success': True, 'data': data}, status=status)
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


def _err(msg, status=400, extra=None):
    payload = {'success': False, 'error': msg}
    if isinstance(extra, dict):
        payload.update(extra)
    return JsonResponse(payload, status=status)


def _hash_otp(code: str) -> str:
    return hashlib.sha256(code.strip().encode('utf-8')).hexdigest()


def _generate_otp() -> str:
    return f'{secrets.randbelow(900000) + 100000}'


def _load_requests() -> list[dict]:
    row = SiteSetting.objects.filter(key=REQUESTS_SETTING_KEY).first()
    try:
        data = json.loads(row.value) if row and row.value else []
        return data if isinstance(data, list) else []
    except Exception:
        return []


def _save_requests(items: list[dict]) -> None:
    SiteSetting.objects.update_or_create(
        key=REQUESTS_SETTING_KEY,
        defaults={'value': json.dumps(items), 'note': 'OTP-verified owner profile change requests'},
    )


def _notif_setting_key(user_id) -> str:
    return f'sa_notif_settings_{user_id}'


def get_sa_notification_settings(user_id) -> dict:
    row = SiteSetting.objects.filter(key=_notif_setting_key(user_id)).first()
    base = {
        'master_enabled': True,
        'in_app_enabled': True,
        'email_enabled': True,
        'event_preferences': dict(DEFAULT_EVENT_PREFS),
        'email_digest': 'instant',
        'quiet_hours_enabled': False,
        'quiet_start': '22:00',
        'quiet_end': '07:00',
    }
    try:
        parsed = json.loads(row.value) if row and row.value else {}
        if isinstance(parsed, dict):
            for k in ('master_enabled', 'in_app_enabled', 'email_enabled', 'email_digest', 'quiet_hours_enabled', 'quiet_start', 'quiet_end'):
                if k in parsed:
                    base[k] = parsed[k]
            if isinstance(parsed.get('event_preferences'), dict):
                merged = dict(DEFAULT_EVENT_PREFS)
                for ek, ev in parsed['event_preferences'].items():
                    if isinstance(ev, dict):
                        merged[ek] = {'in_app': bool(ev.get('in_app', True)), 'email': bool(ev.get('email', True))}
                base['event_preferences'] = merged
    except Exception:
        pass
    return base


def _in_quiet_hours(cfg: dict) -> bool:
    if not cfg.get('quiet_hours_enabled'):
        return False
    try:
        now_hm = timezone.localtime(timezone.now()).strftime('%H:%M')
        start = str(cfg.get('quiet_start') or '22:00')[:5]
        end = str(cfg.get('quiet_end') or '07:00')[:5]
        if start <= end:
            return start <= now_hm <= end
        return now_hm >= start or now_hm <= end
    except Exception:
        return False


def _dispatch(user, event_type: str, title: str, message: str, link: str, email_subject: str = '', email_text: str = '', *, force_email: bool = False, respect_admin_settings: bool = False):
    if not user:
        return
    allow_in_app = True
    allow_email = True
    if respect_admin_settings:
        cfg = get_sa_notification_settings(user.pk)
        if not cfg.get('master_enabled', True):
            allow_in_app = False
            allow_email = False
        else:
            ev = (cfg.get('event_preferences') or {}).get(event_type) or DEFAULT_EVENT_PREFS.get(event_type) or {'in_app': True, 'email': False}
            allow_in_app = bool(cfg.get('in_app_enabled', True) and ev.get('in_app', True))
            allow_email = bool(cfg.get('email_enabled', True) and ev.get('email', True))
            if _in_quiet_hours(cfg):
                allow_email = False

    if force_email:
        allow_email = True

    if allow_in_app:
        try:
            Notification.objects.create(
                user_id=str(user.pk),
                type=event_type,
                title=title[:200],
                body=message,
                link=link[:300],
                meta={'event_type': event_type},
            )
        except Exception:
            pass

    if allow_email and email_subject and getattr(user, 'email', ''):
        try:
            send_mail(user.email, email_subject, email_text or message)
        except Exception:
            pass


def _dispatch_admins(event_type: str, title: str, message: str, link: str, email_subject: str = '', email_text: str = ''):
    for adm in User.objects.filter(role__in=['admin', 'super_admin'], status='active'):
        _dispatch(adm, event_type, title, message, link, email_subject=email_subject, email_text=email_text, respect_admin_settings=True)


def _refresh_expiry(items: list[dict]) -> bool:
    changed = False
    now = datetime.now(dt_tz.utc)
    for r in items:
        if r.get('status') == 'PENDING_OTP' and r.get('otp_expires_at'):
            try:
                exp = datetime.fromisoformat(r['otp_expires_at'].replace('Z', '+00:00'))
                if now > exp:
                    r['status'] = 'EXPIRED'
                    changed = True
            except Exception:
                pass
    return changed


def _public_req(r: dict) -> dict:
    out = dict(r)
    out.pop('otp_code_hash', None)
    out['attempts_remaining'] = max(0, int(r.get('otp_max_attempts', OTP_MAX_ATTEMPTS)) - int(r.get('otp_attempts', 0)))
    return out


def _send_owner_otp(req: dict, owner_user, code: str):
    email_text = (
        f"Hello,\n\n"
        f"You submitted profile changes for {req['school_name']} ({', '.join(req.get('changed_fields') or [])}).\n"
        f"Your 6-digit verification OTP is: {code}\n\n"
        f"This code expires in {OTP_EXPIRY_MINUTES} minutes (max {OTP_MAX_ATTEMPTS} attempts).\n"
        f"Enter it in your Owner Panel to send your request for Super Admin approval.\n\n"
        f"— GurukulGateway"
    )
    _dispatch(
        owner_user,
        'otp_sent',
        f"OTP Sent for {req['school_name']} Changes",
        f"A 6-digit OTP was emailed to {owner_user.email}. It expires in {OTP_EXPIRY_MINUTES} minutes.",
        f"/owner/approvals?request={req['id']}",
        email_subject=f"Your Verification Code ({code}) — {req['school_name']} Change Request",
        email_text=email_text,
        force_email=True,  # OTP email to owner can NEVER be turned off
    )


@csrf_exempt
def otp_change_requests(request):
    """GET/POST /api/otp-change-requests — list or submit OTP-verified owner change requests."""
    try:
        require_auth(request)
    except ApiError as e:
        return _err(e.message, e.status)

    u = request.me
    is_admin = u.role in ('admin', 'super_admin')
    items = _load_requests()
    if _refresh_expiry(items):
        _save_requests(items)

    if request.method == 'GET':
        st = (request.GET.get('status') or '').strip().upper()
        visible = items if is_admin else [r for r in items if str(r.get('owner_id')) == str(u.pk)]
        if st in ('PENDING_OTP', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'EXPIRED'):
            filtered = [r for r in visible if r.get('status') == st]
        else:
            filtered = visible
        return _ok({
            'results': [_public_req(r) for r in filtered[:100]],
            'has_pending_approval': any(r.get('status') == 'PENDING_APPROVAL' for r in visible),
            'counts': {
                'PENDING_OTP': sum(1 for r in visible if r.get('status') == 'PENDING_OTP'),
                'PENDING_APPROVAL': sum(1 for r in visible if r.get('status') == 'PENDING_APPROVAL'),
                'APPROVED': sum(1 for r in visible if r.get('status') == 'APPROVED'),
                'REJECTED': sum(1 for r in visible if r.get('status') == 'REJECTED'),
                'EXPIRED': sum(1 for r in visible if r.get('status') == 'EXPIRED'),
            },
        })

    if request.method == 'POST':
        b = json_body(request)
        school_id = b.get('school_id') or b.get('schoolId')
        changes = b.get('changes')
        if not isinstance(changes, dict) or not changes:
            return _err('Provide a non-empty changes object.', 400)

        school = School.objects.filter(pk=int(school_id)).first() if school_id and str(school_id).isdigit() else School.objects.filter(owner_id=u.pk).first()
        if not school:
            return _err('School not found for your owner account.', 404)
        if not is_admin and str(school.owner_id) != str(u.pk):
            return _err('Forbidden', 403)

        # Lock check: cannot edit same school while a PENDING_APPROVAL request exists
        if any(str(r.get('school_id')) == str(school.id) and r.get('status') == 'PENDING_APPROVAL' for r in items):
            return _err(
                'This school already has a change request waiting for Super Admin approval. Editing is locked until a decision is made.',
                409,
                {'status': 'PENDING_APPROVAL', 'locked': True},
            )

        old_vals, new_vals, changed = {}, {}, []
        for raw_k, new_v in changes.items():
            k = snake(raw_k)
            if k not in ALLOWED_SCHOOL_FIELDS or not hasattr(school, k):
                continue
            cur_v = getattr(school, k, None)
            if str(cur_v if cur_v is not None else '').strip() == str(new_v if new_v is not None else '').strip():
                continue
            old_vals[k] = cur_v
            new_vals[k] = new_v
            changed.append(k)

        if not changed:
            return _err('No actual changes detected compared to your live school profile.', 400)

        code = _generate_otp()
        now = datetime.now(dt_tz.utc)
        req_id = max([int(r.get('id', 0)) for r in items], default=0) + 1
        rec = {
            'id': req_id,
            'school_id': school.id,
            'school_name': school.name,
            'owner_id': str(u.pk),
            'owner_name': f"{getattr(u, 'first_name', '')} {getattr(u, 'last_name', '')}".strip() or u.email,
            'owner_email': u.email,
            'old_values': old_vals,
            'new_values': new_vals,
            'changed_fields': changed,
            'status': 'PENDING_OTP',
            'otp_code_hash': _hash_otp(code),
            'otp_expires_at': (now + timedelta(minutes=OTP_EXPIRY_MINUTES)).isoformat(),
            'otp_attempts': 0,
            'otp_max_attempts': OTP_MAX_ATTEMPTS,
            'otp_sent_to': u.email,
            'otp_verified_at': None,
            'reviewed_by': None,
            'reviewed_at': None,
            'rejection_reason': '',
            'created_at': now.isoformat(),
            'updated_at': now.isoformat(),
        }
        items.insert(0, rec)
        _save_requests(items)
        _send_owner_otp(rec, u, code)
        return _ok({'request': _public_req(rec), 'message': f'6-digit OTP sent to {u.email}. Expires in {OTP_EXPIRY_MINUTES} minutes.'}, 201)

    return _err('Method not allowed', 405)


@csrf_exempt
def otp_change_verify(request, id):
    if request.method != 'POST':
        return _err('Method not allowed', 405)
    try:
        require_auth(request)
    except ApiError as e:
        return _err(e.message, e.status)

    u = request.me
    items = _load_requests()
    rec = next((r for r in items if str(r.get('id')) == str(id)), None)
    if not rec:
        return _err('Change request not found.', 404)
    if u.role not in ('admin', 'super_admin') and str(rec.get('owner_id')) != str(u.pk):
        return _err('Forbidden', 403)
    if rec.get('status') != 'PENDING_OTP':
        return _err(f"Request is currently {rec.get('status')}, not awaiting OTP.", 400, {'request': _public_req(rec)})

    owner_user = User.objects.filter(pk=rec['owner_id']).first() or u
    now = datetime.now(dt_tz.utc)
    exp = datetime.fromisoformat(rec['otp_expires_at'].replace('Z', '+00:00')) if rec.get('otp_expires_at') else now
    if now > exp:
        rec['status'] = 'EXPIRED'
        rec['updated_at'] = now.isoformat()
        _save_requests(items)
        _dispatch(owner_user, 'otp_failed_or_expired', f"OTP Expired — {rec['school_name']}", 'Your OTP expired. Click Resend OTP to receive a fresh code.', f"/owner/approvals?request={rec['id']}", email_subject=f"OTP Expired — {rec['school_name']}")
        _dispatch_admins('otp_failed_or_expired', f"Owner OTP Expired: {rec['school_name']}", f"{rec['owner_name']} had an expired OTP for {rec['school_name']}.", f"/super-admin/submissions?request={rec['id']}", email_subject=f"OTP Expired — {rec['school_name']}")
        return _err('OTP expired. Please resend a new code.', 400, {'status': 'EXPIRED', 'can_resend': True, 'request': _public_req(rec)})

    b = json_body(request)
    code = str(b.get('otp') or b.get('code') or '').strip()
    if not code or _hash_otp(code) != rec.get('otp_code_hash'):
        rec['otp_attempts'] = int(rec.get('otp_attempts', 0)) + 1
        remaining = max(0, int(rec.get('otp_max_attempts', OTP_MAX_ATTEMPTS)) - rec['otp_attempts'])
        rec['updated_at'] = now.isoformat()
        if rec['otp_attempts'] >= int(rec.get('otp_max_attempts', OTP_MAX_ATTEMPTS)):
            rec['status'] = 'EXPIRED'
            _save_requests(items)
            _dispatch(owner_user, 'otp_failed_or_expired', f"Too Many Wrong OTP Attempts — {rec['school_name']}", 'Max OTP attempts exceeded. Click Resend OTP to get a new code.', f"/owner/approvals?request={rec['id']}", email_subject=f"OTP Locked — {rec['school_name']}")
            _dispatch_admins('otp_failed_or_expired', f"Owner OTP Failed: {rec['school_name']}", f"{rec['owner_name']} exceeded max OTP attempts for {rec['school_name']}.", f"/super-admin/submissions?request={rec['id']}", email_subject=f"Owner OTP Failed — {rec['school_name']}")
            return _err('Too many wrong attempts. Please resend a new OTP.', 400, {'status': 'EXPIRED', 'attempts_remaining': 0, 'can_resend': True, 'request': _public_req(rec)})
        _save_requests(items)
        return _err(f'Invalid OTP. {remaining} attempt(s) remaining.', 400, {'attempts_remaining': remaining, 'request': _public_req(rec)})

    rec['status'] = 'PENDING_APPROVAL'
    rec['otp_verified_at'] = now.isoformat()
    rec['updated_at'] = now.isoformat()
    _save_requests(items)

    fields_str = ', '.join(rec.get('changed_fields') or [])
    diff_lines = '\n'.join(f"- {f}: {rec['old_values'].get(f, '—')}  ->  {rec['new_values'].get(f, '—')}" for f in (rec.get('changed_fields') or []))
    _dispatch(owner_user, 'new_approval_request', f"Waiting for Approval: {rec['school_name']}", f"OTP verified! Your changes ({fields_str}) are waiting for Super Admin approval. Editing is locked until reviewed.", f"/owner/approvals?request={rec['id']}", email_subject=f"Waiting for Approval — {rec['school_name']}", email_text=f"Your OTP was verified and your changes for {rec['school_name']} are now Waiting for Approval:\n\n{diff_lines}")
    _dispatch_admins('new_approval_request', f"New Approval Request: {rec['school_name']}", f"{rec['owner_name']} verified OTP and submitted changes ({fields_str}) for {rec['school_name']}.", f"/super-admin/submissions?request={rec['id']}", email_subject=f"New Owner Change Request — {rec['school_name']}", email_text=f"{rec['owner_name']} submitted verified changes for {rec['school_name']}:\n\n{diff_lines}")
    return _ok({'status': 'PENDING_APPROVAL', 'request': _public_req(rec), 'message': 'OTP verified! Request is now Waiting for Approval.'})


@csrf_exempt
def otp_change_resend(request, id):
    if request.method != 'POST':
        return _err('Method not allowed', 405)
    try:
        require_auth(request)
    except ApiError as e:
        return _err(e.message, e.status)

    u = request.me
    items = _load_requests()
    rec = next((r for r in items if str(r.get('id')) == str(id)), None)
    if not rec:
        return _err('Change request not found.', 404)
    if u.role not in ('admin', 'super_admin') and str(rec.get('owner_id')) != str(u.pk):
        return _err('Forbidden', 403)
    if rec.get('status') not in ('PENDING_OTP', 'EXPIRED'):
        return _err(f"Cannot resend OTP when status is {rec.get('status')}.", 400)

    code = _generate_otp()
    now = datetime.now(dt_tz.utc)
    rec['status'] = 'PENDING_OTP'
    rec['otp_code_hash'] = _hash_otp(code)
    rec['otp_expires_at'] = (now + timedelta(minutes=OTP_EXPIRY_MINUTES)).isoformat()
    rec['otp_attempts'] = 0
    rec['updated_at'] = now.isoformat()
    _save_requests(items)
    owner_user = User.objects.filter(pk=rec['owner_id']).first() or u
    _send_owner_otp(rec, owner_user, code)
    return _ok({'request': _public_req(rec), 'message': f"New 6-digit OTP emailed to {rec['otp_sent_to']}."})


@csrf_exempt
@sa_view
def otp_change_decide(request, id):
    if request.method != 'POST':
        raise ApiError(405, 'Method not allowed')
    b = json_body(request)
    action = str(b.get('action') or '').strip().lower()
    reason = str(b.get('reason') or '').strip()
    if action not in ('approve', 'reject'):
        raise ApiError(400, 'action must be "approve" or "reject".')
    if action == 'reject' and not reason:
        raise ApiError(400, 'Please provide a rejection reason.')

    items = _load_requests()
    rec = next((r for r in items if str(r.get('id')) == str(id)), None)
    if not rec:
        raise ApiError(404, 'Change request not found.')
    if rec.get('status') != 'PENDING_APPROVAL':
        raise ApiError(400, f"Only PENDING_APPROVAL requests can be decided (current: {rec.get('status')}).")

    now = datetime.now(dt_tz.utc)
    owner_user = User.objects.filter(pk=rec['owner_id']).first()
    school = School.objects.filter(pk=rec['school_id']).first()

    if action == 'approve':
        with transaction.atomic():
            if school:
                updated = []
                for k, v in (rec.get('new_values') or {}).items():
                    if k in ALLOWED_SCHOOL_FIELDS and hasattr(school, k):
                        setattr(school, k, v)
                        updated.append(k)
                if updated:
                    school.save(update_fields=updated)
                    clear_request_display_cache()
        rec['status'] = 'APPROVED'
        rec['reviewed_by'] = request.me.email
        rec['reviewed_at'] = now.isoformat()
        rec['updated_at'] = now.isoformat()
        _save_requests(items)
        audit(request.me, 'otp_change.approve', 'School', str(rec['school_id']), {'request_id': rec['id'], 'fields': rec['changed_fields']}, request)
        _dispatch(owner_user, 'request_approved', f"Changes Approved: {rec['school_name']}", f"Super Admin approved your changes ({', '.join(rec.get('changed_fields') or [])}) for {rec['school_name']}. They are now live!", f"/owner/approvals?request={rec['id']}", email_subject=f"Approved: Your Changes for {rec['school_name']} Are Live")
        _dispatch_admins('request_approved', f"Approved Owner Request: {rec['school_name']}", f"{request.me.email} approved changes for {rec['school_name']}.", f"/super-admin/submissions?request={rec['id']}", email_subject=f"Approved — {rec['school_name']}")
        return _ok({'status': 'APPROVED', 'request': _public_req(rec), 'message': 'Changes approved and applied live!'})

    rec['status'] = 'REJECTED'
    rec['reviewed_by'] = request.me.email
    rec['reviewed_at'] = now.isoformat()
    rec['rejection_reason'] = reason
    rec['updated_at'] = now.isoformat()
    _save_requests(items)
    audit(request.me, 'otp_change.reject', 'School', str(rec['school_id']), {'request_id': rec['id'], 'reason': reason}, request)
    _dispatch(owner_user, 'request_rejected', f"Changes Rejected: {rec['school_name']}", f"Super Admin rejected your changes for {rec['school_name']}. Reason: {reason}", f"/owner/approvals?request={rec['id']}", email_subject=f"Rejected: Your Change Request for {rec['school_name']}", email_text=f"Your change request for {rec['school_name']} was rejected.\n\nReason: {reason}\n\nYou may now edit and resubmit from your Owner Panel.")
    _dispatch_admins('request_rejected', f"Rejected Owner Request: {rec['school_name']}", f"{request.me.email} rejected changes for {rec['school_name']}. Reason: {reason}", f"/super-admin/submissions?request={rec['id']}", email_subject=f"Rejected — {rec['school_name']}")
    return _ok({'status': 'REJECTED', 'request': _public_req(rec), 'message': 'Change request rejected and owner notified.'})


@csrf_exempt
@sa_view
def sa_notification_settings(request):
    """GET/PUT /api/super-admin/notification-settings — Super Admin notification channel, event, digest & quiet hours controls."""
    if request.method == 'GET':
        return _ok(get_sa_notification_settings(request.me.pk))

    if request.method in ('PUT', 'POST', 'PATCH'):
        b = json_body(request)
        cur = get_sa_notification_settings(request.me.pk)
        for k in ('master_enabled', 'in_app_enabled', 'email_enabled', 'quiet_hours_enabled'):
            if k in b:
                cur[k] = bool(b[k])
        if isinstance(b.get('event_preferences'), dict):
            merged = dict(DEFAULT_EVENT_PREFS)
            for ek, ev in b['event_preferences'].items():
                if isinstance(ev, dict):
                    merged[ek] = {'in_app': bool(ev.get('in_app', True)), 'email': bool(ev.get('email', True))}
            cur['event_preferences'] = merged
        if b.get('email_digest') in ('instant', 'daily', 'weekly'):
            cur['email_digest'] = b['email_digest']
        if isinstance(b.get('quiet_start'), str) and len(b['quiet_start']) == 5:
            cur['quiet_start'] = b['quiet_start']
        if isinstance(b.get('quiet_end'), str) and len(b['quiet_end']) == 5:
            cur['quiet_end'] = b['quiet_end']
        SiteSetting.objects.update_or_create(
            key=_notif_setting_key(request.me.pk),
            defaults={'value': json.dumps(cur), 'note': f'Super Admin notification controls for user {request.me.pk}'},
        )
        return _ok({**cur, 'saved': True})

    raise ApiError(405, 'Method not allowed')
