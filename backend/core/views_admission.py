"""Student admission applications + email authentication for parents.

Parent: verify email (code) -> sign in -> fill the admission form -> track / withdraw.
Owner:  sees applications for their own schools, moves them to under review / accepted / rejected (parent is emailed).
Another owner's or parent's id always answers 404, never 403, so ids cannot be probed."""
import csv

from django.http import HttpResponse
from django.utils import timezone

from . import conf
from .errors import ApiError
from .mail import mail_configured, send_mail
from .middleware import client_ip
from .models import HIDDEN_SCHOOL_STATUSES, Admission, School
from .admission_mail import send_application_mails, send_decision_mails
from .notify import notify
from .rate import rate_limit
from .schemas import AdmissionBody, AdmissionDecision, CodeBody, parse
from .signup_codes import issue_signup_code, verify_signup_code
from .validators import json_body
from .views_panel import by_method, done, meta, oid, owner_view, paging, user_view

ACTIVE = ['submitted', 'under_review']
MAX_ACTIVE_PER_PARENT = 10


def _mail(to, subject, text):
    """A mail outage must never undo a saved application."""
    try:
        send_mail(to, subject, text)
    except Exception as e:  # noqa: BLE001
        print('Admission email failed:', e)


def _label(s: School) -> str:
    return f'{s.name}{f" ({s.branch_name})" if s.branch_name else ""}, {s.city}'


def file_json(f) -> dict:
    return {'id': f.id, 'kind': f.kind, 'fileName': f.file_name, 'contentType': f.content_type, 'size': f.size, 'url': f'/api/admissions/{f.admission_id}/files/{f.id}'}


def payment_json(p) -> dict:
    return {'id': p.id, 'amount': p.amount, 'method': p.method, 'status': p.status, 'transactionId': p.transaction_id, 'receiptNo': p.receipt_no,
            'paidAt': p.paid_at.isoformat() if p.paid_at else None}


def admission_json(a: Admission, *, school: School | None = None, detail: bool = False, is_free_owner: bool = False) -> dict:
    s = school or a.school
    if is_free_owner:
        from core.billing_service import mask_phone, mask_email, scrub_pii_text
        phone = mask_phone(a.phone)
        email = mask_email(a.email)
        message = scrub_pii_text(a.message)
    else:
        phone = a.phone
        email = a.email
        message = a.message

    out = {
        'id': a.id,
        'reference': a.reference,
        'slug': a.slug,
        'trackUrl': f'/admissions/track/{a.slug}',
        'schoolId': a.school_id,
        'schoolName': s.name,
        'branchName': s.branch_name,
        'city': s.city,
        'schoolSlug': s.slug,
        'studentName': a.student_name,
        'dob': a.dob.isoformat() if a.dob else '2015-01-01',
        'gender': a.gender,
        'classApplying': a.class_applying,
        'session': a.session,
        'previousSchool': a.previous_school,
        'guardianName': a.guardian_name,
        'relation': a.relation,
        'phone': phone,
        'email': email,
        'isMasked': is_free_owner,
        'contactLocked': is_free_owner,
        'address': a.address,
        'message': message,
        'status': a.status,
        'reviewNote': a.review_note,
        'createdAt': a.created_at.isoformat(),
        'feeAmount': a.fee_amount,
        'paymentStatus': a.payment_status,
        'paidAt': a.paid_at.isoformat() if a.paid_at else None,
    }
    if detail:
        out['files'] = [file_json(f) for f in a.files.defer('data').order_by('created_at')]
        from .views_admission_v2 import required_docs
        out['requiredDocs'] = required_docs(a)
        out['payments'] = [payment_json(x) for x in a.payments.order_by('-paid_at')]
    return out


# ------------------------------------------------------------------ email authentication for a signed-in parent
@user_view
@rate_limit(15, 5, 'Too many codes requested. Please wait a few minutes.', scope='me-email-send')
def email_send_me(request):
    from .mail import send_mail_detailed
    me = request.me
    code = issue_signup_code('email', me.email, client_ip(request))
    res = send_mail_detailed(
        me.email,
        'Your GurukulGateway verification code',
        f'Your verification code is {code}.\n\nIt is valid for 10 minutes. If you did not ask for it, ignore this email.',
    )
    if not res.get('sent'):
        raise ApiError(503, res.get('error') or 'Could not deliver verification email. Check server email settings.')
    return done(message=f'We sent a 6-digit code to {me.email}')


