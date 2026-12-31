"""Database-backed panel persistence endpoints replacing localStorage-only stubs."""
import json
from datetime import datetime
from django.db import transaction
from django.http import JsonResponse
from django.utils import timezone

from .auth import authenticate, clear_session_cookies, require_admin, require_roles, start_session
from .cache_epoch import bump_cache_epoch
from .errors import ApiError
from .models import Admission, AuditLog, Enquiry, Lead, LeadEvent, Notification, School, SiteSetting, User
from .serializers import enquiry_json, school_json
from .validators import json_body
from .views_panel import admin_view, audit, review_listing


def num(val) -> int:
    try:
        n = int(val)
        if n <= 0:
            raise ValueError('must be positive')
        return n
    except (TypeError, ValueError):
        raise ApiError(400, 'Invalid numeric identifier')


def _read_setting_json(key: str, default):
    row = SiteSetting.objects.filter(key=key).first()
    if not row or not row.value:
        return default
    try:
        parsed = json.loads(row.value)
        return parsed if isinstance(parsed, type(default)) else default
    except Exception:
        return default


def _write_setting_json(key: str, value, note: str = '') -> None:
    SiteSetting.objects.update_or_create(
        key=key,
        defaults={'value': json.dumps(value), 'note': note[:200]},
    )


@admin_view
def admin_submission_decide(request, id):
    """POST /api/admin/submissions/<id>/decide — approve or reject a pending new school submission."""
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    s = School.objects.filter(pk=num(id), status__in=('pending', 'info_requested')).first()
    if not s:
        raise ApiError(404, 'No pending submission for this school')
    body = json_body(request)
    decision_raw = str(body.get('decision') or '').strip().lower()
    decision_map = {
        'approve': 'approved',
        'approved': 'approved',
        'reject': 'rejected',
        'rejected': 'rejected',
        'request_info': 'info_requested',
        'info_requested': 'info_requested',
    }
    decision = decision_map.get(decision_raw)
    if not decision:
        raise ApiError(400, 'Decision must be approve, reject, or request_info')
    note = str(body.get('note') or '').strip()
    if decision in ('rejected', 'info_requested') and not note:
        raise ApiError(400, 'Reason / note is required')
    sent = review_listing(s, decision, request.me, note or None, request)
    bump_cache_epoch()
    return JsonResponse({'success': True, 'data': school_json(s), 'emailSent': bool(sent)})


@admin_view
def admin_enquiry_detail(request, id):
    """PATCH/DELETE /api/admin/enquiries/<id> — update status & counsellor notes in DB."""
    enq = Enquiry.objects.select_related('school').filter(pk=num(id)).first()
    if not enq:
        raise ApiError(404, 'Enquiry not found')
    if request.method in ('PATCH', 'PUT'):
        body = json_body(request)
        if 'status' in body:
            st = str(body.get('status') or '').strip().lower()
            allowed = {'new', 'submitted', 'contacted', 'counselled', 'in_progress', 'resolved', 'closed'}
            if st not in allowed:
                raise ApiError(400, 'Invalid status')
            enq.status = st
        if 'counsellorNote' in body or 'responseNote' in body:
            note = body.get('counsellorNote') if 'counsellorNote' in body else body.get('responseNote')
            enq.response_note = str(note or '').strip()[:2000]
        enq.save()
        new_stage = 'contacted' if enq.status in ('contacted', 'counselled') else ('admitted' if enq.status in ('resolved', 'closed') else 'new')
        Lead.objects.filter(linked_enquiry=enq).update(stage=new_stage)
        if enq.response_note:
            for ld in Lead.objects.filter(linked_enquiry=enq):
                LeadEvent.objects.create(
                    lead=ld,
                    event_type='note',
                    author_name='Super Admin',
                    author_user=request.me,
                    payload={'note': enq.response_note, 'status': enq.status},
                )
        audit(request.me, 'admin.enquiry.update', 'Enquiry', enq.pk, {'status': enq.status}, request)
        data = enquiry_json(enq)
        data['schoolName'] = enq.school.name
        data['counsellorNote'] = enq.response_note or ''
        return JsonResponse({'success': True, 'data': data})
    if request.method == 'DELETE':
        enq_id = enq.pk
        enq.delete()
        audit(request.me, 'admin.enquiry.delete', 'Enquiry', enq_id, {}, request)
        return JsonResponse({'success': True})
    return JsonResponse({'error': 'Method not allowed'}, status=405)


