import csv
import io
from datetime import date, datetime, timedelta
from django.db.models import Q, Avg, Count
from django.http import HttpResponse, JsonResponse
from django.utils import timezone

from .auth import authenticate, start_session, hash_password, resolve_effective_owner
from .errors import ApiError
from .validators import json_body
from .middleware import client_ip
from .models import (
    ChildProfile,
    Lead,
    LeadEvent,
    LeadTemplate,
    LeadStageConfig,
    School,
    User,
    AuditLog,
    Enquiry,
)
from .lead_service import (
    get_stage_maps,
    lead_to_dict,
    record_stage_change,
    record_lead_note,
    record_lead_followup,
    record_lead_assignment,
    record_lead_reply,
    record_lead_call,
    record_lead_manual_entry,
    merge_leads,
    sanitize_csv_cell,
    init_default_stages_and_templates,
)


def _require_admin(request) -> User:
    u = getattr(request, 'me', None)
    if not u and hasattr(request, 'get_user'):
        u = request.get_user()
    if not u:
        from .auth import load_user
        u = load_user(request)
    if not u or u.role != 'admin':
        raise ApiError(403, 'Admin access required')
    request.me = u
    return u


def _require_owner(request) -> User:
    u = getattr(request, 'me', None) or authenticate(request)
    request.me = u
    if not u or u.role not in ('school_owner', 'admin'):
        raise ApiError(403, 'School owner access required')
    return u


def _get_owner_plan_info(request, is_superadmin: bool, school=None) -> tuple[bool, dict]:
    """Strict dynamic server-side plan verification. NEVER trusts client query/header overrides for owners."""
    if is_superadmin:
        return False, {'code': 'enterprise', 'name': 'Super Admin', 'is_paid': True, 'status': 'active', 'end_date': None}
    u = getattr(request, 'me', None)
    if not u and hasattr(request, 'get_user'):
        u = request.get_user()
    if not u:
        from .auth import load_user
        u = load_user(request)
    if not u:
        return True, {'code': 'free', 'name': 'Free Starter', 'is_paid': False, 'status': 'active', 'end_date': None}

    # ONLY Super Admin inspecting the owner panel may simulate free/paid views
    if u.role == 'admin':
        plan_override = (request.GET.get('plan') or request.headers.get('X-School-Plan') or '').strip().lower()
        if plan_override == 'free':
            return True, {'code': 'free', 'name': 'Free Starter (Preview)', 'is_paid': False, 'status': 'active', 'end_date': None}
        return False, {'code': 'enterprise', 'name': 'Super Admin', 'is_paid': True, 'status': 'active', 'end_date': None}

    from core.billing_service import get_school_lead_entitlement
    target_school = school
    if target_school is None:
        school_id = request.GET.get('schoolId')
        if school_id and str(school_id).isdigit():
            target_school = School.objects.filter(id=int(school_id), owner=u).first()
        if not target_school:
            target_school = School.objects.filter(owner=u).first()

    if target_school:
        p_info = get_school_lead_entitlement(target_school)
        is_paid = bool(p_info.get('is_paid', False))
        return (not is_paid), p_info

    return True, {
        'code': 'free', 'name': 'Free Starter', 'is_paid': False, 'status': 'active', 'end_date': None,
        'leadLimit': 10, 'leadsReceived': 0, 'leadsUnlocked': 0, 'leadsUsed': 0, 'leadsRemaining': 10,
        'limitReached': False, 'overLimit': False, 'isUnlimited': False, 'unlockedKeys': set(),
    }


def _public_entitlement(ent: dict) -> dict:
    return {k: v for k, v in (ent or {}).items() if k != 'unlockedKeys'}


def _lead_is_locked_for_owner(lead, ent: dict, is_superadmin: bool) -> tuple[bool, str]:
    """Server-side truth: whether contact info on this specific lead must be masked."""
    if is_superadmin:
        return False, ''
    if not ent or not ent.get('is_paid', False):
        return True, 'Upgrade your plan to unlock student phone numbers and email addresses.'
    if ent.get('isUnlimited', False):
        return False, ''
    from core.billing_service import normalize_lead_key
    lead_key = normalize_lead_key(lead.email, lead.phone, lead.id)
    unlocked_keys = ent.get('unlockedKeys') or set()
    if lead_key in unlocked_keys:
        return False, ''
    if ent.get('limitReached', False):
        limit_val = ent.get('leadLimit', 0)
        return True, f'Plan lead limit reached ({ent.get("leadsUsed", 0)}/{limit_val}). Upgrade your plan to unlock more leads.'
    return True, f'Click "Unlock Contact" to use 1 of your {ent.get("leadsRemaining", 0)} remaining lead credits.'


def _check_is_free_owner(request, is_superadmin: bool, school=None) -> bool:
    is_free, _ = _get_owner_plan_info(request, is_superadmin, school=school)
    return is_free


def _no_store_json(payload: dict, status: int = 200) -> JsonResponse:
    resp = JsonResponse(payload, status=status)
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


def _get_base_queryset(request, is_superadmin: bool):
    init_default_stages_and_templates()
    trashed = request.GET.get('trashed') in ('1', 'true')
    if is_superadmin:
        _require_admin(request)
        qs = Lead.objects.filter(is_merged=False).select_related('school', 'assigned_to')
        return qs.filter(deleted_at__isnull=False) if trashed else qs.filter(deleted_at__isnull=True)
    else:
        u = _require_owner(request)
        school_id = request.GET.get('schoolId')

        # 1. Super Admin inspecting / impersonating the owner portal
        if u.role == 'admin':
            qs = Lead.objects.filter(is_merged=False).select_related('school', 'assigned_to')
            qs = qs.filter(deleted_at__isnull=False) if trashed else qs.filter(deleted_at__isnull=True)
            if school_id and str(school_id).isdigit():
                return qs.filter(school_id=int(school_id))
            return qs

        # Server-enforced owner verification gate: unverified/pending/rejected/suspended owners cannot view platform leads
        if getattr(u, 'owner_status', 'approved') != 'approved':
            raise ApiError(403, f'Your owner account is not verified yet (status: {u.owner_status}). Complete your profile and wait for Super Admin verification to view platform leads.')

        # 2. Real School Owner (or invited Team Member resolved to parent Owner):
        # STRICT PER-SCHOOL SECURITY CHECK: If schoolId is requested and owned, filter by that school!
        eff_owner = resolve_effective_owner(u)
        base = Lead.objects.filter(is_merged=False).select_related('school', 'assigned_to')
        base = base.filter(deleted_at__isnull=False) if trashed else base.filter(deleted_at__isnull=True)
        if school_id and str(school_id).isdigit():
            target_id = int(school_id)
            if School.objects.filter(pk=target_id, owner=eff_owner).exists():
                return base.filter(school_id=target_id)

        # Fallback to all schools owned by this owner
        owned_schools = School.objects.filter(owner=eff_owner)
        return base.filter(school__in=owned_schools)


