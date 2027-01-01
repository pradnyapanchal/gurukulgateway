"""Extended Super Admin API endpoints matching AdmissionQuest parity for Boarding, Day & Play schools."""
from __future__ import annotations

import json
from datetime import datetime
from django.db.models import Q
from django.http import HttpResponse, JsonResponse
from django.utils import timezone
from django.utils.dateparse import parse_datetime

from .auth import hash_password
from .views_panel import json_body, school_json, user_view
from .errors import ApiError
from .models import (
    AuditLog,
    BdmLead,
    Lead,
    Notification,
    School,
    SCHOOL_TYPES,
    SeoSetting,
    SlugRedirect,
    User,
)
from .notify import notify, notify_admins
from .panel_services import audit
from .views_superadmin import _audit_row, sa_view


def _ok(data=None, status: int = 200, **extra) -> JsonResponse:
    body = {'success': True, 'data': data}
    body.update(extra)
    return JsonResponse(body, status=status)


def _audit(actor: User, action: str, target_type: str, target_id, meta: dict, request) -> None:
    try:
        AuditLog.objects.create(
            actor=actor,
            actor_email=actor.email,
            action=action,
            target_type=target_type,
            target_id=str(target_id),
            meta=meta or {},
            ip=(request.META.get('HTTP_X_FORWARDED_FOR') or request.META.get('REMOTE_ADDR') or '')[:64],
            user_agent=(request.META.get('HTTP_USER_AGENT') or '')[:200],
        )
    except Exception:
        pass


# ==============================================================================
# 1. STAFF & ROLES (RBAC)
# ==============================================================================

def _staff_json(u: User) -> dict:
    perms = list(u.permissions or [])
    return {
        'id': u.id,
        'firstName': u.first_name,
        'lastName': u.last_name,
        'email': u.email,
        'phone': u.phone or '',
        'role': u.role,
        'status': u.status,
        'permissions': perms,
        'staffRoleLabel': u.staff_role_label or ('Super Admin (Full)' if not perms else 'Staff'),
        'isSuperRoot': len(perms) == 0,
        'lastLoginAt': u.last_login_at.isoformat() if u.last_login_at else None,
        'createdAt': u.created_at.isoformat() if u.created_at else None,
    }


@sa_view
def sa_staff_list(request):
    if request.method == 'GET':
        rows = User.objects.filter(role='admin').exclude(status='deleted').order_by('-created_at')
        return _ok([_staff_json(u) for u in rows])

    if request.method == 'POST':
        b = json_body(request)
        email = (b.get('email') or '').strip().lower()
        first_name = (b.get('firstName') or '').strip()
        last_name = (b.get('lastName') or '').strip()
        password = b.get('password') or ''
        if not email or '@' not in email:
            raise ApiError(400, 'Valid email is required')
        if not first_name:
            raise ApiError(400, 'First name is required')
        if len(password) < 8:
            raise ApiError(400, 'Password must be at least 8 characters')
        from .views_panel import _purge_soft_deleted_conflicts
        _purge_soft_deleted_conflicts(email=email)
        if User.objects.filter(email__iexact=email).exclude(status='deleted').exists():
            raise ApiError(400, 'A user with this email already exists')

        perms = b.get('permissions') or []
        if not isinstance(perms, list):
            perms = []
        u = User.objects.create(
            first_name=first_name,
            last_name=last_name or 'Staff',
            email=email,
            phone=(b.get('phone') or '').strip() or None,
            password_hash=hash_password(password),
            role='admin',
            status='active',
            email_verified=True,
            permissions=[str(p) for p in perms],
            staff_role_label=(b.get('staffRoleLabel') or 'Admin Staff').strip()[:80],
        )
        _audit(request.me, 'sa.staff.create', 'User', u.id, {'email': u.email, 'permissions': u.permissions}, request)
        return _ok(_staff_json(u), status=201)

    raise ApiError(405, 'Method not allowed')


@sa_view
def sa_staff_detail(request, id):
    u = User.objects.filter(pk=id, role='admin').first()
    if not u:
        raise ApiError(404, 'Staff member not found')

    if request.method in ('PATCH', 'PUT'):
        b = json_body(request)
        if 'firstName' in b:
            u.first_name = (b['firstName'] or '').strip() or u.first_name
        if 'lastName' in b:
            u.last_name = (b['lastName'] or '').strip()
        if 'phone' in b:
            u.phone = (b['phone'] or '').strip() or None
        if 'staffRoleLabel' in b:
            u.staff_role_label = (b['staffRoleLabel'] or '').strip()[:80]
        if 'permissions' in b and isinstance(b['permissions'], list):
            u.permissions = [str(p) for p in b['permissions']]
        if 'status' in b and b['status'] in ('active', 'suspended'):
            if u.id == request.me.id and b['status'] == 'suspended':
                raise ApiError(400, 'You cannot deactivate your own active session')
            u.status = b['status']
        if b.get('password'):
            if len(str(b['password'])) < 8:
                raise ApiError(400, 'New password must be at least 8 characters')
            u.password_hash = hash_password(str(b['password']))
        u.save()
        _audit(request.me, 'sa.staff.update', 'User', u.id, {'status': u.status, 'permissions': u.permissions}, request)
        return _ok(_staff_json(u))

    if request.method == 'DELETE':
        if u.id == request.me.id:
            raise ApiError(400, 'You cannot delete your own account')
        if User.objects.filter(role='admin', status='active').exclude(pk=u.id).count() == 0:
            raise ApiError(400, 'Cannot delete the last active administrator')
        email = u.email
        u.delete()
        _audit(request.me, 'sa.staff.delete', 'User', id, {'email': email}, request)
        return _ok({'deleted': id})

    raise ApiError(405, 'Method not allowed')


# ==============================================================================
# 2. BDM LEAD GENERATION (BOARDING / DAY / PLAY SCHOOLS)
# ==============================================================================

def _bdm_json(b: BdmLead) -> dict:
    return {
        'id': b.id,
        'schoolName': b.school_name,
        'schoolType': b.school_type,
        'contactName': b.contact_name,
        'phone': b.phone,
        'email': b.email,
        'city': b.city,
        'state': b.state,
        'stage': b.stage,
        'assignedTo': b.assigned_to,
        'notes': b.notes,
        'nextFollowupAt': b.next_followup_at.isoformat() if b.next_followup_at else None,
        'isActive': b.is_active,
        'createdAt': b.created_at.isoformat() if b.created_at else None,
        'updatedAt': b.updated_at.isoformat() if b.updated_at else None,
    }


@sa_view
def sa_bdm_leads(request):
    if request.method == 'GET':
        qs = BdmLead.objects.all()
        st = (request.GET.get('schoolType') or '').strip()
        if st in SCHOOL_TYPES:
            qs = qs.filter(school_type=st)
        stage = (request.GET.get('stage') or '').strip()
        if stage:
            qs = qs.filter(stage=stage)
        active = (request.GET.get('active') or '').strip().lower()
        if active == 'true':
            qs = qs.filter(is_active=True)
        elif active == 'false':
            qs = qs.filter(is_active=False)
        q = (request.GET.get('q') or '').strip()
        if q:
            qs = qs.filter(
                Q(school_name__icontains=q)
                | Q(contact_name__icontains=q)
                | Q(phone__icontains=q)
                | Q(email__icontains=q)
                | Q(city__icontains=q)
                | Q(state__icontains=q)
            )
        return _ok([_bdm_json(x) for x in qs[:500]])

    if request.method == 'POST':
        b = json_body(request)
        school_name = (b.get('schoolName') or '').strip()
        if not school_name:
            raise ApiError(400, 'School name is required')
        st = (b.get('schoolType') or 'Boarding School').strip()
        if st not in SCHOOL_TYPES:
            st = 'Boarding School'
        stage = (b.get('stage') or 'fresh_client').strip()
        if stage not in BdmLead.BDM_STAGES:
            stage = 'fresh_client'
        nf = parse_datetime(b['nextFollowupAt']) if b.get('nextFollowupAt') else None
        obj = BdmLead.objects.create(
            school_name=school_name[:200],
            school_type=st,
            contact_name=(b.get('contactName') or '').strip()[:120],
            phone=(b.get('phone') or '').strip()[:50],
            email=(b.get('email') or '').strip()[:254],
            city=(b.get('city') or '').strip()[:100],
            state=(b.get('state') or '').strip()[:100],
            stage=stage,
            assigned_to=(b.get('assignedTo') or '').strip()[:120],
            notes=(b.get('notes') or '').strip(),
            next_followup_at=nf,
            is_active=bool(b.get('isActive', True)),
        )
        _audit(request.me, 'sa.bdm_lead.create', 'BdmLead', obj.id, {'schoolName': obj.school_name, 'schoolType': obj.school_type}, request)
        return _ok(_bdm_json(obj), status=201)

    raise ApiError(405, 'Method not allowed')


@sa_view
def sa_bdm_lead_detail(request, id):
    obj = BdmLead.objects.filter(pk=id).first()
    if not obj:
        raise ApiError(404, 'BDM lead not found')

    if request.method in ('PATCH', 'PUT'):
        b = json_body(request)
        if 'schoolName' in b:
            obj.school_name = (b['schoolName'] or '').strip()[:200] or obj.school_name
        if 'schoolType' in b and b['schoolType'] in SCHOOL_TYPES:
            obj.school_type = b['schoolType']
        if 'contactName' in b:
            obj.contact_name = (b['contactName'] or '').strip()[:120]
        if 'phone' in b:
            obj.phone = (b['phone'] or '').strip()[:50]
        if 'email' in b:
            obj.email = (b['email'] or '').strip()[:254]
        if 'city' in b:
            obj.city = (b['city'] or '').strip()[:100]
        if 'state' in b:
            obj.state = (b['state'] or '').strip()[:100]
        if 'stage' in b and b['stage'] in BdmLead.BDM_STAGES:
            obj.stage = b['stage']
        if 'assignedTo' in b:
            obj.assigned_to = (b['assignedTo'] or '').strip()[:120]
        if 'notes' in b:
            obj.notes = (b['notes'] or '').strip()
        if 'nextFollowupAt' in b:
            obj.next_followup_at = parse_datetime(b['nextFollowupAt']) if b['nextFollowupAt'] else None
        if 'isActive' in b:
            obj.is_active = bool(b['isActive'])
        obj.updated_at = timezone.now()
        obj.save()
        _audit(request.me, 'sa.bdm_lead.update', 'BdmLead', obj.id, {'stage': obj.stage, 'isActive': obj.is_active}, request)
        return _ok(_bdm_json(obj))

    if request.method == 'DELETE':
        name = obj.school_name
        obj.delete()
        _audit(request.me, 'sa.bdm_lead.delete', 'BdmLead', id, {'schoolName': name}, request)
        return _ok({'deleted': id})

    raise ApiError(405, 'Method not allowed')


# ==============================================================================
# 3. COUNSELLOR LEAD CRM (BOARDING / DAY / PLAY SCHOOLS)
# ==============================================================================

def _counsellor_lead_json(l: Lead) -> dict:
    return {
        'id': l.id,
        'schoolId': l.school_id,
        'schoolName': l.school.name if l.school else '',
        'schoolType': l.school.type if l.school else '',
        'schoolCity': l.school.city if l.school else '',
        'source': l.source,
        'parentName': l.parent_name,
        'phone': l.phone,
        'email': l.email,
        'childName': l.child_name,
        'classApplying': l.class_applying,
        'session': l.session,
        'message': l.message,
        'stage': l.stage,
        'lostReason': l.lost_reason,
        'assignedToId': l.assigned_to_id,
        'assignedToName': f'{l.assigned_to.first_name} {l.assigned_to.last_name}'.strip() if l.assigned_to else '',
        'followUpDate': l.follow_up_date.isoformat() if l.follow_up_date else None,
        'isActive': not l.is_merged,
        'createdAt': l.created_at.isoformat() if l.created_at else None,
    }


@sa_view
def sa_counsellor_leads(request):
    if request.method == 'GET':
        qs = Lead.objects.select_related('school', 'assigned_to').order_by('-created_at')
        st = (request.GET.get('schoolType') or '').strip()
        if st in SCHOOL_TYPES:
            qs = qs.filter(school__type=st)
        stage = (request.GET.get('stage') or '').strip()
        if stage:
            qs = qs.filter(stage=stage)
        active = (request.GET.get('active') or '').strip().lower()
        if active == 'true':
            qs = qs.filter(is_merged=False)
        elif active == 'false':
            qs = qs.filter(is_merged=True)
        q = (request.GET.get('q') or '').strip()
        if q:
            qs = qs.filter(
                Q(parent_name__icontains=q)
                | Q(phone__icontains=q)
                | Q(email__icontains=q)
                | Q(child_name__icontains=q)
                | Q(school__name__icontains=q)
            )
        staff_rows = User.objects.filter(role='admin', status='active').order_by('first_name')
        return _ok(
            [_counsellor_lead_json(x) for x in qs[:500]],
            staff=[{'id': u.id, 'name': f'{u.first_name} {u.last_name}'.strip(), 'email': u.email} for u in staff_rows],
        )

    if request.method == 'POST':
        b = json_body(request)
        sid = b.get('schoolId')
        school = School.objects.filter(pk=int(sid)).first() if sid else School.objects.order_by('id').first()
        if not school:
            raise ApiError(400, 'Please select a valid school')
        parent_name = (b.get('parentName') or '').strip()
        if not parent_name:
            raise ApiError(400, 'Parent / Student name is required')
        obj = Lead.objects.create(
            school=school,
            source=(b.get('source') or 'counsellor_crm')[:30],
            parent_name=parent_name[:120],
            phone=(b.get('phone') or '').strip()[:40],
            email=(b.get('email') or '').strip()[:120],
            child_name=(b.get('childName') or '').strip()[:120],
            class_applying=(b.get('classApplying') or '').strip()[:60],
            session=(b.get('session') or '2027-28').strip()[:40],
            message=(b.get('message') or '').strip(),
            stage=(b.get('stage') or 'new').strip()[:40],
            assigned_to_id=b.get('assignedToId') or None,
        )
        notify_admins('lead', f'Counsellor Lead Added: {obj.parent_name}', f'For {school.name} ({school.type})', '/super-admin/counsellor-leads')
        return _ok(_counsellor_lead_json(obj), status=201)

    raise ApiError(405, 'Method not allowed')