@user_view
@rate_limit(15, 10, 'Too many attempts. Please wait a few minutes.', scope='me-email-verify')
def email_verify_me(request):
    me = request.me
    d = parse(CodeBody, json_body(request))
    verify_signup_code('email', me.email, d['code'])  # raises a 400 with a clear message if wrong or expired
    me.email_verified = True
    me.save(update_fields=['email_verified'])
    return done(message='Email verified')


# ------------------------------------------------------------------ parent: apply, list, withdraw
@user_view
def admissions(request):
    return by_method(request, GET=_mine, POST=_create)


def _mine(request):
    qs = Admission.objects.filter(applicant=request.me).select_related('school').order_by('-created_at')
    page, limit = paging(request, default=10, maximum=50)
    total = qs.count()
    return done([admission_json(a) for a in qs[(page - 1) * limit: page * limit]], meta=meta(total, page, limit))


@rate_limit(60, 20, 'Too many applications from this network. Please try again later.', scope='admission-create')
def _create(request):
    me = request.me
    if me.role != 'parent':
        raise ApiError(403, 'Only parent accounts can apply. Please sign in with a parent account.')
    if not me.email_verified:
        raise ApiError(403, 'Verify your email first', {'email': ['Verify your email with the 6-digit code before applying']})
    d = parse(AdmissionBody, json_body(request))
    school = School.objects.exclude(status__in=HIDDEN_SCHOOL_STATUSES).filter(id=d['schoolId']).select_related('owner').first()
    if not school:
        raise ApiError(404, 'School not found')
    if not school.admissions_open:
        raise ApiError(409, 'Admissions are closed for this school')
    mine = Admission.objects.filter(applicant=me)
    if mine.filter(status__in=ACTIVE).count() >= MAX_ACTIVE_PER_PARENT:
        raise ApiError(429, f'You already have {MAX_ACTIVE_PER_PARENT} open applications. Withdraw one before adding another.')
    if mine.filter(school=school, student_name__iexact=d['studentName'], class_applying=d['classApplying'], status__in=ACTIVE + ['accepted']).exists():
        raise ApiError(409, 'You already applied for this student and class at this school')
    fee = Admission.DEFAULT_FEE if school.application_fee is None else int(school.application_fee)
    a = Admission.objects.create(fee_amount=fee, payment_status='paid' if fee == 0 else 'unpaid', school=school, applicant=me, student_name=d['studentName'], dob=d['dob'], gender=d['gender'], class_applying=d['classApplying'],
                                 session=d.get('session') or school.session or '', previous_school=d.get('previousSchool', ''), guardian_name=d['guardianName'],
                                 relation=d['relation'], phone=d['phone'], email=me.email, address=d['address'], message=d.get('message', ''))
    send_application_mails(a)  # full-detail emails + bell notifications to parent, school and admins
    return done(admission_json(a, school=school, detail=True), status=201)


@user_view
def admission_mine_one(request, id):
    def patch(r):
        a = Admission.objects.filter(pk=oid(id), applicant=r.me).select_related('school').first()
        if not a:
            raise ApiError(404, 'Application not found')
        if parse(AdmissionDecision, json_body(r))['status'] != 'withdrawn':
            raise ApiError(403, 'You can only withdraw your own application')
        if a.status not in ACTIVE:
            raise ApiError(409, 'This application can no longer be withdrawn')
        a.status = 'withdrawn'
        a.save(update_fields=['status'])
        if a.school.owner_id:
            notify(a.school.owner_id, 'admission.withdrawn', 'Application withdrawn', f'{a.student_name} · {_label(a.school)}', '/owner/admissions')
        from core.billing_service import get_school_plan
        is_free = False if r.me.role == 'admin' else (not bool(get_school_plan(a.school).get('is_paid', False)))
        resp = done(admission_json(a, is_free_owner=is_free))
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp

    def get(r):
        a = Admission.objects.filter(pk=oid(id), applicant=r.me).select_related('school').first()
        if not a:
            raise ApiError(404, 'Application not found')
        return done(admission_json(a, detail=True))
    return by_method(request, GET=get, PATCH=patch)


