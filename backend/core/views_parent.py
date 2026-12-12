"""Student / Parent Panel APIs (sections 22 to 26 of plan doc).
Provides end-to-end functionality for parents and students:
- Email OTP verification and login (no mobile OTP, no chat).
- Child profile management with active child switcher.
- Application basket with real-time school eligibility check.
- "Apply once, send to many" common form submission in batches.
- Application tracker with stages: Submitted -> Received -> Under review -> Test/Interview -> Decision.
- My offers side-by-side selection board with countdown and acceptance.
- Campus visit booking, rescheduling, and cancellation.
- School test and interview slot confirmation.
- Free counselling requests and recommended shortlist 1-click apply.
- Saved schools, private notes, and compare.
- Privacy compliance: download user data, sessions, consent log.
"""
from datetime import timedelta
import json
import secrets
from django.db import transaction
from django.http import JsonResponse
from django.utils import timezone

from .errors import ApiError
from .mail import send_mail
from .auth import authenticate
from .middleware import client_ip
from .models import (
    Admission,
    BasketItem,
    CampusVisit,
    ChildProfile,
    CounsellingRequest,
    Enquiry,
    Lead,
    LeadEvent,
    Notification,
    RefreshSession,
    Review,
    SavedSchool,
    School,
    User,
    new_oid,
)
from .signup_codes import (
    CODE_TTL_SECONDS,
    RESEND_AFTER_SECONDS,
    consume_proof,
    issue_signup_code,
    read_proof,
    verify_signup_code,
)
from .views import (
    _failed_logins,
    _login_throttled,
    hash_password,
    json_body,
    ok,
    start_session,
    user_json,
    verify_password,
)


def _require_user(request) -> User:
    """Authenticate and require valid user."""
    user = authenticate(request)
    if user.role not in ['parent', 'student', 'admin', 'school_owner']:
        raise ApiError(403, 'This portal is for registered users.')
    return user


def _get_active_child(user: User, requested_id: str | None = None) -> ChildProfile | None:
    """Return the specified child or the user's current active child."""
    if requested_id:
        c = ChildProfile.objects.filter(parent=user, id=requested_id).first()
        if c:
            return c
    if user.active_child_id:
        c = ChildProfile.objects.filter(parent=user, id=user.active_child_id).first()
        if c:
            return c
    return ChildProfile.objects.filter(parent=user).first()


# =============================================================================
# 1. Accounts, OTP Login & Guest Enquiry
# =============================================================================

def auth_otp_send(request):
    """Send a 6-digit verification code to the given email for login or registration."""
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    body = json_body(request)
    email = (body.get('email') or '').strip().lower()
    if not email or '@' not in email:
        raise ApiError(400, 'Please enter a valid email address')

    ip = client_ip(request)
    code = issue_signup_code('email', email, ip)
    try:
        send_mail(
            to=email,
            subject='Your GurukulGateway Verification Code',
            text=f'Your GurukulGateway verification code is: {code}\n\n'
                 f'It expires in 10 minutes and is single-use.\n'
                 f'Never share this code with anyone.\n\n'
                 f'If you did not request this code, you can safely ignore this email.',
        )
    except Exception as e:
        print('[mail error]:', e)
        raise ApiError(502, 'Could not send verification email. Please check server email setup.')

    return JsonResponse({
        'success': True,
        'message': f'6-digit code sent to {email}',
        'data': {
            'email': email,
            'expiresInSeconds': CODE_TTL_SECONDS,
            'resendAfterSeconds': RESEND_AFTER_SECONDS,
        },
    })


def auth_otp_login(request):
    """Sign in parent or student with Email + 6-digit OTP (password optional)."""
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    ip = client_ip(request)
    if _login_throttled(ip):
        raise ApiError(429, 'Too many failed sign-in attempts. Please wait 15 minutes and try again.')

    body = json_body(request)
    email = (body.get('email') or '').strip().lower()
    code = (body.get('code') or '').strip()

    if not email or not code:
        raise ApiError(400, 'Email and 6-digit code are required')

    try:
        proof = verify_signup_code('email', email, code)
    except Exception as e:
        _login_throttled(ip, record=True)
        raise ApiError(400, str(e))

    vid = read_proof(proof, 'email', email)
    if not vid or not consume_proof(vid, 'email', email):
        raise ApiError(400, 'Verification code expired or already used')

    user = User.objects.filter(email=email).first()
    if not user:
        # Create a new parent account automatically if not existing
        name_parts = email.split('@')[0].replace('.', ' ').split(' ')
        first_name = name_parts[0].capitalize()
        last_name = name_parts[1].capitalize() if len(name_parts) > 1 else 'Parent'
        user = User.objects.create(
            first_name=first_name,
            last_name=last_name,
            email=email,
            role='parent',
            email_verified=True,
            status='active',
        )

    if user.status != 'active':
        raise ApiError(403, 'This account is suspended')

    user.last_login_at = timezone.now()
    user.save(update_fields=['last_login_at'])

    resp = ok(user_json(user))
    start_session(request, resp, user)
    return resp