# =============================================================================
# 1. Lead List & Add (Super Admin & Owner)
# =============================================================================

def handle_leads_list_or_create(request, is_superadmin: bool):
    if request.method == 'GET':
        qs = _get_base_queryset(request, is_superadmin)
        is_free, plan_info = _get_owner_plan_info(request, is_superadmin)

        stage = request.GET.get('stage')
        if stage:
            stages = [s.strip() for s in stage.split(',') if s.strip()]
            if stages:
                qs = qs.filter(stage__in=stages)

        source = request.GET.get('source')
        if source:
            qs = qs.filter(source=source)

        school_id = request.GET.get('schoolId')
        if school_id and school_id.isdigit():
            qs = qs.filter(school_id=int(school_id))

        billing_type = request.GET.get('billing_type')
        if billing_type:
            qs = qs.filter(billing_type=billing_type)

        priority = request.GET.get('priority')
        if priority:
            qs = qs.filter(priority=priority)

        if is_superadmin and request.GET.get('profile_only') in ('1', 'true'):
            qs = qs.filter(is_profile_counselling=True)

        if is_superadmin and request.GET.get('paid_status') in ('paid', 'unpaid'):
            from core.models import SchoolSubscription
            paid_school_ids = list(
                SchoolSubscription.objects.filter(status='active', plan__price__gt=0)
                .filter(Q(end_date__isnull=True) | Q(end_date__gt=timezone.now()))
                .values_list('school_id', flat=True)
            )
            if request.GET.get('paid_status') == 'paid':
                qs = qs.filter(school_id__in=paid_school_ids)
            else:
                qs = qs.exclude(school_id__in=paid_school_ids)

        q = (request.GET.get('q') or '').strip()
        if q:
            if is_free:
                # Never allow free-plan search oracle against hidden phone/email columns
                qs = qs.filter(
                    Q(parent_name__icontains=q)
                    | Q(child_name__icontains=q)
                    | Q(class_applying__icontains=q)
                    | Q(school__name__icontains=q)
                    | Q(school__city__icontains=q)
                )
            else:
                qs = qs.filter(
                    Q(parent_name__icontains=q)
                    | Q(child_name__icontains=q)
                    | Q(email__icontains=q)
                    | Q(phone__icontains=q)
                    | Q(school__name__icontains=q)
                )

        followup = request.GET.get('followup')
        today = date.today()
        if followup == 'today':
            qs = qs.filter(follow_up_date=today)
        elif followup == 'overdue':
            qs = qs.filter(follow_up_date__lt=today)
        elif followup == 'due_or_overdue':
            qs = qs.filter(follow_up_date__lte=today)

        noreply = request.GET.get('noreply')
        if noreply in ('1', 'true'):
            cutoff = timezone.now() - timedelta(hours=48)
            qs = qs.filter(stage='new', created_at__lte=cutoff)

        fmt = request.GET.get('format')
        d_map, p_map = get_stage_maps()

        # Export (CSV, XLSX, PDF, JSON) — strictly export ONLY leads the owner is entitled to access
        if fmt in ('csv', 'xlsx', 'excel', 'pdf', 'json'):
            if not is_superadmin and (is_free or not (plan_info.get('features') or {}).get('csv_export', True)):
                raise ApiError(403, 'Lead export is available exclusively to Paid Plan schools. Upgrade your plan to export full lead data.')
            export_cap = int((plan_info.get('limits') or {}).get('export_row_cap') or 1000)
            leads = qs.order_by('-created_at')[:min(export_cap, 2000)]
            headers = [
                'Lead ID', 'School Name', 'Parent Name', 'Child Name', 'Email', 'Phone',
                'Class Applying', 'Session', 'Source', 'Billing Type', 'Priority', 'Stage',
                'Paid/Unpaid', 'Follow-up Date', 'Created At',
            ]
            row_tuples = []
            json_records = []
            ent_cache: dict[int, dict] = {}
            for l in leads:
                if is_superadmin:
                    locked = False
                else:
                    if l.school_id not in ent_cache:
                        _, ent_cache[l.school_id] = _get_owner_plan_info(request, False, school=l.school)
                    locked, _ = _lead_is_locked_for_owner(l, ent_cache[l.school_id], False)
                    if locked:
                        continue
                d = lead_to_dict(l, is_staff=True, display_map=d_map, parent_map=p_map, is_free_owner=locked)
                json_records.append(d)
                row_tuples.append([
                    d['id'], d['schoolName'], d['parentName'], d['childName'],
                    d['email'], d['phone'], d['classApplying'], d['session'],
                    d['source'], d['billingType'], d['priority'], d['stageDisplay'],
                    'Paid' if d.get('ownerIsPaid') else 'Unpaid', d.get('followUpDate') or '', d['createdAt'][:19],
                ])
            from core.models import AuditLog
            from core.export_utils import export_rows_response
            AuditLog.objects.create(
                actor=request.me,
                action='lead_export',
                target_type='lead',
                target_id='bulk',
                meta={'format': fmt, 'count': len(row_tuples)},
            )
            return export_rows_response(fmt, 'gurukulgateway_leads', 'GurukulGateway Leads Export', headers, row_tuples, json_records)

        pub_ent = _public_entitlement(plan_info)

        # Board View
        view_mode = request.GET.get('view')
        if view_mode == 'board':
            leads = list(qs.order_by('-last_activity_at')[:500])
            columns = {k: [] for k in ['new', 'contacted', 'visit_planned', 'applied', 'admitted', 'lost']}
            ent_cache: dict[int, dict] = {}
            for l in leads:
                if is_superadmin:
                    locked, lock_reason = False, ''
                else:
                    if l.school_id not in ent_cache:
                        _, ent_cache[l.school_id] = _get_owner_plan_info(request, False, school=l.school)
                    locked, lock_reason = _lead_is_locked_for_owner(l, ent_cache[l.school_id], False)
                d = lead_to_dict(l, is_staff=True, display_map=d_map, parent_map=p_map, is_free_owner=locked)
                d['canUnlock'] = bool((not is_superadmin) and locked and (not is_free) and (not ent_cache.get(l.school_id, plan_info).get('limitReached', False)))
                if locked and lock_reason:
                    d['lockReason'] = lock_reason
                if l.stage in columns:
                    columns[l.stage].append(d)
                else:
                    columns['new'].append(d)

            board_data = []
            for stage_key in ['new', 'contacted', 'visit_planned', 'applied', 'admitted', 'lost']:
                board_data.append({
                    'stageKey': stage_key,
                    'stageDisplay': d_map.get(stage_key, stage_key.title()),
                    'count': len(columns[stage_key]),
                    'leads': columns[stage_key],
                })
            return _no_store_json({
                'success': True,
                'data': {
                    'board': board_data,
                    'isFreePlan': is_free,
                    'upgradeRequired': is_free or bool(pub_ent.get('limitReached', False)),
                    'planTier': 'free' if is_free else 'paid',
                    'planName': plan_info.get('name', 'Free Starter'),
                    'planStatus': plan_info.get('status', 'active'),
                    'planExpiresAt': plan_info.get('end_date'),
                    'entitlement': pub_ent,
                },
            })

        # Paged List View
        total = qs.count()
        page = max(1, int(request.GET.get('page') or 1))
        limit = min(100, max(1, int(request.GET.get('limit') or 25)))
        offset = (page - 1) * limit
        leads = qs.order_by('-last_activity_at')[offset : offset + limit]

        items = []
        ent_cache = {}
        for l in leads:
            if is_superadmin:
                locked, lock_reason = False, ''
                school_ent = plan_info
            else:
                if l.school_id not in ent_cache:
                    _, ent_cache[l.school_id] = _get_owner_plan_info(request, False, school=l.school)
                school_ent = ent_cache[l.school_id]
                locked, lock_reason = _lead_is_locked_for_owner(l, school_ent, False)
            d = lead_to_dict(l, is_staff=True, display_map=d_map, parent_map=p_map, is_free_owner=locked)
            d['isUnlocked'] = not locked
            d['canUnlock'] = bool((not is_superadmin) and locked and school_ent.get('is_paid', False) and (not school_ent.get('limitReached', False)))
            if locked and lock_reason:
                d['lockReason'] = lock_reason
            items.append(d)
        return _no_store_json({
            'success': True,
            'data': {
                'total': total,
                'totalLeadsCount': total,
                'page': page,
                'limit': limit,
                'items': items,
                'leads': items,
                'isFreePlan': is_free,
                'upgradeRequired': is_free or bool(pub_ent.get('limitReached', False)),
                'planTier': 'free' if is_free else 'paid',
                'planName': plan_info.get('name', 'Free Starter'),
                'planStatus': plan_info.get('status', 'active'),
                'planExpiresAt': plan_info.get('end_date'),
                'entitlement': pub_ent,
            },
        })

    elif request.method == 'POST':
        # Add manual lead
        body = json_body(request)
        school_id = body.get('schoolId')

        if is_superadmin:
            _require_admin(request)
            if not school_id:
                raise ApiError(400, 'School ID is required')
            school = School.objects.filter(pk=int(school_id)).first()
        else:
            u = _require_owner(request)
            if school_id:
                school = School.objects.filter(pk=int(school_id), owner=u).first()
            else:
                school = School.objects.filter(owner=u).order_by('id').first()
                if not school:
                    raise ApiError(400, 'School ID is required')

        if not school:
            raise ApiError(404, 'School not found')

        parent_name = (body.get('parentName') or '').strip()
        email = (body.get('email') or '').strip().lower()
        phone = (body.get('phone') or '').strip()
        if not parent_name or (not email and not phone):
            raise ApiError(400, 'Parent name and phone number or email are required')

        followup_date = None
        if body.get('followUpDate'):
            try:
                followup_date = datetime.strptime(body['followUpDate'][:10], '%Y-%m-%d').date()
            except ValueError:
                pass

        assigned_user = None
        if is_superadmin and body.get('assignedToId'):
            assigned_user = User.objects.filter(id=body['assignedToId']).first()

        lead = Lead.objects.create(
            school=school,
            source=body.get('source') or 'manual',
            parent_name=parent_name,
            phone=phone,
            email=email,
            child_name=(body.get('childName') or '').strip(),
            class_applying=(body.get('classApplying') or '').strip(),
            session=body.get('session') or '2027-28',
            message=(body.get('message') or '').strip(),
            stage=body.get('stage') or 'new',
            assigned_to=assigned_user,
            follow_up_date=followup_date,
        )

        author_name = f'{request.me.first_name} {request.me.last_name}'.strip() or request.me.email
        LeadEvent.objects.create(
            lead=lead,
            event_type='created',
            author_name=author_name,
            author_user=request.me,
            payload={'source': lead.source, 'note': 'Manual lead creation'},
        )

        AuditLog.objects.create(
            actor=request.me,
            action='lead_create_manual',
            target_type='lead',
            target_id=str(lead.id),
            meta={'school': school.name, 'source': lead.source, 'actor_name': author_name},
        )

        is_free_created = _check_is_free_owner(request, is_superadmin, school=school)
        return _no_store_json({'success': True, 'data': lead_to_dict(lead, is_staff=True, is_free_owner=is_free_created)}, status=201)

    return JsonResponse({'error': 'Method not allowed'}, status=405)