# ------------------------------------------------------------------ owner: inbox + decision
@owner_view
def owner_admissions(request):
    u = request.me
    school_id = request.GET.get('schoolId')
    from core.billing_service import get_school_plan

    # 1. Base Queryset with Ownership and Super Admin checks
    if u.role == 'admin':
        if school_id and str(school_id).isdigit():
            target_id = int(school_id)
            qs = Admission.objects.filter(school_id=target_id).select_related('school').order_by('-created_at')
            school = School.objects.filter(id=target_id).first()
        else:
            qs = Admission.objects.all().select_related('school').order_by('-created_at')
            school = School.objects.first()
    else:
        # Real school owner: STRICT SECURITY CHECK
        owned_schools = School.objects.filter(owner=u)
        target_school = None
        if school_id and str(school_id).isdigit():
            target_id = int(school_id)
            target_school = owned_schools.filter(pk=target_id).first()

        if target_school:
            qs = Admission.objects.filter(school=target_school).select_related('school').order_by('-created_at')
            school = target_school
        else:
            qs = Admission.objects.filter(school__in=owned_schools).select_related('school').order_by('-created_at')
            school = owned_schools.first()

    # 2. Strict server-side plan check (never trust query/header overrides for real school owners)
    if u.role == 'admin':
        plan_override = (request.GET.get('plan') or request.headers.get('X-School-Plan') or '').strip().lower()
        is_free = (plan_override == 'free')
    else:
        p_info = get_school_plan(school) if school else {}
        is_free = not bool(p_info.get('is_paid', False))

    if request.GET.get('status') in Admission.ADMISSION_STATUSES:
        qs = qs.filter(status=request.GET['status'])

    if request.GET.get('format') == 'csv':
        if is_free:
            raise ApiError(403, 'CSV export is available exclusively to Paid Plan schools.')
        resp = HttpResponse(content_type='text/csv')
        resp['Content-Disposition'] = 'attachment; filename="admissions.csv"'
        w = csv.writer(resp)
        w.writerow(['Date', 'Reference', 'School', 'Student', 'Date of birth', 'Gender', 'Class', 'Guardian', 'Relation', 'Phone', 'Email', 'Address', 'Status', 'Fee', 'Payment'])
        for a in qs:
            w.writerow([a.created_at.strftime('%Y-%m-%d %H:%M'), a.reference, a.school.name, a.student_name, a.dob, a.gender, a.class_applying, a.guardian_name, a.relation, a.phone, a.email, a.address, a.status, a.fee_amount, a.payment_status])
        return resp

    page, limit = paging(request, default=15, maximum=50)
    total = qs.count()
    items = []
    for a in qs[(page - 1) * limit: page * limit]:
        row_free = is_free if u.role == 'admin' else (not bool(get_school_plan(a.school).get('is_paid', False)))
        items.append(admission_json(a, detail=True, is_free_owner=row_free))
    resp = done(items, meta={**meta(total, page, limit), 'isFreePlan': is_free, 'upgradeRequired': is_free, 'planTier': 'free' if is_free else 'paid'})
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


@owner_view
def owner_admission(request, id):
    def patch(r):
        u = r.me
        if u.role == 'admin':
            a = Admission.objects.filter(pk=oid(id)).select_related('school', 'applicant').first()
        else:
            a = Admission.objects.filter(pk=oid(id), school__owner=u).select_related('school', 'applicant').first()
        if not a:
            raise ApiError(404, 'Application not found')
        d = parse(AdmissionDecision, json_body(r))
        if d['status'] == 'withdrawn':
            raise ApiError(403, 'Only the parent can withdraw an application')
        if a.status == 'withdrawn':
            raise ApiError(409, 'The parent withdrew this application')
        a.status, a.review_note = d['status'], d.get('note', '')
        a.save(update_fields=['status', 'review_note'])
        send_decision_mails(a)
        return done(admission_json(a))
    return by_method(request, PATCH=patch)