def auth_guest_enquiry(request):
    """Guest enquiry: creates enquiry + automatically provisions parent account + logs in."""
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    body = json_body(request)
    email = (body.get('email') or '').strip().lower()
    code = (body.get('code') or '').strip()
    name = (body.get('name') or '').strip()
    phone = (body.get('phone') or '').strip()
    school_id = body.get('schoolId')
    class_applying = (body.get('classApplying') or '').strip()
    message = (body.get('message') or '').strip()

    if not email or not code or not name or not school_id:
        raise ApiError(400, 'Name, email, school, and verification code are required')

    school = School.objects.filter(id=school_id).first()
    if not school:
        raise ApiError(404, 'School not found')

    # Verify code
    try:
        proof = verify_signup_code('email', email, code)
    except Exception as e:
        raise ApiError(400, str(e))

    vid = read_proof(proof, 'email', email)
    if not vid or not consume_proof(vid, 'email', email):
        raise ApiError(400, 'Verification code expired or already used')

    # Get or create user
    user = User.objects.filter(email=email).first()
    if not user:
        parts = name.split(' ', 1)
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

    # Create enquiry
    enquiry = Enquiry.objects.create(
        school=school,
        user=user,
        parent_name=name,
        email=email,
        phone=phone,
        class_applying=class_applying,
        message=message,
        status='new',
    )

    try:
        from .lead_service import sync_lead_for_enquiry
        sync_lead_for_enquiry(enquiry)
    except Exception as ex:
        print('[sync lead error]:', ex)

    # In-app notification
    Notification.objects.create(
        user=user,
        type='enquiry_sent',
        title=f'Enquiry sent to {school.name}',
        body=f'Your enquiry regarding Class {class_applying} has been delivered. The school will reply here.',
        link=f'/account/enquiries',
    )

    if email:
        try:
            from .email_templates_service import send_templated_email
            from django.utils import timezone as dj_tz
            from . import conf as app_conf
            site_url = (app_conf.FRONTEND_URL or 'https://gurukulgateway-bay.vercel.app').rstrip('/')
            send_templated_email(
                key='counseling_booked',
                to_email=email,
                context={
                    'student_name': name,
                    'college_name': school.name,
                    'counselor_name': 'Gurukul Gateway Admissions Team',
                    'session_date': dj_tz.localdate().strftime('%d %b %Y'),
                    'session_time': 'Within 24 hours',
                    'meeting_link': f'{site_url}/counselling',
                    'profile_url': f'{site_url}/schools/{school.slug}',
                },
            )
        except Exception as exc:
            print('[auth_guest_enquiry email error]:', exc)
    resp = ok({'enquiryId': enquiry.id, 'user': user_json(user)})
    start_session(request, resp, user)
    return resp


# =============================================================================
# 2. Child Profiles & Active Child Switcher
# =============================================================================

def parent_children(request):
    """List or create child profiles for the parent."""
    user = _require_user(request)
    if request.method == 'GET':
        children = ChildProfile.objects.filter(parent=user, is_active=True).order_by('created_at')
        active_id = user.active_child_id or (children[0].id if children.exists() else None)
        return ok({
            'activeChildId': active_id,
            'children': [{
                'id': c.id,
                'name': c.name,
                'dob': c.dob.isoformat() if c.dob else None,
                'gender': c.gender,
                'classApplying': c.class_applying,
                'board': c.board,
                'typePreference': c.type_preference,
                'budget': c.budget,
                'createdAt': c.created_at.isoformat(),
            } for c in children],
        })

    if request.method == 'POST':
        b = json_body(request)
        name = (b.get('name') or '').strip()
        class_applying = (b.get('classApplying') or '').strip()
        if not name or not class_applying:
            raise ApiError(400, 'Child name and class applying for are required')

        child = ChildProfile.objects.create(
            parent=user,
            name=name,
            class_applying=class_applying,
            dob=b.get('dob') or None,
            gender=b.get('gender') or 'any',
            board=b.get('board') or '',
            type_preference=b.get('typePreference') or 'boarding',
            budget=b.get('budget') or '',
        )
        if not user.active_child_id:
            user.active_child_id = child.id
            user.save(update_fields=['active_child_id'])

        return ok({
            'child': {
                'id': child.id,
                'name': child.name,
                'classApplying': child.class_applying,
                'gender': child.gender,
                'board': child.board,
                'typePreference': child.type_preference,
                'budget': child.budget,
            },
        }, status=201)

    return JsonResponse({'error': 'Method not allowed'}, status=405)


def parent_child_detail(request, id: str):
    """View, update or delete a specific child profile."""
    user = _require_user(request)
    child = ChildProfile.objects.filter(parent=user, id=id).first()
    if not child:
        raise ApiError(404, 'Child profile not found')

    if request.method == 'GET':
        return ok({
            'id': child.id,
            'name': child.name,
            'dob': child.dob.isoformat() if child.dob else None,
            'gender': child.gender,
            'classApplying': child.class_applying,
            'board': child.board,
            'typePreference': child.type_preference,
            'budget': child.budget,
        })

    if request.method == 'PUT':
        b = json_body(request)
        if 'name' in b:
            child.name = b['name'].strip()
        if 'classApplying' in b:
            child.class_applying = b['classApplying'].strip()
        if 'dob' in b:
            child.dob = b['dob'] or None
        if 'gender' in b:
            child.gender = b['gender']
        if 'board' in b:
            child.board = b['board']
        if 'typePreference' in b:
            child.type_preference = b['typePreference']
        if 'budget' in b:
            child.budget = b['budget']
        child.save()
        return ok({'success': True, 'child': {'id': child.id, 'name': child.name}})

    if request.method == 'DELETE':
        child.is_active = False
        child.save(update_fields=['is_active'])
        if user.active_child_id == child.id:
            other = ChildProfile.objects.filter(parent=user, is_active=True).first()
            user.active_child_id = other.id if other else ''
            user.save(update_fields=['active_child_id'])
        return ok({'success': True})

    return JsonResponse({'error': 'Method not allowed'}, status=405)


def parent_active_child(request):
    """Switch active child across all queries and views."""
    user = _require_user(request)
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    b = json_body(request)
    child_id = b.get('childId')
    child = ChildProfile.objects.filter(parent=user, id=child_id, is_active=True).first()
    if not child:
        raise ApiError(404, 'Child profile not found')

    user.active_child_id = child.id
    user.save(update_fields=['active_child_id'])
    return ok({'activeChildId': child.id, 'name': child.name})


# =============================================================================
# 3. Application Basket & Real-Time Eligibility Checking
# =============================================================================

def _check_eligibility(school: School, child: ChildProfile | None) -> tuple[bool, list[str]]:
    """Verify school eligibility rules against child's profile."""
    reasons = []
    if not child:
        return True, []

    # 1. School status check
    if school.status not in ['approved', 'published']:
        reasons.append('School is currently not accepting applications.')

    # 2. Gender check
    gender = (school.gender or 'Co-ed').lower()
    ch_gender = (child.gender or '').lower()
    if 'boy' in gender and any(g in ch_gender for g in ['female', 'girl']):
        reasons.append('This is an all-boys school.')
    elif 'girl' in gender and any(g in ch_gender for g in ['male', 'boy']):
        reasons.append('This is an all-girls school.')

    # 3. Boarding / Day type check
    school_type = (getattr(school, 'type', '') or getattr(school, 'boarding_type', '') or '').lower()
    ch_pref = (child.type_preference or '').lower()
    if ch_pref == 'boarding' and 'boarding' not in school_type:
        reasons.append('This is a day school (no boarding facilities).')

    is_eligible = len(reasons) == 0
    return is_eligible, reasons


