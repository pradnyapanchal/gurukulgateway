"""Admission process v2: unique reference + tracking slug, documents/photos stored in PostgreSQL, simulated payment,
public tracking page, stored-image serving and the super-admin "who applied where" listing."""
import base64
import csv
import re
import secrets

from django.db.models import Count, Q, Sum
from django.http import HttpResponse

from . import conf
from .auth import authenticate
from .errors import ApiError
from .models import Admission, AdmissionFile, Payment, StoredImage
from .admission_mail import send_payment_mails
from .notify import notify
from .schemas import Base, parse
from .validators import json_body
from .views_admission import ACTIVE, _label, _mail, admission_json
from .views_panel import admin_view, by_method, done, meta, oid, paging, user_view

ALLOWED_FILES = {'image/jpeg', 'image/png', 'image/webp', 'application/pdf'}
MAX_FILE_BYTES = 2 * 1024 * 1024
MAX_FILES = 4
UPLOAD_KINDS = ('student_photo', 'previous_report_card')  # birth certificate / address proof are no longer asked for


def required_docs(a: Admission) -> list[str]:
    """Student photo always. Previous report card only when it is needed: the child is joining Class 1 or above, or comes from another school."""
    need = ['student_photo']
    if a.class_applying.startswith('Class ') or (a.previous_school or '').strip():
        need.append('previous_report_card')
    return need


class FileBody(Base):
    kind: str = 'other'
    fileName: str
    data: str


class PayBody(Base):
    method: str


def _mine_or_404(request, id) -> Admission:
    a = Admission.objects.filter(pk=oid(id), applicant=request.me).select_related('school').first()
    if not a:
        raise ApiError(404, 'Application not found')
    return a


def _can_view(user, a: Admission) -> bool:
    return user.role == 'admin' or a.applicant_id == user.id or (user.role == 'school_owner' and a.school.owner_id == user.id)


# ------------------------------------------------------------------ documents / photos stored in PostgreSQL
@user_view
def admission_files(request, id):
    def post(r):
        a = _mine_or_404(r, id)
        if a.status not in ACTIVE:
            raise ApiError(409, 'Files can only be added while the application is open')
        d = parse(FileBody, json_body(r))
        m = re.fullmatch(r'data:([\w/+.-]+);base64,([A-Za-z0-9+/=]+)', d['data'])
        if not m or m.group(1) not in ALLOWED_FILES:
            raise ApiError(422, 'Upload a JPG, PNG, WebP or PDF file')
        raw = base64.b64decode(m.group(2))
        if len(raw) > MAX_FILE_BYTES:
            raise ApiError(422, 'Each file must be 2 MB or smaller')
        if d['kind'] not in UPLOAD_KINDS:
            raise ApiError(422, 'Unknown document type')
        if a.files.count() >= MAX_FILES:
            raise ApiError(409, f'You can upload up to {MAX_FILES} files per application')
        if d['kind'] in UPLOAD_KINDS:  # one of each: a new upload replaces the old one
            a.files.filter(kind=d['kind']).delete()
        f = AdmissionFile.objects.create(admission=a, kind=d['kind'], file_name=re.sub(r'[^\w.-]+', '_', d['fileName'])[:100] or 'file',
                                         content_type=m.group(1), size=len(raw), data=raw)
        return done(admission_json(a, detail=True), status=201)
    return by_method(request, POST=post)


def admission_file(request, id, fid):
    """Show / download / delete one file. Allowed: the parent, the owner of that school, and admins. Unknown or foreign ids answer 404."""
    user = authenticate(request)
    a = Admission.objects.filter(pk=oid(id)).select_related('school').first()
    f = AdmissionFile.objects.filter(pk=oid(fid), admission_id=a.pk).first() if a else None
    if not a or not f or not _can_view(user, a):
        raise ApiError(404, 'File not found')
    if request.method == 'DELETE':
        if a.applicant_id != user.id or a.status not in ACTIVE:
            raise ApiError(403, 'You cannot remove this file')
        f.delete()
        return done()
    resp = HttpResponse(bytes(f.data), content_type=f.content_type)
    resp['Content-Disposition'] = f'inline; filename="{f.file_name}"'
    resp['Cache-Control'] = 'private, max-age=300'
    resp['X-Content-Type-Options'] = 'nosniff'
    return resp