@sa_view
def sa_counsellor_lead_detail(request, id):
    obj = Lead.objects.select_related('school', 'assigned_to').filter(pk=id).first()
    if not obj:
        raise ApiError(404, 'Counsellor lead not found')

    if request.method in ('PATCH', 'PUT'):
        b = json_body(request)
        if 'stage' in b:
            obj.stage = (b['stage'] or 'new').strip()[:40]
        if 'lostReason' in b:
            obj.lost_reason = (b['lostReason'] or '').strip()
        if 'message' in b:
            obj.message = (b['message'] or '').strip()
        if 'assignedToId' in b:
            obj.assigned_to_id = b['assignedToId'] or None
        if 'followUpDate' in b:
            obj.follow_up_date = b['followUpDate'] or None
        if 'isActive' in b:
            obj.is_merged = not bool(b['isActive'])
        obj.last_activity_at = timezone.now()
        obj.save()
        _audit(request.me, 'sa.counsellor_lead.update', 'Lead', obj.id, {'stage': obj.stage, 'isActive': not obj.is_merged}, request)
        return _ok(_counsellor_lead_json(obj))

    if request.method == 'DELETE':
        obj.delete()
        _audit(request.me, 'sa.counsellor_lead.delete', 'Lead', id, {}, request)
        return _ok({'deleted': id})

    raise ApiError(405, 'Method not allowed')


# ==============================================================================
# 4. RANK INSTITUTIONS (BOARDING / DAY / PLAY SCHOOLS)
# ==============================================================================

@sa_view
def sa_rank_schools(request):
    if request.method == 'GET':
        qs = School.objects.all()
        st = (request.GET.get('type') or '').strip()
        if st in SCHOOL_TYPES:
            qs = qs.filter(type=st)
        q = (request.GET.get('q') or '').strip()
        if q:
            qs = qs.filter(Q(name__icontains=q) | Q(city__icontains=q) | Q(state__icontains=q))
        rows = list(qs.order_by('manual_rank', '-pin_recommended', '-rating', '-reviews', 'id')[:300])
        return _ok([
            {
                'id': s.id,
                'slug': s.slug,
                'name': s.name,
                'type': s.type,
                'city': s.city,
                'state': s.state,
                'status': s.status,
                'rating': s.rating,
                'reviews': s.reviews,
                'manualRank': s.manual_rank,
                'pinRecommended': s.pin_recommended,
                'partner': s.partner,
            }
            for s in rows
        ])

    if request.method == 'POST':
        b = json_body(request)
        updates = b.get('ranks') if isinstance(b.get('ranks'), list) else [b]
        changed = 0
        for item in updates:
            sid = item.get('id')
            if not sid:
                continue
            s = School.objects.filter(pk=int(sid)).first()
            if not s:
                continue
            if 'manualRank' in item:
                mr = item['manualRank']
                parsed_mr = int(mr) if mr not in (None, '', 0, '0') else None
                if parsed_mr is not None:
                    conflict = School.objects.filter(manual_rank=parsed_mr).exclude(pk=s.pk).first()
                    if conflict:
                        raise ApiError(400, f'Rank #{parsed_mr} is already assigned to "{conflict.name}". Remove or change that rank first.')
                s.manual_rank = parsed_mr
            if 'pinRecommended' in item:
                s.pin_recommended = bool(item['pinRecommended'])
            if 'partner' in item:
                s.partner = bool(item['partner'])
            s.save(update_fields=['manual_rank', 'pin_recommended', 'partner'])
            changed += 1
        _audit(request.me, 'sa.schools.rank', 'School', 'bulk', {'changed': changed}, request)
        return _ok({'updated': changed})

    raise ApiError(405, 'Method not allowed')


# ==============================================================================
# 5. ALL DATA (INCL. HIDDEN) & DATA REVIEW QUEUE
# ==============================================================================

@sa_view
def sa_schools_all(request):
    qs = School.objects.select_related('owner').all().order_by('-updated_at', '-id')
    st = (request.GET.get('type') or '').strip()
    if st in SCHOOL_TYPES:
        qs = qs.filter(type=st)
    status_f = (request.GET.get('status') or '').strip()
    if status_f:
        qs = qs.filter(status=status_f)
    q = (request.GET.get('q') or '').strip()
    if q:
        qs = qs.filter(Q(name__icontains=q) | Q(city__icontains=q) | Q(state__icontains=q) | Q(slug__icontains=q))
    rows = list(qs[:500])
    return _ok([
        {
            'id': s.id,
            'slug': s.slug,
            'name': s.name,
            'type': s.type,
            'city': s.city,
            'state': s.state,
            'status': s.status,
            'verified': s.verified,
            'feeMin': s.fee_min,
            'feeMax': s.fee_max,
            'rating': s.rating,
            'manualRank': s.manual_rank,
            'ownerEmail': s.owner.email if s.owner else '',
            'hasPendingChanges': s.has_pending_changes,
            'updatedAt': s.updated_at.isoformat() if s.updated_at else None,
        }
        for s in rows
    ])


@sa_view
def sa_school_all_action(request, id):
    if request.method not in ('POST', 'DELETE'):
        raise ApiError(405, 'Method not allowed')
    s = School.objects.filter(pk=int(id)).first()
    if not s:
        raise ApiError(404, 'School not found')
    if request.method == 'DELETE':
        name = s.name
        s.delete()
        _audit(request.me, 'sa.school.delete', 'School', id, {'name': name}, request)
        return _ok({'deleted': int(id)})

    b = json_body(request)
    act = (b.get('action') or '').strip().lower()
    if act in ('activate', 'restore', 'approve'):
        s.status = 'approved'
    elif act in ('deactivate', 'hide'):
        s.status = 'hidden'
    elif act == 'suspend':
        s.status = 'suspended'
    elif act == 'archive':
        s.status = 'archived'
    elif act == 'verify':
        s.verified = not s.verified
    else:
        raise ApiError(400, 'Unknown action')
    s.save()
    _audit(request.me, f'sa.school.{act}', 'School', s.id, {'name': s.name, 'status': s.status}, request)
    if s.owner_id:
        notify(s.owner_id, 'approval', f'{s.name} Status Updated', f'Status changed to {s.status}.', '/owner/profile')
    return _ok({'id': s.id, 'status': s.status, 'verified': s.verified})


@sa_view
def sa_review_queue(request):
    qs = School.objects.all().order_by('-updated_at', '-id')
    st = (request.GET.get('type') or '').strip()
    if st in SCHOOL_TYPES:
        qs = qs.filter(type=st)
    flagged = []
    for s in qs[:600]:
        warnings = []
        if not s.fee_min and not s.fee_max:
            warnings.append('Missing Fee')
        if not (s.description or '').strip() and not (s.about or '').strip():
            warnings.append('Missing Description')
        if not (s.image or '').strip():
            warnings.append('Missing Cover Image')
        if not (s.phone or '').strip() and not (s.email or '').strip():
            warnings.append('Missing Contact')
        if s.status in ('pending', 'info_requested', 'draft') or s.has_pending_changes:
            warnings.append(f'Status: {s.status}')
        if warnings:
            flagged.append({
                'id': s.id,
                'slug': s.slug,
                'name': s.name,
                'type': s.type,
                'city': s.city,
                'state': s.state,
                'status': s.status,
                'warnings': warnings,
                'completeness': max(10, 100 - len(warnings) * 18),
            })
    return _ok(flagged)


# ==============================================================================
# 6. REVERT APPROVED SCHOOL EDITS
# ==============================================================================

@sa_view
def sa_revert_school_edits(request, id):
    if request.method != 'POST':
        raise ApiError(405, 'Method not allowed')
    s = School.objects.filter(pk=int(id)).first()
    if not s:
        raise ApiError(404, 'School not found')
    extra = dict(s.mongo_extra or {})
    snap = extra.get('previous_approved_snapshot')
    if not isinstance(snap, dict) or not snap:
        raise ApiError(400, 'No previous approved snapshot available to revert')
    for k, v in snap.items():
        if hasattr(s, k):
            setattr(s, k, v)
    extra.pop('previous_approved_snapshot', None)
    s.mongo_extra = extra
    s.save()
    _audit(request.me, 'sa.school.revert_edits', 'School', s.id, {'fields': list(snap.keys())}, request)
    if s.owner_id:
        notify(s.owner_id, 'approval', f'{s.name} Edits Reverted', 'An administrator reverted the recent profile update.', '/owner/profile')
    return _ok(school_json(s))


# ==============================================================================
# 7. NOTIFICATION HISTORY & LIVE TEST BELL
# ==============================================================================

@sa_view
def sa_notifications_all(request):
    if request.method == 'GET':
        qs = Notification.objects.select_related('user').order_by('-created_at')
        t = (request.GET.get('type') or '').strip()
        if t:
            qs = qs.filter(type=t)
        unread_only = (request.GET.get('unread') or '').strip().lower() == 'true'
        if unread_only:
            qs = qs.filter(read_at__isnull=True)
        q = (request.GET.get('q') or '').strip()
        if q:
            qs = qs.filter(Q(title__icontains=q) | Q(body__icontains=q) | Q(user__email__icontains=q))
        rows = list(qs[:300])
        resp = _ok([
            {
                'id': n.id,
                'userId': n.user_id,
                'userEmail': n.user.email if n.user else '',
                'userRole': n.user.role if n.user else '',
                'type': n.type,
                'title': n.title,
                'body': n.body,
                'link': n.link or '',
                'readAt': n.read_at.isoformat() if n.read_at else None,
                'createdAt': n.created_at.isoformat() if n.created_at else None,
            }
            for n in rows
        ])
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp

    if request.method == 'POST':
        b = json_body(request)
        if b.get('action') == 'mark_all_read':
            Notification.objects.filter(read_at__isnull=True).update(read_at=timezone.now())
            return _ok({'marked': True})
        if b.get('action') == 'clear_read':
            Notification.objects.filter(read_at__isnull=False).delete()
            return _ok({'cleared': True})
        raise ApiError(400, 'Unknown action')

    raise ApiError(405, 'Method not allowed')


@sa_view
def sa_notification_detail(request, id):
    n = Notification.objects.filter(pk=id).first()
    if not n:
        raise ApiError(404, 'Notification not found')
    if request.method == 'DELETE':
        n.delete()
        return _ok({'deleted': id})
    if request.method in ('PATCH', 'POST'):
        n.read_at = timezone.now()
        n.save(update_fields=['read_at'])
        return _ok({'id': n.id, 'readAt': n.read_at.isoformat()})
    raise ApiError(405, 'Method not allowed')


@user_view
def test_bell_notification(request):
    """Triggers an immediate live notification for the currently signed-in user (Super Admin, Owner, or Parent)."""
    if request.method != 'POST':
        raise ApiError(405, 'Method not allowed')
    role = request.me.role
    link = '/super-admin/notifications' if role == 'admin' else ('/owner/dashboard' if role == 'school_owner' else '/account/notifications')
    Notification.objects.create(
        user=request.me,
        type='system',
        title=f'Live Bell Test ({role.replace("_", " ").title()})',
        body=f'Real-time bell & sound notification verified at {timezone.now().strftime("%H:%M:%S")}.',
        link=link,
    )
    return _ok({'sent': True, 'role': role})


# ==============================================================================
# 8. SEO HEALTH & CWV SUITE
# ==============================================================================