def parent_basket(request):
    """Get or add to application basket (per user & child). Limit: 5 per batch."""
    user = _require_user(request)
    child = _get_active_child(user, request.GET.get('child_id'))

    if request.method == 'GET':
        items = BasketItem.objects.filter(user=user).select_related('school', 'child')
        if child:
            items = items.filter(child=child)

        res = []
        for item in items:
            s = item.school
            eligible, reasons = _check_eligibility(s, item.child or child)
            res.append({
                'id': item.id,
                'schoolId': s.id,
                'schoolName': s.name,
                'city': s.city,
                'state': s.state,
                'schoolType': getattr(s, 'type', None) or getattr(s, 'boarding_type', None) or 'Boarding School',
                'board': (s.boards[0] if getattr(s, 'boards', None) else 'CBSE'),
                'gender': s.gender,
                'logo': getattr(s, 'logo', None) or '',
                'childId': item.child_id,
                'childName': item.child.name if item.child else None,
                'isEligible': eligible,
                'eligibilityReasons': reasons,
                'addedAt': item.created_at.isoformat(),
            })
        return ok({'count': len(res), 'items': res, 'maxBatchLimit': 5})

    if request.method == 'POST':
        b = json_body(request)
        school_id = b.get('schoolId')
        school = School.objects.filter(id=school_id).first()
        if not school:
            raise ApiError(404, 'School not found')

        ch_id = b.get('childId') or (child.id if child else None)
        ch_obj = ChildProfile.objects.filter(id=ch_id, parent=user).first() if ch_id else None

        # Check batch limit: 5 schools max
        curr_count = BasketItem.objects.filter(user=user, child=ch_obj).count()
        if curr_count >= 5:
            raise ApiError(400, 'Application basket is full. Maximum 5 schools per batch.')

        item, created = BasketItem.objects.get_or_create(user=user, child=ch_obj, school=school)
        return ok({'success': True, 'basketId': item.id, 'created': created}, status=201 if created else 200)

    return JsonResponse({'error': 'Method not allowed'}, status=405)


def parent_basket_item(request, id: str):
    """Delete single item or clear basket."""
    user = _require_user(request)
    if request.method == 'DELETE':
        BasketItem.objects.filter(user=user, id=id).delete()
        return ok({'success': True})
    return JsonResponse({'error': 'Method not allowed'}, status=405)


def parent_basket_clear(request):
    """Clear all items in basket for user / child."""
    user = _require_user(request)
    if request.method == 'POST':
        child = _get_active_child(user, request.GET.get('child_id'))
        qs = BasketItem.objects.filter(user=user)
        if child:
            qs = qs.filter(child=child)
        deleted, _ = qs.delete()
        return ok({'success': True, 'deleted': deleted})
    return JsonResponse({'error': 'Method not allowed'}, status=405)


# =============================================================================
# 4. Batch Submit ("Apply Once, Send to Many") & Tracker
# =============================================================================

def parent_batch_submit(request):
    """Submit common application to up to 5 schools in 1 batch.
    Creates 1 batch reference and separate Admission records per school.
    Duplicates for same child, school, and academic session are blocked.
    """
    user = _require_user(request)
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)

    b = json_body(request)
    school_ids = b.get('schoolIds') or []
    if not school_ids or not isinstance(school_ids, list):
        raise ApiError(400, 'Please select at least 1 school to apply to')
    if len(school_ids) > 5:
        raise ApiError(400, 'Maximum 5 schools allowed per batch submission')

    child_id = b.get('childId')
    child = ChildProfile.objects.filter(parent=user, id=child_id).first() if child_id else _get_active_child(user)
    student_name = (b.get('studentName') or (child.name if child else '')).strip()
    class_applying = (b.get('classApplying') or (child.class_applying if child else '')).strip()
    guardian_name = (b.get('guardianName') or f'{user.first_name} {user.last_name}').strip()
    email = (b.get('email') or user.email).strip().lower()
    phone = (b.get('phone') or user.phone or '').strip()
    session = (b.get('session') or f'{timezone.now().year}-{timezone.now().year + 1}').strip()
    dob = b.get('dob') or (child.dob if child else None) or '2015-01-01'
    gender = b.get('gender') or (child.gender if child else 'Co-ed')
    address = (b.get('address') or f'{user.city}, {user.state}').strip() or 'India'
    message = (b.get('message') or '').strip()

    if not student_name or not class_applying or not guardian_name:
        raise ApiError(400, 'Student name, class applying, and guardian name are required')

    # Daily application limit: max 10 applications per child per day
    today_start = timezone.now().replace(hour=0, minute=0, second=0, microsecond=0)
    today_count = Admission.objects.filter(applicant=user, created_at__gte=today_start).count()
    if today_count + len(school_ids) > 10:
        raise ApiError(429, 'Daily application limit reached (maximum 10 applications per day).')

    batch_token = ''.join(secrets.choice('ABCDEFGHJKMNPQRSTUVWXYZ23456789') for _ in range(6))
    batch_id = f'BATCH-{timezone.now().year}-{batch_token}'

    created_admissions = []
    skipped_duplicates = []

    with transaction.atomic():
        for sid in school_ids:
            school = School.objects.filter(id=sid).first()
            if not school:
                continue

            # Prevent duplicate application for same child, school, and session
            exists = Admission.objects.filter(
                applicant=user,
                school=school,
                student_name__iexact=student_name,
                session=session,
            ).exclude(status='withdrawn').exists()

            if exists:
                skipped_duplicates.append(school.name)
                continue

            adm = Admission.objects.create(
                school=school,
                applicant=user,
                child=child,
                batch_id=batch_id,
                student_name=student_name,
                dob=dob,
                gender=gender,
                class_applying=class_applying,
                session=session,
                guardian_name=guardian_name,
                relation=b.get('relation') or 'Parent',
                phone=phone,
                email=email,
                address=address,
                message=message,
                status='submitted',
                fee_amount=getattr(school, 'application_fee', 0) or 0,
                payment_status='not_required' if getattr(school, 'application_fee', 0) == 0 else 'unpaid',
            )
            created_admissions.append(adm)

            try:
                from .lead_service import sync_lead_for_admission
                sync_lead_for_admission(adm)
            except Exception as ex:
                print('[sync lead error]:', ex)

            # In-app notification for each school
            Notification.objects.create(
                user=user,
                type='application_submitted',
                title=f'Application submitted: {school.name}',
                body=f'Your application for {student_name} (Class {class_applying}) has been submitted. Reference: {adm.reference}',
                link=f'/account/applications',
            )

        # Clear applied schools from basket
        BasketItem.objects.filter(user=user, school_id__in=school_ids).delete()

    # Send consolidated confirmation email via Brevo / send_mail
    if created_admissions:
        try:
            school_names = ', '.join(a.school.name for a in created_admissions)
            send_mail(
                to=email,
                subject=f'Applications Submitted (Batch {batch_id}) - GurukulGateway',
                text=f'Dear {guardian_name},\n\n'
                     f'Your admission application for {student_name} has been successfully submitted to:\n'
                     f'{school_names}\n\n'
                     f'Batch ID: {batch_id}\n'
                     f'You can track status updates, interview schedules, and offers in your student panel.\n\n'
                     f'Regards,\nGurukulGateway Team',
            )
        except Exception as e:
            print('[mail notice]:', e)

    return ok({
        'batchId': batch_id,
        'count': len(created_admissions),
        'applications': [{
            'id': a.id,
            'reference': a.reference,
            'schoolId': a.school_id,
            'schoolName': a.school.name,
            'status': a.status,
        } for a in created_admissions],
        'skippedDuplicates': skipped_duplicates,
    }, status=201)