# =============================================================================
# 2. Lead Detail & Update
# =============================================================================

def handle_lead_detail_or_update(request, lead_id: str, is_superadmin: bool):
    qs = _get_base_queryset(request, is_superadmin)
    lead = qs.filter(id=lead_id).first()
    if not lead:
        raise ApiError(404, 'Lead not found')

    # Strict server-side plan & lead-limit check for THIS specific lead's school
    is_free, plan_info = _get_owner_plan_info(request, is_superadmin, school=lead.school)
    lead_locked, lock_reason = _lead_is_locked_for_owner(lead, plan_info, is_superadmin)
    pub_ent = _public_entitlement(plan_info)

    author_name = f'{request.me.first_name} {request.me.last_name}'.strip() or request.me.email

    if request.method == 'GET':
        events = list(lead.events.all().order_by('created_at'))
        timeline = []
        for ev in events:
            payload = ev.payload or {}
            if lead_locked and isinstance(payload, dict):
                from core.billing_service import scrub_pii_text
                sanitized_payload = {}
                for k, v in payload.items():
                    if k in ('phone', 'email', 'parentPhone', 'parentEmail'):
                        continue
                    sanitized_payload[k] = scrub_pii_text(v) if isinstance(v, str) else v
                payload = sanitized_payload
            timeline.append({
                'id': ev.id,
                'eventType': ev.event_type,
                'authorName': ev.author_name,
                'payload': payload,
                'createdAt': ev.created_at.isoformat(),
            })

        data = lead_to_dict(lead, is_staff=True, is_free_owner=lead_locked)
        data['timeline'] = timeline
        data['isFreePlan'] = is_free
        data['isUnlocked'] = not lead_locked
        data['canUnlock'] = bool((not is_superadmin) and lead_locked and (not is_free) and (not plan_info.get('limitReached', False)))
        if lead_locked and lock_reason:
            data['lockReason'] = lock_reason

        # Potential duplicates at same school
        dupes = Lead.objects.filter(
            school=lead.school, is_merged=False
        ).exclude(id=lead.id).filter(
            Q(email__iexact=lead.email) | (Q(phone=lead.phone) & ~Q(phone=''))
        )[:5]
        data['duplicates'] = [
            {
                'id': d.id,
                'parentName': d.parent_name,
                'childName': d.child_name,
                'stage': d.stage,
                'source': d.source,
                'createdAt': d.created_at.isoformat(),
            }
            for d in dupes
        ]

        return _no_store_json({
            'success': True,
            'data': {
                **data,
                'lead': data,
                'events': timeline,
                'possibleDuplicates': data.get('duplicates', []),
                'isFreePlan': is_free,
                'upgradeRequired': is_free or bool(plan_info.get('limitReached', False)),
                'planTier': 'free' if is_free else 'paid',
                'planName': plan_info.get('name', 'Free Starter'),
                'planExpiresAt': plan_info.get('end_date'),
                'entitlement': pub_ent,
            }
        })

    elif request.method == 'PATCH':
        body = json_body(request)

        # 1. Stage change
        if 'stage' in body:
            new_stage = body['stage']
            if is_free and new_stage != 'new':
                raise ApiError(403, 'Stage progression is locked on the Free Starter plan. Upgrade to a Paid Plan to advance leads.')
            lost_reason = body.get('lostReason', '')
            try:
                record_stage_change(lead, new_stage, author_name, request.me, lost_reason)
            except ValueError as e:
                raise ApiError(400, str(e))

        # 2. Follow-up date
        if 'followUpDate' in body:
            val = body['followUpDate']
            followup_date = None
            if val:
                try:
                    followup_date = datetime.strptime(val[:10], '%Y-%m-%d').date()
                except ValueError:
                    pass
            record_lead_followup(lead, followup_date, author_name, request.me)

        # 3. Assigned to (Super Admin only)
        if is_superadmin and 'assignedToId' in body:
            aid = body['assignedToId']
            assigned_user = User.objects.filter(id=aid).first() if aid else None
            record_lead_assignment(lead, assigned_user, author_name, request.me)

        # 4. Direct Call Log (Mandatory result & structured logging)
        if 'callLog' in body:
            cl = body['callLog']
            result = cl.get('result', '')
            decision_due = cl.get('decisionDueDate')
            rejection_reason = cl.get('rejectionReason', '')
            notes = cl.get('notes', '')
            record_lead_call(lead, result, decision_due, rejection_reason, notes, author_name, request.me)

        # 5. Manual Entry (Outside call, custom tag, backdated entry, internal flag)
        if 'manualEntry' in body:
            me = body['manualEntry']
            entry_type = me.get('entryType', 'contact_outside_call')
            entry_date = me.get('entryDate')
            notes = me.get('notes', '')
            tag = me.get('tag', '')
            record_lead_manual_entry(lead, entry_type, entry_date, notes, tag, author_name, request.me)

        # 6. Note
        if body.get('note'):
            record_lead_note(lead, body['note'], author_name, request.me)

        # 7. Outbound Reply
        if body.get('replied'):
            rep = body['replied']
            channel = rep.get('channel', 'Manual')
            tmpl_name = rep.get('templateName', 'Custom')
            text = rep.get('text', '')
            record_lead_reply(lead, channel, tmpl_name, text, author_name, request.me)

        # Refetch
        lead.refresh_from_db()
        d = lead_to_dict(lead, is_staff=True, is_free_owner=is_free)
        return _no_store_json({'success': True, 'data': {**d, 'lead': d, 'isFreePlan': is_free, 'upgradeRequired': is_free}})

    elif request.method == 'DELETE':
        from core.models import AuditLog
        permanent = request.GET.get('permanent') in ('1', 'true')
        if permanent:
            if not is_superadmin:
                raise ApiError(403, 'Only Super Admin can permanently delete leads.')
            lid = lead.id
            pname = lead.parent_name
            lead.delete()
            AuditLog.objects.create(
                actor=request.me,
                action='lead_delete_forever',
                target_type='lead',
                target_id=lid,
                meta={'parentName': pname},
            )
            return _no_store_json({'success': True, 'deletedForever': True})
        lead.deleted_at = timezone.now()
        lead.deleted_by = request.me
        lead.save(update_fields=['deleted_at', 'deleted_by', 'updated_at'])
        LeadEvent.objects.create(
            lead=lead, event_type='trashed', author_name=author_name, author_user=request.me,
            payload={'note': 'Moved to Trash'},
        )
        AuditLog.objects.create(
            actor=request.me,
            action='lead_trash',
            target_type='lead',
            target_id=lead.id,
            meta={'parentName': lead.parent_name},
        )
        return _no_store_json({'success': True, 'trashed': True})

    return JsonResponse({'error': 'Method not allowed'}, status=405)


