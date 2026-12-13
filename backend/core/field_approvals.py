"""
Field-level school profile approval engine & API views for GurukulGateway.

Guarantees:
1. Only fields actually changed compared to the currently approved School record are submitted.
2. Each changed field gets its own persistent SchoolFieldApproval record with revision history.
3. Super Admin approval atomically applies ONLY approved fields to the live School DB record
   (preserving unrelated fields), clears caches, writes AuditLog, and notifies the owner.
4. Rejection / Revision Requested never alters live values and lets the owner resubmit a new revision
   without overwriting historical records.
"""
import secrets
from datetime import datetime, timedelta

from django.core.cache import cache
from django.db import transaction
from django.db.models import Count, Max, Q
from django.http import JsonResponse
from django.utils import timezone

from .errors import ApiError
from .helpers import snake
from .mail import send_school_edits_approved_email, send_school_edits_rejected_email
from .models import School, SchoolFieldApproval
from .notify import notify_field_changes_submitted, notify_field_decision
from .panel_services import audit, vset
from .serializers import clear_request_display_cache, school_json
from .validators import json_body


FIELD_LABELS: dict[str, str] = {
    'name': 'School Name',
    'description': 'School Description',
    'about': 'About School',
    'fee_min': 'Minimum Annual Fees',
    'fee_max': 'Maximum Annual Fees',
    'application_fee': 'Application Fee',
    'fees_note': 'Fee Structure Note',
    'phone': 'Contact Number',
    'email': 'Official Email',
    'website': 'Website URL',
    'address': 'Complete Address',
    'area': 'Area / Locality',
    'locality': 'Locality',
    'district': 'District',
    'city': 'City',
    'state': 'State',
    'pincode': 'Pincode',
    'boards': 'Boards & Affiliations',
    'classes': 'Classes Offered',
    'class_levels': 'Class Levels',
    'gender': 'Gender Type',
    'medium': 'Medium of Instruction',
    'hostel': 'Hostel Facility',
    'boarding_type': 'Boarding Type',
    'facilities': 'Facilities',
    'highlights': 'Key Highlights',
    'languages': 'Languages Taught',
    'admissions_open': 'Admissions Open',
    'admission_steps': 'Admission Information / Steps',
    'documents_required': 'Required Documents',
    'documents_optional': 'Optional Documents',
    'founded': 'Year Founded',
    'student_teacher_ratio': 'Student-Teacher Ratio',
    'campus_size': 'Campus Size',
    'academic_session': 'Academic Session',
    'school_timing': 'School Timing',
    'affiliation_no': 'Affiliation Number',
    'awards': 'Awards & Recognition',
    'student_count': 'Total Students',
    'teacher_count': 'Total Teachers',
    'faqs': 'FAQs',
    'gallery': 'Gallery Photos',
    'videos': 'Videos',
    'alumni': 'Notable Alumni',
    'results': 'Board Results',
    'social': 'Social Links',
}

# Fields that map camelCase -> snake_case and are allowed to be applied to School
LOCKED_IDENTITY_FIELDS = {'name', 'city', 'state', 'district', 'type', 'branch_name', 'is_main_campus', 'udise_code'}


def label_for_field(field_name: str) -> str:
    sn = snake(field_name)
    if sn in FIELD_LABELS:
        return FIELD_LABELS[sn]
    return sn.replace('_', ' ').strip().title()


def normalize_for_compare(value):
    """Canonical representation so unchanged fields (e.g. '150000' vs 150000, '' vs None, whitespace) do not produce false diffs."""
    if value is None:
        return None
    if isinstance(value, bool):
        return value
    if isinstance(value, (int, float)):
        return float(value) if isinstance(value, float) and not value.is_integer() else int(value)
    if isinstance(value, str):
        s = value.strip()
        return None if s == '' else s
    if isinstance(value, list):
        cleaned = [normalize_for_compare(x) for x in value]
        cleaned = [x for x in cleaned if x is not None]
        return cleaned if cleaned else None
    if isinstance(value, dict):
        cleaned = {str(k): normalize_for_compare(v) for k, v in sorted(value.items())}
        cleaned = {k: v for k, v in cleaned.items() if v is not None}
        return cleaned if cleaned else None
    return value


def values_equal(a, b) -> bool:
    return normalize_for_compare(a) == normalize_for_compare(b)