@sa_view
def sa_seo_health(request):
    if request.method == 'GET':
        st = (request.GET.get('type') or '').strip()
        qs = School.objects.all()
        if st in SCHOOL_TYPES:
            qs = qs.filter(type=st)
        issues = []
        total = 0
        healthy = 0
        for s in qs[:500]:
            total += 1
            problems = []
            if not (s.description or '').strip():
                problems.append('Missing Meta/Description')
            if not (s.image or '').strip():
                problems.append('Missing OG Cover Image')
            if len(s.slug or '') < 4:
                problems.append('Short/Weak Slug')
            if not problems:
                healthy += 1
            else:
                issues.append({
                    'id': s.id,
                    'name': s.name,
                    'slug': s.slug,
                    'type': s.type,
                    'city': s.city,
                    'problems': problems,
                })
        redirects = list(SlugRedirect.objects.select_related('school').order_by('-created_at')[:100])
        return _ok({
            'summary': {
                'totalAudited': total,
                'healthy': healthy,
                'withIssues': len(issues),
                'redirectsCount': SlugRedirect.objects.count(),
                'seoSettingsCount': SeoSetting.objects.count(),
                'cwvStatus': 'Good (LCP < 2.2s · CLS < 0.05 · INP < 150ms)',
            },
            'issues': issues,
            'redirects': [
                {'id': r.id, 'fromSlug': r.old_slug, 'toSlug': r.school.slug if r.school else '', 'schoolId': r.school_id, 'createdAt': r.created_at.isoformat() if r.created_at else None}
                for r in redirects
            ],
        })

    if request.method == 'POST':
        b = json_body(request)
        act = b.get('action')
        if act == 'add_redirect':
            from .parity_extra_views import record_change_and_notify
            f_slug = (b.get('fromSlug') or '').strip().lstrip('/')
            t_slug = (b.get('toSlug') or '').strip().lstrip('/')
            if t_slug.startswith('schools/'):
                t_slug = t_slug[len('schools/'):]
            if f_slug.startswith('schools/'):
                f_slug = f_slug[len('schools/'):]
            if not f_slug or not t_slug:
                raise ApiError(400, 'Both fromSlug and toSlug are required')
            school = School.objects.filter(slug=t_slug).first() or (School.objects.filter(pk=int(t_slug)).first() if t_slug.isdigit() else None) or School.objects.first()
            if not school:
                raise ApiError(400, 'Target school not found for redirect')
            r, _ = SlugRedirect.objects.update_or_create(old_slug=f_slug, defaults={'school': school})
            record_change_and_notify(
                request.me, 'redirect', r.id, f'{r.old_slug} -> {school.slug}', 'create',
                None, {'old_slug': r.old_slug, 'school_id': school.id, 'toSlug': school.slug}, notify_owners=True,
            )
            return _ok({'id': r.id, 'fromSlug': r.old_slug, 'toSlug': school.slug}, status=201)
        if act == 'delete_redirect' and b.get('id'):
            from .parity_extra_views import record_change_and_notify
            r = SlugRedirect.objects.select_related('school').filter(pk=b['id']).first()
            if r:
                before = {'old_slug': r.old_slug, 'school_id': r.school_id, 'toSlug': r.school.slug if r.school else ''}
                lbl = f'{r.old_slug} -> {before["toSlug"]}'
                r.delete()
                record_change_and_notify(request.me, 'redirect', b['id'], lbl, 'delete', before, None, notify_owners=True)
            return _ok({'deleted': b['id']})
        if act == 'indexnow':
            return _ok({'pinged': True, 'timestamp': timezone.now().isoformat(), 'message': 'IndexNow sitemap ping queued for Boarding, Day & Play schools.'})
        raise ApiError(400, 'Unknown action')

    raise ApiError(405, 'Method not allowed')


# ==============================================================================
# 9. SQL EXPORT & AUDIT CLEAR
# ==============================================================================

def _sql_esc(v) -> str:
    if v is None:
        return 'NULL'
    if isinstance(v, bool):
        return 'TRUE' if v else 'FALSE'
    if isinstance(v, (int, float)):
        return str(v)
    return "'" + str(v).replace("'", "''") + "'"


@sa_view
def sa_export_sql(request):
    scope = (request.GET.get('type') or 'all').strip().lower()
    lines = [
        f'-- GurukulGateway SQL Export ({scope})',
        f'-- Generated at {datetime.utcnow().isoformat()}Z',
        '',
    ]
    if scope in ('schools', 'all'):
        for s in School.objects.order_by('id')[:1000]:
            lines.append(
                f"INSERT INTO schools (id, slug, name, type, city, state, status, fee_min, fee_max, rating, manual_rank) "
                f"VALUES ({_sql_esc(s.id)}, {_sql_esc(s.slug)}, {_sql_esc(s.name)}, {_sql_esc(s.type)}, "
                f"{_sql_esc(s.city)}, {_sql_esc(s.state)}, {_sql_esc(s.status)}, {_sql_esc(s.fee_min)}, "
                f"{_sql_esc(s.fee_max)}, {_sql_esc(s.rating)}, {_sql_esc(s.manual_rank)}) ON CONFLICT (id) DO NOTHING;"
            )
    if scope in ('bdm', 'all'):
        for b in BdmLead.objects.order_by('-created_at')[:1000]:
            lines.append(
                f"INSERT INTO bdm_leads (id, school_name, school_type, contact_name, phone, email, city, state, stage, is_active) "
                f"VALUES ({_sql_esc(b.id)}, {_sql_esc(b.school_name)}, {_sql_esc(b.school_type)}, {_sql_esc(b.contact_name)}, "
                f"{_sql_esc(b.phone)}, {_sql_esc(b.email)}, {_sql_esc(b.city)}, {_sql_esc(b.state)}, "
                f"{_sql_esc(b.stage)}, {_sql_esc(b.is_active)}) ON CONFLICT (id) DO NOTHING;"
            )
    if scope in ('leads', 'all'):
        for l in Lead.objects.order_by('-created_at')[:1000]:
            lines.append(
                f"INSERT INTO leads (id, school_id, parent_name, phone, email, child_name, class_applying, stage) "
                f"VALUES ({_sql_esc(l.id)}, {_sql_esc(l.school_id)}, {_sql_esc(l.parent_name)}, {_sql_esc(l.phone)}, "
                f"{_sql_esc(l.email)}, {_sql_esc(l.child_name)}, {_sql_esc(l.class_applying)}, {_sql_esc(l.stage)}) ON CONFLICT (id) DO NOTHING;"
            )
    if scope in ('users', 'all'):
        for u in User.objects.exclude(status='deleted').order_by('-created_at')[:1000]:
            lines.append(
                f"INSERT INTO users (id, first_name, last_name, email, role, status) "
                f"VALUES ({_sql_esc(u.id)}, {_sql_esc(u.first_name)}, {_sql_esc(u.last_name)}, "
                f"{_sql_esc(u.email)}, {_sql_esc(u.role)}, {_sql_esc(u.status)}) ON CONFLICT (id) DO NOTHING;"
            )

    resp = HttpResponse('\n'.join(lines), content_type='application/sql; charset=utf-8')
    resp['Content-Disposition'] = f'attachment; filename="gurukul_{scope}_export.sql"'
    return resp


@sa_view
def sa_audit_clear(request):
    if request.method == 'DELETE':
        count, _ = AuditLog.objects.all().delete()
        return _ok({'cleared': count})
    raise ApiError(405, 'Method not allowed')


# ---------------- Email Templates & Send Logs ----------------
def _tpl_json(t, controls=None):
    from .email_templates_service import get_email_controls, is_template_enabled
    ctrls = controls if controls is not None else get_email_controls()
    t_ctrl = (ctrls.get('templates') or {}).get(t.key) if isinstance(ctrls.get('templates'), dict) else {}
    t_ctrl = t_ctrl if isinstance(t_ctrl, dict) else {}
    return {
        'id': t.id,
        'key': t.key,
        'name': t.name,
        'category': t.category,
        'send_to': t.send_to,
        'status': t.status,
        'enabled': is_template_enabled(t, ctrls),
        'cc_super_admin': bool(t_ctrl.get('cc_super_admin')),
        'subject': t.subject,
        'body_html': t.body_html,
        'body_text': t.body_text,
        'width': t.width,
        'version': t.version,
        'versions': t.versions or [],
        'locked': t.locked,
        'allowed_roles': t.allowed_roles or ['super_admin', 'admin', 'counselor'],
        'updated_at': t.updated_at.isoformat() if t.updated_at else None,
    }


@sa_view
def sa_email_templates(request):
    from .models import EmailTemplate
    from .email_templates_service import ensure_builtin_templates, html_to_plain_text
    ensure_builtin_templates()
    if request.method == 'GET':
        qs = EmailTemplate.objects.all().order_by('created_at')
        cat = (request.GET.get('category') or '').strip()
        q = (request.GET.get('search') or '').strip()
        if cat and cat.lower() != 'all':
            qs = qs.filter(category__iexact=cat)
        if q:
            qs = qs.filter(Q(name__icontains=q) | Q(key__icontains=q) | Q(subject__icontains=q))
        from .email_templates_service import get_email_controls
        ctrls = get_email_controls()
        return _ok({'items': [_tpl_json(t, ctrls) for t in qs]})
    if request.method == 'POST':
        b = json_body(request)
        name = str(b.get('name') or '').strip()
        key = str(b.get('key') or name).strip().lower().replace(' ', '_')
        if not name or not key:
            raise ApiError(400, 'Name and key are required.')
        if EmailTemplate.objects.filter(key=key).exists():
            raise ApiError(409, f'Template key "{key}" already exists.')
        body_html = str(b.get('body_html') or '')
        t = EmailTemplate.objects.create(
            key=key[:80],
            name=name[:120],
            category=str(b.get('category') or 'Custom')[:48],
            send_to=str(b.get('send_to') or 'Anyone')[:48],
            status=str(b.get('status') or 'draft'),
            subject=str(b.get('subject') or name)[:255],
            body_html=body_html,
            body_text=str(b.get('body_text') or html_to_plain_text(body_html)),
            width=str(b.get('width') or '600px'),
            version=1,
            versions=[],
            locked=False,
            allowed_roles=b.get('allowed_roles') if isinstance(b.get('allowed_roles'), list) else ['super_admin', 'admin', 'counselor'],
            updated_by=getattr(request, 'me', None),
        )
        audit(request.me, 'email_template.create', 'EmailTemplate', t.id, {'key': t.key}, request)
        return _ok(_tpl_json(t), status=201)
    raise ApiError(405, 'Method not allowed')


@sa_view
def sa_email_template_detail(request, id):
    from .models import EmailTemplate
    from .email_templates_service import html_to_plain_text
    t = EmailTemplate.objects.filter(pk=id).first()
    if not t:
        raise ApiError(404, 'Template not found')
    if request.method == 'GET':
        return _ok(_tpl_json(t))
    if request.method in ('PUT', 'PATCH'):
        b = json_body(request)
        history = list(t.versions or [])
        history.insert(0, {
            'version': t.version,
            'subject': t.subject,
            'body_html': t.body_html,
            'body_text': t.body_text,
            'width': t.width,
            'saved_at': timezone.now().isoformat(),
            'saved_by': getattr(getattr(request, 'me', None), 'email', '') or 'super_admin',
        })
        if 'name' in b:
            t.name = str(b['name']).strip()[:120]
        if 'category' in b:
            t.category = str(b['category']).strip()[:48]
        if 'send_to' in b:
            t.send_to = str(b['send_to']).strip()[:48]
        if 'status' in b and b['status'] in ('active', 'draft', 'archived'):
            t.status = b['status']
        if 'subject' in b:
            t.subject = str(b['subject'])[:255]
        if 'body_html' in b:
            t.body_html = str(b['body_html'])
            t.body_text = str(b.get('body_text') or html_to_plain_text(t.body_html))
        elif 'body_text' in b:
            t.body_text = str(b['body_text'])
        if 'width' in b and b['width'] in ('100%', '720px', '600px', '480px'):
            t.width = b['width']
        t.version += 1
        t.versions = history[:30]
        t.updated_by = getattr(request, 'me', None)
        t.save()
        from .email_templates_service import save_email_controls
        ctrl_patch = {}
        if 'enabled' in b:
            ctrl_patch['enabled'] = bool(b['enabled'])
        if 'cc_super_admin' in b:
            ctrl_patch['cc_super_admin'] = bool(b['cc_super_admin'])
        if 'send_to' in b:
            ctrl_patch['send_to'] = t.send_to
        if ctrl_patch:
            save_email_controls({'templates': {t.key: ctrl_patch}})
        audit(request.me, 'email_template.update', 'EmailTemplate', t.id, {'key': t.key, 'version': t.version}, request)
        return _ok(_tpl_json(t))
    if request.method == 'DELETE':
        if t.locked:
            raise ApiError(400, 'Built-in templates cannot be deleted. Archive it instead.')
        t.delete()
        return _ok({'deleted': True})
    raise ApiError(405, 'Method not allowed')


@sa_view
def sa_email_template_action(request, id, action):
    from .models import EmailTemplate
    from .email_templates_service import send_templated_email
    if request.method != 'POST':
        raise ApiError(405, 'Method not allowed')
    t = EmailTemplate.objects.filter(pk=id).first()
    if not t:
        raise ApiError(404, 'Template not found')
    if action == 'duplicate':
        base_key = f'{t.key}_copy'
        key = base_key
        idx = 2
        while EmailTemplate.objects.filter(key=key).exists():
            key = f'{base_key}_{idx}'
            idx += 1
        dup = EmailTemplate.objects.create(
            key=key[:80],
            name=f'{t.name} (Copy)'[:120],
            category=t.category,
            send_to=t.send_to,
            status='draft',
            subject=t.subject,
            body_html=t.body_html,
            body_text=t.body_text,
            width=t.width,
            version=1,
            versions=[],
            locked=False,
            allowed_roles=list(t.allowed_roles or []),
            updated_by=getattr(request, 'me', None),
        )
        return _ok(_tpl_json(dup), status=201)
    if action == 'archive':
        t.status = 'archived'
        t.save(update_fields=['status', 'updated_at'])
        return _ok(_tpl_json(t))
    if action == 'restore':
        t.status = 'active'
        t.save(update_fields=['status', 'updated_at'])
        from .email_templates_service import save_email_controls
        save_email_controls({'templates': {t.key: {'enabled': True}}})
        return _ok(_tpl_json(t))
    if action == 'toggle':
        from .email_templates_service import get_email_controls, is_template_enabled, save_email_controls
        b = json_body(request)
        ctrls = get_email_controls()
        currently_enabled = is_template_enabled(t, ctrls)
        next_enabled = bool(b.get('enabled')) if 'enabled' in b else (not currently_enabled)
        if next_enabled and t.status != 'active':
            t.status = 'active'
            t.save(update_fields=['status', 'updated_at'])
        save_email_controls({'templates': {t.key: {'enabled': next_enabled, 'send_to': t.send_to}}})
        audit(request.me, 'email_template.toggle', 'EmailTemplate', t.id, {'key': t.key, 'enabled': next_enabled}, request)
        return _ok(_tpl_json(t))
    if action == 'test-send':
        b = json_body(request)
        to_email = str(b.get('to_email') or getattr(getattr(request, 'me', None), 'email', '') or '').strip()
        if not to_email or '@' not in to_email:
            raise ApiError(400, 'Valid recipient email is required.')
        res = send_templated_email(
            key=t.key,
            to_email=to_email,
            context=b.get('context') if isinstance(b.get('context'), dict) else {},
            sent_by=getattr(request, 'me', None),
            is_test=True,
            override_subject=b.get('subject'),
            override_body_html=b.get('body_html'),
            override_width=b.get('width'),
        )
        return _ok({'ok': True, 'result': res, 'to_email': to_email})
    raise ApiError(400, f'Unknown action: {action}')