def handle_lead_restore(request, lead_id: str, is_superadmin: bool):
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    from core.models import AuditLog
    if is_superadmin:
        _require_admin(request)
        lead = Lead.objects.filter(id=lead_id, deleted_at__isnull=False).first()
    else:
        u = _require_owner(request)
        if getattr(u, 'owner_status', 'approved') != 'approved':
            raise ApiError(403, 'Owner verification required.')
        owned_schools = School.objects.filter(owner=u)
        lead = Lead.objects.filter(id=lead_id, school__in=owned_schools, deleted_at__isnull=False).first()
    if not lead:
        raise ApiError(404, 'Trashed lead not found')
    lead.deleted_at = None
    lead.deleted_by = None
    lead.save(update_fields=['deleted_at', 'deleted_by', 'updated_at'])
    author_name = f'{request.me.first_name} {request.me.last_name}'.strip() or request.me.email
    LeadEvent.objects.create(
        lead=lead, event_type='restored', author_name=author_name, author_user=request.me,
        payload={'note': 'Restored from Trash'},
    )
    AuditLog.objects.create(
        actor=request.me,
        action='lead_restore',
        target_type='lead',
        target_id=lead.id,
        meta={'parentName': lead.parent_name},
    )
    return _no_store_json({'success': True, 'restored': True})