def diff_school_fields(school: School, payload: dict) -> list[dict]:
    """Compare submitted payload against live approved School fields and return ONLY changed fields."""
    diffs: list[dict] = []
    seen: set[str] = set()
    for raw_key, new_val in (payload or {}).items():
        if raw_key in ('udiseCode', 'verificationLevel', 'ownerId'):
            continue
        field_name = snake(raw_key)
        if field_name in seen or not hasattr(school, field_name):
            continue
        seen.add(field_name)
        cur_val = getattr(school, field_name, None)
        if values_equal(cur_val, new_val):
            continue
        diffs.append({
            'camelKey': raw_key,
            'fieldName': field_name,
            'fieldLabel': label_for_field(field_name),
            'previousValue': cur_val,
            'submittedValue': new_val,
        })
    return diffs


def _sync_school_pending_summary(school: School) -> None:
    """Keep legacy School.has_pending_changes / pending_changes in sync with active SchoolFieldApproval rows."""
    pending_rows = list(
        SchoolFieldApproval.objects.filter(school=school, status='pending').order_by('submitted_at')
    )
    if pending_rows:
        pending_map = {r.field_name: r.submitted_value for r in pending_rows}
        school.has_pending_changes = True
        school.pending_changes = pending_map
        school.pending_submitted_at = pending_rows[-1].submitted_at
    else:
        school.has_pending_changes = False
        school.pending_changes = {}
        school.pending_submitted_at = None
    school.save(update_fields=['has_pending_changes', 'pending_changes', 'pending_submitted_at', 'updated_at'])


def submit_school_field_changes(school: School, owner, payload: dict, request=None) -> tuple[list[SchoolFieldApproval], dict]:
    """
    Create individual SchoolFieldApproval records for ONLY the fields that actually changed.
    Preserves historical records; if a field already has a pending record with a different value,
    supersedes it cleanly by incrementing revision_number and marking the old pending row rejected/superseded
    or updating the pending value if identical.
    """
    diffs = diff_school_fields(school, payload)
    if not diffs:
        return [], {'changedCount': 0, 'records': [], 'message': 'No changes detected compared to the currently approved school profile.'}

    now = timezone.now()
    batch_id = secrets.token_hex(8)
    created_records: list[SchoolFieldApproval] = []

    with transaction.atomic():
        school = School.objects.select_for_update().get(pk=school.pk)
        for item in diffs:
            fname = item['fieldName']
            existing_pending = SchoolFieldApproval.objects.filter(
                school=school, field_name=fname, status='pending'
            ).order_by('-revision_number').first()

            if existing_pending and values_equal(existing_pending.submitted_value, item['submittedValue']):
                # Identical value already pending approval — avoid duplicate row
                continue

            max_rev = (
                SchoolFieldApproval.objects.filter(school=school, field_name=fname)
                .aggregate(m=Max('revision_number'))
                .get('m')
                or 0
            )
            if existing_pending:
                # Keep history immutable: supersede prior pending submission cleanly
                existing_pending.status = 'rejected'
                existing_pending.admin_remarks = 'Superseded by a newer submission from owner.'
                existing_pending.reviewed_at = now
                existing_pending.save(update_fields=['status', 'admin_remarks', 'reviewed_at', 'updated_at'])

            rec = SchoolFieldApproval.objects.create(
                school=school,
                owner=owner,
                batch_id=batch_id,
                field_name=fname,
                field_label=item['fieldLabel'],
                previous_value=item['previousValue'],
                submitted_value=item['submittedValue'],
                revision_number=int(max_rev) + 1,
                status='pending',
                submitted_at=now,
            )
            created_records.append(rec)

        _sync_school_pending_summary(school)

    if created_records:
        audit(
            owner,
            'owner.school.field_changes_submitted',
            'School',
            school.pk,
            {'batchId': batch_id, 'fields': [r.field_name for r in created_records], 'count': len(created_records)},
            request,
        )
        notify_field_changes_submitted(school, owner, created_records, batch_id)

    return created_records, {
        'changedCount': len(created_records),
        'batchId': batch_id,
        'records': [serialize_field_approval(r) for r in created_records],
    }


def _apply_approved_field_to_school(school: School, field_name: str, value) -> None:
    if field_name in LOCKED_IDENTITY_FIELDS:
        # Admins may still explicitly approve if record exists, otherwise apply normally
        pass
    if field_name == 'udise_code':
        vset(school, udiseCode=value)
        return
    if not hasattr(school, field_name):
        raise ApiError(400, f'Unknown school field: {field_name}')
    if field_name in ('fee_min', 'fee_max', 'application_fee') and value is not None:
        value = float(value)
    elif field_name in ('founded', 'student_count', 'teacher_count') and value not in (None, ''):
        value = int(value)
    elif field_name in ('hostel', 'admissions_open'):
        value = bool(value)
    elif field_name in ('image', 'logo') and not value:
        value = None
    setattr(school, field_name, value)