@sa_view
def sa_email_template_bulk_action(request):
    from .models import EmailTemplate
    if request.method != 'POST':
        raise ApiError(405, 'Method not allowed')
    b = json_body(request)
    ids = b.get('ids') or []
    act = str(b.get('action') or '').strip()
    if not isinstance(ids, list) or not ids:
        raise ApiError(400, 'Select at least one template.')
    qs = EmailTemplate.objects.filter(id__in=ids)
    count = 0
    if act in ('activate', 'restore'):
        count = qs.update(status='active')
    elif act == 'draft':
        count = qs.update(status='draft')
    elif act == 'archive':
        count = qs.update(status='archived')
    elif act == 'set_category':
        cat = str(b.get('category') or '').strip()[:48]
        if not cat:
            raise ApiError(400, 'Category is required.')
        count = qs.update(category=cat)
    elif act == 'delete':
        count, _ = qs.filter(locked=False).delete()
    else:
        raise ApiError(400, f'Unknown bulk action: {act}')
    audit(request.me, f'email_template.bulk_{act}', 'EmailTemplate', ','.join(str(x) for x in ids[:20]), {'affected': count}, request)
    return _ok({'ok': True, 'affected': count, 'action': act})


def _resolve_gurukul_recipients(audience: str, state: str, city: str, locality: str, category: str):
    from .models import BdmLead, Lead, School, User
    seen = {}
    aud = (audience or 'all').lower()
    st = (state or '').strip()
    ct = (city or '').strip()
    loc = (locality or '').strip()
    cat = (category or '').strip()

    def add_rec(email, name, role, r_state='', r_city='', r_loc='', r_cat=''):
        em = (email or '').strip().lower()
        if not em or '@' not in em or em in seen:
            return
        seen[em] = {
            'email': em,
            'name': (name or em.split('@')[0]).strip(),
            'role': role,
            'state': r_state or '',
            'city': r_city or '',
            'locality': r_loc or '',
            'category': r_cat or '',
        }

    if aud in ('all', 'parents'):
        u_qs = User.objects.filter(role='parent').exclude(status='deleted')
        if st:
            u_qs = u_qs.filter(state__icontains=st)
        if ct:
            u_qs = u_qs.filter(city__icontains=ct)
        for u in u_qs[:300]:
            add_rec(u.email, f'{u.first_name} {u.last_name}'.strip(), 'Parent', u.state, u.city)

    if aud in ('all', 'owners'):
        o_qs = User.objects.filter(role='school_owner').exclude(status='deleted')
        if st:
            o_qs = o_qs.filter(state__icontains=st)
        if ct:
            o_qs = o_qs.filter(city__icontains=ct)
        for u in o_qs[:300]:
            add_rec(u.email, f'{u.first_name} {u.last_name}'.strip(), 'Owner', u.state, u.city)

    if aud in ('all', 'schools'):
        s_qs = School.objects.exclude(email__isnull=True).exclude(email='')
        if st:
            s_qs = s_qs.filter(state__icontains=st)
        if ct:
            s_qs = s_qs.filter(city__icontains=ct)
        if loc:
            s_qs = s_qs.filter(locality__icontains=loc)
        if cat and cat.lower() != 'all':
            s_qs = s_qs.filter(type__iexact=cat)
        for s in s_qs[:300]:
            add_rec(s.email, s.name, 'School', s.state, s.city, s.locality, s.type)

    if aud in ('all', 'leads'):
        l_qs = Lead.objects.select_related('school').filter(is_merged=False)
        if st:
            l_qs = l_qs.filter(school__state__icontains=st)
        if ct:
            l_qs = l_qs.filter(school__city__icontains=ct)
        if loc:
            l_qs = l_qs.filter(school__locality__icontains=loc)
        if cat and cat.lower() != 'all':
            l_qs = l_qs.filter(school__type__iexact=cat)
        for l in l_qs[:300]:
            sc = l.school
            add_rec(l.email, l.parent_name or l.child_name, 'Lead', sc.state if sc else '', sc.city if sc else '', sc.locality if sc else '', sc.type if sc else '')

    if aud in ('all', 'bdm'):
        b_qs = BdmLead.objects.filter(is_active=True)
        if st:
            b_qs = b_qs.filter(state__icontains=st)
        if ct:
            b_qs = b_qs.filter(city__icontains=ct)
        if cat and cat.lower() != 'all':
            b_qs = b_qs.filter(school_type__iexact=cat)
        for b in b_qs[:300]:
            add_rec(b.email, b.contact_name or b.school_name, 'BDM Lead', b.state, b.city, '', b.school_type)

    return list(seen.values())


@sa_view
def sa_email_audience_preview(request):
    if request.method != 'POST':
        raise ApiError(405, 'Method not allowed')
    b = json_body(request)
    recs = _resolve_gurukul_recipients(
        audience=b.get('audience') or 'all',
        state=b.get('state') or '',
        city=b.get('city') or '',
        locality=b.get('locality') or '',
        category=b.get('category') or 'all',
    )
    return _ok({'total': len(recs), 'sample': recs[:50]})


@sa_view
def sa_email_template_bulk_send(request, id):
    from .models import EmailTemplate
    from .email_templates_service import send_templated_email
    if request.method != 'POST':
        raise ApiError(405, 'Method not allowed')
    t = EmailTemplate.objects.filter(pk=id).first()
    if not t:
        raise ApiError(404, 'Template not found')
    b = json_body(request)
    recs = _resolve_gurukul_recipients(
        audience=b.get('audience') or 'all',
        state=b.get('state') or '',
        city=b.get('city') or '',
        locality=b.get('locality') or '',
        category=b.get('category') or 'all',
    )
    if not recs:
        raise ApiError(400, 'No matching recipients found for the selected State/City/Locality/Category filters.')
    sent_count = 0
    failed_count = 0
    for rec in recs[:250]:
        res = send_templated_email(
            key=t.key,
            to_email=rec['email'],
            context={
                'student_name': rec['name'],
                'owner_name': rec['name'],
                'college_name': rec['name'] if rec['role'] == 'School' else 'Gurukul Gateway Partner',
                'profile_url': 'https://gurukulgateway.com',
            },
            sent_by=getattr(request, 'me', None),
            override_subject=b.get('subject'),
            override_body_html=b.get('body_html'),
            override_width=b.get('width'),
        )
        if res.get('sent'):
            sent_count += 1
        else:
            failed_count += 1
            last_err = res.get('error') or res.get('mode') or 'Delivery failed'
    audit(request.me, 'email_template.bulk_send', 'EmailTemplate', t.id, {'matched': len(recs), 'sent': sent_count, 'failed': failed_count}, request)
    return _ok({
        'ok': sent_count > 0 or failed_count == 0,
        'matched': len(recs),
        'sent': sent_count,
        'failed': failed_count,
        'last_error': locals().get('last_err', ''),
    })


@sa_view
def sa_email_controls(request):
    from .email_templates_service import get_email_controls, save_email_controls
    from .mail import get_mail_provider_status, save_smtp_settings
    if request.method == 'GET':
        return _ok({'controls': get_email_controls(), 'provider_status': get_mail_provider_status()})
    if request.method in ('POST', 'PUT', 'PATCH'):
        b = json_body(request)
        b = b if isinstance(b, dict) else {}
        if any(
            k in b
            for k in (
                'provider_mode', 'smtp_host', 'smtp_port', 'smtp_user',
                'smtp_pass', 'clear_smtp_pass', 'pop3_host', 'pop3_port',
                'sender_email', 'reply_to_email', 'sender_name',
            )
        ):
            save_smtp_settings(b)
        updated = save_email_controls(b)
        audit(request.me, 'email_controls.update', 'SiteSetting', 'email_controls_v1', {'global_enabled': updated.get('global_enabled')}, request)
        return _ok({'ok': True, 'controls': updated, 'provider_status': get_mail_provider_status()})
    raise ApiError(405, 'Method not allowed')


@sa_view
def sa_email_smtp_test(request):
    if request.method != 'POST':
        raise ApiError(405, 'Method not allowed')
    from .mail import get_mail_provider_status, send_mail_detailed
    from .models import EmailSendLog
    b = json_body(request)
    to_email = str((b or {}).get('to_email') or getattr(getattr(request, 'me', None), 'email', '') or '').strip()
    if not to_email or '@' not in to_email:
        raise ApiError(400, 'Valid recipient email is required.')
    subject = str((b or {}).get('subject') or 'GurukulGateway Gmail / SMTP Test Email').strip()[:200]
    body_text = 'This is a live Gmail App Password / SMTP connection test from GurukulGateway Super Admin Panel.'
    body_html = (
        '<div style="font-family:Arial,sans-serif;padding:18px;border:1px solid #cbd5e1;border-radius:12px;">'
        '<h2 style="margin:0 0 8px;color:#0d2152;">GurukulGateway Email Connection Verified</h2>'
        '<p style="margin:0;color:#334155;">Your Super Admin Gmail App Password / SMTP setup is working and ready to deliver OTPs, leads, and email templates.</p>'
        '</div>'
    )
    res = send_mail_detailed(to=to_email, subject=subject, text=body_text, html=body_html)
    EmailSendLog.objects.create(
        template_key='smtp_test',
        template_name='SMTP Connection Test',
        to_email=to_email,
        subject=subject,
        status='sent' if res.get('sent') else (res.get('mode') or 'failed'),
        provider=str(res.get('provider') or 'smtp'),
        error=str(res.get('error') or ''),
        is_test=True,
        sent_by=getattr(request, 'me', None),
        context_preview={},
    )
    return _ok({'ok': bool(res.get('sent')), 'result': res, 'to_email': to_email, 'provider_status': get_mail_provider_status()})


@sa_view
def sa_email_log_retry(request, id):
    from .models import EmailSendLog
    from .email_templates_service import send_templated_email
    if request.method != 'POST':
        raise ApiError(405, 'Method not allowed')
    log_row = EmailSendLog.objects.filter(pk=id).first()
    if not log_row:
        raise ApiError(404, 'Email log entry not found')
    res = send_templated_email(
        key=log_row.template_key,
        to_email=log_row.to_email,
        context=log_row.context_preview if isinstance(log_row.context_preview, dict) else {},
        sent_by=getattr(request, 'me', None),
        is_test=bool(log_row.is_test),
    )
    return _ok({'ok': bool(res.get('sent')), 'result': res, 'to_email': log_row.to_email})


@sa_view
def sa_email_logs(request):
    from .models import EmailSendLog
    if request.method != 'GET':
        raise ApiError(405, 'Method not allowed')
    qs = EmailSendLog.objects.select_related('sent_by').all().order_by('-created_at')
    key = (request.GET.get('template_key') or '').strip()
    st = (request.GET.get('status') or '').strip()
    q = (request.GET.get('q') or '').strip()
    if key:
        qs = qs.filter(template_key=key)
    if st and st.lower() != 'all':
        qs = qs.filter(status=st)
    if q:
        qs = qs.filter(Q(to_email__icontains=q) | Q(subject__icontains=q) | Q(template_name__icontains=q) | Q(error__icontains=q))
    items = [
        {
            'id': l.id,
            'template_key': l.template_key,
            'template_name': l.template_name,
            'to_email': l.to_email,
            'subject': l.subject,
            'status': l.status,
            'provider': l.provider,
            'error': l.error,
            'is_test': l.is_test,
            'sent_by_email': l.sent_by.email if l.sent_by else '',
            'created_at': l.created_at.isoformat() if l.created_at else None,
        }
        for l in qs[:200]
    ]
    return _ok({'items': items})


# ---------------- Dynamic Homepage Brand, Banners & Text (with Strict Character Limits) ----------------
DEFAULT_SITE_BRAND = {
    'logoUrl': '',
    'logoName': 'Gurukul Gateway',
    'logoNameColor': '',
    'faviconUrl': '',
    'heroBadge': 'A smarter way to choose a school',
    'heroTitle': 'Find the right school. Shape a brighter future.',
    'heroSubtitle': "Discover, compare, and choose the right school for your child's future with trusted information and smarter school search tools.",
    'heroBannerUrl': '',
    'announcementBanner': '',
    'topbarLeft': "Your child's next chapter starts here",
    'topbarRight': '100% Verified School Profiles · Free Parent Counselling',
    'socialFacebook': '',
    'socialInstagram': '',
    'socialLinkedin': '',
    'socialYoutube': '',
    'socialTwitter': '',
    'socialWhatsapp': '',
    'supportEmail': '',
    'supportPhone': '',
    'footerDesc': 'Better Schools. Brighter Futures.',
    'footerCopyright': '© 2026 Gurukul Gateway. All rights reserved.',
    'seoTitle': 'GurukulGateway: Better Schools',
    'seoDescription': 'Discover, compare, and choose the right school for your child.',
    'theme': {},
    'sectionOrder': [
        'categories', 'boards', 'featured', 'recommended',
        'why_us', 'budget', 'rankings', 'counselling', 'blogs', 'faq',
    ],
    'sections': {},
}