def handle_lead_revert_admission(request, lead_id: str, is_superadmin: bool):
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    qs = _get_base_queryset(request, is_superadmin)
    lead = qs.filter(id=lead_id).first()
    if not lead:
        raise ApiError(404, 'Lead not found')
    body = json.loads(request.body or '{}')
    reason = str(body.get('reason') or 'Admission reverted').strip()
    revert_to = str(body.get('revertTo') or 'follow_up').strip()
    prev_stage = lead.stage
    lead.stage = revert_to
    if lead.commission_status in ('pending', 'paid'):
        lead.commission_status = 'reversed'
        lead.commission_reversal_reason = reason
    lead.save(update_fields=['stage', 'commission_status', 'commission_reversal_reason', 'updated_at'])
    author_name = f'{request.me.first_name} {request.me.last_name}'.strip() or request.me.email
    LeadEvent.objects.create(
        lead=lead, event_type='admission_reverted', author_name=author_name, author_user=request.me,
        payload={'prevStage': prev_stage, 'revertTo': revert_to, 'reason': reason, 'commissionStatus': lead.commission_status},
    )
    from core.models import AuditLog
    AuditLog.objects.create(
        actor=request.me,
        action='revert_admission',
        target_type='lead',
        target_id=lead.id,
        meta={'prevStage': prev_stage, 'revertTo': revert_to, 'reason': reason, 'commissionStatus': lead.commission_status},
    )
    return _no_store_json({'success': True, 'stage': lead.stage, 'commissionStatus': lead.commission_status})


# =============================================================================
# 3. Lead Merge & Bulk Stage Change
# =============================================================================

def handle_lead_merge(request, lead_id: str, is_superadmin: bool):
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)

    qs = _get_base_queryset(request, is_superadmin)
    source_lead = qs.filter(id=lead_id).first()
    if not source_lead:
        raise ApiError(404, 'Lead not found')

    body = json_body(request)
    into_id = body.get('intoId')
    if not into_id:
        raise ApiError(400, 'Target lead ID (intoId) is required')

    target_lead = qs.filter(id=into_id).first()
    if not target_lead:
        raise ApiError(404, 'Target lead not found or not owned by school')

    author_name = f'{request.me.first_name} {request.me.last_name}'.strip() or request.me.email
    try:
        merge_leads(source_lead, target_lead, author_name, request.me)
    except ValueError as e:
        raise ApiError(400, str(e))

    return JsonResponse({'success': True, 'message': 'Leads merged successfully'})


def handle_leads_bulk(request, is_superadmin: bool):
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)

    body = json_body(request)
    ids = body.get('ids', [])
    stage = body.get('stage')
    lost_reason = body.get('lostReason', '')

    if not ids or not isinstance(ids, list):
        raise ApiError(400, 'ids array is required')
    if len(ids) > 100:
        raise ApiError(400, 'Cannot bulk update more than 100 leads at once')
    if not stage:
        raise ApiError(400, 'stage is required')

    qs = _get_base_queryset(request, is_superadmin).filter(id__in=ids)

    # Free plan check for bulk stage movement
    if not is_superadmin and stage != 'new':
        u = getattr(request, 'me', None)
        if u and u.role != 'admin':
            from core.billing_service import get_school_plan
            for lead in qs:
                p_info = get_school_plan(lead.school)
                can_see = p_info.get('features', {}).get('see_contacts', False) or p_info.get('is_paid', False)
                if not can_see:
                    raise ApiError(403, 'Bulk stage progression is locked on the Free Starter plan. Upgrade to a Paid Plan to advance leads.')
    author_name = f'{request.me.first_name} {request.me.last_name}'.strip() or request.me.email

    updated_count = 0
    for lead in qs:
        try:
            record_stage_change(lead, stage, author_name, request.me, lost_reason)
            updated_count += 1
        except ValueError:
            pass

    return JsonResponse({
        'success': True,
        'message': f'Bulk updated {updated_count} leads to {stage}',
        'count': updated_count,
    })


# =============================================================================
# 4. Reports (Funnel, Source, City, Response Times, Slow Schools)
# =============================================================================

def handle_leads_reports(request, is_superadmin: bool):
    if request.method != 'GET':
        return JsonResponse({'error': 'Method not allowed'}, status=405)

    qs = _get_base_queryset(request, is_superadmin)

    days = int(request.GET.get('days') or 30)
    cutoff = timezone.now() - timedelta(days=days)
    period_qs = qs.filter(created_at__gte=cutoff)

    # 1. Funnel (Stages)
    stage_counts = {k: 0 for k in ['new', 'contacted', 'visit_planned', 'applied', 'admitted', 'lost']}
    for item in period_qs.values('stage').annotate(cnt=Count('id')):
        if item['stage'] in stage_counts:
            stage_counts[item['stage']] = item['cnt']

    d_map, _ = get_stage_maps()
    funnel = [
        {'stage': s, 'label': d_map.get(s, s.title()), 'count': stage_counts[s]}
        for s in ['new', 'contacted', 'visit_planned', 'applied', 'admitted', 'lost']
    ]

    # 2. Source Breakdown
    source_counts = list(
        period_qs.values('source').annotate(count=Count('id')).order_by('-count')
    )

    # 3. City Breakdown
    city_counts = list(
        period_qs.values('school__city').annotate(count=Count('id')).order_by('-count')[:10]
    )

    # 4. Response Time Metrics
    responded = period_qs.filter(first_response_time__isnull=False)
    times = list(responded.values_list('first_response_time', flat=True))

    avg_minutes = 0
    median_minutes = 0
    within_24h_pct = 0.0

    if times:
        avg_minutes = round(sum(times) / len(times) / 60.0, 1)
        sorted_times = sorted(times)
        mid = len(sorted_times) // 2
        median_minutes = round(sorted_times[mid] / 60.0, 1)

        within_24h = sum(1 for t in times if t <= 86400)
        within_24h_pct = round((within_24h / len(times)) * 100.0, 1)

    # 5. Overdue and 48h unreplied
    cutoff_48h = timezone.now() - timedelta(hours=48)
    no_reply_48h = period_qs.filter(stage='new', created_at__lte=cutoff_48h).count()
    overdue_followups = period_qs.filter(follow_up_date__lt=date.today()).count()

    # 6. Schools sitting on new leads (sorted by oldest new lead)
    slow_schools = []
    if is_superadmin:
        unreplied_leads = (
            Lead.objects.filter(is_merged=False, stage='new')
            .values('school_id', 'school__name', 'school__city')
            .annotate(new_count=Count('id'))
            .order_by('-new_count')[:15]
        )
        for s in unreplied_leads:
            oldest = (
                Lead.objects.filter(school_id=s['school_id'], is_merged=False, stage='new')
                .order_by('created_at')
                .first()
            )
            age_hours = round((timezone.now() - oldest.created_at).total_seconds() / 3600.0, 1) if oldest else 0
            slow_schools.append({
                'schoolId': s['school_id'],
                'schoolName': s['school__name'],
                'city': s['school__city'],
                'newLeadsCount': s['new_count'],
                'oldestHours': age_hours,
            })

    return JsonResponse({
        'success': True,
        'data': {
            'days': days,
            'totalLeads': period_qs.count(),
            'funnel': funnel,
            'bySource': source_counts,
            'byCity': [{'city': c['school__city'], 'count': c['count']} for c in city_counts],
            'responseTime': {
                'avgMinutes': avg_minutes,
                'medianMinutes': median_minutes,
                'within24hPercent': within_24h_pct,
            },
            'noReply48hCount': no_reply_48h,
            'overdueFollowups': overdue_followups,
            'slowSchools': slow_schools,
        },
    })