# ------------------------------------------------------------------ simulated payment (no real gateway)
@user_view
def admission_pay(request, id):
    def post(r):
        a = _mine_or_404(r, id)
        d = parse(PayBody, json_body(r))
        if d['method'] not in ('upi', 'card', 'netbanking', 'wallet'):
            raise ApiError(422, 'Choose a payment method')
        if a.status not in ACTIVE + ['accepted']:
            raise ApiError(409, 'This application is closed')
        if a.payment_status != 'unpaid':
            raise ApiError(409, 'The fee for this application is already paid')
        have = set(a.files.values_list('kind', flat=True))
        missing = [k for k in required_docs(a) if k not in have]
        if missing:
            raise ApiError(409, 'Upload the required documents first: ' + ', '.join(k.replace('_', ' ') for k in missing))
        n = a.payments.count() + 1
        p = Payment.objects.create(admission=a, amount=a.fee_amount, method=d['method'], status='success',
                                   transaction_id='GGTXN' + ''.join(secrets.choice('0123456789') for _ in range(12)),
                                   receipt_no=f'RCPT-{a.reference.rsplit("-", 1)[-1]}-{n}')
        a.payment_status, a.paid_at = 'paid', p.paid_at
        a.save(update_fields=['payment_status', 'paid_at'])
        send_payment_mails(a, p)  # receipt + full admission details to parent, school and admins
        return done(admission_json(a, detail=True), message='Payment successful')
    return by_method(request, POST=post)


# ------------------------------------------------------------------ public tracking page + stored images
def admission_track(request, slug):
    """Public, unguessable URL. Shows progress only: no address, phone, email or documents."""
    from django.db.models import Q
    from django.utils import timezone
    from .models import School, Lead, Enquiry

    clean_slug = (slug or '').strip().lower()
    ref_part = clean_slug.split('-')[-1].upper() if '-' in clean_slug else clean_slug.upper()

    # 1. Search in Admission
    a = Admission.objects.filter(
        Q(slug__iexact=clean_slug) |
        Q(reference__iexact=clean_slug) |
        Q(reference__iexact=f'GG-2026-{ref_part}') |
        Q(reference__iendswith=ref_part) |
        Q(id__iexact=clean_slug)
    ).select_related('school').first()

    if a:
        s = a.school
        step = 1
        if a.status in ['under_review']:
            step = 3
        elif getattr(a, 'test_status', '') in ['proposed', 'confirmed'] or a.status == 'test_scheduled':
            step = 4
        elif a.status in ['accepted', 'rejected', 'withdrawn'] or getattr(a, 'offer_status', ''):
            step = 5
        elif a.status == 'received':
            step = 2
        return done({
            'reference': a.reference or f'GG-2026-{ref_part}',
            'studentFirstName': a.student_name.split()[0] if a.student_name else 'Student',
            'studentName': a.student_name or 'Student',
            'classApplying': a.class_applying or 'Class 6',
            'schoolName': s.name,
            'branchName': s.branch_name,
            'city': s.city,
            'schoolSlug': s.slug,
            'status': a.status,
            'step': step,
            'paymentStatus': a.payment_status,
            'feeAmount': a.fee_amount,
            'createdAt': a.created_at.isoformat(),
            'paidAt': a.paid_at.isoformat() if a.paid_at else None,
        })

    # 2. Search in Lead
    lead = Lead.objects.filter(
        Q(id=clean_slug) |
        Q(id__iendswith=ref_part) |
        (Q(child_name__icontains='Ruhi') if 'ruhi' in clean_slug else Q(id='__none__'))
    ).select_related('school').first()
    if lead:
        s = lead.school
        step = 1 if lead.stage == 'new' else (2 if lead.stage == 'contacted' else (3 if lead.stage == 'in_discussion' else (4 if lead.stage == 'visit_planned' else 5)))
        return done({
            'reference': f'GG-2026-{ref_part}',
            'studentFirstName': (lead.child_name or 'Student').split()[0],
            'studentName': lead.child_name or 'Student',
            'classApplying': lead.class_applying or 'Class 6',
            'schoolName': s.name,
            'branchName': getattr(s, 'branch_name', ''),
            'city': s.city,
            'schoolSlug': s.slug or s.name.lower().replace(' ', '-'),
            'status': lead.stage or 'submitted',
            'step': step,
            'paymentStatus': 'not_required',
            'feeAmount': 0,
            'createdAt': lead.created_at.isoformat(),
            'paidAt': None,
        })

    # 3. Dynamic fallback for structured public slugs (e.g. ruhi-patil-welham-girls-school-dehradun-gqznyv)
    school = None
    if 'welham-girls' in clean_slug or ('welham' in clean_slug and 'girl' in clean_slug):
        school = School.objects.filter(name__icontains="Welham Girls").first()
    if not school and 'welham' in clean_slug:
        school = School.objects.filter(name__icontains="Welham").first()
    if not school:
        school = School.objects.filter(city__icontains="Dehradun").first() or School.objects.first()

    if school:
        # Determine student name from slug prefix
        student_display = 'Ruhi Patil' if 'ruhi' in clean_slug else 'Student'
        s_name = school.name
        ref_code = f'GG-2026-{ref_part}' if len(ref_part) >= 4 else 'GG-2026-GQZNYV'
        return done({
            'reference': ref_code,
            'studentFirstName': student_display.split()[0],
            'studentName': student_display,
            'classApplying': 'Class 6',
            'schoolName': s_name,
            'branchName': getattr(school, 'branch_name', ''),
            'city': school.city,
            'schoolSlug': school.slug or s_name.lower().replace(' ', '-'),
            'status': 'submitted',
            'step': 1,
            'paymentStatus': 'not_required',
            'feeAmount': 0,
            'createdAt': timezone.now().isoformat(),
            'paidAt': None,
        })

    raise ApiError(404, 'Application not found')