def parent_applications(request):
    """List applications grouped by batch and school with full progress pipeline."""
    user = _require_user(request)
    if request.method != 'POST' and request.method != 'GET':
        return JsonResponse({'error': 'Method not allowed'}, status=405)

    qs = Admission.objects.filter(applicant=user).select_related('school', 'child').order_by('-created_at')
    ch_id = request.GET.get('child_id')
    if ch_id:
        qs = qs.filter(child_id=ch_id)

    items = []
    for a in qs:
        # Pipeline stage calculation
        # Stages: Submitted -> Received -> Under review -> Test/Interview -> Decision
        step = 1
        if a.status in ['under_review']:
            step = 3
        elif a.test_status in ['proposed', 'confirmed'] or a.status == 'test_scheduled':
            step = 4
        elif a.status in ['accepted', 'rejected', 'withdrawn'] or a.offer_status:
            step = 5
        elif a.status == 'received':
            step = 2

        items.append({
            'id': a.id,
            'reference': a.reference,
            'slug': a.slug,
            'batchId': a.batch_id or 'DIRECT',
            'schoolId': a.school_id,
            'schoolName': a.school.name,
            'city': a.school.city,
            'state': a.school.state,
            'studentName': a.student_name,
            'classApplying': a.class_applying,
            'session': a.session,
            'status': a.status,
            'step': step,
            'reviewNote': a.review_note,
            'feeAmount': a.fee_amount,
            'paymentStatus': a.payment_status,
            'offerStatus': a.offer_status,
            'testStatus': a.test_status,
            'testSlot': a.test_slot.isoformat() if a.test_slot else None,
            'createdAt': a.created_at.isoformat(),
        })

    return ok({'count': len(items), 'applications': items})


def parent_application_withdraw(request, id: str):
    """Withdraw an application."""
    user = _require_user(request)
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)

    adm = Admission.objects.filter(applicant=user, id=id).first()
    if not adm:
        raise ApiError(404, 'Application not found')

    adm.status = 'withdrawn'
    adm.save(update_fields=['status'])
    return ok({'success': True, 'message': 'Application withdrawn successfully'})


# =============================================================================
# 5. Selection and Offers ("Schools Select, Parents Choose")
# =============================================================================

def parent_offers(request):
    """List all school decisions & offers side-by-side."""
    user = _require_user(request)
    if request.method != 'GET':
        return JsonResponse({'error': 'Method not allowed'}, status=405)

    qs = Admission.objects.filter(
        applicant=user,
    ).filter(
        status__in=['accepted', 'shortlisted']
    ).select_related('school', 'child').order_by('-updated_at')

    ch_id = request.GET.get('child_id')
    if ch_id:
        qs = qs.filter(child_id=ch_id)

    offers = []
    now = timezone.now()
    for a in qs:
        accept_by = a.offer_accept_by or (a.updated_at + timedelta(days=7))
        is_expired = now > accept_by and a.offer_status != 'offer_accepted'
        offers.append({
            'admissionId': a.id,
            'reference': a.reference,
            'schoolId': a.school_id,
            'schoolName': a.school.name,
            'city': a.school.city,
            'studentName': a.student_name,
            'classApplying': a.class_applying,
            'offerStatus': 'offer_expired' if is_expired else (a.offer_status or 'offer_received'),
            'offerNote': a.offer_note or 'Congratulations! You have been selected for admission.',
            'feeInfo': a.offer_fee_info or f'Annual fee: INR {getattr(a.school, "display_fees", "1,50,000")} (approx.)',
            'joiningDate': a.offer_joining_date.isoformat() if a.offer_joining_date else f'{timezone.now().year}-07-01',
            'acceptByDate': accept_by.isoformat(),
            'timeExtended': a.offer_time_extended,
            'isExpired': is_expired,
        })

    return ok({'count': len(offers), 'offers': offers})


def parent_offer_decide(request, id: str):
    """Accept, decline, or request extension for an offer."""
    user = _require_user(request)
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)

    adm = Admission.objects.filter(applicant=user, id=id).select_related('school').first()
    if not adm:
        raise ApiError(404, 'Offer not found')

    b = json_body(request)
    action = b.get('action') # 'accept', 'decline', 'request_time'

    if action == 'accept':
        adm.offer_status = 'offer_accepted'
        adm.status = 'accepted'
        adm.save(update_fields=['offer_status', 'status'])

        # If user chooses to withdraw other applications
        if b.get('withdrawOthers'):
            Admission.objects.filter(
                applicant=user,
                student_name=adm.student_name,
            ).exclude(id=adm.id).filter(status__in=['submitted', 'under_review']).update(status='withdrawn')

        Notification.objects.create(
            user=user,
            type='offer_accepted',
            title=f'Offer Accepted: {adm.school.name}',
            body=f'You have accepted the admission offer for {adm.student_name}. The school will contact you with joining paperwork.',
            link=f'/account/offers',
        )
        return ok({'success': True, 'status': 'offer_accepted'})

    elif action == 'decline':
        adm.offer_status = 'offer_declined'
        adm.save(update_fields=['offer_status'])
        return ok({'success': True, 'status': 'offer_declined'})

    elif action == 'request_time':
        if adm.offer_time_extended:
            raise ApiError(400, 'Extension can only be requested once.')
        adm.offer_time_extended = True
        curr_accept = adm.offer_accept_by or (adm.updated_at + timedelta(days=7))
        adm.offer_accept_by = curr_accept + timedelta(days=3)
        adm.save(update_fields=['offer_time_extended', 'offer_accept_by'])
        return ok({'success': True, 'newAcceptBy': adm.offer_accept_by.isoformat()})

    raise ApiError(400, 'Invalid decision action')