# =============================================================================
# 5. Reply Templates & Stage Names
# =============================================================================

def handle_leads_templates(request, is_superadmin: bool):
    init_default_stages_and_templates()
    if request.method == 'GET':
        if is_superadmin:
            _require_admin(request)
            templates = LeadTemplate.objects.all().order_by('created_at')
        else:
            u = _require_owner(request)
            # Shared templates + templates for owner's schools
            templates = LeadTemplate.objects.filter(
                Q(school__isnull=True) | Q(school__owner=u)
            ).order_by('created_at')

        items = [
            {
                'id': t.id,
                'name': t.name,
                'body': t.body,
                'isShared': t.school_id is None,
                'schoolId': t.school_id,
                'schoolName': t.school.name if t.school else 'All Schools (Shared)',
            }
            for t in templates
        ]
        return JsonResponse({'success': True, 'data': items})

    elif request.method == 'POST':
        body = json_body(request)
        name = (body.get('name') or '').strip()
        template_body = (body.get('body') or '').strip()
        if not name or not template_body:
            raise ApiError(400, 'Name and template body are required')

        school = None
        if is_superadmin:
            _require_admin(request)
            if body.get('schoolId'):
                school = School.objects.filter(pk=int(body['schoolId'])).first()
        else:
            u = _require_owner(request)
            school_id = body.get('schoolId')
            if school_id:
                school = School.objects.filter(pk=int(school_id), owner=u).first()
                if not school:
                    raise ApiError(404, 'School not found')

        t = LeadTemplate.objects.create(
            name=name,
            body=template_body,
            school=school,
            created_by=request.me,
        )
        return JsonResponse({
            'success': True,
            'data': {
                'id': t.id,
                'name': t.name,
                'body': t.body,
                'isShared': t.school_id is None,
                'schoolId': t.school_id,
            },
        }, status=201)

    return JsonResponse({'error': 'Method not allowed'}, status=405)


def handle_leads_template_delete(request, template_id: str, is_superadmin: bool):
    if request.method != 'DELETE':
        return JsonResponse({'error': 'Method not allowed'}, status=405)

    if is_superadmin:
        _require_admin(request)
        t = LeadTemplate.objects.filter(id=template_id).first()
    else:
        u = _require_owner(request)
        # Owners can only delete templates belonging to their schools (not shared)
        t = LeadTemplate.objects.filter(id=template_id, school__owner=u).first()

    if not t:
        raise ApiError(404, 'Template not found or cannot be deleted')

    t.delete()
    return JsonResponse({'success': True, 'message': 'Template deleted'})


def handle_leads_stages(request, is_superadmin: bool):
    init_default_stages_and_templates()
    if request.method == 'GET':
        configs = list(LeadStageConfig.objects.all().order_by('order'))
        return JsonResponse({
            'success': True,
            'data': [
                {
                    'stageKey': c.stage_key,
                    'displayName': c.display_name,
                    'parentLabel': c.parent_label,
                    'order': c.order,
                }
                for c in configs
            ],
        })

    elif request.method == 'PUT':
        if not is_superadmin:
            raise ApiError(403, 'Only Super Admin can rename stage labels')
        _require_admin(request)
        body = json_body(request)
        stages_data = body.get('stages', [])
        if not isinstance(stages_data, list):
            raise ApiError(400, 'stages must be a list')

        for item in stages_data:
            s_key = item.get('stageKey')
            if s_key:
                cfg = LeadStageConfig.objects.filter(stage_key=s_key).first()
                if cfg:
                    if item.get('displayName'):
                        cfg.display_name = item['displayName'].strip()
                    if item.get('parentLabel'):
                        cfg.parent_label = item['parentLabel'].strip()
                    cfg.save()

        AuditLog.objects.create(
            actor=request.me,
            action='lead_stage_rename',
            target_type='lead_stages',
            target_id='config',
            meta={'updated': len(stages_data), 'actor': request.me.email},
        )

        return JsonResponse({'success': True, 'message': 'Stages updated successfully'})

    return JsonResponse({'error': 'Method not allowed'}, status=405)


# =============================================================================
# 6. Parent Lead Endpoint (GET /api/leads/mine)
# =============================================================================

def handle_parent_my_leads(request):
    """Parent view: returns plain-language stage labels only, no notes/assignment."""
    if request.method != 'GET':
        return JsonResponse({'error': 'Method not allowed'}, status=405)

    u = getattr(request, 'me', None) or authenticate(request)
    request.me = u
    if not u:
        raise ApiError(401, 'Please sign in to view your enquiries and applications')

    leads = Lead.objects.filter(
        Q(linked_user=u) | Q(email__iexact=u.email),
        is_merged=False,
    ).select_related('school').order_by('-last_activity_at')

    d_map, p_map = get_stage_maps()
    items = [lead_to_dict(l, is_staff=False, display_map=d_map, parent_map=p_map) for l in leads]

    return JsonResponse({'success': True, 'data': {'count': len(items), 'leads': items}})


# =============================================================================
# View Wrappers for URLs
# =============================================================================

def sa_leads(request):
    return handle_leads_list_or_create(request, is_superadmin=True)

def sa_lead_detail(request, id: str):
    return handle_lead_detail_or_update(request, id, is_superadmin=True)

def sa_lead_restore(request, id: str):
    return handle_lead_restore(request, id, is_superadmin=True)