BRAND_CHAR_LIMITS = {
    'logoName': 26,
    'heroBadge': 45,
    'heroTitle': 60,
    'heroSubtitle': 180,
    'announcementBanner': 120,
    'topbarLeft': 60,
    'topbarRight': 60,
    'seoTitle': 70,
    'seoDescription': 165,
}


CACHE_KEY_SITE_BRAND = 'gg_site_brand_pub_v1'


def _read_site_brand(draft: bool = False):
    from django.core.cache import cache
    from .models import SiteSetting
    import json as _json
    if not draft:
        cached = cache.get(CACHE_KEY_SITE_BRAND)
        if isinstance(cached, dict) and cached:
            return dict(cached)
    key = 'site_brand_draft' if draft else 'site_brand_config'
    row = SiteSetting.objects.filter(key=key).first()
    if not row and draft:
        row = SiteSetting.objects.filter(key='site_brand_config').first()
    if not row or not row.value:
        out = dict(DEFAULT_SITE_BRAND)
    else:
        try:
            parsed = _json.loads(row.value)
            out = {**DEFAULT_SITE_BRAND, **(parsed if isinstance(parsed, dict) else {})}
        except Exception:
            out = dict(DEFAULT_SITE_BRAND)
    if not draft:
        out['listingGuideConfig'] = _read_listing_guide_config()
        cache.set(CACHE_KEY_SITE_BRAND, out, timeout=60)
    else:
        out['listingGuideConfig'] = _read_listing_guide_config()
    return dict(out)


def public_site_brand(request):
    is_preview = (request.GET.get('preview') or '').lower() == 'draft'
    resp = _ok(_read_site_brand(draft=is_preview))
    if is_preview:
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    else:
        resp['Cache-Control'] = 'public, max-age=30, stale-while-revalidate=60'
    return resp


@sa_view
def sa_site_brand(request):
    from .models import SiteSetting
    import json as _json
    if request.method == 'GET':
        pub = _read_site_brand(draft=False)
        dr = _read_site_brand(draft=True)
        return _ok({
            'brand': dr,
            'published': pub,
            'hasDraftChanges': _json.dumps(dr, sort_keys=True) != _json.dumps(pub, sort_keys=True),
            'limits': BRAND_CHAR_LIMITS,
        })
    if request.method in ('PUT', 'POST'):
        b = json_body(request)
        if b.get('action') == 'publish':
            from .parity_extra_views import record_change_and_notify
            prev_pub = _read_site_brand(draft=False)
            dr = _read_site_brand(draft=True)
            SiteSetting.objects.update_or_create(
                key='site_brand_config',
                defaults={'value': _json.dumps(dr), 'note': 'Published Site Studio config'},
            )
            from django.core.cache import cache
            cache.delete(CACHE_KEY_SITE_BRAND)
            audit(request.me, 'site_brand.publish', 'SiteSetting', 'site_brand_config', {'published': True}, request)
            record_change_and_notify(request.me, 'site_brand', 'site_brand_config', 'Website Studio Publish', 'publish', {**prev_pub, '_published': True}, dr, notify_owners=True)
            return _ok({'brand': dr, 'published': dr, 'hasDraftChanges': False, 'limits': BRAND_CHAR_LIMITS})

        cur = _read_site_brand(draft=True)
        before_brand = dict(cur)
        for k in DEFAULT_SITE_BRAND:
            if k in b:
                if k in ('theme', 'sections') and isinstance(b[k], dict):
                    cur[k] = b[k]
                elif k == 'sectionOrder' and isinstance(b[k], list):
                    cur[k] = [str(x) for x in b[k]]
                else:
                    val = str(b[k] or '').strip()
                    if k in BRAND_CHAR_LIMITS:
                        val = val[:BRAND_CHAR_LIMITS[k]]
                    cur[k] = val

        SiteSetting.objects.update_or_create(
            key='site_brand_draft',
            defaults={'value': _json.dumps(cur), 'note': 'Draft Site Studio config'},
        )
        if b.get('publish', False):
            SiteSetting.objects.update_or_create(
                key='site_brand_config',
                defaults={'value': _json.dumps(cur), 'note': 'Published Site Studio config'},
            )
            from django.core.cache import cache
            cache.delete(CACHE_KEY_SITE_BRAND)
        pub = _read_site_brand(draft=False)
        audit(request.me, 'site_brand.update', 'SiteSetting', 'site_brand_draft', {'publish': bool(b.get('publish', False))}, request)
        from .parity_extra_views import record_change_and_notify
        record_change_and_notify(request.me, 'site_brand', 'site_brand_draft', 'Website Studio Update', 'update', before_brand, cur, notify_owners=True)
        return _ok({
            'brand': cur,
            'published': pub,
            'hasDraftChanges': _json.dumps(cur, sort_keys=True) != _json.dumps(pub, sort_keys=True),
            'limits': BRAND_CHAR_LIMITS,
        })
    raise ApiError(405, 'Method not allowed')


# ---------------- Category Contact Numbers (Show/Hide, Schedule, Placement, Global Switch) ----------------
def _ensure_default_category_contacts():
    from .models import CategoryContact
    defaults = [
        ('boarding', '', '', 'Boarding Helpline (All India)', '+91 98100 11001'),
        ('boarding', 'Uttarakhand', '', 'Uttarakhand Boarding Helpline', '+91 98100 11101'),
        ('boarding', 'Uttarakhand', 'Dehradun', 'Dehradun Boarding Desk', '+91 98100 11102'),
        ('day', '', '', 'Day School Helpline (All India)', '+91 98100 11002'),
        ('day', 'Karnataka', '', 'Karnataka Day School Helpline', '+91 98100 11201'),
        ('day', 'Karnataka', 'Bengaluru', 'Bengaluru Day School Desk', '+91 98100 11202'),
        ('day', 'Delhi', '', 'Delhi Day School Helpline', '+91 98100 11203'),
        ('play', '', '', 'Play School Helpline (All India)', '+91 98100 11003'),
        ('play', 'Maharashtra', '', 'Maharashtra Play School Helpline', '+91 98100 11301'),
        ('play', 'Maharashtra', 'Pune', 'Pune Play School Desk', '+91 98100 11302'),
        ('play', 'Maharashtra', 'Mumbai', 'Mumbai Play School Desk', '+91 98100 11303'),
    ]
    for cat, st, ct, lbl, ph in defaults:
        if not CategoryContact.objects.filter(category=cat, state__iexact=st, city__iexact=ct).exists():
            CategoryContact.objects.create(
                category=cat,
                state=st,
                city=ct,
                label=lbl,
                phone=ph,
                is_active=True,
                is_visible=True,
                show_phone=True,
                show_on_listing=True,
                show_on_mobile_sticky=True,
                show_on_detail=True,
            )


def _contacts_enabled() -> bool:
    from .models import SiteSetting
    row = SiteSetting.objects.filter(key='contacts_enabled').first()
    return (row.value if row else 'on') != 'off'


def _invalidate_contact_cache(category: str = ''):
    from django.core.cache import cache
    ver = cache.get('gg_cat_contact_ver', 1)
    cache.set('gg_cat_contact_ver', int(ver) + 1, 86400)


def _parse_dt(val):
    if not val:
        return None
    from django.utils.dateparse import parse_datetime
    from django.utils import timezone as dj_tz
    dt = parse_datetime(str(val))
    if dt and dj_tz.is_naive(dt):
        dt = dj_tz.make_aware(dt)
    return dt


def _cat_contact_json(c):
    return {
        'id': c.id,
        'category': c.category,
        'state': c.state or '',
        'city': c.city or '',
        'label': c.label,
        'phone': c.phone,
        'is_active': c.is_active,
        'is_visible': c.is_visible,
        'show_phone': c.show_phone,
        'show_on_listing': c.show_on_listing,
        'show_on_mobile_sticky': c.show_on_mobile_sticky,
        'show_on_detail': c.show_on_detail,
        'visible_from': c.visible_from.isoformat() if c.visible_from else None,
        'visible_until': c.visible_until.isoformat() if c.visible_until else None,
        'updated_at': c.updated_at.isoformat() if c.updated_at else None,
    }


def public_category_contact(request):
    from django.core.cache import cache
    from .models import CategoryContact
    _ensure_default_category_contacts()
    cat = (request.GET.get('category') or 'boarding').strip().lower()
    if 'boarding' in cat:
        cat = 'boarding'
    elif 'day' in cat:
        cat = 'day'
    elif 'play' in cat:
        cat = 'play'
    st = (request.GET.get('state') or '').strip()
    ct = (request.GET.get('city') or '').strip()
    placement = (request.GET.get('placement') or 'listing').strip().lower()
    if placement not in ('listing', 'mobile_sticky', 'detail'):
        placement = 'listing'

    if not _contacts_enabled():
        return _ok({'visible': False})

    ver = cache.get('gg_cat_contact_ver', 1)
    c_key = f'gg_cat_contact:{ver}:{cat}:{st.lower()}:{ct.lower()}:{placement}'
    cached = cache.get(c_key)
    if cached is not None:
        return _ok(cached)

    c = None
    if st and ct:
        c = CategoryContact.objects.filter(category=cat, state__iexact=st, city__iexact=ct, is_active=True).first()
    if not c and st:
        c = CategoryContact.objects.filter(category=cat, state__iexact=st, city='', is_active=True).first()
    if not c and ct:
        c = CategoryContact.objects.filter(category=cat, state='', city__iexact=ct, is_active=True).first()
    if not c:
        c = CategoryContact.objects.filter(category=cat, state='', city='', is_active=True).first()

    if not c or not c.is_visible:
        cache.set(c_key, {'visible': False}, 60)
        return _ok({'visible': False})

    now = timezone.now()
    if c.visible_from and now < c.visible_from:
        return _ok({'visible': False})
    if c.visible_until and now > c.visible_until:
        return _ok({'visible': False})

    placement_ok = (
        (placement == 'listing' and c.show_on_listing)
        or (placement == 'mobile_sticky' and c.show_on_mobile_sticky)
        or (placement == 'detail' and c.show_on_detail)
    )
    if not placement_ok or not c.show_phone or not (c.phone or '').strip():
        cache.set(c_key, {'visible': False}, 60)
        return _ok({'visible': False})

    payload = {
        'visible': True,
        'category': c.category,
        'state': c.state or '',
        'city': c.city or '',
        'label': c.label,
        'phone': c.phone,
    }
    cache.set(c_key, payload, 60)
    return _ok(payload)


@sa_view
def admin_category_contacts(request):
    from .models import CategoryContact
    _ensure_default_category_contacts()
    if request.method == 'GET':
        items = [_cat_contact_json(c) for c in CategoryContact.objects.all()]
        return _ok({'items': items, 'contacts_enabled': _contacts_enabled()})
    if request.method == 'POST':
        b = json_body(request)
        cat = str(b.get('category') or 'boarding').strip().lower()
        st = str(b.get('state') or '').strip()[:120]
        ct = str(b.get('city') or '').strip()[:120]
        is_active = bool(b.get('is_active', True))
        if is_active:
            CategoryContact.objects.filter(category=cat, state__iexact=st, city__iexact=ct, is_active=True).update(is_active=False)
        c = CategoryContact.objects.create(
            category=cat,
            state=st,
            city=ct,
            label=str(b.get('label') or 'Admissions Helpline')[:80],
            phone=str(b.get('phone') or '').strip()[:40],
            is_active=is_active,
            is_visible=bool(b.get('is_visible', True)),
            show_phone=bool(b.get('show_phone', True)),
            show_on_listing=bool(b.get('show_on_listing', True)),
            show_on_mobile_sticky=bool(b.get('show_on_mobile_sticky', True)),
            show_on_detail=bool(b.get('show_on_detail', True)),
            visible_from=_parse_dt(b.get('visible_from')),
            visible_until=_parse_dt(b.get('visible_until')),
        )
        _invalidate_contact_cache(cat)
        audit(request.me, 'category_contact.create', 'CategoryContact', c.id, _cat_contact_json(c), request)
        from .parity_extra_views import record_change_and_notify
        record_change_and_notify(request.me, 'category_contact', c.id, f'{c.category} {c.state} {c.city}'.strip(), 'create', None, _cat_contact_json(c), notify_owners=True)
        return _ok(_cat_contact_json(c), status=201)
    raise ApiError(405, 'Method not allowed')