def decide_field_approvals(record_ids: list[str], decision: str, admin_user, remarks: str = '', request=None) -> list[SchoolFieldApproval]:
    """
    Atomically approve, reject, or request revision on one or more SchoolFieldApproval records.
    - Approved records permanently update ONLY those fields on the live School record inside transaction.atomic().
    - If DB save fails, the entire transaction rolls back so no record is falsely marked approved.
    - Rejected / revision_requested records leave the live School record untouched.
    """
    if decision not in ('approved', 'rejected', 'revision_requested'):
        raise ApiError(400, 'Decision must be "approved", "rejected", or "revision_requested"')
    if not record_ids:
        raise ApiError(400, 'Select at least one field approval record')
    remarks = (remarks or '').strip()
    if decision in ('rejected', 'revision_requested') and not remarks:
        raise ApiError(400, 'Remarks are required when rejecting or requesting revision.')

    now = timezone.now()
    updated_records: list[SchoolFieldApproval] = []
    by_school: dict[int, list[SchoolFieldApproval]] = {}

    with transaction.atomic():
        records = list(
            SchoolFieldApproval.objects.select_for_update()
            .select_related('school', 'owner')
            .filter(pk__in=record_ids)
        )
        if not records:
            raise ApiError(404, 'No matching field approval records found')

        for r in records:
            by_school.setdefault(r.school_id, []).append(r)

        for school_id, school_recs in by_school.items():
            school = School.objects.select_for_update().get(pk=school_id)
            applied_fields = []
            prev_snapshot = {}

            for rec in school_recs:
                if rec.status == 'approved' and decision == 'approved':
                    continue
                if decision == 'approved':
                    prev_snapshot[rec.field_name] = getattr(school, rec.field_name, None)
                    _apply_approved_field_to_school(school, rec.field_name, rec.submitted_value)
                    applied_fields.append(rec.field_name)

                rec.status = decision
                rec.reviewed_by = admin_user
                rec.reviewed_at = now
                rec.admin_remarks = remarks
                rec.save(update_fields=['status', 'reviewed_by', 'reviewed_at', 'admin_remarks', 'updated_at'])
                updated_records.append(rec)

            if decision == 'approved' and applied_fields:
                if school.fee_max and school.fee_min and school.fee_max < school.fee_min:
                    school.fee_max = school.fee_min
                extra = dict(school.mongo_extra or {})
                extra['previous_approved_snapshot'] = prev_snapshot
                school.mongo_extra = extra
                school.pending_review_note = None
                school.save()

            _sync_school_pending_summary(school)

            # Clear any cached school/display data so public & owner views reflect approved changes immediately
            clear_request_display_cache()
            cache.delete(f'owner_dash:{school.owner_id}')

    # Post-commit audit logs & notifications
    for school_id, school_recs in by_school.items():
        school = school_recs[0].school
        owner_id = school.owner_id or school_recs[0].owner_id
        audit(
            admin_user,
            f'admin.school.field_{decision}',
            'School',
            school.pk,
            {
                'recordIds': [str(r.pk) for r in school_recs],
                'fields': [r.field_name for r in school_recs],
                'decision': decision,
                'remarks': remarks,
            },
            request,
        )
        notify_field_decision(school, owner_id, school_recs, decision, remarks)
        if school.owner and school.owner.email:
            try:
                if decision == 'approved':
                    send_school_edits_approved_email(school.owner.email, school.name, school.slug)
                else:
                    msg = f"Revision requested: {remarks}" if decision == 'revision_requested' else remarks
                    send_school_edits_rejected_email(school.owner.email, school.name, msg)
            except Exception:
                pass

    return updated_records