def sa_lead_revert_admission(request, id: str):
    return handle_lead_revert_admission(request, id, is_superadmin=True)

def sa_lead_merge(request, id: str):
    return handle_lead_merge(request, id, is_superadmin=True)

def sa_leads_bulk(request):
    return handle_leads_bulk(request, is_superadmin=True)

def sa_leads_reports(request):
    return handle_leads_reports(request, is_superadmin=True)

def sa_leads_templates(request):
    return handle_leads_templates(request, is_superadmin=True)

def sa_leads_template_delete(request, id: str):
    return handle_leads_template_delete(request, id, is_superadmin=True)

def sa_leads_stages(request):
    return handle_leads_stages(request, is_superadmin=True)


def owner_leads(request):
    return handle_leads_list_or_create(request, is_superadmin=False)

def owner_lead_detail(request, id: str):
    return handle_lead_detail_or_update(request, id, is_superadmin=False)

def owner_lead_restore(request, id: str):
    return handle_lead_restore(request, id, is_superadmin=False)

def owner_lead_revert_admission(request, id: str):
    return handle_lead_revert_admission(request, id, is_superadmin=False)

def owner_lead_unlock(request, id: str):
    """POST /api/owner/leads/<id>/unlock — atomically unlock a lead's contact details within plan limit."""
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    qs = _get_base_queryset(request, is_superadmin=False)
    lead = qs.filter(id=id).first()
    if not lead:
        raise ApiError(404, 'Lead not found')
    from core.billing_service import unlock_lead_for_school
    unlocked, ent, msg = unlock_lead_for_school(lead.school, lead, actor=request.me)
    pub_ent = _public_entitlement(ent)
    if not unlocked:
        return _no_store_json({
            'success': False,
            'error': msg,
            'upgradeRequired': True,
            'limitReached': bool(pub_ent.get('limitReached', False)),
            'entitlement': pub_ent,
        }, status=403)
    d = lead_to_dict(lead, is_staff=True, is_free_owner=False)
    d['isUnlocked'] = True
    d['canUnlock'] = False
    return _no_store_json({
        'success': True,
        'message': msg,
        'data': {
            **d,
            'lead': d,
            'entitlement': pub_ent,
        },
    })

def owner_lead_merge(request, id: str):
    return handle_lead_merge(request, id, is_superadmin=False)

def owner_leads_bulk(request):
    return handle_leads_bulk(request, is_superadmin=False)

def owner_leads_reports(request):
    return handle_leads_reports(request, is_superadmin=False)

def owner_leads_templates(request):
    return handle_leads_templates(request, is_superadmin=False)

def owner_leads_template_delete(request, id: str):
    return handle_leads_template_delete(request, id, is_superadmin=False)