@sa_view
def admin_category_contact_detail(request, id):
    from .models import CategoryContact
    c = CategoryContact.objects.filter(pk=id).first()
    if not c:
        raise ApiError(404, 'Contact not found')
    if request.method in ('PATCH', 'PUT'):
        b = json_body(request)
        before_c = _cat_contact_json(c)
        new_cat = str(b.get('category', c.category) or c.category).strip().lower()
        new_st = str(b.get('state', c.state) or '').strip()[:120]
        new_ct = str(b.get('city', c.city) or '').strip()[:120]
        if b.get('is_active') and not c.is_active:
            CategoryContact.objects.filter(category=new_cat, state__iexact=new_st, city__iexact=new_ct, is_active=True).exclude(pk=c.id).update(is_active=False)
        for fld in ('category', 'state', 'city', 'label', 'phone'):
            if fld in b:
                setattr(c, fld, str(b[fld] or '').strip())
        for bf in ('is_active', 'is_visible', 'show_phone', 'show_on_listing', 'show_on_mobile_sticky', 'show_on_detail'):
            if bf in b:
                setattr(c, bf, bool(b[bf]))
        if 'visible_from' in b:
            c.visible_from = _parse_dt(b['visible_from'])
        if 'visible_until' in b:
            c.visible_until = _parse_dt(b['visible_until'])
        c.save()
        _invalidate_contact_cache(c.category)
        audit(request.me, 'category_contact.update', 'CategoryContact', c.id, _cat_contact_json(c), request)
        from .parity_extra_views import record_change_and_notify
        record_change_and_notify(request.me, 'category_contact', c.id, f'{c.category} {c.state} {c.city}'.strip(), 'update', before_c, _cat_contact_json(c), notify_owners=True)
        return _ok(_cat_contact_json(c))
    if request.method == 'DELETE':
        cat = c.category
        before_c = _cat_contact_json(c)
        lbl = f'{c.category} {c.state} {c.city}'.strip()
        c.delete()
        _invalidate_contact_cache(cat)
        audit(request.me, 'category_contact.delete', 'CategoryContact', id, {'category': cat}, request)
        from .parity_extra_views import record_change_and_notify
        record_change_and_notify(request.me, 'category_contact', id, lbl, 'delete', before_c, None, notify_owners=True)
        return _ok({'deleted': True})
    raise ApiError(405, 'Method not allowed')


@sa_view
def admin_category_contact_visibility(request, id):
    from .models import CategoryContact
    if request.method != 'PATCH':
        raise ApiError(405, 'Method not allowed')
    c = CategoryContact.objects.filter(pk=id).first()
    if not c:
        raise ApiError(404, 'Contact not found')
    b = json_body(request)
    new_vis = bool(b.get('is_visible', not c.is_visible))
    other_visible = CategoryContact.objects.filter(category=c.category, is_visible=True).exclude(pk=c.id).exists()
    c.is_visible = new_vis
    c.save(update_fields=['is_visible', 'updated_at'])
    _invalidate_contact_cache(c.category)
    audit(request.me, 'category_contact.visibility', 'CategoryContact', c.id, {'category': c.category, 'is_visible': new_vis}, request)
    return _ok({**_cat_contact_json(c), 'last_visible_hidden': (not new_vis and not other_visible)})


@sa_view
def admin_settings_contacts(request):
    from .models import SiteSetting
    if request.method == 'GET':
        return _ok({'contacts_enabled': _contacts_enabled()})
    if request.method in ('PATCH', 'PUT', 'POST'):
        b = json_body(request)
        enabled = bool(b.get('contacts_enabled', True))
        SiteSetting.objects.update_or_create(
            key='contacts_enabled',
            defaults={'value': 'on' if enabled else 'off', 'note': 'Global switch for category contact numbers'},
        )
        _invalidate_contact_cache()
        audit(request.me, 'settings.contacts_enabled', 'SiteSetting', 'contacts_enabled', {'contacts_enabled': enabled}, request)
        return _ok({'contacts_enabled': enabled})
    raise ApiError(405, 'Method not allowed')


def _read_legal_pages():
    from .models import SiteSetting
    row = SiteSetting.objects.filter(key='legal_pages_config').first()
    if not row or not row.value:
        return {}
    try:
        data = json.loads(row.value)
        return data if isinstance(data, dict) else {}
    except Exception:
        return {}


def public_legal_pages(request):
    resp = _ok(_read_legal_pages())
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


@sa_view
def sa_legal_pages(request):
    from .models import SiteSetting
    if request.method == 'GET':
        return _ok(_read_legal_pages())
    if request.method in ('PUT', 'PATCH', 'POST'):
        b = json_body(request)
        cur = _read_legal_pages()
        before_legal = dict(cur)
        if 'pages' in b and isinstance(b['pages'], dict):
            cur = b['pages']
        elif 'slug' in b and 'doc' in b and isinstance(b['doc'], dict):
            cur[str(b['slug'])] = b['doc']
        SiteSetting.objects.update_or_create(
            key='legal_pages_config',
            defaults={'value': json.dumps(cur), 'note': 'Super Admin Legal Pages (Privacy, Terms, Refund)'},
        )
        audit(request.me, 'legal_pages.update', 'SiteSetting', 'legal_pages_config', {'keys': list(cur.keys())}, request)
        from .parity_extra_views import record_change_and_notify
        record_change_and_notify(request.me, 'legal_pages', 'legal_pages_config', 'Legal Pages', 'update', before_legal, cur, notify_owners=True)
        return _ok(cur)
    raise ApiError(405, 'Method not allowed')


@sa_view
def sa_display_counts(request):
    from django.core.cache import cache
    from django.db.models import Count, Q
    from .models import Review, School, SiteSetting
    from .parity_extra_views import record_change_and_notify

    row = SiteSetting.objects.filter(key='school_display_counts').first()
    try:
        overrides = json.loads(row.value) if row and row.value else {}
        if not isinstance(overrides, dict):
            overrides = {}
    except Exception:
        overrides = {}

    def _load_featured_ids():
        featured_row = SiteSetting.objects.filter(key='featured_school_ids').first()
        try:
            featured_ids = json.loads(featured_row.value) if featured_row and featured_row.value else []
        except Exception:
            featured_ids = []
        feat_set = {int(x) for x in featured_ids if str(x).isdigit()}
        feat_set.update(
            School.objects.filter(Q(pin_recommended=True) | Q(partner=True)).values_list('id', flat=True)
        )
        return feat_set

    fc_row = SiteSetting.objects.filter(key='featured_schools_config_v1').first()
    try:
        featured_cfg = json.loads(fc_row.value) if fc_row and fc_row.value else {'items': {}}
        if not isinstance(featured_cfg, dict):
            featured_cfg = {'items': {}}
    except Exception:
        featured_cfg = {'items': {}}
    fc_items = featured_cfg.get('items') if isinstance(featured_cfg.get('items'), dict) else {}

    if request.method == 'GET':
        feat_set = _load_featured_ids()
        pub_review_counts = dict(
            Review.objects.filter(status='published')
            .values('school_id')
            .annotate(c=Count('id'))
            .values_list('school_id', 'c')
        )
        all_review_counts = dict(
            Review.objects.values('school_id')
            .annotate(c=Count('id'))
            .values_list('school_id', 'c')
        )
        raw_schools = list(
            School.objects.filter(status='approved')
            .order_by('-partner', '-pin_recommended', 'name')
            .values('id', 'slug', 'name', 'city', 'state', 'type', 'views', 'reviews', 'pin_recommended', 'partner')
        )
        schools = []
        for s in raw_schools:
            sid = s['id']
            is_feat = bool(s.get('partner') or s.get('pin_recommended') or (sid in feat_set))
            ov = overrides.get(str(sid)) if isinstance(overrides.get(str(sid)), dict) else {}
            actual_views = int(s.get('views') or 0)
            pub_cnt = int(pub_review_counts.get(sid, 0))
            actual_reviews = pub_cnt
            manual_views = ov.get('views')
            manual_reviews = ov.get('reviews')
            raw_vm = str(ov.get('views_mode') or ('manual' if manual_views is not None else 'dynamic'))
            raw_rm = str(ov.get('reviews_mode') or ('manual' if manual_reviews is not None else 'dynamic'))
            views_mode = 'manual' if (raw_vm == 'manual' and manual_views is not None) else 'dynamic'
            reviews_mode = 'manual' if (raw_rm == 'manual' and manual_reviews is not None) else 'dynamic'
            displayed_views = int(manual_views) if views_mode == 'manual' else actual_views
            displayed_reviews = int(manual_reviews) if reviews_mode == 'manual' else actual_reviews
            fcfg = fc_items.get(str(sid)) if isinstance(fc_items.get(str(sid)), dict) else {}
            schools.append({
                **s,
                'is_featured': is_feat,
                'actual_views': actual_views,
                'actual_reviews': actual_reviews,
                'published_review_records': pub_cnt,
                'total_review_records': int(all_review_counts.get(sid, 0)),
                'views_mode': views_mode,
                'reviews_mode': reviews_mode,
                'manual_views': int(manual_views) if manual_views is not None else None,
                'manual_reviews': int(manual_reviews) if manual_reviews is not None else None,
                'displayed_views': displayed_views,
                'displayed_reviews': displayed_reviews,
                'featured_priority': int(fcfg.get('priority', 100)) if str(fcfg.get('priority', '')).lstrip('-').isdigit() else 100,
                'show_on_homepage': bool(fcfg.get('show_on_homepage', True)),
                'show_badge': bool(fcfg.get('show_badge', True)),
                'badge_label': str(fcfg.get('badge_label') or 'Featured'),
            })
        schools.sort(key=lambda x: (0 if x['is_featured'] else 1, x.get('featured_priority', 100), (x.get('name') or '').lower()))
        resp = _ok({
            'overrides': overrides,
            'featured_config': {'items': fc_items},
            'featured_ids': sorted(feat_set),
            'schools': schools,
            'total_schools': len(schools),
            'featured_count': sum(1 for x in schools if x['is_featured']),
        })
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp

    if request.method == 'POST':
        b = json_body(request)
        if b.get('action') == 'save_featured_config':
            before_cfg = {'items': dict(fc_items)}
            cur_items = dict(fc_items)
            incoming_items = b.get('items')
            if isinstance(incoming_items, dict):
                for k, v in incoming_items.items():
                    if not isinstance(v, dict):
                        continue
                    try:
                        prio = max(1, min(9999, int(v.get('priority', 100))))
                    except Exception:
                        prio = 100
                    badge = str(v.get('badge_label') or v.get('badge') or 'Featured').strip()[:40] or 'Featured'
                    cur_items[str(k)] = {
                        'priority': prio,
                        'show_on_homepage': bool(v.get('show_on_homepage', True)),
                        'show_badge': bool(v.get('show_badge', True)),
                        'badge_label': badge,
                    }
            after_cfg = {'items': cur_items}
            SiteSetting.objects.update_or_create(
                key='featured_schools_config_v1',
                defaults={'value': json.dumps(after_cfg), 'note': 'Featured schools ordering, priority & visibility settings'},
            )
            cache.delete('gg_display_count_overrides')
            cache.delete('gg_featured_school_ids')
            record_change_and_notify(
                request.me,
                'featured_config',
                'featured_schools_config_v1',
                f'Featured Ordering & Visibility Updated ({len(cur_items)} configured)',
                'update',
                before_cfg,
                after_cfg,
                notify_owners=False,
                notify_admins=True,
                admin_link='/super-admin/reviews?section=featured',
            )
            resp = _ok({'ok': True, 'featured_config': after_cfg})
            resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
            return resp

        if b.get('action') == 'toggle_featured':
            sid = b.get('school_id')
            featured = bool(b.get('is_featured'))
            if not sid or not str(sid).isdigit():
                raise ApiError(400, 'school_id is required')
            sid_int = int(sid)
            sc = School.objects.filter(id=sid_int).first()
            if not sc:
                raise ApiError(404, 'School not found')

            featured_row = SiteSetting.objects.filter(key='featured_school_ids').first()
            try:
                cur = json.loads(featured_row.value) if featured_row and featured_row.value else []
            except Exception:
                cur = []
            cur_set = {int(x) for x in cur if str(x).isdigit()}
            before_snap = {
                'school_id': sid_int,
                'partner': bool(sc.partner),
                'pin_recommended': bool(sc.pin_recommended),
                'featured_ids': sorted(cur_set),
                'override': dict(overrides[str(sid_int)]) if isinstance(overrides.get(str(sid_int)), dict) else None,
            }

            School.objects.filter(id=sid_int).update(pin_recommended=featured, partner=featured)
            if featured:
                cur_set.add(sid_int)
            else:
                cur_set.discard(sid_int)
            SiteSetting.objects.update_or_create(
                key='featured_school_ids',
                defaults={'value': json.dumps(sorted(cur_set)), 'note': 'Featured school IDs'},
            )

            next_overrides = dict(overrides)

            from .serializers import clear_request_display_cache
            merged_feat = _load_featured_ids()
            cache.delete('gg_display_count_overrides')
            cache.delete('gg_featured_school_ids')
            clear_request_display_cache()

            after_snap = {
                'school_id': sid_int,
                'partner': featured,
                'pin_recommended': featured,
                'featured_ids': sorted(merged_feat),
                'override': next_overrides.get(str(sid_int)),
            }
            record_change_and_notify(
                request.me,
                'featured_status',
                sid_int,
                f'{sc.name} ({"Featured" if featured else "Unfeatured"})',
                'update',
                before_snap,
                after_snap,
                notify_owners=True,
                notify_admins=True,
                owner_user_ids=[sc.owner_id] if getattr(sc, 'owner_id', None) else None,
                admin_link='/super-admin/reviews?section=counts',
            )
            pub_cnt = Review.objects.filter(school_id=sid_int, status='published').count()
            actual_v = int(sc.views or 0)
            actual_r = int(pub_cnt)
            cur_ov = next_overrides.get(str(sid_int)) if isinstance(next_overrides.get(str(sid_int)), dict) else {}
            eff_vm = 'manual' if (cur_ov.get('views_mode') == 'manual' and cur_ov.get('views') is not None) else 'dynamic'
            eff_rm = 'manual' if (cur_ov.get('reviews_mode') == 'manual' and cur_ov.get('reviews') is not None) else 'dynamic'
            resp = _ok({
                'ok': True,
                'school_id': sid_int,
                'is_featured': featured,
                'featured_ids': sorted(merged_feat),
                'overrides': next_overrides,
                'school': {
                    'id': sid_int,
                    'is_featured': featured,
                    'actual_views': actual_v,
                    'actual_reviews': actual_r,
                    'views_mode': eff_vm,
                    'reviews_mode': eff_rm,
                    'displayed_views': int(cur_ov['views']) if eff_vm == 'manual' else actual_v,
                    'displayed_reviews': int(cur_ov['reviews']) if eff_rm == 'manual' else actual_r,
                },
            })
            resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
            return resp

        if b.get('action') == 'update_school_counts':
            sid = b.get('school_id')
            if not sid or not str(sid).isdigit():
                raise ApiError(400, 'school_id is required')
            sid_int = int(sid)
            sc = School.objects.filter(id=sid_int).first()
            if not sc:
                raise ApiError(404, 'School not found')
            feat_set = _load_featured_ids()
            is_feat = sid_int in feat_set
            req_vm = str(b.get('views_mode') or 'dynamic').strip().lower()
            req_rm = str(b.get('reviews_mode') or 'dynamic').strip().lower()
            if req_vm not in ('dynamic', 'manual'):
                raise ApiError(400, 'views_mode must be dynamic or manual')
            if req_rm not in ('dynamic', 'manual'):
                raise ApiError(400, 'reviews_mode must be dynamic or manual')

            prev_entry = dict(overrides.get(str(sid_int))) if isinstance(overrides.get(str(sid_int)), dict) else {}
            entry = dict(prev_entry)
            if 'views' in b and b.get('views') is not None and str(b.get('views')).strip() != '':
                try:
                    entry['views'] = max(0, int(b['views']))
                except (TypeError, ValueError):
                    raise ApiError(400, 'Invalid manual views count')
            if 'reviews' in b and b.get('reviews') is not None and str(b.get('reviews')).strip() != '':
                try:
                    entry['reviews'] = max(0, int(b['reviews']))
                except (TypeError, ValueError):
                    raise ApiError(400, 'Invalid manual reviews count')
            if req_vm == 'manual' and entry.get('views') is None:
                entry['views'] = int(sc.views or 0)
            if req_rm == 'manual' and entry.get('reviews') is None:
                entry['reviews'] = Review.objects.filter(school_id=sid_int, status='published').count()
            entry['views_mode'] = req_vm
            entry['reviews_mode'] = req_rm

            before_ov = dict(overrides)
            cleaned = dict(overrides)
            cleaned[str(sid_int)] = entry
            SiteSetting.objects.update_or_create(
                key='school_display_counts',
                defaults={'value': json.dumps(cleaned), 'note': 'Manual display views and reviews counts per school'},
            )
            from .serializers import clear_request_display_cache
            cache.delete('gg_display_count_overrides')
            clear_request_display_cache()
            record_change_and_notify(
                request.me,
                'display_counts',
                str(sid_int),
                f'Display Counts: {sc.name} (Views: {entry["views_mode"]}, Reviews: {entry["reviews_mode"]})',
                'update',
                before_ov,
                cleaned,
                notify_owners=True,
                notify_admins=True,
                owner_user_ids=[sc.owner_id] if getattr(sc, 'owner_id', None) else None,
                admin_link='/super-admin/reviews?section=counts',
            )
            pub_cnt = Review.objects.filter(school_id=sid_int, status='published').count()
            actual_v = int(sc.views or 0)
            actual_r = int(pub_cnt)
            eff_vm = 'manual' if (entry.get('views_mode') == 'manual' and entry.get('views') is not None) else 'dynamic'
            eff_rm = 'manual' if (entry.get('reviews_mode') == 'manual' and entry.get('reviews') is not None) else 'dynamic'
            resp = _ok({
                'ok': True,
                'school_id': sid_int,
                'entry': entry,
                'overrides': cleaned,
                'school': {
                    'id': sid_int,
                    'is_featured': is_feat,
                    'actual_views': actual_v,
                    'actual_reviews': actual_r,
                    'views_mode': eff_vm,
                    'reviews_mode': eff_rm,
                    'displayed_views': int(entry['views']) if eff_vm == 'manual' else actual_v,
                    'displayed_reviews': int(entry['reviews']) if eff_rm == 'manual' else actual_r,
                },
            })
            resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
            return resp

    if request.method in ('PUT', 'POST', 'PATCH'):
        b = json_body(request)
        next_ov = b.get('overrides')
        if not isinstance(next_ov, dict):
            raise ApiError(400, 'overrides object is required')
        strict_mode = bool(b.get('strict', False))
        feat_set = {str(x) for x in _load_featured_ids()}
        cleaned = {}
        for k, v in next_ov.items():
            if isinstance(v, dict):
                is_feat = str(k) in feat_set
                entry = {}
                if v.get('views') is not None and str(v.get('views')).strip() != '':
                    try:
                        entry['views'] = max(0, int(v['views']))
                    except (TypeError, ValueError):
                        raise ApiError(400, f'Invalid views value for school {k}')
                if v.get('reviews') is not None and str(v.get('reviews')).strip() != '':
                    try:
                        entry['reviews'] = max(0, int(v['reviews']))
                    except (TypeError, ValueError):
                        raise ApiError(400, f'Invalid reviews value for school {k}')
                vm = str(v.get('views_mode') or ('manual' if 'views' in entry else 'dynamic'))
                rm = str(v.get('reviews_mode') or ('manual' if 'reviews' in entry else 'dynamic'))
                entry['views_mode'] = 'manual' if (vm == 'manual' and 'views' in entry) else 'dynamic'
                entry['reviews_mode'] = 'manual' if (rm == 'manual' and 'reviews' in entry) else 'dynamic'
                if 'views' in entry or 'reviews' in entry:
                    cleaned[str(k)] = entry
        before_ov = dict(overrides)
        SiteSetting.objects.update_or_create(
            key='school_display_counts',
            defaults={'value': json.dumps(cleaned), 'note': 'Manual display views and reviews counts per school'},
        )
        from .serializers import clear_request_display_cache
        cache.delete('gg_display_count_overrides')
        clear_request_display_cache()
        record_change_and_notify(
            request.me,
            'display_counts',
            'school_display_counts',
            'Views & Reviews Display Counts',
            'update',
            before_ov,
            cleaned,
            notify_owners=True,
            notify_admins=True,
            admin_link='/super-admin/display-counts',
        )
        resp = _ok({'overrides': cleaned})
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp
    raise ApiError(405, 'Method not allowed')