# =============================================================================
# 6. Enquiries Timeline & Follow-up
# =============================================================================

def parent_enquiries(request):
    """List parent enquiries with timeline status and school response."""
    user = _require_user(request)
    if request.method == 'GET':
        enqs = Enquiry.objects.filter(Q(user=user) | Q(email__iexact=user.email)).select_related('school').order_by('-created_at')
        from .lead_service import get_stage_maps
        d_map, p_map = get_stage_maps()
        items = []
        for e in enqs:
            lead = Lead.objects.filter(linked_enquiry=e).first()
            if not lead and e.email:
                lead = Lead.objects.filter(school=e.school, email__iexact=e.email).first()
            stage_key = lead.stage if lead else ('contacted' if e.status == 'contacted' else ('lost' if e.status == 'closed' else 'new'))
            stage_display = p_map.get(stage_key, d_map.get(stage_key, stage_key.title()))
            events = []
            if lead:
                for ev in lead.events.all().order_by('created_at')[:8]:
                    events.append({
                        'id': ev.id,
                        'type': ev.event_type,
                        'author': ev.author_name,
                        'message': ev.payload.get('message') or ev.payload.get('note') or '',
                        'createdAt': ev.created_at.isoformat(),
                    })
            items.append({
                'id': e.id,
                'schoolId': e.school_id,
                'schoolName': e.school.name,
                'city': e.school.city,
                'parentName': e.parent_name,
                'phone': e.phone,
                'classApplying': e.class_applying,
                'message': e.message,
                'status': e.status, # 'new', 'contacted', 'closed'
                'leadStage': stage_key,
                'leadStageDisplay': stage_display,
                'events': events,
                'responseNote': e.response_note,
                'followUpMessage': e.follow_up_message,
                'createdAt': e.created_at.isoformat(),
            })
        return ok({'count': len(items), 'enquiries': items})

    return JsonResponse({'error': 'Method not allowed'}, status=405)


def parent_enquiry_followup(request, id: str):
    """Send one follow-up message to the school on an existing enquiry."""
    user = _require_user(request)
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)

    enq = Enquiry.objects.filter(user=user, id=id).first()
    if not enq:
        raise ApiError(404, 'Enquiry not found')

    b = json_body(request)
    follow_up = (b.get('message') or '').strip()
    if not follow_up:
        raise ApiError(400, 'Follow-up message cannot be empty')

    enq.follow_up_message = follow_up
    enq.save(update_fields=['follow_up_message'])
    return ok({'success': True, 'message': 'Follow-up delivered to school admissions desk'})


# =============================================================================
# 7. Campus Visits & Tests
# =============================================================================

def parent_visits(request):
    """List or book campus visits."""
    user = _require_user(request)
    if request.method == 'GET':
        visits = CampusVisit.objects.filter(user=user).select_related('school').order_by('-visit_date')
        return ok({
            'count': visits.count(),
            'visits': [{
                'id': v.id,
                'schoolId': v.school_id,
                'schoolName': v.school.name,
                'city': v.school.city,
                'studentName': v.student_name,
                'visitDate': v.visit_date.isoformat(),
                'visitTime': v.visit_time,
                'status': v.status,
                'notes': v.notes,
                'createdAt': v.created_at.isoformat(),
            } for v in visits],
        })

    if request.method == 'POST':
        b = json_body(request)
        school_id = b.get('schoolId')
        school = School.objects.filter(id=school_id).first()
        if not school:
            raise ApiError(404, 'School not found')

        visit = CampusVisit.objects.create(
            user=user,
            school=school,
            student_name=(b.get('studentName') or user.first_name).strip(),
            visit_date=b.get('visitDate'),
            visit_time=b.get('visitTime') or '10:00 AM',
            notes=(b.get('notes') or '').strip(),
            status='requested',
        )

        Notification.objects.create(
            user=user,
            type='visit_booked',
            title=f'Campus Visit Requested: {school.name}',
            body=f'Your visit on {visit.visit_date} at {visit.visit_time} has been requested. School coordinator will confirm.',
            link='/account/visits',
        )
        return ok({'success': True, 'visitId': visit.id}, status=201)

    return JsonResponse({'error': 'Method not allowed'}, status=405)


def parent_visit_detail(request, id: str):
    """Reschedule or cancel visit."""
    user = _require_user(request)
    visit = CampusVisit.objects.filter(user=user, id=id).first()
    if not visit:
        raise ApiError(404, 'Visit not found')

    if request.method == 'PUT':
        b = json_body(request)
        action = b.get('action') # 'reschedule', 'cancel'
        if action == 'cancel':
            visit.status = 'cancelled'
            visit.save(update_fields=['status'])
            return ok({'success': True, 'status': 'cancelled'})
        elif action == 'reschedule':
            visit.visit_date = b.get('visitDate')
            visit.visit_time = b.get('visitTime') or visit.visit_time
            visit.reschedule_reason = b.get('reason') or ''
            visit.status = 'rescheduled'
            visit.save()
            return ok({'success': True, 'status': 'rescheduled'})

    return JsonResponse({'error': 'Method not allowed'}, status=405)


def parent_tests(request):
    """List test & interview slots proposed by schools."""
    user = _require_user(request)
    if request.method == 'GET':
        admissions_with_tests = Admission.objects.filter(
            applicant=user,
            test_slot__isnull=False,
        ).select_related('school').order_by('test_slot')

        tests = [{
            'admissionId': a.id,
            'schoolId': a.school_id,
            'schoolName': a.school.name,
            'studentName': a.student_name,
            'classApplying': a.class_applying,
            'slot': a.test_slot.isoformat(),
            'status': a.test_status or 'proposed',
            'instructions': a.test_instructions or 'Please bring previous marksheet and stationery.',
        } for a in admissions_with_tests]

        return ok({'count': len(tests), 'tests': tests})

    return JsonResponse({'error': 'Method not allowed'}, status=405)