def public_lead_submit(request):
    """Public lead & school admission enquiry submission handler."""
    if request.method != 'POST':
        raise ApiError(405, 'POST required')
    data = json_body(request)

    # 1. School Resolution
    school_id = data.get('school_id') or data.get('schoolId')
    school = None
    if school_id:
        school = School.objects.filter(pk=school_id).first()
    if not school and data.get('school_slug'):
        school = School.objects.filter(slug=data.get('school_slug')).first()
    if not school:
        school = School.objects.filter(status='approved').first() or School.objects.first()

    # 2. Contact & Student Details
    parent_name = str(data.get('parent_name') or data.get('name') or 'Prospective Parent').strip()
    phone = str(data.get('phone') or '').strip()
    email = str(data.get('email') or '').strip().lower()
    student_name = str(data.get('student_name') or data.get('child_name') or '').strip()
    class_seeking = str(data.get('class_seeking') or data.get('classApplying') or 'Class 1').strip()
    message = str(data.get('message') or '').strip()
    source = str(data.get('source') or 'enquiry').strip()
    country = str(data.get('country') or 'India').strip()
    state = str(data.get('state') or (school.state if school else '')).strip()
    city = str(data.get('city') or (school.city if school else '')).strip()

    # 3. Authenticate or Auto-Register Parent Account
    user = None
    try:
        user = authenticate(request)
    except Exception:
        user = None

    if not user and email:
        user = User.objects.filter(email__iexact=email).first()
        if not user:
            # Register parent account
            parts = parent_name.split(' ', 1)
            first_name = parts[0]
            last_name = parts[1] if len(parts) > 1 else ''
            user = User.objects.create(
                first_name=first_name,
                last_name=last_name,
                email=email,
                phone=phone,
                role='parent',
                email_verified=True,
                status='active',
            )
            pwd = data.get('password') or 'Gurukul@2026'
            user.password_hash = hash_password(pwd)
            user.save()

    # 4. Provision Child Profile
    if user and student_name:
        child = ChildProfile.objects.filter(parent=user, name__iexact=student_name).first()
        if not child:
            ChildProfile.objects.create(
                parent=user,
                name=student_name,
                class_applying=class_seeking,
                gender='Co-ed',
            )

    # 5. Build Formatted Enquiry Message
    enquiry_msg = f"[Student: {student_name or 'Applicant'}, City: {city or 'N/A'}, State: {state or 'N/A'}, Country: {country}] {message}".strip()

    enquiry = Enquiry.objects.create(
        school=school,
        parent_name=parent_name,
        email=email or None,
        phone=phone,
        class_applying=class_seeking,
        message=enquiry_msg,
        status='new',
    )

    # 6. Deduplication & Lead Syncing (DONT REPEAT INFORMATION)
    lead = None
    if email and school:
        lead = Lead.objects.filter(school=school, email__iexact=email, is_merged=False).first()

    if lead:
        # Update existing lead for this school
        lead.linked_enquiry = enquiry
        if user and not lead.linked_user:
            lead.linked_user = user
        if not lead.phone and phone:
            lead.phone = phone
        if not lead.parent_name and parent_name:
            lead.parent_name = parent_name
        if not lead.child_name and student_name:
            lead.child_name = student_name
        lead.class_applying = class_seeking
        lead.last_activity_at = timezone.now()
        lead.save()
        LeadEvent.objects.create(
            lead=lead,
            author_name=parent_name,
            author_user=user,
            event_type='reply',
            payload={'note': f'Parent submitted follow-up admission enquiry for {school.name if school else "school"}.'},
        )
    else:
        # Create new verified Lead for this school
        has_specific_school = bool(data.get('school_id') or data.get('schoolId') or data.get('school_slug'))
        lead = Lead.objects.create(
            school=school,
            source=source if source in ('enquiry', 'application', 'callback', 'counselling', 'website', 'app', 'ads', 'whatsapp', 'call', 'walk-in') else 'enquiry',
            billing_type=str(data.get('billing_type') or 'subscription'),
            priority=str(data.get('priority') or 'warm'),
            is_profile_counselling=has_specific_school,
            parent_name=parent_name,
            phone=phone,
            email=email,
            child_name=student_name,
            class_applying=class_seeking,
            message=enquiry_msg,
            stage='new',
            linked_enquiry=enquiry,
            linked_user=user,
        )
        LeadEvent.objects.create(
            lead=lead,
            author_name=parent_name,
            author_user=user,
            event_type='created',
            payload={'note': f'New admission enquiry submitted from school profile for {school.name if school else "school"}.'},
        )
    from .mail import get_channel_counsellor_emails, resolve_gg_counselling_channel
    has_specific_school = bool(data.get('school_id') or data.get('schoolId') or data.get('school_slug'))
    chan_key = resolve_gg_counselling_channel(
        school=school,
        school_type=str(data.get('school_type') or data.get('schoolType') or ''),
        source_page=source,
        is_profile=has_specific_school,
    )
    email_result = None
    if email:
        try:
            from .email_templates_service import send_templated_email
            from django.utils import timezone as dj_tz
            from . import conf as app_conf
            is_general_counselling = ('counsel' in source.lower()) or (not has_specific_school)
            tpl_key = 'homepage_counseling_success' if is_general_counselling else 'counseling_booked'
            site_url = (app_conf.FRONTEND_URL or 'https://gurukulgateway.com').rstrip('/')
            school_label = (
                school.name if (has_specific_school and school)
                else (f'School Admissions in {city}' if city else 'Gurukul Gateway School Admissions')
            )
            email_result = send_templated_email(
                key=tpl_key,
                to_email=email,
                channel=chan_key,
                context={
                    'student_name': student_name or parent_name,
                    'college_name': school_label,
                    'counselor_name': 'Gurukul Gateway Admissions Team',
                    'session_date': dj_tz.localdate().strftime('%d %b %Y'),
                    'session_time': 'Within 24 hours',
                    'meeting_link': f'{site_url}/counselling',
                    'profile_url': f'{site_url}/schools/{school.slug}' if (has_specific_school and school) else f'{site_url}/explore-schools',
                },
            )
        except Exception as exc:
            import logging
            logging.getLogger('gurukul').exception('public_lead_submit email send failed: %s', exc)
            email_result = {'sent': False, 'mode': 'error', 'error': str(exc)}

    # 6b. In-app bell notifications & emails for Super Admin + School Owner + Channel Counsellor Desk
    try:
        from .notify import admin_emails, notify, notify_admins, owner_recipients, send_all
        s_label = school.name if school else 'General Counselling'
        n_body = f"{parent_name} ({phone}) submitted an enquiry for {s_label} • Class: {class_seeking or 'N/A'} • City: {city or 'India'}"
        notify_admins(
            'lead.submitted',
            f"New Enquiry: {s_label}",
            n_body,
            '/super-admin/leads',
            meta={'leadId': lead.id if lead else None, 'schoolId': school.id if school else None, 'channel': chan_key},
        )
        notified = set()
        if school and getattr(school, 'owner_id', None):
            notify(
                school.owner_id,
                'lead.received',
                f"New Admission Enquiry for {school.name}",
                n_body,
                '/owner/leads',
                meta={'leadId': lead.id if lead else None, 'schoolId': school.id},
            )
            o_recips = owner_recipients(school)
            send_all(
                o_recips,
                f"New Admission Enquiry: {school.name}",
                f"Hello,\n\nYou have received a new admission enquiry on GurukulGateway.\n\n{n_body}\nMessage: {message or 'N/A'}\n\nView it in your Owner Panel: /owner/leads\n\n- GurukulGateway",
                reply_to=(email or '').strip() or None,
                channel=chan_key,
            )
            notified.update(e.strip().lower() for e in o_recips if e)
        a_recips = [a for a in admin_emails() if a and a.strip().lower() not in notified]
        send_all(
            a_recips,
            f"New Lead / Enquiry: {s_label}",
            f"New lead received on GurukulGateway ({chan_key}):\n\n{n_body}\nEmail: {email or 'N/A'}\nMessage: {message or 'N/A'}\n\nReview in Super Admin: /super-admin/leads",
            reply_to=(email or '').strip() or None,
            channel=chan_key,
        )
        notified.update(e.strip().lower() for e in a_recips if e)
        lead_low = (email or '').strip().lower()
        c_recips = [c for c in get_channel_counsellor_emails(chan_key) if c.lower() not in notified and c.lower() != lead_low]
        if c_recips:
            send_all(
                c_recips,
                f"[{chan_key.replace('_', ' ').title()} Desk] New Lead: {s_label}",
                f"Dedicated Counselling Stream Alert ({chan_key}):\n\n{n_body}\nEmail: {email or 'N/A'}\nMessage: {message or 'N/A'}\n\nReview in Super Admin: /super-admin/leads",
                reply_to=(email or '').strip() or None,
                channel=chan_key,
            )
    except Exception:
        pass

    # 7. Create or link Admission Application (so it shows in Admission Applications & Student Tracker)
    from .models import Admission
    admission = None
    if user and school:
        admission = Admission.objects.filter(school=school, applicant=user).first()
        if not admission:
            admission = Admission.objects.create(
                school=school,
                applicant=user,
                student_name=student_name or 'Student Applicant',
                dob=date(2015, 1, 1),
                gender='Co-ed',
                class_applying=class_seeking,
                session='2027-28',
                guardian_name=parent_name,
                relation='Parent',
                phone=phone,
                email=email,
                address=city or (school.city if school else '') or 'India',
                message=enquiry_msg,
                status='submitted',
                payment_status='not_required',
                fee_amount=0,
                child=child if 'child' in locals() else None,
            )
        if lead and not lead.linked_admission:
            lead.linked_admission = admission
            lead.save(update_fields=['linked_admission'])

    school_title = school.name if school else 'the school'
    resp = JsonResponse({
        'success': True,
        'id': str(enquiry.pk),
        'leadId': lead.id if lead else None,
        'emailDelivery': email_result,
        'message': f'Admission enquiry for {school_title} submitted successfully!',
        'user': {
            'id': str(user.id),
            'name': f'{user.first_name} {user.last_name}'.strip(),
            'email': user.email,
            'phone': user.phone,
        } if user else None,
    })

    if user and (not getattr(request, 'user', None) or not request.user.is_authenticated):
        try:
            start_session(request, resp, user)
        except Exception:
            pass

    return resp