def sa_impersonate_candidates(request):
    """GET /api/super-admin/impersonate — list verified DB owners & active parents for SA direct portal switch."""
    u = require_admin(request)
    if request.method == 'GET':
        owners = list(
            User.objects.filter(role='school_owner', status='active')
            .order_by('-created_at')[:30]
        )
        owner_schools = {
            s['owner_id']: s['name']
            for s in School.objects.filter(owner_id__in=[o.id for o in owners]).values('owner_id', 'name')
        }
        parents = list(
            User.objects.filter(role__in=('parent', 'student'), status='active')
            .order_by('-created_at')[:30]
        )
        return JsonResponse({
            'success': True,
            'data': {
                'owners': [
                    {
                        'id': o.id,
                        'name': f'{o.first_name} {o.last_name}'.strip() or o.email,
                        'email': o.email,
                        'schoolName': owner_schools.get(o.id) or o.institution_name or 'School Owner',
                    }
                    for o in owners
                ],
                'parents': [
                    {
                        'id': p.id,
                        'name': f'{p.first_name} {p.last_name}'.strip() or p.email,
                        'email': p.email,
                        'role': p.role,
                    }
                    for p in parents
                ],
            },
        })
    if request.method == 'POST':
        body = json_body(request)
        target_id = str(body.get('userId') or '').strip()
        target_email = str(body.get('email') or '').strip().lower()
        target = None
        if target_id:
            target = User.objects.filter(pk=target_id, status='active').first()
        elif target_email:
            target = User.objects.filter(email__iexact=target_email, status='active').first()
        if not target or target.role == 'admin':
            raise ApiError(404, 'Active owner or parent account not found')
        resp = JsonResponse({
            'success': True,
            'data': {
                'impersonating': True,
                'userId': target.id,
                'targetName': f'{target.first_name} {target.last_name}'.strip() or target.email,
                'targetEmail': target.email,
                'role': 'owner' if target.role == 'school_owner' else 'parent',
                'originalAdminEmail': u.email,
            },
        })
        start_session(request, resp, target)
        AuditLog.objects.create(
            actor=u,
            action='super_admin.impersonate.start',
            target_type='User',
            target_id=str(target.pk),
            meta={'target_email': target.email, 'target_role': target.role},
        )
        return resp
    return JsonResponse({'error': 'Method not allowed'}, status=405)


def sa_impersonate_exit(request):
    """POST /api/super-admin/impersonate/exit — clears impersonated user session while preserving SA cookie."""
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    u = require_admin(request)
    resp = JsonResponse({'success': True, 'data': {'impersonating': False}})
    clear_session_cookies(resp)
    AuditLog.objects.create(
        actor=u,
        action='super_admin.impersonate.exit',
        target_type='User',
        target_id=str(u.pk),
        meta={'admin_email': u.email},
    )
    return resp