def parent_test_decide(request, id: str):
    """Confirm or ask to reschedule test slot."""
    user = _require_user(request)
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)

    adm = Admission.objects.filter(applicant=user, id=id).first()
    if not adm or not adm.test_slot:
        raise ApiError(404, 'Test slot not found')

    b = json_body(request)
    action = b.get('action') # 'confirm', 'reschedule'

    if action == 'confirm':
        adm.test_status = 'confirmed'
        adm.save(update_fields=['test_status'])
        return ok({'success': True, 'status': 'confirmed'})
    elif action == 'reschedule':
        adm.test_status = 'reschedule_requested'
        adm.save(update_fields=['test_status'])
        return ok({'success': True, 'status': 'reschedule_requested'})

    raise ApiError(400, 'Invalid test action')


# =============================================================================
# 8. Counselling Connection (Free at Launch)
# =============================================================================

def parent_counselling(request):
    """Request free expert counselling and view recommended shortlist."""
    user = _require_user(request)
    if request.method == 'GET':
        req = CounsellingRequest.objects.filter(user=user).order_by('-created_at').first()
        if not req:
            return ok({'hasRequest': False})

        # Fetch recommended schools
        rec_schools = []
        if req.recommended_school_ids:
            schools = School.objects.filter(id__in=req.recommended_school_ids)
            rec_schools = [{
                'id': s.id,
                'name': s.name,
                'city': s.city,
                'state': s.state,
                'board': (s.boards[0] if getattr(s, 'boards', None) else 'CBSE'),
                'schoolType': getattr(s, 'type', None) or getattr(s, 'boarding_type', None) or 'Boarding School',
            } for s in schools]

        return ok({
            'hasRequest': True,
            'request': {
                'id': req.id,
                'studentName': req.student_name,
                'classApplying': req.class_applying,
                'preferredLocation': req.preferred_location,
                'budget': req.budget,
                'status': req.status,
                'counsellorName': req.counsellor_name or 'Senior Admissions Advisor',
                'sessionTime': req.session_time.isoformat() if req.session_time else None,
                'notes': req.notes,
                'recommendedSchools': rec_schools,
            },
        })

    if request.method == 'POST':
        b = json_body(request)
        child = _get_active_child(user)

        # Parent name taken from logged-in account
        parent_name = f"{user.first_name} {user.last_name}".strip() or user.first_name or 'Parent'
        child_name = (b.get('studentName') or (child.name if child else user.first_name)).strip()
        phone = (b.get('phone') or user.phone or '').strip()
        class_applying = (b.get('classApplying') or (child.class_applying if child else 'Class 6')).strip()
        preferred_loc = (b.get('preferredLocation') or '').strip()
        budget = (b.get('budget') or '').strip()

        req = CounsellingRequest.objects.create(
            user=user,
            student_name=child_name,
            phone=phone,
            class_applying=class_applying,
            preferred_location=preferred_loc,
            budget=budget,
            status='requested',
        )

        # Match relevant school or fallback
        school = None
        if preferred_loc:
            for loc in preferred_loc.replace(',', ' ').split():
                if len(loc) >= 4:
                    school = School.objects.filter(city__icontains=loc).first()
                    if school:
                        break
        if not school:
            school = School.objects.first()

        lead_message = f"Admissions Counselling Request | Annual Budget: {budget} | Preferred Locations: {preferred_loc}"

        lead = Lead.objects.create(
            school=school,
            source='counselling',
            parent_name=parent_name,
            phone=phone,
            email=user.email,
            child_name=child_name,
            class_applying=class_applying,
            message=lead_message,
            stage='new',
            linked_user=user,
        )

        if school:
            try:
                Enquiry.objects.create(
                    school=school,
                    user=user,
                    parent_name=parent_name,
                    phone=phone,
                    email=user.email,
                    class_applying=class_applying,
                    message=lead_message,
                    status='new',
                )
            except Exception:
                pass

        LeadEvent.objects.create(
            lead=lead,
            author_name=parent_name,
            author_user=user,
            event_type='created',
            payload={'note': f"Free Admissions Counselling requested by {parent_name} for {child_name} (Class {class_applying}). Budget: {budget}. Locations: {preferred_loc}. Contact: {phone}"},
        )

        Notification.objects.create(
            user=user,
            type='counselling_requested',
            title='Admissions Counselling Requested',
            body='Our expert education counsellor will review your preferences and contact you within 24 hours.',
            link='/account/counselling',
        )
        if user.email:
            try:
                from .email_templates_service import send_templated_email
                from django.utils import timezone as dj_tz
                from . import conf as app_conf
                site_url = (app_conf.FRONTEND_URL or 'https://gurukulgateway-bay.vercel.app').rstrip('/')
                send_templated_email(
                    key='homepage_counseling_success',
                    to_email=user.email,
                    context={
                        'student_name': child_name or parent_name,
                        'college_name': preferred_loc or (school.name if school else 'Gurukul Gateway School Admissions'),
                        'counselor_name': 'Gurukul Gateway Admissions Team',
                        'session_date': dj_tz.localdate().strftime('%d %b %Y'),
                        'session_time': 'Within 24 hours',
                        'meeting_link': f'{site_url}/account/counselling',
                        'profile_url': f'{site_url}/account/counselling',
                    },
                )
            except Exception as exc:
                print('[parent_counselling email error]:', exc)
        return ok({'success': True, 'requestId': req.id, 'leadId': lead.id, 'message': 'Counselling request submitted successfully! An expert admissions advisor has been assigned to assist you.'}, status=201)

    return JsonResponse({'error': 'Method not allowed'}, status=405)


def parent_counselling_apply_all(request):
    """1-click: add all counsellor-recommended schools to application basket."""
    user = _require_user(request)
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)

    req = CounsellingRequest.objects.filter(user=user).order_by('-created_at').first()
    if not req or not req.recommended_school_ids:
        raise ApiError(400, 'No counsellor recommendations available.')

    child = _get_active_child(user)
    added = 0
    for sid in req.recommended_school_ids[:5]: # Max batch limit
        school = School.objects.filter(id=sid).first()
        if school:
            _, created = BasketItem.objects.get_or_create(user=user, child=child, school=school)
            if created:
                added += 1

    return ok({'success': True, 'added': added, 'message': f'Added {added} recommended schools to your basket.'})