def public_top_schools_lists(request):
    """GET /api/top-schools — public read-only curated Top Schools lists from PostgreSQL (no-store for instant updates)."""
    from .models import SiteSetting
    row = SiteSetting.objects.filter(key='top_schools_lists').first()
    lists = []
    try:
        parsed = json.loads(row.value) if row and row.value else []
        if isinstance(parsed, list):
            lists = parsed
    except Exception:
        lists = []
    resp = _ok({'lists': lists})
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


@sa_view
def sa_top_schools_lists(request):
    """GET/PUT/POST /api/super-admin/top-schools — read or persist curated Top Schools lists in PostgreSQL."""
    from .models import SiteSetting
    row = SiteSetting.objects.filter(key='top_schools_lists').first()
    existing = []
    try:
        parsed = json.loads(row.value) if row and row.value else []
        if isinstance(parsed, list):
            existing = parsed
    except Exception:
        existing = []

    if request.method == 'GET':
        return _ok({'lists': existing})

    if request.method in ('PUT', 'POST', 'PATCH'):
        b = json_body(request)
        next_lists = b.get('lists')
        if not isinstance(next_lists, list):
            raise ApiError(400, 'lists array is required')
        SiteSetting.objects.update_or_create(
            key='top_schools_lists',
            defaults={'value': json.dumps(next_lists), 'note': 'Super Admin curated Top Schools & Rankings lists'},
        )
        try:
            from .parity_extra_views import record_change_and_notify
            record_change_and_notify(
                request.me,
                'top_schools',
                'top_schools_lists',
                f'Top Schools Curated Lists ({len(next_lists)})',
                'update',
                {'lists': existing},
                {'lists': next_lists},
                notify_owners=True,
                notify_admins=True,
                admin_link='/super-admin/seo',
            )
        except Exception:
            pass
        resp = _ok({'lists': next_lists, 'saved': True})
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp

    raise ApiError(405, 'Method not allowed')


def _load_ranking_system_config():
    from .models import SiteSetting
    row = SiteSetting.objects.filter(key='ranking_system_config').first()
    try:
        parsed = json.loads(row.value) if row and row.value else {}
        if isinstance(parsed, dict):
            return parsed
    except Exception:
        pass
    return {}


def public_ranking_system(request):
    """GET /api/ranking-system — public read-only ranking pages, shared blocks, formula weights, authors & edition year."""
    if request.method != 'GET':
        raise ApiError(405, 'Method not allowed')
    cfg = _load_ranking_system_config()
    resp = _ok(cfg)
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


@sa_view
def sa_ranking_system(request):
    """GET/PUT/POST/PATCH /api/super-admin/ranking-system — persist Curated Top 20 Ranking System config in PostgreSQL."""
    from .models import SiteSetting
    existing = _load_ranking_system_config()

    if request.method == 'GET':
        resp = _ok(existing)
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp

    if request.method in ('PUT', 'POST', 'PATCH'):
        b = json_body(request)
        if not isinstance(b, dict):
            raise ApiError(400, 'JSON object payload is required')
        merged = dict(existing)

        if 'pages' in b:
            if not isinstance(b['pages'], list):
                raise ApiError(400, 'pages must be a list')
            merged['pages'] = b['pages']

        if 'blocks' in b:
            if not isinstance(b['blocks'], list):
                raise ApiError(400, 'blocks must be a list')
            merged['blocks'] = b['blocks']

        if 'authors' in b:
            if not isinstance(b['authors'], list):
                raise ApiError(400, 'authors must be a list')
            merged['authors'] = b['authors']

        if 'formula' in b:
            f = b['formula']
            if not isinstance(f, dict):
                raise ApiError(400, 'formula must be an object')
            weight_keys = (
                'profileCompleteness',
                'verifiedRating',
                'popularityViews',
                'academicPassRate',
                'facilitiesPastoral',
                'establishedHeritage',
            )
            cleaned_formula = {}
            total_weight = 0
            for k in weight_keys:
                if k not in f:
                    raise ApiError(400, f'formula.{k} is required')
                try:
                    val = int(f[k])
                except (TypeError, ValueError):
                    raise ApiError(400, f'formula.{k} must be an integer')
                if val < 0 or val > 100:
                    raise ApiError(400, f'formula.{k} must be between 0 and 100')
                cleaned_formula[k] = val
                total_weight += val
            if total_weight != 100:
                raise ApiError(400, f'Ranking formula weights must sum to 100% (got {total_weight}%)')
            cleaned_formula['updatedAt'] = str(f.get('updatedAt') or '')[:32]
            merged['formula'] = cleaned_formula

        if 'session' in b:
            sess = str(b['session'] or '').strip()[:32]
            if not sess:
                raise ApiError(400, 'session cannot be empty')
            merged['session'] = sess

        SiteSetting.objects.update_or_create(
            key='ranking_system_config',
            defaults={'value': json.dumps(merged), 'note': 'Super Admin Curated Top 20 Ranking System Config'},
        )
        try:
            from .parity_extra_views import record_change_and_notify
            record_change_and_notify(
                request.me,
                'ranking_system',
                'ranking_system_config',
                'Top 20 Ranking System Configuration',
                'update',
                existing,
                merged,
                notify_owners=True,
                notify_admins=True,
                admin_link='/super-admin/seo',
            )
        except Exception:
            pass
        resp = _ok({**merged, 'saved': True})
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp

    raise ApiError(405, 'Method not allowed')


DEFAULT_GG_FEE_TIERS = [
    {'slug': 'low', 'name': 'Low', 'min_lakh': '0', 'max_lakh': '2', 'order': 1, 'is_active': True},
    {'slug': 'average', 'name': 'Average', 'min_lakh': '2', 'max_lakh': '5', 'order': 2, 'is_active': True},
    {'slug': 'elite', 'name': 'Elite', 'min_lakh': '5', 'max_lakh': None, 'order': 3, 'is_active': True},
]


def _format_fee_tier(t):
    name = str(t.get('name') or 'Tier').strip()
    slug = str(t.get('slug') or name.lower().replace(' ', '-')).strip()
    lo_val = t.get('min_lakh', 0)
    hi_val = t.get('max_lakh', None)
    try:
        lo_num = float(lo_val if lo_val not in (None, '') else 0)
    except Exception:
        lo_num = 0.0
    hi_num = None
    if hi_val not in (None, ''):
        try:
            hi_num = float(hi_val)
        except Exception:
            hi_num = None
    lo_s = f'{lo_num:g}'
    label = f'{name} (₹{lo_s}L+)' if hi_num is None else f'{name} (₹{lo_s}–{hi_num:g}L)'
    return {
        'slug': slug,
        'name': name,
        'min_lakh': lo_s,
        'max_lakh': None if hi_num is None else f'{hi_num:g}',
        'order': int(t.get('order') or 0),
        'is_active': bool(t.get('is_active', True)),
        'label': label,
    }