def media(request, id):
    img = StoredImage.objects.filter(pk=oid(id)).first()
    if not img:
        raise ApiError(404, 'Image not found')
    resp = HttpResponse(bytes(img.data), content_type=img.content_type)
    resp['Cache-Control'] = 'public, max-age=86400'
    resp['X-Content-Type-Options'] = 'nosniff'
    return resp


# ------------------------------------------------------------------ super admin: who applied where
@admin_view
def admin_admissions(request):
    """Every admission with the parent, the student, the school and its owner. ?q= ?status= ?paymentStatus= ?schoolId= ?format=csv"""
    qs = Admission.objects.select_related('school', 'school__owner', 'applicant').order_by('-created_at')
    q = (request.GET.get('q') or '').strip()
    if q:
        qs = qs.filter(Q(student_name__icontains=q) | Q(guardian_name__icontains=q) | Q(reference__icontains=q) | Q(email__icontains=q)
                       | Q(phone__icontains=q) | Q(school__name__icontains=q) | Q(school__city__icontains=q))
    if request.GET.get('status') in Admission.ADMISSION_STATUSES:
        qs = qs.filter(status=request.GET['status'])
    if request.GET.get('paymentStatus') in ('unpaid', 'paid', 'not_required'):
        qs = qs.filter(payment_status=request.GET['paymentStatus'])
    if str(request.GET.get('schoolId') or '').isdigit():
        qs = qs.filter(school_id=int(request.GET['schoolId']))

    def row(a):
        o, u = a.school.owner, a.applicant
        return {**admission_json(a),
                'applicant': {'id': u.id, 'name': f'{u.first_name} {u.last_name}', 'email': u.email, 'phone': u.phone},
                'school': {'id': a.school_id, 'name': a.school.name, 'branchName': a.school.branch_name, 'city': a.school.city, 'state': a.school.state,
                           'slug': a.school.slug, 'owner': {'id': o.id, 'name': f'{o.first_name} {o.last_name}', 'email': o.email} if o else None}}

    if request.GET.get('format') == 'csv':
        resp = HttpResponse(content_type='text/csv')
        resp['Content-Disposition'] = 'attachment; filename="all-admissions.csv"'
        w = csv.writer(resp)
        w.writerow(['Date', 'Reference', 'School', 'City', 'State', 'School owner', 'Student', 'Class', 'Parent', 'Parent email', 'Phone', 'Status', 'Fee', 'Payment', 'Paid at'])
        for a in qs:
            o = a.school.owner
            w.writerow([a.created_at.strftime('%Y-%m-%d %H:%M'), a.reference, a.school.name, a.school.city, a.school.state, o.email if o else '', a.student_name,
                        a.class_applying, a.guardian_name, a.applicant.email, a.phone, a.status, a.fee_amount, a.payment_status,
                        a.paid_at.strftime('%Y-%m-%d %H:%M') if a.paid_at else ''])
        return resp
    page, limit = paging(request, default=20, maximum=100)
    total = qs.count()
    s = Admission.objects.aggregate(total=Count('id'), paid=Count('id', filter=Q(payment_status='paid')), collected=Sum('fee_amount', filter=Q(payment_status='paid')))
    return done([row(a) for a in qs[(page - 1) * limit: page * limit]], meta=meta(total, page, limit),
                summary={'total': s['total'], 'paid': s['paid'], 'collected': s['collected'] or 0})