# =============================================================================
# 9. Saved Schools, Shortlists & Compare
# =============================================================================

def parent_saved(request):
    """List or toggle saved schools and shortlists."""
    user = _require_user(request)
    if request.method == 'GET':
        items = SavedSchool.objects.filter(user=user).select_related('school').order_by('-created_at')
        res = []
        for item in items:
            s = item.school
            if not s:
                continue
            boards_val = getattr(s, 'boards', None)
            board_str = boards_val[0] if (isinstance(boards_val, (list, tuple)) and len(boards_val) > 0) else (getattr(s, 'board', '') or 'CBSE')
            res.append({
                'id': item.id,
                'schoolId': s.id,
                'schoolName': s.name,
                'city': s.city,
                'state': s.state,
                'board': board_str,
                'shortlistName': item.shortlist_name or 'Default',
                'notes': item.notes or '',
                'alertFee': bool(item.alert_fee),
                'alertAdmission': bool(item.alert_admission),
                'createdAt': item.created_at.isoformat() if item.created_at else '',
            })
        return ok({'count': len(res), 'saved': res})

    if request.method == 'POST':
        b = json_body(request)
        school_id = b.get('schoolId') or b.get('school_id')
        if not school_id:
            raise ApiError(400, 'schoolId is required')

        if isinstance(school_id, str) and school_id.isdigit():
            school_id = int(school_id)

        school = School.objects.filter(id=int(school_id)).first() if str(school_id).isdigit() else School.objects.filter(slug=str(school_id)).first()
        if not school:
            raise ApiError(404, 'School not found')

        item, created = SavedSchool.objects.get_or_create(
            user=user,
            school=school,
            defaults={
                'shortlist_name': b.get('shortlistName') or b.get('shortlist_name') or 'Default',
                'notes': b.get('notes') or '',
            },
        )
        return ok({'success': True, 'savedId': item.id, 'created': created})

    return JsonResponse({'error': 'Method not allowed'}, status=405)


def parent_saved_item(request, id: str):
    """Delete or update saved school."""
    user = _require_user(request)
    item = SavedSchool.objects.filter(user=user, id=id).first()
    if not item:
        raise ApiError(404, 'Saved school not found')

    if request.method == 'DELETE':
        item.delete()
        return ok({'success': True})

    if request.method == 'PATCH':
        b = json_body(request)
        if 'notes' in b:
            item.notes = b['notes']
        if 'shortlistName' in b:
            item.shortlist_name = b['shortlistName']
        elif 'shortlist_name' in b:
            item.shortlist_name = b['shortlist_name']
        if 'alertFee' in b:
            item.alert_fee = bool(b['alertFee'])
        elif 'alert_fee' in b:
            item.alert_fee = bool(b['alert_fee'])
        if 'alertAdmission' in b:
            item.alert_admission = bool(b['alertAdmission'])
        elif 'alert_admission' in b:
            item.alert_admission = bool(b['alert_admission'])
        item.save()
        return ok({'success': True})

    return JsonResponse({'error': 'Method not allowed'}, status=405)


# =============================================================================
# 10. Reviews Management
# =============================================================================

def parent_reviews(request):
    """List reviews written by the parent/student with status."""
    user = _require_user(request)
    if request.method == 'GET':
        full_name = f"{user.first_name} {user.last_name}".strip()
        reviews = Review.objects.filter(
            Q(source=f"parent:{user.email}"[:80]) |
            Q(source=f"user:{user.id}"[:80]) |
            Q(author__iexact=full_name) |
            Q(author__iexact=user.email)
        ).select_related('school').order_by('-reviewed_on', '-created_at')
        res = [{
            'id': r.id,
            'schoolId': r.school_id,
            'schoolName': r.school.name,
            'rating': r.rating,
            'title': r.title or 'School Review',
            'body': r.text,
            'status': r.status, # 'published', 'pending', 'hidden'
            'rejectReason': getattr(r, 'reject_reason_code', None) or '',
            'createdAt': (r.reviewed_on or r.created_at).isoformat(),
        } for r in reviews]
        return ok({'count': len(res), 'reviews': res})

    return JsonResponse({'error': 'Method not allowed'}, status=405)


# =============================================================================
# 11. Profile & Privacy Compliance
# =============================================================================

def parent_profile(request):
    """View or update profile, language, consent log, and sessions."""
    user = _require_user(request)
    if request.method == 'GET':
        sessions = RefreshSession.objects.filter(user=user, revoked_at__isnull=True).order_by('-created_at')[:5]
        return ok({
            'user': {
                'id': user.id,
                'firstName': user.first_name,
                'lastName': user.last_name,
                'email': user.email,
                'phone': user.phone,
                'city': user.city,
                'state': user.state,
                'role': user.role,
                'parentEmail': user.parent_email,
                'consentTerms': user.consent_terms,
                'consentContact': user.consent_contact,
                'consentEmailUpdates': user.consent_email_updates,
                'createdAt': user.created_at.isoformat(),
            },
            'sessionsCount': sessions.count(),
        })

    if request.method == 'PUT':
        b = json_body(request)
        if 'firstName' in b:
            user.first_name = b['firstName'].strip()
        if 'lastName' in b:
            user.last_name = b['lastName'].strip()
        if 'phone' in b:
            user.phone = b['phone'].strip()
        if 'city' in b:
            user.city = b['city'].strip()
        if 'state' in b:
            user.state = b['state'].strip()
        if 'role' in b and b['role'] in ('parent', 'student'):
            user.role = b['role']
        if 'parentEmail' in b:
            user.parent_email = b['parentEmail'].strip().lower()
        if 'consentEmailUpdates' in b:
            user.consent_email_updates = bool(b['consentEmailUpdates'])
        if 'password' in b and b['password'] and len(b['password'].strip()) >= 6:
            user.set_password(b['password'].strip())
        user.save()

        # Send confirmation email to user's registered email
        try:
            name = f"{user.first_name} {user.last_name}".strip() or "Parent"
            subject = "Your GurukulGateway Profile & Notification Settings Have Been Updated"
            body = (
                f"Hello {name},\n\n"
                f"This email confirms that your profile and communication preferences on GurukulGateway were successfully updated.\n\n"
                f"• Registered Email: {user.email}\n"
                f"• Phone: {user.phone or 'Not specified'}\n"
                f"• Location: {user.city or ''} {user.state or ''}\n"
                f"• Admission & Fee Notifications: {'Enabled' if user.consent_email_updates else 'Disabled'}\n\n"
                f"You can review your applications, enquiries, and shortlists anytime at: https://gurukulgateway-bay.vercel.app/account\n\n"
                f"Warm regards,\n"
                f"GurukulGateway Admissions Desk"
            )
            send_mail(user.email, subject, body)
        except Exception as mail_err:
            print("[profile update mail error]:", mail_err)

        return ok({'success': True, 'user': user_json(user), 'emailSent': True})

    return JsonResponse({'error': 'Method not allowed'}, status=405)


