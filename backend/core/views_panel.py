import csv
import random
import re
from datetime import timedelta
from functools import wraps

from django.core.cache import cache
from django.db.models import Count, Q
from django.db.models.functions import TruncDate
from django.http import HttpResponse, JsonResponse
from django.utils import timezone

from . import conf
from .auth import authenticate, clear_session_cookies, hash_password, require_roles, resolve_effective_owner, revoke_all_sessions
from .captcha import consume_captcha, issue_captcha
from .email_check import check_email_domain
from .errors import ApiError
from .helpers import snake
from .mail import mail_configured, send_mail, send_school_edits_approved_email, send_school_edits_rejected_email
from .middleware import client_ip
from .models import (AuditLog, Counter, Enquiry, Facility, Institution, Notification, Photo, School, SchoolRegistration, User)
from .notify import (notify, notify_photo_submitted, notify_profile_submitted, notify_registration_received, notify_school_built,
                     notify_verified, send_verify_code)
from .panel_services import (audit, check_website, content_score, decide_registration, missing_for_submit, now_iso, review_listing,
                             review_photo, todo_for, unique_slug, vget, vset)
from .photo_service import add_photo, remove_photo, remove_school_images
from .rate import rate_limit
from .schemas import (AdminCreateSchool, AdminPatchSchool, AdminUserPatch, BranchBody, CodeBody, EmailCode, EmailOnly, EnquiryBody, EnquiryPatch,
                      FacilitiesBody, InstitutionBody, ListItemsBody, ListingReviewBody, OptionalReasonBody, OwnerCreateSchool, OwnerPatchSchool,
                      OwnerSignupBody, OwnerUpdateSchool, PhotoReviewBody, PhotoUpload, PlacementBody, ReasonBody, SchoolStatusBody,
                      WebsiteCheckBody, parse, parse_partial)
from .serializers import (audit_json, enquiry_json, institution_json, notification_json, photo_json, registration_json, school_json,
                          school_row_json, user_full_json)
from .signup_codes import CODE_TTL_SECONDS, RESEND_AFTER_SECONDS, consume_proof, issue_signup_code, read_proof, verify_signup_code
from .validators import json_body


# ------------------------------------------------------------------ helpers
def done(data=None, status=200, **extra) -> JsonResponse:
    out = {'success': True}
    if data is not None:
        out['data'] = data
    out.update(extra)
    return JsonResponse(out, status=status, json_dumps_params={'ensure_ascii': False})