def serialize_field_approval(r: SchoolFieldApproval) -> dict:
    owner_name = ''
    owner_email = ''
    if r.owner:
        owner_name = f'{r.owner.first_name} {r.owner.last_name}'.strip() or r.owner.email
        owner_email = r.owner.email
    elif r.school and r.school.owner:
        owner_name = f'{r.school.owner.first_name} {r.school.owner.last_name}'.strip() or r.school.owner.email
        owner_email = r.school.owner.email
    reviewer_name = ''
    if r.reviewed_by:
        reviewer_name = f'{r.reviewed_by.first_name} {r.reviewed_by.last_name}'.strip() or r.reviewed_by.email

    return {
        'id': str(r.pk),
        'schoolId': r.school_id,
        'schoolName': r.school.name if r.school else '',
        'schoolSlug': r.school.slug if r.school else '',
        'city': r.school.city if r.school else '',
        'state': r.school.state if r.school else '',
        'ownerId': str(r.owner_id) if r.owner_id else (str(r.school.owner_id) if r.school and r.school.owner_id else None),
        'ownerName': owner_name,
        'ownerEmail': owner_email,
        'batchId': r.batch_id,
        'fieldName': r.field_name,
        'fieldLabel': r.field_label,
        'previousValue': r.previous_value,
        'submittedValue': r.submitted_value,
        'revisionNumber': r.revision_number,
        'status': r.status,
        'reviewedBy': reviewer_name or None,
        'reviewedById': str(r.reviewed_by_id) if r.reviewed_by_id else None,
        'reviewedAt': r.reviewed_at.isoformat() if r.reviewed_at else None,
        'adminRemarks': r.admin_remarks or '',
        'submittedAt': r.submitted_at.isoformat() if r.submitted_at else None,
        'createdAt': r.created_at.isoformat() if r.created_at else None,
        'updatedAt': r.updated_at.isoformat() if r.updated_at else None,
    }


def _group_records_by_school(records: list[dict]) -> list[dict]:
    groups: dict[int, dict] = {}
    for rec in records:
        sid = rec['schoolId']
        g = groups.get(sid)
        if not g:
            g = {
                'schoolId': sid,
                'schoolName': rec['schoolName'],
                'schoolSlug': rec['schoolSlug'],
                'city': rec['city'],
                'state': rec['state'],
                'ownerId': rec['ownerId'],
                'ownerName': rec['ownerName'],
                'ownerEmail': rec['ownerEmail'],
                'latestSubmittedAt': rec['submittedAt'],
                'pendingCount': 0,
                'approvedCount': 0,
                'rejectedCount': 0,
                'revisionCount': 0,
                'fields': [],
            }
            groups[sid] = g
        g['fields'].append(rec)
        if rec['status'] == 'pending':
            g['pendingCount'] += 1
        elif rec['status'] == 'approved':
            g['approvedCount'] += 1
        elif rec['status'] == 'rejected':
            g['rejectedCount'] += 1
        elif rec['status'] == 'revision_requested':
            g['revisionCount'] += 1
        if rec['submittedAt'] and (not g['latestSubmittedAt'] or rec['submittedAt'] > g['latestSubmittedAt']):
            g['latestSubmittedAt'] = rec['submittedAt']
    return sorted(groups.values(), key=lambda x: x['latestSubmittedAt'] or '', reverse=True)


def _apply_filters(qs, request):
    tab = (request.GET.get('tab') or request.GET.get('status') or '').strip().lower()
    if tab in ('pending', 'approved', 'rejected', 'revision_requested'):
        qs = qs.filter(status=tab)
    school_id = request.GET.get('schoolId')
    if school_id and str(school_id).isdigit():
        qs = qs.filter(school_id=int(school_id))
    q = (request.GET.get('q') or '').strip()
    if q:
        qs = qs.filter(
            Q(school__name__icontains=q)
            | Q(school__city__icontains=q)
            | Q(owner__first_name__icontains=q)
            | Q(owner__last_name__icontains=q)
            | Q(owner__email__icontains=q)
            | Q(field_label__icontains=q)
            | Q(field_name__icontains=q)
        )
    city = (request.GET.get('city') or '').strip()
    if city:
        qs = qs.filter(school__city__icontains=city)
    field_f = (request.GET.get('field') or '').strip()
    if field_f:
        qs = qs.filter(Q(field_name__iexact=field_f) | Q(field_label__icontains=field_f))
    date_from = (request.GET.get('dateFrom') or '').strip()
    if date_from:
        try:
            dt = datetime.strptime(date_from[:10], '%Y-%m-%d')
            qs = qs.filter(submitted_at__date__gte=dt.date())
        except ValueError:
            pass
    date_to = (request.GET.get('dateTo') or '').strip()
    if date_to:
        try:
            dt = datetime.strptime(date_to[:10], '%Y-%m-%d')
            qs = qs.filter(submitted_at__date__lte=dt.date())
        except ValueError:
            pass
    return qs


def _kpi_summary(base_qs) -> dict:
    today = timezone.localdate()
    agg = base_qs.aggregate(
        totalPending=Count('id', filter=Q(status='pending')),
        totalApproved=Count('id', filter=Q(status='approved')),
        totalRejected=Count('id', filter=Q(status='rejected')),
        totalRevisionRequested=Count('id', filter=Q(status='revision_requested')),
        approvedToday=Count('id', filter=Q(status='approved', reviewed_at__date=today)),
        rejectedToday=Count('id', filter=Q(status='rejected', reviewed_at__date=today)),
        pendingSchools=Count('school_id', filter=Q(status='pending'), distinct=True),
        totalRecords=Count('id'),
    )
    return {k: int(v or 0) for k, v in agg.items()}