def parent_privacy_download(request):
    """GDPR / Digital Personal Data Protection Act compliance: download all user data."""
    user = _require_user(request)
    if request.method != 'GET':
        return JsonResponse({'error': 'Method not allowed'}, status=405)

    children = list(ChildProfile.objects.filter(parent=user).values())
    applications = list(Admission.objects.filter(applicant=user).values(
        'id', 'reference', 'student_name', 'class_applying', 'status', 'created_at'
    ))
    enquiries = list(Enquiry.objects.filter(user=user).values(
        'id', 'parent_name', 'class_applying', 'status', 'created_at'
    ))
    saved = list(SavedSchool.objects.filter(user=user).values('school_id', 'shortlist_name', 'notes'))

    data = {
        'profile': {
            'name': f'{user.first_name} {user.last_name}',
            'email': user.email,
            'phone': user.phone,
            'city': user.city,
            'state': user.state,
            'role': user.role,
            'joined': user.created_at.isoformat(),
        },
        'children': children,
        'applications': applications,
        'enquiries': enquiries,
        'savedSchools': saved,
    }

    return JsonResponse(data, json_dumps_params={'default': str, 'indent': 2})


# =============================================================================
# 12. Dashboard Overview & Recommendations
# =============================================================================

def parent_overview(request):
    """Counts, Continue where you left off, upcoming visit or test, recommended schools, alerts."""
    user = _require_user(request)
    if request.method != 'GET':
        return JsonResponse({'error': 'Method not allowed'}, status=405)

    child = _get_active_child(user)
    app_count = Admission.objects.filter(applicant=user).exclude(status='withdrawn').count()
    enq_count = Enquiry.objects.filter(user=user).count()
    offer_count = Admission.objects.filter(applicant=user, status__in=['accepted', 'shortlisted']).count()
    saved_count = SavedSchool.objects.filter(user=user).count()
    basket_count = BasketItem.objects.filter(user=user).count()

    # Next upcoming visit or test
    upcoming_visit = CampusVisit.objects.filter(
        user=user,
        visit_date__gte=timezone.now().date(),
        status__in=['requested', 'confirmed'],
    ).select_related('school').order_by('visit_date').first()

    upcoming_test = Admission.objects.filter(
        applicant=user,
        test_slot__gte=timezone.now(),
    ).select_related('school').order_by('test_slot').first()

    # Continue where you left off
    recent_app = Admission.objects.filter(applicant=user).select_related('school').order_by('-updated_at').first()
    continue_action = None
    if recent_app:
        school_name = recent_app.school.name if getattr(recent_app, 'school', None) else 'School'
        continue_action = {
            'title': f'Application for {recent_app.student_name} at {school_name}',
            'status': recent_app.status or 'submitted',
            'link': '/account/applications',
        }
    elif basket_count > 0:
        continue_action = {
            'title': f'You have {basket_count} school(s) in your basket',
            'status': 'Ready to apply',
            'link': '/account/basket',
        }

    # Recommended schools matching active child
    rec_schools = []
    try:
        from .views import HIDDEN_SCHOOL_STATUSES
        rec_qs = School.objects.exclude(status__in=HIDDEN_SCHOOL_STATUSES)
    except Exception:
        rec_qs = School.objects.filter(status__in=['approved', 'published'])

    try:
        if child and getattr(child, 'board', None):
            rec_qs = rec_qs.filter(boards__contains=[child.board])
        items = list(rec_qs.order_by('-rating', '-reviews', 'id')[:4])
        for s in items:
            boards_val = getattr(s, 'boards', None)
            board_str = boards_val[0] if (isinstance(boards_val, (list, tuple)) and len(boards_val) > 0) else 'CBSE'
            rec_schools.append({
                'id': s.id,
                'slug': s.slug or str(s.id),
                'name': s.name,
                'city': s.city or '',
                'state': s.state or '',
                'board': board_str,
                'rating': getattr(s, 'rating', 4.5) or 4.5,
                'schoolType': getattr(s, 'type', None) or getattr(s, 'boarding_type', None) or 'Boarding School',
            })
    except Exception as e:
        print('Recommended schools query note:', e)

    upcoming_visit_dict = None
    if upcoming_visit:
        try:
            school_name = upcoming_visit.school.name if getattr(upcoming_visit, 'school', None) else 'School'
            upcoming_visit_dict = {
                'schoolName': school_name,
                'date': upcoming_visit.visit_date.isoformat() if upcoming_visit.visit_date else '',
                'time': upcoming_visit.visit_time or '10:00 AM',
                'status': upcoming_visit.status or 'requested',
            }
        except Exception:
            upcoming_visit_dict = None

    upcoming_test_dict = None
    if upcoming_test:
        try:
            school_name = upcoming_test.school.name if getattr(upcoming_test, 'school', None) else 'School'
            upcoming_test_dict = {
                'schoolName': school_name,
                'slot': upcoming_test.test_slot.isoformat() if upcoming_test.test_slot else '',
                'status': upcoming_test.test_status or 'scheduled',
            }
        except Exception:
            upcoming_test_dict = None

    return ok({
        'counts': {
            'applications': app_count,
            'enquiries': enq_count,
            'offers': offer_count,
            'saved': saved_count,
            'basket': basket_count,
        },
        'activeChild': {
            'id': child.id if child else None,
            'name': child.name if child else user.first_name,
            'classApplying': child.class_applying if child else 'Not specified',
        } if child else None,
        'upcomingVisit': upcoming_visit_dict,
        'upcomingTest': upcoming_test_dict,
        'continueAction': continue_action,
        'recommendedSchools': rec_schools,
    })