def owner_team_view(request, id=None):
    """GET/POST/PATCH/DELETE /api/owner/team — DB-persisted owner team & real loginable staff accounts."""
    from .auth import hash_password, resolve_effective_owner
    import secrets
    u = require_roles(request, 'school_owner', 'admin')
    effective = resolve_effective_owner(u) or u
    key = f'owner_team:{effective.id}'[:60]
    members = _read_setting_json(key, [])

    if request.method == 'GET' and id is None:
        return JsonResponse({'success': True, 'data': members})

    if request.method == 'POST' and id is None:
        body = json_body(request)
        name = str(body.get('name') or '').strip()
        email = str(body.get('email') or '').strip().lower()
        role = str(body.get('role') or 'counsellor').strip().lower()
        raw_pw = str(body.get('password') or '').strip()
        if role not in ('admin', 'counsellor', 'viewer'):
            role = 'counsellor'
        if not name or not email:
            raise ApiError(400, 'Name and email are required')
        if any(str(m.get('email') or '').lower() == email for m in members):
            raise ApiError(409, 'Team member with this email already exists')
        parts = name.split(' ', 1)
        staff_user = User.objects.filter(email__iexact=email).first()
        created_user = False
        if not staff_user:
            pw_to_set = raw_pw if len(raw_pw) >= 8 else f'GgStaff@{secrets.token_hex(4)}!'
            staff_user = User.objects.create(
                first_name=parts[0][:60],
                last_name=(parts[1] if len(parts) > 1 else 'Staff')[:60],
                email=email,
                phone=str(body.get('phone') or '').strip()[:40] or None,
                password_hash=hash_password(pw_to_set),
                role='school_owner',
                owner_status='approved',
                email_verified=True,
                status='active',
                institution_name=getattr(effective, 'institution_name', '') or '',
            )
            created_user = True
        elif staff_user.role == 'school_owner' and raw_pw and len(raw_pw) >= 8:
            staff_user.password_hash = hash_password(raw_pw)
            staff_user.save(update_fields=['password_hash'])
        if staff_user.pk != effective.pk:
            _write_setting_json(
                f'team_owner_map:{staff_user.pk}'[:60],
                {'ownerId': effective.id, 'teamRole': role, 'active': True},
                f'Team link to owner {effective.id}',
            )
        entry = {
            'id': f'tm-{int(datetime.now().timestamp() * 1000)}',
            'userId': staff_user.id,
            'name': name,
            'email': email,
            'phone': str(body.get('phone') or '').strip()[:30],
            'role': role,
            'active': True,
            'loginEnabled': staff_user.role == 'school_owner',
            'addedAt': timezone.now().isoformat(),
        }
        members = [entry, *members]
        _write_setting_json(key, members, f'Team members for owner {effective.id}')
        if created_user:
            try:
                from .mail import send_mail
                send_mail(
                    email,
                    'You were added to GurukulGateway School Team',
                    f'<p>Hello {name},</p><p>You have been added as <strong>{role}</strong> to your school workspace on GurukulGateway. Sign in at the Owner Portal using OTP or your assigned password.</p>',
                )
            except Exception:
                pass
        return JsonResponse({'success': True, 'data': entry}, status=201)

    target_id = str(id or '').strip()
    if request.method in ('PATCH', 'PUT') and target_id:
        body = json_body(request)
        found = None
        for m in members:
            if str(m.get('id')) == target_id:
                if 'role' in body and body['role'] in ('admin', 'counsellor', 'viewer'):
                    m['role'] = body['role']
                if 'active' in body:
                    m['active'] = bool(body['active'])
                if 'name' in body and str(body['name']).strip():
                    m['name'] = str(body['name']).strip()
                if m.get('userId'):
                    _write_setting_json(
                        f"team_owner_map:{m['userId']}"[:60],
                        {'ownerId': effective.id, 'teamRole': m.get('role', 'counsellor'), 'active': bool(m.get('active', True))},
                        f'Team link to owner {effective.id}',
                    )
                found = m
                break
        if not found:
            raise ApiError(404, 'Team member not found')
        _write_setting_json(key, members, f'Team members for owner {effective.id}')
        return JsonResponse({'success': True, 'data': found})

    if request.method == 'DELETE' and target_id:
        removed = [m for m in members if str(m.get('id')) == target_id]
        new_members = [m for m in members if str(m.get('id')) != target_id]
        if len(new_members) == len(members):
            raise ApiError(404, 'Team member not found')
        for r in removed:
            if r.get('userId'):
                SiteSetting.objects.filter(key=f"team_owner_map:{r['userId']}"[:60]).delete()
        _write_setting_json(key, new_members, f'Team members for owner {effective.id}')
        return JsonResponse({'success': True})

    return JsonResponse({'error': 'Method not allowed'}, status=405)