# ------------------------------------------------------------------ HTTP Views
def sa_field_approvals(request):
    """GET /api/super-admin/field-approvals — KPI summary, filtered records, and school-grouped rows."""
    from .views_panel import admin_view, paging

    @admin_view
    def _inner(req):
        base_qs = SchoolFieldApproval.objects.select_related('school', 'school__owner', 'owner', 'reviewed_by')
        summary = _kpi_summary(base_qs)
        qs = _apply_filters(base_qs, req).order_by('-submitted_at', '-created_at')
        page, limit = paging(req, default=100, maximum=250)
        total = qs.count()
        items = [serialize_field_approval(r) for r in qs[(page - 1) * limit : page * limit]]
        grouped = _group_records_by_school(items)
        resp = JsonResponse({
            'success': True,
            'summary': summary,
            'data': items,
            'grouped': grouped,
            'meta': {'total': total, 'page': page, 'limit': limit, 'pages': max(1, -(-total // limit))},
        })
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp

    return _inner(request)


def sa_field_approvals_decide(request):
    """POST /api/super-admin/field-approvals/decide — approve, reject, or request revision (single or bulk)."""
    from .views_panel import admin_view

    @admin_view
    def _inner(req):
        if req.method != 'POST':
            raise ApiError(405, 'POST required')
        body = json_body(req)
        ids = body.get('ids') or ([body['id']] if body.get('id') else [])
        decision = str(body.get('decision') or '').strip().lower()
        alias_map = {'approve': 'approved', 'reject': 'rejected', 'revision': 'revision_requested', 'info_requested': 'revision_requested'}
        decision = alias_map.get(decision, decision)
        remarks = str(body.get('remarks') or body.get('note') or body.get('reason') or '').strip()
        updated = decide_field_approvals([str(i) for i in ids], decision, req.me, remarks=remarks, request=req)
        return JsonResponse({
            'success': True,
            'message': f'{len(updated)} field approval record(s) marked as {decision.replace("_", " ")}.',
            'data': [serialize_field_approval(r) for r in updated],
        })

    return _inner(request)


def owner_field_approvals(request):
    """GET /api/owner/field-approvals (and /api/owner/approvals) — owner's field approvals & complete history."""
    from .views_panel import owner_view, paging

    @owner_view
    def _inner(req):
        owned_ids = list(School.objects.filter(owner=req.me).values_list('pk', flat=True))
        base_qs = SchoolFieldApproval.objects.filter(
            Q(school_id__in=owned_ids) | Q(owner=req.me)
        ).select_related('school', 'owner', 'reviewed_by')
        summary = _kpi_summary(base_qs)
        qs = _apply_filters(base_qs, req).order_by('-submitted_at', '-created_at')
        page, limit = paging(req, default=100, maximum=250)
        total = qs.count()
        items = [serialize_field_approval(r) for r in qs[(page - 1) * limit : page * limit]]
        grouped = _group_records_by_school(items)
        resp = JsonResponse({
            'success': True,
            'summary': summary,
            'data': items,
            'grouped': grouped,
            'meta': {'total': total, 'page': page, 'limit': limit, 'pages': max(1, -(-total // limit))},
        })
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp

    return _inner(request)


def owner_field_approval_resubmit(request, id: str):
    """POST /api/owner/field-approvals/<id>/resubmit — submit a revised value creating a new revision record."""
    from .views_panel import owner_view

    @owner_view
    def _inner(req):
        if req.method != 'POST':
            raise ApiError(405, 'POST required')
        orig = SchoolFieldApproval.objects.select_related('school').filter(pk=id, school__owner=req.me).first()
        if not orig:
            raise ApiError(404, 'Approval record not found')
        if orig.status not in ('rejected', 'revision_requested'):
            raise ApiError(400, 'Only rejected or revision-requested fields can be resubmitted')
        body = json_body(req)
        if 'submittedValue' not in body and 'value' not in body:
            raise ApiError(400, 'Please provide the revised value')
        new_val = body['submittedValue'] if 'submittedValue' in body else body['value']
        records, info = submit_school_field_changes(orig.school, req.me, {orig.field_name: new_val}, request=req)
        if not records:
            raise ApiError(400, 'The submitted value matches the currently approved value or is already pending.')
        return JsonResponse({
            'success': True,
            'message': f'Revised value for {orig.field_label} submitted for Super Admin approval.',
            'data': info['records'][0],
        }, status=201)

    return _inner(request)