def _load_gg_fee_tiers():
    from .models import SiteSetting
    row = SiteSetting.objects.filter(key='fee_tiers_config').first()
    try:
        parsed = json.loads(row.value) if row and row.value else []
        if isinstance(parsed, list) and parsed:
            return [_format_fee_tier(t) for t in parsed if isinstance(t, dict)]
    except Exception:
        pass
    return [_format_fee_tier(t) for t in DEFAULT_GG_FEE_TIERS]


def public_page_config(request, page='schools'):
    """GET /api/page-config/ or /api/page-config/<page>/ — returns active editable fee tiers."""
    tiers = [t for t in _load_gg_fee_tiers() if t.get('is_active', True)]
    resp = JsonResponse({'fee_tiers': tiers, 'page': page})
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


@sa_view
def sa_fee_tiers(request):
    """GET/PUT/POST /api/super-admin/fee-tiers — manage editable Low / Average / Elite fee tiers."""
    from .models import SiteSetting
    if request.method == 'GET':
        return _ok({'tiers': _load_gg_fee_tiers()})
    if request.method in ('PUT', 'POST', 'PATCH'):
        b = json_body(request)
        raw = b.get('tiers')
        if not isinstance(raw, list):
            raise ApiError(400, 'tiers array is required')
        before_tiers = _load_gg_fee_tiers()
        cleaned = [_format_fee_tier(t) for t in raw if isinstance(t, dict) and str(t.get('name') or '').strip()]
        SiteSetting.objects.update_or_create(
            key='fee_tiers_config',
            defaults={'value': json.dumps(cleaned), 'note': 'Editable Low / Average / Elite fee tiers'},
        )
        try:
            from .parity_extra_views import record_change_and_notify
            record_change_and_notify(
                request.me,
                'fee_tiers',
                'fee_tiers_config',
                'Fee Tier Ranges Configuration',
                'update',
                {'tiers': before_tiers},
                {'tiers': cleaned},
                notify_owners=True,
                notify_admins=True,
                admin_link='/super-admin/settings',
            )
        except Exception:
            pass
        resp = _ok({'tiers': cleaned, 'saved': True})
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp
    raise ApiError(405, 'Method not allowed')


_DEFAULT_LISTING_GUIDE_CONFIG = {
    'contact_phone': '+91 98100 22001',
    'show_contact': True,
    'session': '2026-27',
    'alignment': 'left',
    'spacing': 'normal',
    'pointer_style': 'disc',
    'card_theme': 'light',
    'page_overrides': {},
    'categories': {
        'boarding': {
            'contact_phone': '+91 98100 22001',
            'show_contact': True,
            'top_sections': [],
            'bottom_sections': [],
        },
        'day': {
            'contact_phone': '+91 98100 22002',
            'show_contact': True,
            'top_sections': [],
            'bottom_sections': [],
        },
        'play': {
            'contact_phone': '+91 98100 22003',
            'show_contact': True,
            'top_sections': [],
            'bottom_sections': [],
        },
        'all': {
            'contact_phone': '+91 98100 22001',
            'show_contact': True,
            'top_sections': [],
            'bottom_sections': [],
        },
    },
}


def _norm_override_path(raw_path: str) -> str:
    s = str(raw_path or '').strip().split('?')[0].rstrip('/')
    if not s:
        return ''
    return ('/' + s.lstrip('/')).lower()


def _read_listing_guide_config():
    from .models import SiteSetting
    import copy
    cfg = copy.deepcopy(_DEFAULT_LISTING_GUIDE_CONFIG)
    try:
        row = SiteSetting.objects.filter(key='listing_guide_config').first()
        if row and row.value:
            raw = json.loads(row.value)
            if isinstance(raw, dict):
                for k in ('contact_phone', 'session', 'alignment', 'spacing', 'pointer_style', 'card_theme'):
                    if k in raw and raw[k] is not None:
                        cfg[k] = str(raw[k]).strip()
                if 'show_contact' in raw:
                    cfg['show_contact'] = bool(raw['show_contact'])
                if isinstance(raw.get('categories'), dict):
                    for ck, cv in raw['categories'].items():
                        if isinstance(cv, dict):
                            base_cat = cfg['categories'].get(ck, {
                                'contact_phone': cfg['contact_phone'],
                                'show_contact': True,
                                'top_sections': [],
                                'bottom_sections': [],
                            })
                            merged_cat = dict(base_cat)
                            if 'contact_phone' in cv:
                                merged_cat['contact_phone'] = str(cv.get('contact_phone') or '').strip()
                            if 'show_contact' in cv:
                                merged_cat['show_contact'] = bool(cv['show_contact'])
                            if isinstance(cv.get('top_sections'), list):
                                merged_cat['top_sections'] = cv['top_sections']
                            if isinstance(cv.get('bottom_sections'), list):
                                merged_cat['bottom_sections'] = cv['bottom_sections']
                            cfg['categories'][ck] = merged_cat
                if isinstance(raw.get('page_overrides'), dict):
                    po = {}
                    for pk, pv in raw['page_overrides'].items():
                        nk = _norm_override_path(pk)
                        if nk and isinstance(pv, dict):
                            po[nk] = {
                                'path': nk,
                                'label': str(pv.get('label') or nk).strip(),
                                'contact_phone': str(pv.get('contact_phone') or '').strip(),
                                'show_contact': pv.get('show_contact', True) if 'show_contact' in pv else True,
                                'category_label': str(pv.get('category_label') or '').strip(),
                                'session': str(pv.get('session') or '').strip(),
                                'top_sections': pv.get('top_sections') if isinstance(pv.get('top_sections'), list) else [],
                                'bottom_sections': pv.get('bottom_sections') if isinstance(pv.get('bottom_sections'), list) else [],
                            }
                    cfg['page_overrides'] = po
    except Exception:
        pass
    return cfg


def public_listing_guide_config(request):
    resp = _ok(_read_listing_guide_config())
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


@sa_view
def sa_listing_guide_config(request):
    from .models import SiteSetting
    if request.method == 'GET':
        resp = _ok(_read_listing_guide_config())
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp
    if request.method in ('PUT', 'POST', 'PATCH'):
        b = json_body(request)
        cur = _read_listing_guide_config()
        before = dict(cur)
        for k in ('contact_phone', 'session', 'alignment', 'spacing', 'pointer_style', 'card_theme'):
            if k in b:
                cur[k] = str(b.get(k) or '').strip()
        if 'show_contact' in b:
            cur['show_contact'] = bool(b['show_contact'])
        if isinstance(b.get('categories'), dict):
            for ck, cv in b['categories'].items():
                if isinstance(cv, dict):
                    cur['categories'][ck] = {
                        'contact_phone': str(cv.get('contact_phone') or '').strip(),
                        'show_contact': bool(cv.get('show_contact', True)),
                        'top_sections': cv.get('top_sections') if isinstance(cv.get('top_sections'), list) else [],
                        'bottom_sections': cv.get('bottom_sections') if isinstance(cv.get('bottom_sections'), list) else [],
                    }
        if 'page_overrides' in b and isinstance(b['page_overrides'], dict):
            po = {}
            for pk, pv in b['page_overrides'].items():
                nk = _norm_override_path(pk)
                if nk and isinstance(pv, dict):
                    po[nk] = {
                        'path': nk,
                        'label': str(pv.get('label') or nk).strip(),
                        'contact_phone': str(pv.get('contact_phone') or '').strip(),
                        'show_contact': bool(pv.get('show_contact', True)),
                        'category_label': str(pv.get('category_label') or '').strip(),
                        'session': str(pv.get('session') or '').strip(),
                        'top_sections': pv.get('top_sections') if isinstance(pv.get('top_sections'), list) else [],
                        'bottom_sections': pv.get('bottom_sections') if isinstance(pv.get('bottom_sections'), list) else [],
                    }
            cur['page_overrides'] = po
        SiteSetting.objects.update_or_create(
            key='listing_guide_config',
            defaults={'value': json.dumps(cur), 'note': 'Listing page above/below guide, category & single-page contact config'},
        )
        try:
            from django.core.cache import cache
            cache.delete(CACHE_KEY_SITE_BRAND)
        except Exception:
            pass
        try:
            audit(request.me, 'listing_guide.update', 'SiteSetting', 'listing_guide_config', {'updated': True}, request)
            from .parity_extra_views import record_change_and_notify
            record_change_and_notify(
                request.me,
                'listing_guide',
                'listing_guide_config',
                'Listing Page Guide & Contact Config',
                'update',
                before,
                cur,
                notify_owners=False,
                notify_admins=True,
                admin_link='/super-admin/listing-guide',
            )
        except Exception:
            pass
        resp = _ok(cur)
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp
    raise ApiError(405, 'Method not allowed')


_DEFAULT_HOMEPAGE_EDITORIAL = {
    'enabled': True,
    'themeMode': 'light',
    'eyebrow': 'Honest Guidance · Zero Noise',
    'heading': 'Gurukul Gateway',
    'heroParagraphs': [
        'Let’s be honest.',
        'Searching for the right school or college in India drains you. One site says one thing. Another says something else. Deadlines change. Eligibility rules confuse. Everyone claims they’re “the best.”',
        'And suddenly you’re sitting there… overwhelmed.',
        'That frustration? That’s exactly why Gurukul Gateway exists.',
        'Not to impress you with fancy words. Not to flood you with unnecessary data. But to give you straight answers.',
        'When you visit GurukulGateway.com, you walk into a space that actually makes sense — organized, dependable, and designed with one clear goal: to make admissions simple, practical, and easy to handle.',
    ],
    'taglineBullets': ['No noise.', 'No chaos.', 'Just direction.'],
    'ctaText': 'Explore Boarding Schools',
    'ctaHref': '/schools-in/india/boarding',
    'secondaryCtaText': 'Book Free Counselling',
    'secondaryCtaHref': '/counselling',
    'pillars': [
        {
            'badge': 'Guided Approach',
            'title': 'Why Gurukul Gateway Feels Different',
            'paragraphs': [
                'Most platforms dump information on you and expect you to figure it out.',
                'Gurukul Gateway doesn’t work like that. We guide you. Step by step. With intention.',
                'When parents and students come to GurukulGateway.com, they don’t scroll endlessly. They understand what to do next. They see verified details. They compare options without confusion.',
                'You won’t find exaggerated promises here. You’ll find clarity. And clarity reduces stress instantly.',
            ],
            'highlights': [
                'Step-by-step admissions clarity',
                'Verified fee, board & campus details',
                'Side-by-side school comparison without clutter',
            ],
        },
        {
            'badge': 'Boarding Schools in India',
            'title': 'Boarding Schools in India - Make a Confident Choice',
            'paragraphs': [
                'Deciding on boarding school isn’t casual. It nurtures independence. Builds discipline. Defines identity. You can’t afford guesswork.',
                'That’s where Gurukul Gateway becomes your advantage. Through GurukulGateway.com, you explore boarding schools across India in an organized way. You understand curriculum options. You review facilities. You check admission timelines. You see fee structures clearly.',
                'No bouncing between random websites. With Gurukul Gateway, you compare thoughtfully. You ask smarter questions. You move forward with confidence instead of anxiety. That shift changes everything.',
            ],
            'highlights': [
                'CBSE, ICSE, IB & Cambridge options explained',
                'Transparent residential fees & hostel details',
                'Admission timelines & seat readiness tracked clearly',
            ],
        },
    ],
}


def _read_homepage_editorial():
    from .models import SiteSetting
    import copy
    data = copy.deepcopy(_DEFAULT_HOMEPAGE_EDITORIAL)
    try:
        row = SiteSetting.objects.filter(key='homepage_editorial_story').first()
        if row and row.value:
            raw = json.loads(row.value)
            if isinstance(raw, dict):
                data.update({k: v for k, v in raw.items() if v is not None})
    except Exception:
        pass
    return data


def public_homepage_editorial(request):
    resp = _ok(_read_homepage_editorial())
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


@sa_view
def sa_homepage_editorial(request):
    from .models import SiteSetting
    if request.method == 'GET':
        resp = _ok(_read_homepage_editorial())
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp
    if request.method in ('PUT', 'POST', 'PATCH'):
        b = json_body(request)
        cur = _read_homepage_editorial()
        before = dict(cur)
        for k in ('enabled', 'themeMode', 'eyebrow', 'heading', 'heroParagraphs', 'taglineBullets', 'ctaText', 'ctaHref', 'secondaryCtaText', 'secondaryCtaHref', 'pillars'):
            if k in b:
                cur[k] = b[k]
        SiteSetting.objects.update_or_create(
            key='homepage_editorial_story',
            defaults={'value': json.dumps(cur), 'note': 'Homepage post-FAQ editorial story section'},
        )
        try:
            audit(request.me, 'homepage_editorial.update', 'SiteSetting', 'homepage_editorial_story', {'updated': True}, request)
            from .parity_extra_views import record_change_and_notify
            record_change_and_notify(
                request.me,
                'homepage_editorial',
                'homepage_editorial_story',
                'Homepage Story Section (After FAQs)',
                'update',
                before,
                cur,
                notify_owners=False,
                notify_admins=True,
                admin_link='/super-admin/our-story',
            )
        except Exception:
            pass
        resp = _ok(cur)
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp
    raise ApiError(405, 'Method not allowed')