def owner_results_view(request):
    """GET/POST /api/owner/results — DB-persisted board exam results for owner schools."""
    u = require_roles(request, 'school_owner', 'admin')
    schools = School.objects.all() if u.role == 'admin' else School.objects.filter(owner=u)
    school_id = request.GET.get('schoolId') or (json_body(request).get('schoolId') if request.method in ('POST', 'PUT', 'PATCH') else None)
    s = schools.filter(pk=num(school_id)).first() if school_id else schools.order_by('id').first()
    if not s:
        raise ApiError(404, 'School not found')

    vis_map = _read_setting_json('school_results_visibility', {})
    if request.method == 'GET':
        rows = list(s.results or [])
        extra = _read_setting_json(f'school_results_data:{s.id}', [])
        data = extra if extra else rows
        return JsonResponse({'success': True, 'data': {'schoolId': s.id, 'showResults': bool(vis_map.get(str(s.id), True)), 'results': data}})

    if request.method in ('POST', 'PUT', 'PATCH'):
        body = json_body(request)
        if 'showResults' in body:
            vis_map[str(s.id)] = bool(body['showResults'])
            _write_setting_json('school_results_visibility', vis_map, 'School results visibility toggles')
        if 'results' in body and isinstance(body['results'], list):
            clean_rows = body['results'][:50]
            _write_setting_json(f'school_results_data:{s.id}', clean_rows, f'Results for school {s.id}')
            s.results = clean_rows
            s.save(update_fields=['results'])
            bump_cache_epoch()
        return JsonResponse({'success': True, 'data': {'schoolId': s.id, 'showResults': bool(vis_map.get(str(s.id), True)), 'results': list(s.results or [])}})

    return JsonResponse({'error': 'Method not allowed'}, status=405)


def owner_media_extras_view(request):
    """GET/POST /api/owner/media-extras — DB persistence for owner/admin videos & resource attachments."""
    u = require_roles(request, 'school_owner', 'admin')
    schools = School.objects.all() if u.role == 'admin' else School.objects.filter(owner=u)
    school_id = request.GET.get('schoolId') or (json_body(request).get('schoolId') if request.method in ('POST', 'PUT') else None)
    s = schools.filter(pk=num(school_id)).first() if school_id else schools.order_by('id').first()
    if not s:
        raise ApiError(404, 'School not found')

    key = f'school_media_extras:{s.id}'
    if request.method == 'GET':
        data = _read_setting_json(key, {'videos': list(s.videos or []), 'resources': []})
        return JsonResponse({'success': True, 'data': data})

    if request.method in ('POST', 'PUT'):
        body = json_body(request)
        videos = body.get('videos') if isinstance(body.get('videos'), list) else []
        resources = body.get('resources') if isinstance(body.get('resources'), list) else []
        payload = {'videos': videos[:30], 'resources': resources[:30]}
        _write_setting_json(key, payload, f'Media extras for school {s.id}')
        s.videos = [v if isinstance(v, dict) else {'url': str(v)} for v in videos[:30]]
        s.save(update_fields=['videos'])
        bump_cache_epoch()
        return JsonResponse({'success': True, 'data': payload})

    return JsonResponse({'error': 'Method not allowed'}, status=405)


@admin_view
def sa_videos_view(request):
    """GET/POST /api/super-admin/videos — DB-persisted Super Admin video showcase moderator."""
    key = 'school_videos_v1'
    if request.method == 'GET':
        items = _read_setting_json(key, [])
        if not items:
            # Seed from existing School.videos records in Postgres so the panel immediately reflects DB
            seeded = []
            for s in School.objects.exclude(videos=[]).only('id', 'name', 'city', 'website', 'videos')[:100]:
                for idx, v in enumerate(s.videos or []):
                    url = v.get('url', '') if isinstance(v, dict) else str(v)
                    title = (v.get('title') or f'{s.name} Campus Video') if isinstance(v, dict) else f'{s.name} Campus Video'
                    yt = url.split('v=')[-1].split('&')[0] if 'v=' in url else url.rstrip('/').split('/')[-1]
                    seeded.append({
                        'id': f'vid-{s.id}-{idx}',
                        'schoolId': s.id,
                        'schoolName': s.name,
                        'city': s.city or '',
                        'title': title,
                        'youtubeId': yt[:32],
                        'domainName': (s.website or '').replace('https://', '').replace('http://', '').split('/')[0],
                        'status': 'approved',
                    })
            if seeded:
                _write_setting_json(key, seeded, 'School showcase videos')
            items = seeded
        return JsonResponse({'success': True, 'data': items})

    if request.method in ('POST', 'PUT'):
        body = json_body(request)
        items = body.get('items')
        if isinstance(items, list):
            _write_setting_json(key, items, 'School showcase videos')
            return JsonResponse({'success': True, 'data': items})
        raise ApiError(400, 'Expected items list')

    return JsonResponse({'error': 'Method not allowed'}, status=405)