def meta(total, page, limit):
    return {'total': total, 'page': page, 'limit': limit, 'pages': max(1, -(-total // limit))}


def paging(request, default=20, maximum=100):
    def n(k, d):
        try:
            return int(request.GET.get(k) or d)
        except ValueError:
            return d
    return max(1, n('page', 1)), min(maximum, max(1, n('limit', default)))


def by_method(request, **handlers):
    h = handlers.get(request.method.upper())
    if not h:
        raise ApiError(404, f'Route not found: {request.method} {request.get_full_path()}')
    return h(request)


def role_view(*roles):
    """Decorator: signed-in user with one of the roles (none = any signed-in user). The user is `request.me`."""
    def deco(fn):
        @wraps(fn)
        def wrapped(request, *a, **kw):
            if not getattr(request, 'me', None):
                request.me = require_roles(request, *roles) if roles else authenticate(request)
            # Enforce owner approval check for mutating owner actions
            if 'school_owner' in roles and request.me.role == 'school_owner':
                # Allowed read-only and status endpoints even when pending
                path = request.path
                exempt_paths = ['/api/owner/dashboard', '/api/school-registrations/mine', '/api/auth/me', '/api/notifications']
                is_exempt = any(path.startswith(ep) for ep in exempt_paths) and request.method == 'GET'
                if not is_exempt and request.me.owner_status != 'approved':
                    raise ApiError(403, f'Your school owner account is currently under review (Status: {request.me.owner_status}). You will be able to manage schools once your account is approved.')
            return fn(request, *a, **kw)
        return wrapped
    return deco


owner_view, admin_view, user_view = role_view('school_owner'), role_view('admin'), role_view()
OID = re.compile(r'^[0-9a-f]{24}$')


def oid(v) -> str:
    if not OID.fullmatch(str(v)):
        raise ApiError(400, 'Invalid id')
    return str(v)


def num(v) -> int:
    if not re.fullmatch(r'\d+', str(v)):
        raise ApiError(400, 'id must be a number')
    return int(v)


def apply_school(s: School, data: dict, skip=()) -> None:
    for k, v in data.items():
        if k in skip:
            continue
        if k == 'udiseCode':
            vset(s, udiseCode=v)
        elif k == 'verificationLevel':
            vset(s, level=v)
        elif k == 'ownerId':
            if v:
                s.owner_id = oid(v)
        elif k in ('image', 'logo') and not v:
            setattr(s, k, None)
        else:
            setattr(s, snake(k), v)


def get_school(id) -> School:
    s = School.objects.filter(pk=num(id)).first()
    if not s:
        raise ApiError(404, 'School not found')
    return s


# ================================================================== notifications
@user_view
def notifications(request):
    """Fast read-only notification feed. Avoids heavy N+1 DB write backfills on every poll."""
    limit = min(100, max(10, int(request.GET.get('limit') or 40)))
    qs = Notification.objects.filter(user=request.me).order_by('-created_at')
    items = [notification_json(n) for n in qs[:limit]]
    unread = Notification.objects.filter(user=request.me, read_at__isnull=True).count()
    resp = JsonResponse({'success': True, 'data': items, 'unread': unread})
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


@user_view
def notifications_read_all(request):
    Notification.objects.filter(user=request.me, read_at__isnull=True).update(read_at=timezone.now())
    return done()


@user_view
def notification_read(request, id):
    if OID.fullmatch(id):
        Notification.objects.filter(pk=id, user=request.me).update(read_at=timezone.now())
    return done()


@user_view
def logout_all(request):
    revoke_all_sessions(request.me.pk)
    resp = done()
    clear_session_cookies(resp)
    return resp


# ================================================================== owner sign-up (public)
LIMIT_MSG = 'Too many attempts. Please wait a few minutes and try again.'


def _free_deleted_user_identity(u: User) -> None:
    """Release email, phone, and owned school links when an owner/user/student is deleted
    so they can cleanly re-register and sign in again."""
    if u.role == 'school_owner':
        School.objects.filter(owner=u).update(owner=None)
        SchoolRegistration.objects.filter(owner=u).delete()
    u.status = 'deleted'
    if not (u.email or '').startswith('deleted_'):
        u.email = f'deleted_{u.pk}@deleted.local'
    u.phone = None
    u.save(update_fields=['status', 'email', 'phone'])
    revoke_all_sessions(u.pk)


def _purge_soft_deleted_conflicts(email: str | None = None, phone: str | None = None) -> None:
    """Clean up any legacy soft-deleted users that still hold an email or phone number."""
    if email:
        for stale in User.objects.filter(email__iexact=email.strip(), status='deleted'):
            _free_deleted_user_identity(stale)
    if phone:
        digits = re.sub(r'\D', '', str(phone or ''))
        if len(digits) >= 7:
            tail10 = digits[-10:]
            for stale in User.objects.filter(status='deleted').exclude(phone__isnull=True).exclude(phone=''):
                sd = re.sub(r'\D', '', str(stale.phone or ''))
                if len(sd) >= 7 and sd[-10:] == tail10:
                    _free_deleted_user_identity(stale)


def _email_usable(email: str) -> None:
    _purge_soft_deleted_conflicts(email=email)
    if User.objects.filter(email__iexact=email).exclude(status='deleted').exists():
        raise ApiError(409, 'An account with this email already exists. Please sign in instead.')
    good, reason = check_email_domain(email)
    if not good:
        raise ApiError(422, reason)


@rate_limit(10, 40, LIMIT_MSG, scope='captcha')
def captcha(request):
    resp = done(issue_captcha())
    resp['Cache-Control'] = 'no-store'
    return resp


@rate_limit(10, 40, LIMIT_MSG, scope='check-email')
def check_email(request):
    _email_usable(parse(EmailOnly, json_body(request))['email'])
    return JsonResponse({'success': True, 'message': 'This email can be used'})


@rate_limit(15, 10, LIMIT_MSG, scope='email-send')
def email_send(request):
    from .mail import send_mail_detailed
    email = parse(EmailOnly, json_body(request))['email']
    _email_usable(email)
    code = issue_signup_code('email', email, client_ip(request))
    res = send_mail_detailed(
        email,
        'Your GurukulGateway verification code',
        f'Your verification code is {code}.\n\nIt is valid for 10 minutes. If you did not ask for it, you can ignore this email. Never share this code with anyone.',
    )
    if not res.get('sent'):
        raise ApiError(503, res.get('error') or 'Could not deliver verification email. Please check email settings or try again.')

    msg = f'We sent a 6-digit verification code to {email}. Please check your inbox and spam folder.'
    return JsonResponse({'success': True, 'message': msg,
                         'data': {'expiresInSeconds': CODE_TTL_SECONDS, 'resendAfterSeconds': RESEND_AFTER_SECONDS,
                                  'delivery': 'sent', 'note': 'Check your email inbox and spam folder.'}})


@rate_limit(15, 20, LIMIT_MSG, scope='email-verify')
def email_verify(request):
    d = parse(EmailCode, json_body(request))
    return JsonResponse({'success': True, 'message': 'Email verified', 'data': {'proof': verify_signup_code('email', d['email'], d['code'])}})


def _fail(message, field):
    return ApiError(400, message, {field: [message]})


def _norm_claim_text(val) -> str:
    return re.sub(r'\s+', ' ', str(val or '').strip()).lower()


def school_claim_info(request, key):
    """GET /api/schools/<key>/claim-info — returns official locked school identity & claim eligibility."""
    s = School.objects.filter(pk=int(key)).first() if str(key).isdigit() else School.objects.filter(slug=key).first()
    if not s:
        raise ApiError(404, 'School not found')
    already_claimed = bool(s.owner_id)
    has_pending = SchoolRegistration.objects.filter(
        claimed_school=s, status__in=('pending', 'info_requested')
    ).exists()
    district = getattr(s, 'district', '') or s.city or ''
    locality = s.locality or s.area or ''
    address = s.address or ', '.join(p for p in [locality, s.city, s.state] if p)
    return done({
        'id': s.pk,
        'slug': s.slug,
        'name': s.name,
        'type': s.type,
        'state': s.state or '',
        'district': district,
        'city': s.city or '',
        'locality': locality,
        'area': s.area or '',
        'address': address,
        'pincode': s.pincode or '',
        'image': s.image or s.logo or None,
        'logo': s.logo or None,
        'alreadyClaimed': already_claimed,
        'hasPendingClaim': has_pending,
        'claimEligible': not already_claimed,
    })


@rate_limit(60, 10, 'Too many registrations from this network. Please try again later.', scope='owner-register')
def school_registration_create(request):
    """Dormant owner account + PENDING registration/claim with strict backend school-claim locking."""
    b = parse(OwnerSignupBody, json_body(request))
    if not consume_captcha(b['captchaId'], b['captchaText']):
        raise _fail('The captcha is wrong or expired. Please try the new image.', 'captchaText')
    email_id = read_proof(b['emailProof'], 'email', b['ownerEmail'])
    if not email_id:
        raise _fail('Please verify this email address with the code we send you.', 'ownerEmail')
    _purge_soft_deleted_conflicts(email=b['ownerEmail'], phone=b['ownerPhone'])
    if User.objects.filter(email__iexact=b['ownerEmail']).exclude(status='deleted').exists():
        raise ApiError(409, 'An account with this email already exists. Please sign in instead.', {'ownerEmail': ['An account with this email already exists']})
    if User.objects.filter(phone=b['ownerPhone'], role='school_owner').exclude(status='deleted').exists():
        raise ApiError(409, 'This mobile number is already registered with a school owner account.', {'ownerPhone': ['Already registered']})

    is_claim = bool(b.get('isClaim') or b.get('claimedSchoolId'))
    claimed_school_id = b.get('claimedSchoolId')
    claimed_school = None

    if is_claim:
        if not claimed_school_id:
            raise ApiError(400, 'A valid school ID is required to submit a Claim School request.', {'claimedSchoolId': ['School ID is required']})
        claimed_school = School.objects.filter(pk=claimed_school_id).first()
        if not claimed_school:
            raise ApiError(404, 'The selected school does not exist.', {'claimedSchoolId': ['School not found']})
        if claimed_school.owner_id:
            raise ApiError(409, 'This school has already been claimed by a verified owner.')
        if SchoolRegistration.objects.filter(
            claimed_school=claimed_school,
            owner_email__iexact=b['ownerEmail'],
            status__in=('pending', 'info_requested'),
        ).exists():
            raise ApiError(409, 'You already have an active claim request pending for this school.')
        if SchoolRegistration.objects.filter(
            claimed_school=claimed_school,
            status__in=('pending', 'info_requested'),
        ).exists():
            raise ApiError(409, 'A claim request for this school is already under review by our team.')

        # Backend tamper validation: reject modified locked school identity/location fields
        official_district = getattr(claimed_school, 'district', '') or claimed_school.city or ''
        official_locality = claimed_school.locality or claimed_school.area or ''
        official_address = claimed_school.address or ', '.join(p for p in [official_locality, claimed_school.city, claimed_school.state] if p)
        official_pincode = claimed_school.pincode or ''

        tamper_checks = [
            ('schoolName', b.get('schoolName'), claimed_school.name),
            ('state', b.get('state'), claimed_school.state),
            ('city', b.get('city'), claimed_school.city),
        ]
        if official_district and b.get('district'):
            tamper_checks.append(('district', b.get('district'), official_district))
        if official_locality and b.get('locality'):
            tamper_checks.append(('locality', b.get('locality'), official_locality))
        if official_address and b.get('address'):
            tamper_checks.append(('address', b.get('address'), official_address))
        if official_pincode and b.get('pincode'):
            tamper_checks.append(('pincode', b.get('pincode'), official_pincode))

        tampered = {}
        for field_key, submitted_v, official_v in tamper_checks:
            if official_v and submitted_v and _norm_claim_text(submitted_v) != _norm_claim_text(official_v):
                tampered[field_key] = ['Existing school information cannot be modified in the Claim School form.']
        if tampered:
            raise ApiError(400, 'Locked school information cannot be changed through the claim form.', tampered)

    if not consume_proof(email_id, 'email', b['ownerEmail']):
        raise ApiError(400, 'Your verification expired or was already used. Please verify your email again.')

    # Support single full name or separate first/last name
    full_name = (b.get('fullName') or f"{b.get('firstName') or ''} {b.get('lastName') or ''}").strip()
    if ' ' in full_name:
        first_name, last_name = full_name.split(' ', 1)
    else:
        first_name, last_name = full_name, ''

    designation = (b.get('designation') or 'Owner').strip()
    designation_other = (b.get('designationOther') or '').strip()
    institution_name = (b.get('institutionName') or '').strip()
    affiliation_ref = (b.get('affiliationRef') or '').strip()
    school_type_other = (b.get('schoolTypeOther') or '').strip()
    verification_docs = b.get('verificationDocuments') or []
    verification_notes = (b.get('verificationNotes') or '').strip()

    # For claim requests, ALWAYS store official DB school identity & location fields
    if is_claim and claimed_school:
        final_school_name = claimed_school.name
        final_school_type = claimed_school.type or 'Day School'
        final_state = claimed_school.state or b['state']
        final_district = getattr(claimed_school, 'district', '') or claimed_school.city or ''
        final_city = claimed_school.city or b['city']
        final_locality = claimed_school.locality or claimed_school.area or ''
        final_address = claimed_school.address or ', '.join(p for p in [final_locality, final_city, final_state] if p)
        final_pincode = claimed_school.pincode or ''
    else:
        final_school_name = b['schoolName']
        final_school_type = b.get('schoolType') or 'Day School'
        final_state = b['state']
        final_district = (b.get('district') or '').strip()
        final_city = b['city']
        final_locality = (b.get('locality') or '').strip()
        final_address = b.get('address') or f"{b['city']}, {b['state']}"
        final_pincode = (b.get('pincode') or '').strip()

    # Check for free email domain to flag for extra scrutiny
    free_domains = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'rediffmail.com', 'icloud.com']
    email_domain = b['ownerEmail'].split('@')[-1].lower() if '@' in b['ownerEmail'] else ''
    is_free = email_domain in free_domains
    review_note = 'Registered with free email domain. Additional verification recommended.' if is_free else ''

    owner = User.objects.create(
        first_name=first_name, last_name=last_name, email=b['ownerEmail'], phone=b['ownerPhone'],
        role='school_owner', owner_status='pending_verification', email_verified=True,
        designation=designation, designation_other=designation_other,
        institution_name=institution_name or final_school_name, affiliation_ref=affiliation_ref,
        password_hash=hash_password(b['password'])
    )
    try:
        reg = SchoolRegistration.objects.create(
            school_name=final_school_name, school_type=final_school_type, school_type_other=school_type_other,
            school_email=b['ownerEmail'], school_phone=b['ownerPhone'],
            owner_name=full_name, owner_email=b['ownerEmail'], owner_phone=b['ownerPhone'], email_verified=True,
            designation=designation, designation_other=designation_other,
            institution_name=institution_name, affiliation_ref=affiliation_ref,
            verification_documents=verification_docs, verification_notes=verification_notes,
            is_claim=is_claim, claimed_school=claimed_school,
            consent_at=timezone.now(), signup_ip=client_ip(request), owner=owner,
            state=final_state, district=final_district, city=final_city, locality=final_locality,
            address=final_address, pincode=final_pincode,
            review_note=review_note
        )
    except Exception:
        owner.delete()  # never leave an owner without a registration
        raise
    notify_registration_received(reg, b['ownerEmail'])
    return JsonResponse({
        'success': True,
        'message': (
            f'Your claim request for {final_school_name} has been submitted and is pending Super Admin review.'
            if is_claim else
            'Your registration request is pending. Our admin team will review it and notify you via email.'
        ),
        'data': {'id': reg.pk, 'status': reg.status, 'ownerStatus': owner.owner_status, 'isClaim': is_claim, 'claimedSchoolId': claimed_school.pk if claimed_school else None}
    }, status=201)


@owner_view
def my_registrations(request):
    return done([registration_json(r) for r in SchoolRegistration.objects.filter(owner=request.me).order_by('-created_at')])


# ================================================================== public: facility catalog + enquiries
def facility_catalog(request):
    """Every facility name already used on the site, grouped. The wizard shows these as checkboxes."""
    rows = Facility.objects.values('group', 'name').annotate(n=Count('id')).order_by('group', '-n', 'name')
    out: dict[str, list[str]] = {}
    for r in rows:
        out.setdefault(r['group'], []).append(r['name'])
    return done(out)


@rate_limit(60, 10, 'Too many enquiries from this network. Please try again later.', scope='enquiry')
def school_enquiry_create(request, key):
    s = School.objects.filter(pk=int(key)).first() if key.isdigit() else School.objects.filter(slug=key).first()
    if not s or s.status != 'approved':
        raise ApiError(404, 'School not found')
    d = parse(EnquiryBody, json_body(request))
    user = None
    try:
        user = authenticate(request)
    except Exception:
        pass
    if not user and d.get('email'):
        user = User.objects.filter(email__iexact=d.get('email').strip().lower()).first()

    e = Enquiry.objects.create(
        school=s,
        user=user,
        parent_name=d['parentName'],
        email=d.get('email'),
        phone=d['phone'],
        class_applying=d.get('classApplying'),
        message=d.get('message') or '',
        status='new',
    )
    try:
        from .lead_service import sync_lead_for_enquiry
        sync_lead_for_enquiry(e)
    except Exception as ex:
        print('[sync lead error]:', ex)
    if s.owner_id:
        notify(s.owner_id, 'enquiry.new', 'New enquiry', f'{e.parent_name} asked about {s.name}', '/owner/leads')
    if e.email:
        try:
            from .email_templates_service import send_templated_email
            from .mail import get_channel_counsellor_emails, resolve_gg_counselling_channel
            from .notify import send_all
            from . import conf as app_conf
            from django.utils import timezone as dj_tz
            chan_key = resolve_gg_counselling_channel(school=s, is_profile=True)
            site_url = (app_conf.FRONTEND_URL or 'https://gurukulgateway.com').rstrip('/')
            send_templated_email(
                key='counseling_booked',
                to_email=e.email,
                reply_to=(e.email or '').strip(),
                channel=chan_key,
                context={
                    'student_name': e.parent_name,
                    'college_name': s.name,
                    'counselor_name': 'Gurukul Gateway Admissions Team',
                    'session_date': dj_tz.localdate().strftime('%d %b %Y'),
                    'session_time': 'Within 24 hours',
                    'meeting_link': f'{site_url}/counselling',
                    'profile_url': f'{site_url}/schools/{s.slug}',
                },
            )
            c_recips = [c for c in get_channel_counsellor_emails(chan_key) if c.lower() != e.email.strip().lower()]
            if c_recips:
                send_all(
                    c_recips,
                    f"[{chan_key.replace('_', ' ').title()} Desk] School Enquiry: {s.name}",
                    f"Parent: {e.parent_name} | School: {s.name} | Contact: {e.email}",
                    reply_to=(e.email or '').strip(),
                    channel=chan_key,
                )
        except Exception as exc:
            print('[school_enquiry_create email error]:', exc)
    return done(enquiry_json(e), status=201)


# ================================================================== OWNER PANEL
EDITABLE_STATES = ['draft', 'rejected', 'info_requested']
IDENTITY = ['name', 'city', 'state', 'type', 'branchName', 'isMainCampus', 'udiseCode']  # locked once a school is live


def owned(request, id) -> School:
    """An owner only ever reaches their own schools. Another owner's id answers 404, never 403."""
    s = School.objects.filter(pk=int(id), owner=request.me).first() if str(id).isdigit() else None
    if not s:
        raise ApiError(404, 'School not found')
    return s


def slug_of(name, branch, area, city, id_) -> str:
    from .helpers import slug_for
    full_name = f"{name} {branch or ''}".strip()
    return f"{slug_for(full_name, area or '', city)}-{id_}"


def my_institution(request) -> Institution:
    inst = Institution.objects.filter(owner=request.me).first()
    if not inst:
        reg = SchoolRegistration.objects.filter(owner=request.me).order_by('-created_at').first()
        inst = Institution.objects.create(owner=request.me, name=reg.school_name if reg else f'{request.me.first_name} {request.me.last_name}'.strip())
    return inst


@owner_view
def owner_dashboard(request):
    """Optimized single-pass aggregated dashboard metrics for fast first-login rendering."""
    from datetime import date
    from django.db.models import Avg
    from .models import Lead, Admission, Review, CampusVisit, SchoolFieldApproval
    from .billing_service import get_school_lead_entitlement

    cache_key = f'owner_dash:{request.me.pk}'
    if request.GET.get('refresh') != '1':
        cached_payload = cache.get(cache_key)
        if cached_payload is not None:
            resp = done(cached_payload)
            resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
            return resp

    eff_owner = resolve_effective_owner(request.me)
    schools_list = list(
        School.objects.filter(owner=eff_owner)
        .only('id', 'name', 'city', 'status', 'review_note', 'verification', 'website', 'image', 'gallery', 'description')
        .order_by('id')[:20]
    )
    school_ids = [s.id for s in schools_list]
    by_status: dict[str, int] = {}
    for s in schools_list:
        by_status[s.status] = by_status.get(s.status, 0) + 1

    pending_photos = Photo.objects.filter(owner=request.me, status='pending').count() if school_ids else 0
    todo: list[str] = []
    for s in schools_list:
        todo += todo_for(s, pending_photos)

    today = date.today()
    if school_ids:
        lead_agg = Lead.objects.filter(school_id__in=school_ids, is_merged=False).aggregate(
            total=Count('id'),
            open_leads=Count('id', filter=Q(stage='new')),
            contacted=Count('id', filter=Q(stage='contacted')),
            visit_planned=Count('id', filter=Q(stage='visit_planned')),
            applied=Count('id', filter=Q(stage='applied')),
            admitted=Count('id', filter=Q(stage='admitted')),
            lost=Count('id', filter=Q(stage='lost')),
            followups_today=Count('id', filter=Q(follow_up_date=today)),
        )
        adm_agg = Admission.objects.filter(school_id__in=school_ids).aggregate(
            total=Count('id'),
            confirmed=Count('id', filter=Q(status__in=('accepted', 'admitted', 'enrolled', 'confirmed'))),
            pending=Count('id', filter=Q(status__in=('submitted', 'pending', 'under_review', 'shortlisted'))),
            waitlisted=Count('id', filter=Q(status='waitlisted')),
        )
        rev_agg = Review.objects.filter(school_id__in=school_ids).aggregate(total=Count('id'), avg=Avg('rating'))
        enq_agg = Enquiry.objects.filter(school_id__in=school_ids).aggregate(
            total=Count('id'),
            open_enq=Count('id', filter=Q(status='new')),
        )
        total_visits = CampusVisit.objects.filter(school_id__in=school_ids).count()
        pending_approvals = SchoolFieldApproval.objects.filter(school_id__in=school_ids, status='pending').count()
    else:
        lead_agg = {'total': 0, 'open_leads': 0, 'contacted': 0, 'visit_planned': 0, 'applied': 0, 'admitted': 0, 'lost': 0, 'followups_today': 0}
        adm_agg = {'total': 0, 'confirmed': 0, 'pending': 0, 'waitlisted': 0}
        rev_agg = {'total': 0, 'avg': 0.0}
        enq_agg = {'total': 0, 'open_enq': 0}
        total_visits = 0
        pending_approvals = 0

    total_leads = int(lead_agg.get('total') or 0)
    applied_leads = int(lead_agg.get('applied') or 0)
    admitted_leads = int(lead_agg.get('admitted') or 0)
    confirmed_admissions = int(adm_agg.get('confirmed') or 0)

    primary = schools_list[0] if schools_list else None
    ent = get_school_lead_entitlement(primary) if primary else {
        'code': 'free', 'name': 'Free Starter', 'is_paid': False, 'status': 'active', 'end_date': None,
        'leadLimit': 10, 'leadsReceived': 0, 'leadsUnlocked': 0, 'leadsUsed': 0, 'leadsRemaining': 10, 'limitReached': False,
    }
    ent_public = {k: v for k, v in ent.items() if k != 'unlockedKeys'}

    converted = applied_leads + admitted_leads + confirmed_admissions
    conversion_rate = f'{min(100.0, (converted / total_leads) * 100):.1f}%' if total_leads > 0 else '0.0%'

    payload = {
        'schoolsByStatus': by_status,
        'schools': len(schools_list),
        'pendingPhotos': pending_photos,
        'pendingFieldApprovals': pending_approvals,
        'openEnquiries': int(enq_agg.get('open_enq') or 0),
        'totalEnquiries': int(enq_agg.get('total') or 0),
        'unreadNotifications': Notification.objects.filter(user=request.me, read_at__isnull=True).count(),
        'openLeads': int(lead_agg.get('open_leads') or 0),
        'contactedLeads': int(lead_agg.get('contacted') or 0),
        'visitPlannedLeads': int(lead_agg.get('visit_planned') or 0),
        'appliedLeads': applied_leads,
        'admittedLeads': admitted_leads,
        'lostLeads': int(lead_agg.get('lost') or 0),
        'followupsToday': int(lead_agg.get('followups_today') or 0),
        'totalLeads': total_leads,
        'totalAdmissions': int(adm_agg.get('total') or 0),
        'confirmedAdmissions': confirmed_admissions,
        'pendingAdmissions': int(adm_agg.get('pending') or 0),
        'waitlistedAdmissions': int(adm_agg.get('waitlisted') or 0),
        'totalVisits': total_visits,
        'totalReviews': int(rev_agg.get('total') or 0),
        'avgRating': round(float(rev_agg.get('avg') or 0.0), 1),
        'conversionRate': conversion_rate,
        'activePlan': ent_public,
        'leadEntitlement': ent_public,
        'isPaidPlan': bool(ent_public.get('is_paid', False)),
        'isFreePlan': not bool(ent_public.get('is_paid', False)),
        'generatedAt': timezone.now().isoformat(),
        'todo': todo,
        'registrations': [registration_json(r) for r in SchoolRegistration.objects.filter(owner=request.me).order_by('-created_at')[:10]],
    }
    cache.set(cache_key, payload, 20)
    resp = done(payload)
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


@owner_view
def owner_school(request):
    """Legacy single-school endpoint kept for the existing dashboard page — uses field-level diff approvals."""
    from .field_approvals import submit_school_field_changes

    def get(r):
        regs = SchoolRegistration.objects.filter(owner=r.me).order_by('-created_at')
        s = School.objects.filter(owner=r.me).order_by('id').first()
        return done({'registrations': [registration_json(x) for x in regs], 'school': school_json(s) if s else None})

    def patch(r):
        data = parse_partial(OwnerPatchSchool, json_body(r))
        s = School.objects.filter(owner=r.me).order_by('id').first()
        if not s:
            raise ApiError(404, 'Your school is not approved yet. You can edit its profile once it is approved.')
        if 'feeMin' in data and 'feeMax' in data and data['feeMax'] < data['feeMin']:
            raise ApiError(400, 'Validation failed', {'feeMax': ['Maximum fee cannot be lower than the minimum fee']})
        live = s.status not in EDITABLE_STATES
        if live:
            created, summary = submit_school_field_changes(s, r.me, data, request=r)
            s.refresh_from_db()
            cache.delete(f'owner_dash:{r.me.pk}')
            return done(school_json(s), fieldApprovals=summary, changedCount=len(created),
                        message=(f'{len(created)} changed field(s) submitted for Super Admin approval.' if created else 'No changes detected compared to the approved profile.'))
        apply_school(s, data)
        s.save()
        cache.delete(f'owner_dash:{r.me.pk}')
        audit(r.me, 'owner.school.update', 'School', s.pk, {'fields': list(data)}, r)
        return done(school_json(s))
    return by_method(request, GET=get, PATCH=patch)


@owner_view
def owner_institution(request):
    import json as _json
    from .models import SiteSetting
    from .schemas import parse_partial
    inst = my_institution(request)
    cfg_key = f'owner_enquiry_config:{request.me.id}'

    def _with_cfg(base):
        row = SiteSetting.objects.filter(key=cfg_key).first()
        if row and row.value:
            try:
                base['enquiryConfig'] = _json.loads(row.value)
            except Exception:
                pass
        return base

    def put(r):
        raw = json_body(r)
        allowed_fields = {k: raw[k] for k in ('name', 'trustName', 'website', 'description', 'foundedYear') if k in raw}
        d = parse_partial(InstitutionBody, allowed_fields) if allowed_fields else {}
        for k, a in [('name', 'name'), ('trustName', 'trust_name'), ('website', 'website'), ('description', 'description'), ('foundedYear', 'founded_year')]:
            if k in d:
                setattr(inst, a, d[k])
        inst.save()
        if isinstance(raw.get('enquiryConfig'), dict):
            SiteSetting.objects.update_or_create(
                key=cfg_key,
                defaults={'value': _json.dumps(raw['enquiryConfig']), 'note': f'Owner enquiry auto-reply config ({r.me.id})'},
            )
        audit(r.me, 'owner.institution.update', 'Institution', inst.pk, None, r)
        return done(_with_cfg(institution_json(inst)))
    return by_method(request, GET=lambda r: done(_with_cfg(institution_json(inst))), PUT=put)


@owner_view
def owner_schools(request):
    def get(r):
        out = []
        for s in School.objects.filter(owner=r.me).order_by('-is_main_campus', 'created_at'):
            j = school_json(s)
            j['contentScore'] = content_score(s)
            out.append(j)
        return done(out)

    def post(r):
        inst = my_institution(r)
        d = parse(OwnerCreateSchool, json_body(r))
        udise = d.pop('udiseCode', None)
        first = not School.objects.filter(owner=r.me).exists()
        s = School(institution=inst, owner=r.me, status='draft', verified=False, is_main_campus=d.pop('isMainCampus', first))
        apply_school(s, d)
        if udise:
            vset(s, udiseCode=udise)
        s.slug = f'tmp-{random.randrange(10 ** 12)}'
        s.save()  # assigns the numeric id
        s.slug = slug_of(s.name, s.branch_name, s.area, s.city, s.pk)
        s.save()
        audit(r.me, 'owner.school.create', 'School', s.pk, {'name': s.name}, r)
        notify_school_built(s)
        return done(school_json(s), status=201)
    return by_method(request, GET=get, POST=post)


@owner_view
def owner_branch(request, id):
    """Add a branch = the wizard with step 1 'branch of ...': copies institution, name, board, logo, fees and a same-domain website."""
    src = owned(request, id)
    d = parse(BranchBody, json_body(request))
    keys = ['name', 'type', 'classes', 'boards', 'gender', 'medium', 'description', 'hostel', 'facilities', 'highlights', 'languages', 'website', 'fee_min', 'fee_max', 'logo']
    b = School(institution_id=src.institution_id, owner=request.me, status='draft', verified=False, is_main_campus=False, **{k: getattr(src, k) for k in keys})
    apply_school(b, d)
    if vget(src, 'websiteVerifiedAt'):
        vset(b, websiteVerifiedAt=vget(src, 'websiteVerifiedAt'))
    b.slug = f'tmp-{random.randrange(10 ** 12)}'
    b.save()
    b.slug = slug_of(src.name, d['branchName'], d.get('area'), d['city'], b.pk)
    b.save()
    audit(request.me, 'owner.school.branch', 'School', b.pk, {'from': src.pk}, request)
    notify_school_built(b)
    return done(school_json(b), status=201)


@owner_view
def owner_school_detail(request, id):
    def get(r):
        s = owned(r, id)
        j = school_json(s)
        j['contentScore'] = content_score(s)
        return done(j)

    def patch(r):
        from .field_approvals import submit_school_field_changes
        s = owned(r, id)
        data = parse_partial(OwnerUpdateSchool, json_body(r))  # autosave: any subset of fields
        live = s.status not in EDITABLE_STATES
        if live:
            # Strip unchanged identity fields silently if the frontend sends full form state;
            # reject ONLY if the owner actually attempted to modify a locked identity field.
            for k in list(IDENTITY):
                if k in data:
                    if k == 'udiseCode':
                        cur_v = vget(s, 'udiseCode')
                    else:
                        cur_v = getattr(s, snake(k), None)
                    if str(cur_v or '').strip() == str(data[k] or '').strip():
                        data.pop(k, None)
                    else:
                        raise ApiError(403, 'Name, type, city, state and UDISE code are locked on a live school. Ask the admin to change them.')
            created, summary = submit_school_field_changes(s, r.me, data, request=r)
            s.refresh_from_db()
            cache.delete(f'owner_dash:{r.me.pk}')
            j = school_json(s)
            j['contentScore'] = content_score(s)
            return done(j, fieldApprovals=summary, changedCount=len(created),
                        message=(f'{len(created)} changed field(s) submitted for Super Admin approval.' if created else 'No changes detected compared to the approved profile.'))
        if isinstance(data.get('email'), str) and data['email'] != s.email:
            vset(s, emailVerifiedAt=None)
        if isinstance(data.get('website'), str) and data['website'] != s.website:
            vset(s, websiteVerifiedAt=None)
        apply_school(s, data)
        s.save()
        cache.delete(f'owner_dash:{r.me.pk}')
        audit(r.me, 'owner.school.update', 'School', s.pk, {'fields': list(data)}, r)
        return done(school_json(s))

    def delete(r):
        s = owned(r, id)
        if s.status == 'approved':  # live schools are hidden, never hard-deleted
            s.status = 'archived'
            s.save()
        else:
            s.delete()
        audit(r.me, 'owner.school.delete', 'School', id, None, r)
        return done()
    return by_method(request, GET=get, PATCH=patch, PUT=patch, DELETE=delete)


@owner_view
def owner_check_website(request):
    """Wizard step 5 [Check website]. If it is for a saved school (`schoolId`), a reachable site is recorded on it."""
    raw = json_body(request)
    d = parse(WebsiteCheckBody, raw)
    res = check_website(d['url'])
    sid = raw.get('schoolId')
    if res['ok'] and sid is not None and str(sid).isdigit():
        s = owned(request, sid)
        s.website = res['url']
        vset(s, websiteCheckedAt=now_iso())
        s.save()
    return done(res)


@owner_view
def owner_missing(request, id):
    """Wizard step 8: the exact list of what is still missing before [Submit for review]."""
    s = owned(request, id)
    m = missing_for_submit(s)
    return done({'ready': not m, 'missing': m, 'contentScore': content_score(s)})


@owner_view
def owner_verify_request(request, id):
    s = owned(request, id)
    if not s.email:
        raise ApiError(422, 'Save the school email first')
    code = str(random.SystemRandom().randrange(100000, 1000000))
    cache.set(f'verify:{s.pk}', code, 600)
    res = send_verify_code(s, 'email', code)
    if not res.get('sent'):
        cache.delete(f'verify:{s.pk}')
        raise ApiError(503, res.get('error') or 'Could not deliver verification email. Check email settings or try again.')
    return done(message='Verification code sent to your registered email.')


@owner_view
def owner_verify_confirm(request, id):
    s = owned(request, id)
    code = parse(CodeBody, json_body(request))['code']
    saved = cache.get(f'verify:{s.pk}')
    if not (saved and saved == code):
        raise ApiError(400, 'That code is wrong or expired. Request a new one.')
    cache.delete(f'verify:{s.pk}')
    vset(s, emailVerifiedAt=now_iso(), level='contact')
    s.save()
    audit(request.me, 'owner.school.verify', 'School', s.pk, {'channel': 'email'}, request)
    notify_verified(s, 'Email')
    return done(school_json(s))


@owner_view
def owner_submit(request, id):
    s = owned(request, id)
    if s.status not in EDITABLE_STATES:
        raise ApiError(409, 'This school is already submitted or live')
    m = missing_for_submit(s)  # website is re-checked right now; at least one photo (even pending) must exist
    if m:
        raise ApiError(422, 'Complete these before submitting: ' + ', '.join(x['message'] for x in m), {'missing': m})
    s.status, s.submitted_at, s.review_note = 'pending', timezone.now(), ''
    vset(s, websiteVerifiedAt=now_iso())
    s.save()
    audit(request.me, 'owner.school.submit', 'School', s.pk, None, request)
    notify_profile_submitted(s)
    return done(school_json(s))


@owner_view
def owner_facilities(request, id):
    """Facilities tab / wizard step 4: pick from the catalog (or add your own). PUT replaces the school's list."""
    s = owned(request, id)

    def get(r):
        return done([{'id': f.id, 'group': f.group, 'name': f.name, 'description': f.description, 'available': f.available}
                     for f in Facility.objects.filter(school=s).order_by('group', 'sort_order', 'name')])

    def put(r):
        items = parse(FacilitiesBody, json_body(r))['items']
        keep = {(i['group'], i['name']) for i in items}
        for f in Facility.objects.filter(school=s):
            if (f.group, f.name) not in keep:
                f.delete()
        have = {(f.group, f.name) for f in Facility.objects.filter(school=s)}
        for n, i in enumerate(items):
            if (i['group'], i['name']) not in have:
                Facility.objects.create(school=s, group=i['group'], name=i['name'], description=i.get('description') or '', sort_order=n)
        s.facilities = [i['name'] for i in items]
        s.save()
        audit(r.me, 'owner.facilities.update', 'School', s.pk, {'count': len(items)}, r)
        return get(r)
    return by_method(request, GET=get, PUT=put)


@owner_view
def owner_sections(request, id):
    """Highlights, awards, languages, YouTube videos, alumni and board results (one save per tab)."""
    s = owned(request, id)
    d = parse_partial(ListItemsBody, json_body(request))
    for k, v in d.items():
        if k == 'videos':
            v = [{'title': x['title'], 'youtubeId': x.get('youtubeId')} for x in v]
        setattr(s, snake(k), v)
    s.save()
    audit(request.me, 'owner.school.sections', 'School', s.pk, {'fields': list(d)}, request)
    return done(school_json(s))


@owner_view
def owner_history(request, id):
    """Who changed what and when."""
    s = owned(request, id)
    qs = AuditLog.objects.filter(target_type='School', target_id=str(s.pk)).select_related('actor').order_by('-created_at')[:80]
    out = []
    for a in qs:
        j = audit_json(a)
        j['actorName'] = f'{a.actor.first_name} {a.actor.last_name}'.strip() if a.actor else None
        out.append(j)
    return done(out)


@owner_view
def owner_school_photos(request, id):
    s = owned(request, id)

    def get(r):
        return done([photo_json(p) for p in Photo.objects.filter(school=s).order_by('-created_at')])

    def post(r):
        raw = json_body(r)
        if (raw.get('url') or raw.get('imageUrl')) and not raw.get('data'):
            role = str(raw.get('role') or 'gallery').strip().lower()
            if role not in ('cover', 'logo', 'gallery'):
                role = 'gallery'
            d = {
                'role': role,
                'url': str(raw.get('url') or raw.get('imageUrl')).strip(),
                'caption': str(raw.get('caption') or '').strip()[:200],
                'category': str(raw.get('category') or 'Other').strip()[:60],
            }
        else:
            d = parse(PhotoUpload, raw)
        p = add_photo(s.pk, r.me.pk, d, False)
        audit(r.me, 'owner.photo.upload', 'Photo', p.pk, {'schoolId': s.pk, 'role': p.role}, r)
        notify_photo_submitted(s, p.role)
        return done(photo_json(p), status=201)
    return by_method(request, GET=get, POST=post)


@owner_view
def owner_photo(request, photo_id):
    p = Photo.objects.filter(pk=int(photo_id), owner=request.me).first() if str(photo_id).isdigit() else None
    if not p:
        raise ApiError(404, 'Photo not found')

    def patch(r):  # caption / order only (CRUD matrix)
        raw = json_body(r)
        if isinstance(raw.get('caption'), str):
            p.caption = raw['caption'].strip()[:200]
        if isinstance(raw.get('sortOrder'), int):
            p.sort_order = raw['sortOrder']
        p.save()
        return done(photo_json(p))

    def delete(r):
        pid = p.pk
        remove_photo(p)
        audit(r.me, 'owner.photo.delete', 'Photo', pid, None, r)
        return done()
    return by_method(request, PATCH=patch, DELETE=delete)


@owner_view
def owner_enquiries(request):
    """Inbox for all of the owner's schools. ?status=new|contacted|closed  ?schoolId=  ?format=csv"""
    from .views_leads import _get_owner_plan_info, _check_is_free_owner
    from .billing_service import mask_phone, mask_email, scrub_pii_text
    is_free, plan_info = _get_owner_plan_info(request, False)
    qs = Enquiry.objects.filter(school__owner=request.me).select_related('school').order_by('-created_at')
    if request.GET.get('status') in Enquiry.ENQUIRY_STATUSES:
        qs = qs.filter(status=request.GET['status'])
    if str(request.GET.get('schoolId') or '').isdigit():
        qs = qs.filter(school_id=int(request.GET['schoolId']))
    if request.GET.get('format') == 'csv':
        if is_free:
            raise ApiError(403, 'CSV export is available exclusively to Paid Plan schools. Upgrade your plan to export full contact data.')
        resp = HttpResponse(content_type='text/csv')
        resp['Content-Disposition'] = 'attachment; filename="enquiries.csv"'
        w = csv.writer(resp)
        w.writerow(['Date', 'School', 'Parent', 'Phone', 'Email', 'Class', 'Message', 'Status'])
        for e in qs:
            w.writerow([e.created_at.strftime('%Y-%m-%d %H:%M'), e.school.name, e.parent_name, e.phone, e.email or '', e.class_applying or '', e.message, e.status])
        return resp
    page, limit = paging(request)
    total = qs.count()
    rows = []
    for e in qs[(page - 1) * limit: page * limit]:
        row_free = _check_is_free_owner(request, False, school=e.school)
        j = enquiry_json(e)
        j['schoolName'] = e.school.name
        j['country'] = 'India'
        j['city'] = e.school.city
        boards = getattr(e.school, 'boards', None) or []
        j['preferredBoard'] = ', '.join([str(b) for b in boards if b]) if isinstance(boards, list) else str(boards or '')
        j['isMasked'] = row_free
        j['contactLocked'] = row_free
        j['planTier'] = 'free' if row_free else 'paid'
        j['upgradeRequired'] = row_free
        if row_free:
            j['phone'] = mask_phone(e.phone)
            j['email'] = mask_email(e.email)
            j['message'] = scrub_pii_text(e.message)
        rows.append(j)
    resp = done(rows, meta={
        **meta(total, page, limit),
        'isFreePlan': is_free,
        'upgradeRequired': is_free,
        'planTier': 'free' if is_free else 'paid',
        'planName': plan_info.get('name', 'Free Starter'),
    })
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


@owner_view
def owner_enquiry(request, id):
    from .views_leads import _check_is_free_owner
    from .billing_service import mask_phone, mask_email, scrub_pii_text
    e = Enquiry.objects.filter(pk=oid(id), school__owner=request.me).select_related('school').first()
    if not e:
        raise ApiError(404, 'Enquiry not found')
    row_free = _check_is_free_owner(request, False, school=e.school)
    if request.method == 'PATCH':
        body = json_body(request)
        prev_status = e.status
        prev_response = e.response_note or ''
        if 'status' in body:
            e.status = body['status']
        if 'responseNote' in body:
            e.response_note = body['responseNote']
        e.save()
        from .models import Lead, LeadEvent
        lead = Lead.objects.filter(linked_enquiry=e).first()
        if lead:
            stage_map = {'new': 'new', 'contacted': 'contacted', 'in_progress': 'visit_planned', 'resolved': 'admitted', 'closed': 'lost'}
            new_stage = stage_map.get(str(e.status or '').lower(), 'contacted' if e.status == 'contacted' else 'new')
            lead.stage = new_stage
            lead.save(update_fields=['stage', 'last_activity_at'])
            if (e.response_note or '') != prev_response and e.response_note:
                LeadEvent.objects.create(
                    lead=lead,
                    event_type='note',
                    author_id=str(request.me.id),
                    author_name=f"{request.me.first_name} {request.me.last_name}".strip() or e.school.name,
                    payload={'message': e.response_note},
                )
        # Notify the student whenever status changes or school sends a response
        if e.status != prev_status or ((e.response_note or '') != prev_response and e.response_note):
            try:
                student_user = e.user or (User.objects.filter(email__iexact=e.email).first() if e.email else None)
                status_pretty = str(e.status or 'updated').replace('_', ' ').title()
                if student_user:
                    Notification.objects.create(
                        user=student_user,
                        type='enquiry_update',
                        title=f'Enquiry Update from {e.school.name}: {status_pretty}',
                        body=(e.response_note or f'Your admission enquiry status has been updated to {status_pretty}.')[:300],
                        link='/account/enquiries',
                    )
                if e.email:
                    from .email_templates_service import send_templated_email
                    from . import conf as app_conf
                    site_url = (app_conf.FRONTEND_URL or 'https://gurukulgateway.com').rstrip('/')
                    send_templated_email(
                        key='enquiry_status_update',
                        to_email=e.email,
                        context={
                            'student_name': e.parent_name or 'Student',
                            'school_name': e.school.name,
                            'college_name': e.school.name,
                            'status': status_pretty,
                            'response_note': e.response_note or f'Status updated to {status_pretty}',
                            'profile_url': f'{site_url}/account/enquiries',
                        },
                    )
            except Exception as _enq_notify_err:
                print('[owner_enquiry student notify/email note]:', _enq_notify_err)
    j = enquiry_json(e)
    j['isMasked'] = row_free
    j['contactLocked'] = row_free
    if row_free:
        j['phone'] = mask_phone(e.phone)
        j['email'] = mask_email(e.email)
        j['message'] = scrub_pii_text(e.message)
    resp = done(j)
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


@owner_view
def owner_visits(request):
    """List or schedule campus visits for owner's schools."""
    from .models import CampusVisit
    if request.me.role in ('admin', 'super_admin'):
        qs = CampusVisit.objects.all()
    else:
        qs = CampusVisit.objects.filter(school__owner=request.me)

    status = request.GET.get('status')
    if status:
        qs = qs.filter(status=status)
    school_id = request.GET.get('schoolId')
    if school_id and school_id.isdigit():
        qs = qs.filter(school_id=int(school_id))
    search = request.GET.get('search', '').strip()
    if search:
        qs = qs.filter(Q(student_name__icontains=search) | Q(school__name__icontains=search))

    qs = qs.select_related('school', 'user').order_by('-visit_date', '-created_at')
    page, limit = paging(request)
    total = qs.count()
    rows = []
    from .views_leads import _check_is_free_owner
    from .billing_service import mask_phone, mask_email, scrub_pii_text
    for v in qs[(page - 1) * limit: page * limit]:
        row_free = _check_is_free_owner(request, request.me.role in ('admin', 'super_admin'), school=v.school)
        parent_name = f"{v.user.first_name} {v.user.last_name}".strip() or 'Parent'
        rows.append({
            'id': v.id,
            'schoolId': v.school_id,
            'schoolName': v.school.name,
            'studentName': v.student_name,
            'parentName': parent_name,
            'parentEmail': mask_email(v.user.email) if row_free else v.user.email,
            'parentPhone': mask_phone(v.user.phone) if row_free else (v.user.phone or ''),
            'isMasked': row_free,
            'contactLocked': row_free,
            'visitDate': v.visit_date.isoformat(),
            'visitTime': v.visit_time,
            'status': v.status,
            'notes': scrub_pii_text(v.notes) if row_free else v.notes,
            'rescheduleReason': v.reschedule_reason,
            'createdAt': v.created_at.isoformat(),
        })
    resp = done(rows, meta=meta(total, page, limit))
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


@owner_view
def owner_visit_detail(request, id):
    """Owner manages a specific campus visit: confirm, reschedule, complete, or cancel."""
    from .models import CampusVisit
    if request.me.role in ('admin', 'super_admin'):
        visit = CampusVisit.objects.filter(id=id).select_related('school', 'user').first()
    else:
        visit = CampusVisit.objects.filter(id=id, school__owner=request.me).select_related('school', 'user').first()
    if not visit:
        raise ApiError(404, 'Campus visit not found')

    if request.method in ('PATCH', 'PUT'):
        body = json_body(request)
        action = body.get('action')
        if action == 'confirm' or body.get('status') == 'confirmed':
            visit.status = 'confirmed'
        elif action == 'reschedule' or body.get('status') == 'rescheduled':
            visit.status = 'rescheduled'
            if body.get('visitDate'):
                from datetime import datetime
                visit.visit_date = datetime.strptime(body['visitDate'], '%Y-%m-%d').date()
            if body.get('visitTime'):
                visit.visit_time = body['visitTime']
            if body.get('reason'):
                visit.reschedule_reason = body['reason']
        elif action == 'complete' or body.get('status') == 'completed':
            visit.status = 'completed'
        elif action == 'cancel' or body.get('status') == 'cancelled':
            visit.status = 'cancelled'
            if body.get('reason'):
                visit.reschedule_reason = body['reason']

        if body.get('notes'):
            visit.notes = body['notes']
        visit.save()

        # In-app notification to the parent
        from .models import Notification
        Notification.objects.create(
            user=visit.user,
            type='visit_update',
            title=f'Campus Visit {visit.status.title()}: {visit.school.name}',
            body=f'Your campus visit is now {visit.status} for {visit.visit_date} at {visit.visit_time}.',
            link='/account/visits',
        )

        return done({
            'success': True,
            'status': visit.status,
            'visitDate': visit.visit_date.isoformat(),
            'visitTime': visit.visit_time,
            'notes': visit.notes,
        })

    return JsonResponse({'error': 'Method not allowed'}, status=405)


# ================================================================== ADMIN API
def last7days(model):
    days = [(timezone.now() - timedelta(days=6 - i)).date() for i in range(7)]
    rows = model.objects.filter(created_at__date__gte=days[0]).annotate(d=TruncDate('created_at')).values('d').annotate(n=Count('pk'))
    by = {r['d']: r['n'] for r in rows}
    return [d.isoformat() for d in days], [by.get(d, 0) for d in days]


@admin_view
def admin_stats(request):
    days, users_trend = last7days(User)
    _, regs_trend = last7days(SchoolRegistration)
    R = SchoolRegistration.objects
    return done({
        'users': User.objects.exclude(status='deleted').count(), 'schools': School.objects.count(),
        'pendingRegistrations': R.filter(status='pending').count(), 'approvedSchools': School.objects.filter(status__in=['approved', 'published']).count(),
        'rejectedRegistrations': R.filter(status='rejected').count(), 'suspendedRegistrations': R.filter(status='suspended').count(),
        'approvedRegistrations': R.filter(status='approved').count(),
        'pendingSubmissions': School.objects.filter(status='pending').count(), 'pendingPhotos': Photo.objects.filter(status='pending').count(),
        'newEnquiries': Enquiry.objects.filter(status='new').count(),
        'recentUsers': [user_full_json(u) for u in User.objects.exclude(status='deleted').order_by('-created_at')[:5]],
        'recentRegistrations': [registration_json(r) for r in R.order_by('-created_at')[:5]],
        'trend': {'days': days, 'users': users_trend, 'registrations': regs_trend},
    })


@admin_view
def admin_users(request):
    page, limit = paging(request)
    qs = User.objects.all()
    q = request.GET.get('q')
    if q:
        qs = qs.filter(Q(first_name__icontains=q) | Q(last_name__icontains=q) | Q(email__icontains=q))
    if request.GET.get('role') in ('parent', 'school_owner', 'admin'):
        qs = qs.filter(role=request.GET['role'])
    if request.GET.get('status'):
        qs = qs.filter(status=request.GET['status'])
    total = qs.count()
    items = qs.order_by('-created_at')[(page - 1) * limit: page * limit]
    return done([user_full_json(u) for u in items], meta=meta(total, page, limit))


def _guard_last_admin(target: User) -> None:
    if target.role == 'admin' and target.status == 'active' and User.objects.filter(role='admin', status='active').count() <= 1:
        raise ApiError(409, 'You cannot remove or suspend the last active administrator')


@admin_view
def admin_user(request, id):
    u = User.objects.filter(pk=oid(id)).first()
    if not u:
        raise ApiError(404, 'User not found')

    def patch(r):
        d = parse_partial(AdminUserPatch, json_body(r))
        if d.get('status') == 'suspended':
            if u.pk == r.me.pk:
                raise ApiError(409, 'You cannot suspend your own account')
            _guard_last_admin(u)
        for k, v in d.items():
            setattr(u, snake(k), v)
        u.save()
        if u.status != 'active':
            revoke_all_sessions(u.pk)
        audit(r.me, 'user.update', 'User', u.pk, {'fields': list(d)}, r)
        return done(user_full_json(u))

    def delete(r):  # delete user & release email/phone/school ownership so re-registration works immediately
        if u.pk == r.me.pk:
            raise ApiError(409, 'You cannot delete your own account')
        _guard_last_admin(u)
        _free_deleted_user_identity(u)
        audit(r.me, 'user.delete', 'User', u.pk, None, r)
        return done(user_full_json(u))
    return by_method(request, GET=lambda r: done(user_full_json(u)), PATCH=patch, DELETE=delete)


@admin_view
def admin_user_revoke(request, id):
    revoke_all_sessions(oid(id))
    audit(request.me, 'user.revoke_sessions', 'User', id, None, request)
    return done()


@admin_view
def admin_schools(request):
    def get(r):
        page, limit = paging(r)
        qs = School.objects.all()
        if r.GET.get('q'):
            qs = qs.filter(Q(name__icontains=r.GET['q']) | Q(city__icontains=r.GET['q']))
        st = r.GET.get('status')
        if st == 'live_unverified':
            qs = qs.filter(status='approved', verified=False)
        elif st == 'live_verified':
            qs = qs.filter(status='approved', verified=True)
        elif st == 'unverified':
            qs = qs.filter(verified=False).exclude(status='archived')
        elif st == 'verified':
            qs = qs.filter(verified=True).exclude(status='archived')
        elif st and st != 'all':
            qs = qs.filter(status=st)
        elif not st:
            qs = qs.exclude(status='archived')  # default list: everything except archived (see the Archived tab)
        total = qs.count()
        archived = School.objects.filter(status='archived').count()
        return done([school_row_json(s) for s in qs.order_by('-created_at', 'id')[(page - 1) * limit: page * limit]], meta=meta(total, page, limit),
                    archivedCount=archived)

    def post(r):
        raw = json_body(r)
        b = parse(AdminCreateSchool, raw)
        s = School(status=b.get('status', 'approved'), slug=b.get('slug') or unique_slug(b['name'], b.get('area') or '', b['city'], b.get('state') or ''))
        apply_school(s, b)
        s.save()
        try:
            from .views_admin_editor import _save_tables
            _save_tables(s, raw)
            s.save()
        except Exception:
            pass
        audit(r.me, 'admin.school.create', 'School', s.pk, {'name': s.name}, r)
        return done(school_json(s), status=201)
    return by_method(request, GET=get, POST=post)


@admin_view
def admin_school(request, id):
    import json as _json
    from .models import SiteSetting
    from .cache_epoch import bump_cache_epoch
    s = get_school(id)

    def _vis_map() -> dict:
        row = SiteSetting.objects.filter(key='school_results_visibility').first()
        try:
            d = _json.loads(row.value) if row and row.value else {}
            return d if isinstance(d, dict) else {}
        except Exception:
            return {}

    def get(r):
        owner = User.objects.filter(pk=s.owner_id).first() if s.owner_id else None
        o = {'_id': owner.pk, 'id': owner.pk, 'firstName': owner.first_name, 'lastName': owner.last_name, 'email': owner.email, 'phone': owner.phone} if owner else None
        data = school_json(s)
        data['showResults'] = bool(_vis_map().get(str(s.pk), True))
        return JsonResponse({'success': True, 'data': data, 'owner': o})

    def put(r):
        raw_body = json_body(r)
        d = parse_partial(AdminPatchSchool, raw_body)
        show_results = d.pop('showResults', None)
        if show_results is not None:
            vmap = _vis_map()
            vmap[str(s.pk)] = bool(show_results)
            SiteSetting.objects.update_or_create(
                key='school_results_visibility',
                defaults={'value': _json.dumps(vmap), 'note': 'School results visibility toggles'},
            )
        before = s.status
        if d:
            apply_school(s, d)
            s.save()
        bump_cache_epoch()
        audit(r.me, 'admin.school.update', 'School', s.pk, {'fields': list(d) + (['showResults'] if show_results is not None else []), 'statusFrom': before}, r)
        out = school_json(s)
        out['showResults'] = bool(_vis_map().get(str(s.pk), True))
        return done(out)

    def delete(r):
        for p in Photo.objects.filter(school=s):
            remove_photo(p)
        name = s.name
        s.delete()
        bump_cache_epoch()
        audit(r.me, 'admin.school.delete', 'School', id, {'name': name}, r)
        return done()
    return by_method(request, GET=get, PUT=put, PATCH=put, DELETE=delete)


@admin_view
def admin_school_status(request, id):
    s = get_school(id)
    b = json_body(request)
    if 'status' in b:
        s.status = b['status']
    if 'verified' in b:
        s.verified = bool(b['verified'])
    s.save()
    audit(request.me, 'school.status', 'School', s.pk, {'status': s.status, 'verified': s.verified}, request)
    return done(school_json(s))


@admin_view
def admin_school_placement(request, id):
    import json as _json
    from django.core.cache import cache
    from .models import SiteSetting
    from .parity_extra_views import record_change_and_notify
    s = get_school(id)
    d = parse(PlacementBody, json_body(request))
    featured_row = SiteSetting.objects.filter(key='featured_school_ids').first()
    try:
        cur = _json.loads(featured_row.value) if featured_row and featured_row.value else []
    except Exception:
        cur = []
    cur_set = {int(x) for x in cur if str(x).isdigit()}
    ov_row = SiteSetting.objects.filter(key='school_display_counts').first()
    try:
        ov_map = _json.loads(ov_row.value) if ov_row and ov_row.value else {}
        if not isinstance(ov_map, dict):
            ov_map = {}
    except Exception:
        ov_map = {}
    before_snap = {
        'school_id': s.pk,
        'partner': bool(s.partner),
        'pin_recommended': bool(s.pin_recommended),
        'featured_ids': sorted(cur_set),
        'override': dict(ov_map[str(s.pk)]) if isinstance(ov_map.get(str(s.pk)), dict) else None,
    }
    if d.get('featured') is not None:
        s.partner = bool(d['featured'])
    if d.get('recommended') is not None:
        s.pin_recommended = bool(d['recommended'])
    s.save()
    is_now_featured = bool(s.partner or s.pin_recommended)
    if is_now_featured:
        cur_set.add(s.pk)
    else:
        cur_set.discard(s.pk)
    SiteSetting.objects.update_or_create(
        key='featured_school_ids',
        defaults={'value': _json.dumps(sorted(cur_set)), 'note': 'Featured school IDs'},
    )
    if not is_now_featured and str(s.pk) in ov_map and isinstance(ov_map[str(s.pk)], dict):
        entry = dict(ov_map[str(s.pk)])
        entry['views_mode'] = 'dynamic'
        entry['reviews_mode'] = 'dynamic'
        ov_map[str(s.pk)] = entry
        SiteSetting.objects.update_or_create(
            key='school_display_counts',
            defaults={'value': _json.dumps(ov_map), 'note': 'Manual display views and reviews counts per school'},
        )
    cache.delete('gg_display_count_overrides')
    cache.delete('gg_featured_school_ids')
    bump_cache_epoch()
    after_snap = {
        'school_id': s.pk,
        'partner': bool(s.partner),
        'pin_recommended': bool(s.pin_recommended),
        'featured_ids': sorted(cur_set),
        'override': ov_map.get(str(s.pk)),
    }
    record_change_and_notify(
        request.me,
        'featured_status',
        s.pk,
        f'{s.name} Placement ({"Featured" if is_now_featured else "Dynamic"})',
        'update',
        before_snap,
        after_snap,
        notify_owners=True,
        notify_admins=True,
        owner_user_ids=[s.owner_id] if getattr(s, 'owner_id', None) else None,
        admin_link='/super-admin/display-counts',
    )
    audit(request.me, 'admin.school.placement', 'School', s.pk, d, request)
    return done({'partner': s.partner, 'pinRecommended': s.pin_recommended, 'isFeatured': is_now_featured})


@admin_view
def admin_submissions(request):
    return done([school_json(s) for s in School.objects.filter(status='pending').order_by('submitted_at')])


@admin_view
def admin_school_review(request, id):
    s = School.objects.filter(pk=num(id), status='pending').first()
    if not s:
        raise ApiError(404, 'No pending submission for this school')
    d = parse(ListingReviewBody, json_body(request))
    sent = review_listing(s, d['decision'], request.me, d.get('note'), request)
    return done(school_json(s), emailSent=sent)


@admin_view
def admin_pending_edits(request):
    """Lists approved schools that have pending field-level profile changes submitted by owners."""
    from .models import SchoolFieldApproval
    from .field_approvals import label_for_field, serialize_field_approval, values_equal

    # Ensure any legacy pending_changes on School without SchoolFieldApproval rows are visible too
    pending_rows = list(
        SchoolFieldApproval.objects.filter(status='pending')
        .select_related('school', 'school__owner', 'owner', 'reviewed_by')
        .order_by('-submitted_at')
    )
    by_school: dict[int, list[SchoolFieldApproval]] = {}
    for rec in pending_rows:
        by_school.setdefault(rec.school_id, []).append(rec)

    items = []
    seen_schools: set[int] = set()
    for sid, recs in by_school.items():
        s = recs[0].school
        seen_schools.add(sid)
        diff = [
            {
                'id': str(r.pk),
                'key': r.field_name,
                'field': r.field_name,
                'label': r.field_label,
                'currentValue': r.previous_value,
                'proposedValue': r.submitted_value,
                'status': r.status,
                'revisionNumber': r.revision_number,
                'submittedAt': r.submitted_at.isoformat() if r.submitted_at else None,
            }
            for r in recs
        ]
        items.append({
            'id': s.pk,
            'slug': s.slug,
            'name': s.name,
            'city': s.city,
            'state': s.state,
            'ownerId': s.owner_id,
            'ownerEmail': s.owner.email if s.owner else None,
            'ownerName': f"{s.owner.first_name} {s.owner.last_name}".strip() if s.owner else None,
            'pendingSubmittedAt': recs[0].submitted_at.isoformat() if recs[0].submitted_at else None,
            'pendingChanges': {r.field_name: r.submitted_value for r in recs},
            'diff': diff,
            'records': [serialize_field_approval(r) for r in recs],
        })

    # Fallback for any pre-migration legacy pending_changes (diffed to ONLY changed fields)
    for s in School.objects.filter(has_pending_changes=True).exclude(pk__in=seen_schools).select_related('owner').order_by('-pending_submitted_at'):
        diff = []
        pending = s.pending_changes or {}
        for k, new_v in pending.items():
            field_name = snake(k)
            cur_v = getattr(s, field_name, None)
            if values_equal(cur_v, new_v):
                continue
            diff.append({
                'key': k,
                'field': field_name,
                'label': label_for_field(field_name),
                'currentValue': cur_v,
                'proposedValue': new_v,
                'status': 'pending',
            })
        if not diff:
            continue
        items.append({
            'id': s.pk,
            'slug': s.slug,
            'name': s.name,
            'city': s.city,
            'state': s.state,
            'ownerId': s.owner_id,
            'ownerEmail': s.owner.email if s.owner else None,
            'ownerName': f"{s.owner.first_name} {s.owner.last_name}".strip() if s.owner else None,
            'pendingSubmittedAt': s.pending_submitted_at.isoformat() if s.pending_submitted_at else None,
            'pendingChanges': pending,
            'diff': diff,
        })
    return done(items)


@admin_view
def admin_decide_school_edits(request, id):
    """Decide pending field-level edits for a school atomically via SchoolFieldApproval."""
    from .models import SchoolFieldApproval
    from .field_approvals import decide_field_approvals, submit_school_field_changes

    s = School.objects.filter(pk=num(id)).first()
    if not s:
        raise ApiError(404, 'School not found')

    # Materialize legacy pending_changes into SchoolFieldApproval records if none exist yet
    pending_qs = SchoolFieldApproval.objects.filter(school=s, status='pending')
    if not pending_qs.exists() and s.has_pending_changes and s.pending_changes:
        submit_school_field_changes(s, s.owner, s.pending_changes, request=request)
        pending_qs = SchoolFieldApproval.objects.filter(school=s, status='pending')

    pending_records = list(pending_qs)
    if not pending_records:
        raise ApiError(404, 'No pending edits found for this school')

    raw = json_body(request)
    decision = str(raw.get('decision') or '').strip().lower()
    reason = (raw.get('reason') or '').strip()
    custom_note = (raw.get('note') or raw.get('remarks') or '').strip()
    note = f"{reason}: {custom_note}".strip(": ") if reason else custom_note

    accepted_fields = raw.get('acceptedFields') or []
    rejected_fields = raw.get('rejectedFields') or []

    if accepted_fields or rejected_fields:
        acc_set = {snake(k) for k in accepted_fields}
        rej_set = {snake(k) for k in rejected_fields}
        acc_ids = [str(r.pk) for r in pending_records if r.field_name in acc_set]
        rej_ids = [str(r.pk) for r in pending_records if r.field_name in rej_set]
        if acc_ids:
            decide_field_approvals(acc_ids, 'approved', request.me, remarks=note, request=request)
        if rej_ids:
            decide_field_approvals(rej_ids, 'rejected', request.me, remarks=note or 'Rejected during review', request=request)
        s.refresh_from_db()
        return done(school_json(s))

    decision_map = {
        'approve': 'approved',
        'approved': 'approved',
        'reject': 'rejected',
        'rejected': 'rejected',
        'info_requested': 'revision_requested',
        'revision_requested': 'revision_requested',
    }
    mapped = decision_map.get(decision)
    if not mapped:
        raise ApiError(400, 'Decision must be "approve", "reject", or "revision_requested"')

    all_ids = [str(r.pk) for r in pending_records]
    decide_field_approvals(
        all_ids,
        mapped,
        request.me,
        remarks=note or ('Revision requested by Super Admin' if mapped == 'revision_requested' else ('Rejected by Super Admin' if mapped == 'rejected' else '')),
        request=request,
    )
    s.refresh_from_db()
    return done(school_json(s))


@admin_view
def admin_school_photos(request, id):
    s = get_school(id)

    def get(r):
        return done([photo_json(p) for p in Photo.objects.filter(school=s).order_by('-created_at')])

    def post(r):
        raw = json_body(r)
        if (raw.get('url') or raw.get('imageUrl')) and not raw.get('data'):
            role = str(raw.get('role') or 'gallery').strip().lower()
            if role not in ('cover', 'logo', 'gallery'):
                role = 'gallery'
            d = {
                'role': role,
                'url': str(raw.get('url') or raw.get('imageUrl')).strip(),
                'caption': str(raw.get('caption') or '').strip()[:200],
                'category': str(raw.get('category') or 'Other').strip()[:60],
            }
        else:
            d = parse(PhotoUpload, raw)
        p = add_photo(s.pk, r.me.pk, d, True)  # admin uploads go live at once
        audit(r.me, 'admin.photo.upload', 'Photo', p.pk, {'schoolId': s.pk}, r)
        return done(photo_json(p), status=201)

    def delete(r):
        body = {}
        try:
            body = json_body(r) if r.body else {}
        except Exception:
            body = {}
        target = r.GET.get('target') or body.get('target') or 'all'
        url = r.GET.get('url') or body.get('url')
        updated = remove_school_images(s.pk, target=target, url=url)
        audit(r.me, 'admin.school.remove_image', 'School', s.pk, {'target': target, 'url': url}, r)
        return done(school_json(updated or s))

    return by_method(request, GET=get, POST=post, DELETE=delete)


@admin_view
def admin_school_image(request, id):
    s = get_school(id)

    def handle(r):
        body = {}
        try:
            body = json_body(r) if r.body else {}
        except Exception:
            body = {}
        target = r.GET.get('target') or body.get('target') or 'image'
        url = r.GET.get('url') or body.get('url')
        updated = remove_school_images(s.pk, target=target, url=url)
        audit(r.me, 'admin.school.remove_image', 'School', s.pk, {'target': target, 'url': url}, r)
        return done(school_json(updated or s))

    return by_method(request, DELETE=handle, POST=handle)


@admin_view
def admin_photos(request):
    status = request.GET.get('status') or 'pending'
    items = list(Photo.objects.filter(status=status).select_related('school').order_by('created_at')[:100])
    out = []
    for p in items:
        j = photo_json(p)
        j['school'] = {'name': p.school.name, 'branchName': p.school.branch_name, 'city': p.school.city}
        out.append(j)
    return done(out)


@admin_view
def admin_photo(request, id):
    p = Photo.objects.filter(pk=num(id)).first()
    if not p:
        raise ApiError(404, 'Photo not found')
    pid = p.pk
    remove_photo(p)
    audit(request.me, 'admin.photo.delete', 'Photo', pid, None, request)
    return done()


@admin_view
def admin_photo_review(request, id):
    p = Photo.objects.filter(pk=num(id)).first()
    if not p:
        raise ApiError(404, 'Photo not found')
    d = parse(PhotoReviewBody, json_body(request))
    review_photo(p, d['decision'], request.me, d.get('note'), request)
    return done(photo_json(p))


@admin_view
def admin_owners(request):
    page, limit = paging(request)
    qs = User.objects.filter(role='school_owner').exclude(status='deleted')
    if request.GET.get('q'):
        q = request.GET['q']
        qs = qs.filter(Q(first_name__icontains=q) | Q(last_name__icontains=q) | Q(email__icontains=q))
    total = qs.count()
    users = list(qs.order_by('-created_at')[(page - 1) * limit: page * limit])
    counts = {r['owner_id']: r for r in School.objects.filter(owner_id__in=[u.pk for u in users]).values('owner_id')
              .annotate(n=Count('id'), live=Count('id', filter=Q(status='approved')))}
    out = []
    for u in users:
        j = user_full_json(u)
        j.update(schools=counts.get(u.pk, {}).get('n', 0), live=counts.get(u.pk, {}).get('live', 0))
        out.append(j)
    return done(out, meta=meta(total, page, limit))


@admin_view
def admin_owner(request, id):
    u = User.objects.filter(pk=oid(id), role='school_owner').first()
    if not u:
        raise ApiError(404, 'Owner not found')
    if request.method == 'DELETE':
        if u.pk == request.me.pk:
            raise ApiError(409, 'You cannot delete your own account')
        _free_deleted_user_identity(u)
        audit(request.me, 'owner.delete', 'User', u.pk, None, request)
        return done(user_full_json(u))
    inst = Institution.objects.filter(owner=u).first()
    return done({
        'user': user_full_json(u),
        'registrations': [registration_json(r) for r in SchoolRegistration.objects.filter(owner=u).order_by('-created_at')],
        'institution': institution_json(inst) if inst else None,
        'schools': [school_json(s) for s in School.objects.filter(owner=u).order_by('-is_main_campus', 'created_at')],
        'photos': [photo_json(p) for p in Photo.objects.filter(owner=u).order_by('-created_at')[:60]],
        'logs': [audit_json(a) for a in AuditLog.objects.filter(actor=u).order_by('-created_at')[:40]],
    })


@admin_view
def admin_registrations(request):
    page, limit = paging(request)
    qs = SchoolRegistration.objects.all()
    if request.GET.get('status') in ('pending', 'info_requested', 'approved', 'rejected', 'suspended'):
        qs = qs.filter(status=request.GET['status'])
    total = qs.count()
    return done([registration_json(r) for r in qs.order_by('-created_at')[(page - 1) * limit: page * limit]], meta=meta(total, page, limit))


def _reg(id) -> SchoolRegistration:
    r = SchoolRegistration.objects.filter(pk=oid(id)).first()
    if not r:
        raise ApiError(404, 'Registration not found')
    return r


@admin_view
def admin_registration_approve(request, id):
    reg = _reg(id)
    sent = decide_registration(reg, 'approved', request.me, None, request)
    return done(registration_json(reg), emailSent=sent)


def _decision_view(decision: str):
    @admin_view
    def view(request, id):
        reg = _reg(id)
        d = parse(OptionalReasonBody if decision == 'pending' else ReasonBody, json_body(request))
        sent = decide_registration(reg, decision, request.me, d.get('reason'), request)
        return done(registration_json(reg), emailSent=sent)
    return view


admin_registration_reject = _decision_view('rejected')
admin_registration_suspend = _decision_view('suspended')
admin_registration_request_info = _decision_view('info_requested')
admin_registration_pending = _decision_view('pending')


@admin_view
def admin_audit_logs(request):
    page, limit = paging(request)
    return done([audit_json(a) for a in AuditLog.objects.order_by('-created_at')[(page - 1) * limit: page * limit]])


@admin_view
def admin_enquiries(request):
    page, limit = paging(request)
    qs = Enquiry.objects.select_related('school').order_by('-created_at')
    total = qs.count()
    rows = []
    for e in qs[(page - 1) * limit: page * limit]:
        j = enquiry_json(e)
        j['schoolName'] = e.school.name
        j['parentName'] = e.parent_name
        j['classApplying'] = e.class_applying or ''
        j['createdAt'] = e.created_at.isoformat() if e.created_at else None
        if 'counselling' in (e.message or '').lower():
            j['source'] = 'counselling'
        rows.append(j)
    return done(rows, meta=meta(total, page, limit))