@admin_view
def sa_admission_dates_view(request):
    """GET/POST /api/super-admin/admission-dates — DB-persisted verified important dates synced to public calendar."""
    dates_key = 'admission_dates'
    req_key = 'pending_date_requests'
    if request.method == 'GET':
        return JsonResponse({
            'success': True,
            'data': {
                'dates': _read_setting_json(dates_key, []),
                'pendingRequests': _read_setting_json(req_key, []),
            },
        })

    if request.method in ('POST', 'PUT'):
        body = json_body(request)
        if 'dates' in body and isinstance(body['dates'], list):
            _write_setting_json(dates_key, body['dates'], 'Verified admission dates directory')
        if 'pendingRequests' in body and isinstance(body['pendingRequests'], list):
            _write_setting_json(req_key, body['pendingRequests'], 'Pending owner date change requests')
        bump_cache_epoch()
        return JsonResponse({
            'success': True,
            'data': {
                'dates': _read_setting_json(dates_key, []),
                'pendingRequests': _read_setting_json(req_key, []),
            },
        })

    return JsonResponse({'error': 'Method not allowed'}, status=405)


def owner_selection_view(request):
    """GET/POST/PATCH /api/owner/selection — DB-backed Admission offers & seat allocation for owner schools."""
    u = require_roles(request, 'school_owner', 'admin')
    schools = School.objects.all() if u.role == 'admin' else School.objects.filter(owner=u)
    school_ids = list(schools.values_list('id', flat=True))
    cap_key = f'owner_seat_capacities:{u.id}'
    caps = _read_setting_json(cap_key, {'sanctionedSeats': 120})

    if request.method == 'GET':
        adms = Admission.objects.filter(school_id__in=school_ids).select_related('school').order_by('-created_at')[:200]
        rows = [
            {
                'id': a.id,
                'schoolId': a.school_id,
                'schoolName': a.school.name,
                'studentName': a.student_name,
                'parentName': a.guardian_name or '',
                'parentEmail': a.email or '',
                'grade': a.class_applying,
                'status': a.status,
                'offerStatus': a.offer_status or ('pending' if a.status in ('offered', 'accepted') else 'none'),
                'offerAcceptBy': a.offer_accept_by.isoformat() if a.offer_accept_by else None,
                'updatedAt': a.updated_at.isoformat() if a.updated_at else '',
            }
            for a in adms
        ]
        confirmed = sum(1 for r in rows if r['status'] in ('accepted', 'enrolled'))
        offered = sum(1 for r in rows if r['status'] == 'offered' or r['offerStatus'] in ('pending', 'accepted'))
        return JsonResponse({
            'success': True,
            'data': {
                'sanctionedSeats': int(caps.get('sanctionedSeats') or 120),
                'confirmedAdmissions': confirmed,
                'activeOffers': offered,
                'offers': rows,
            },
        })

    if request.method in ('POST', 'PATCH'):
        body = json_body(request)
        if 'sanctionedSeats' in body:
            caps['sanctionedSeats'] = max(1, int(body['sanctionedSeats'] or 120))
            _write_setting_json(cap_key, caps, 'Owner seat capacity config')
        adm_id = body.get('admissionId') or body.get('id')
        if adm_id:
            a = Admission.objects.filter(pk=adm_id, school_id__in=school_ids).first()
            if not a:
                raise ApiError(404, 'Admission record not found')
            if 'status' in body:
                a.status = str(body['status'])
            if 'offerStatus' in body:
                a.offer_status = str(body['offerStatus'])
            if 'note' in body:
                a.review_note = str(body['note'] or '')
            a.save()
            try:
                parent_u = User.objects.filter(pk=a.applicant_id).first() if a.applicant_id else None
                if parent_u:
                    Notification.objects.create(
                        user=parent_u,
                        type='admission',
                        title=f'Admission Update: {a.school.name}',
                        body=f'Your application status for {a.student_name} is now: {a.status}.',
                        link='/account/offers',
                    )
            except Exception:
                pass
        return JsonResponse({'success': True})

    return JsonResponse({'error': 'Method not allowed'}, status=405)
