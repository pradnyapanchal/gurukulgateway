# """Owner panel, add-school wizard, enquiries, notifications, owner sign-up and the admin screens' API.
# Ported from the Express routers (owner/admin/notification/registration/ownerSignup routes) onto PostgreSQL + Django ORM."""
# import csv
# import random
# import re
# from datetime import timedelta
# from functools import wraps

# from django.core.cache import cache
# from django.db.models import Count, Q
# from django.db.models.functions import TruncDate
# from django.http import HttpResponse, JsonResponse
# from django.utils import timezone

# from . import conf
# from .auth import authenticate, clear_session_cookies, hash_password, require_roles, revoke_all_sessions
# from .captcha import consume_captcha, issue_captcha
# from .email_check import check_email_domain
# from .errors import ApiError
# from .helpers import snake
# from .mail import mail_configured, send_mail
# from .middleware import client_ip
# from .models import (AuditLog, Counter, Enquiry, Facility, Institution, Notification, Photo, School, SchoolRegistration, User)
# from .notify import (notify, notify_photo_submitted, notify_profile_submitted, notify_registration_received, notify_school_built,
#                      notify_verified, send_verify_code)
# from .panel_services import (audit, check_website, content_score, decide_registration, missing_for_submit, now_iso, review_listing,
#                              review_photo, todo_for, unique_slug, vget, vset)
# from .photo_service import add_photo, remove_photo
# from .rate import rate_limit
# from .schemas import (AdminCreateSchool, AdminPatchSchool, AdminUserPatch, BranchBody, CodeBody, EmailCode, EmailOnly, EnquiryBody, EnquiryPatch,
#                       FacilitiesBody, InstitutionBody, ListItemsBody, ListingReviewBody, OptionalReasonBody, OwnerCreateSchool, OwnerPatchSchool,
#                       OwnerSignupBody, OwnerUpdateSchool, PhotoReviewBody, PhotoUpload, PlacementBody, ReasonBody, SchoolStatusBody,
#                       WebsiteCheckBody, parse, parse_partial)
# from .serializers import (audit_json, enquiry_json, institution_json, notification_json, photo_json, registration_json, school_json,
#                           school_row_json, user_full_json)
# from .signup_codes import CODE_TTL_SECONDS, RESEND_AFTER_SECONDS, consume_proof, issue_signup_code, read_proof, verify_signup_code
# from .validators import json_body


# # ------------------------------------------------------------------ helpers
# def done(data=None, status=200, **extra) -> JsonResponse:
#     out = {'success': True}
#     if data is not None:
#         out['data'] = data
#     out.update(extra)
#     return JsonResponse(out, status=status, json_dumps_params={'ensure_ascii': False})


# def meta(total, page, limit):
#     return {'total': total, 'page': page, 'limit': limit, 'pages': max(1, -(-total // limit))}


# def paging(request, default=20, maximum=100):
#     def n(k, d):
#         try:
#             return int(request.GET.get(k) or d)
#         except ValueError:
#             return d
#     return max(1, n('page', 1)), min(maximum, max(1, n('limit', default)))


# def by_method(request, **handlers):
#     h = handlers.get(request.method.upper())
#     if not h:
#         raise ApiError(404, f'Route not found: {request.method} {request.get_full_path()}')
#     return h(request)


# def role_view(*roles):
#     """Decorator: signed-in user with one of the roles (none = any signed-in user). The user is `request.me`."""
#     def deco(fn):
#         @wraps(fn)
#         def wrapped(request, *a, **kw):
#             request.me = require_roles(request, *roles) if roles else authenticate(request)
#             return fn(request, *a, **kw)
#         return wrapped
#     return deco


# owner_view, admin_view, user_view = role_view('school_owner'), role_view('admin'), role_view()
# OID = re.compile(r'^[0-9a-f]{24}$')


# def oid(v) -> str:
#     if not OID.fullmatch(str(v)):
#         raise ApiError(400, 'Invalid id')
#     return str(v)


# def num(v) -> int:
#     if not re.fullmatch(r'\d+', str(v)):
#         raise ApiError(400, 'id must be a number')
#     return int(v)


# def apply_school(s: School, data: dict, skip=()) -> None:
#     for k, v in data.items():
#         if k in skip:
#             continue
#         if k == 'udiseCode':
#             vset(s, udiseCode=v)
#         elif k == 'verificationLevel':
#             vset(s, level=v)
#         elif k == 'ownerId':
#             if v:
#                 s.owner_id = oid(v)
#         else:
#             setattr(s, snake(k), v)


# def get_school(id) -> School:
#     s = School.objects.filter(pk=num(id)).first()
#     if not s:
#         raise ApiError(404, 'School not found')
#     return s


# # ================================================================== notifications
# @user_view
# def notifications(request):
#     qs = Notification.objects.filter(user=request.me).order_by('-created_at')
#     return JsonResponse({'success': True, 'data': [notification_json(n) for n in qs[:30]],
#                          'unread': Notification.objects.filter(user=request.me, read_at__isnull=True).count()})


# @user_view
# def notifications_read_all(request):
#     Notification.objects.filter(user=request.me, read_at__isnull=True).update(read_at=timezone.now())
#     return done()


# @user_view
# def notification_read(request, id):
#     if OID.fullmatch(id):
#         Notification.objects.filter(pk=id, user=request.me).update(read_at=timezone.now())
#     return done()


# @user_view
# def logout_all(request):
#     revoke_all_sessions(request.me.pk)
#     resp = done()
#     clear_session_cookies(resp)
#     return resp


# # ================================================================== owner sign-up (public)
# LIMIT_MSG = 'Too many attempts. Please wait a few minutes and try again.'


# def _email_usable(email: str) -> None:
#     if User.objects.filter(email=email).exists():
#         raise ApiError(409, 'An account with this email already exists. Please sign in instead.')
#     good, reason = check_email_domain(email)
#     if not good:
#         raise ApiError(422, reason)


# @rate_limit(10, 40, LIMIT_MSG, scope='captcha')
# def captcha(request):
#     resp = done(issue_captcha())
#     resp['Cache-Control'] = 'no-store'
#     return resp


# @rate_limit(10, 40, LIMIT_MSG, scope='check-email')
# def check_email(request):
#     _email_usable(parse(EmailOnly, json_body(request))['email'])
#     return JsonResponse({'success': True, 'message': 'This email can be used'})


# @rate_limit(15, 10, LIMIT_MSG, scope='email-send')
# def email_send(request):
#     email = parse(EmailOnly, json_body(request))['email']
#     if conf.IS_PROD and not mail_configured():
#         raise ApiError(503, 'Email delivery is not set up on the server yet.')
#     _email_usable(email)
#     code = issue_signup_code('email', email, client_ip(request))
#     try:
#         send_mail(email, 'Your GurukulGateway verification code',
#                   f'Your verification code is {code}.\n\nIt is valid for 10 minutes. If you did not ask for it, you can ignore this email. Never share this code with anyone.')
#     except Exception as e:  # noqa: BLE001
#         print('Signup email failed:', e)
#         raise ApiError(502, 'We could not send the email right now. Please try again in a moment.')
#     return JsonResponse({'success': True, 'message': f'We sent a 6-digit code to {email}',
#                          'data': {'expiresInSeconds': CODE_TTL_SECONDS, 'resendAfterSeconds': RESEND_AFTER_SECONDS,
#                                   'delivery': 'sent' if mail_configured() else 'console'}})


# @rate_limit(15, 20, LIMIT_MSG, scope='email-verify')
# def email_verify(request):
#     d = parse(EmailCode, json_body(request))
#     return JsonResponse({'success': True, 'message': 'Email verified', 'data': {'proof': verify_signup_code('email', d['email'], d['code'])}})


# def _fail(message, field):
#     return ApiError(400, message, {field: [message]})


# @rate_limit(60, 10, 'Too many registrations from this network. Please try again later.', scope='owner-register')
# def school_registration_create(request):
#     """Dormant owner account + PENDING registration. No session is started: the owner can sign in only after an admin approves."""
#     b = parse(OwnerSignupBody, json_body(request))
#     if not consume_captcha(b['captchaId'], b['captchaText']):
#         raise _fail('The captcha is wrong or expired. Please try the new image.', 'captchaText')
#     email_id = read_proof(b['emailProof'], 'email', b['ownerEmail'])
#     if not email_id:
#         raise _fail('Please verify this email address with the code we send you.', 'ownerEmail')
#     if User.objects.filter(email=b['ownerEmail']).exists():
#         raise ApiError(409, 'An account with this email already exists. Please sign in instead.', {'ownerEmail': ['An account with this email already exists']})
#     if User.objects.filter(phone=b['ownerPhone'], role='school_owner').exists():
#         raise ApiError(409, 'This mobile number is already registered with a school owner account.', {'ownerPhone': ['Already registered']})
#     if not consume_proof(email_id, 'email', b['ownerEmail']):
#         raise ApiError(400, 'Your verification expired or was already used. Please verify your email again.')
#     owner = User.objects.create(first_name=b['firstName'], last_name=b['lastName'], email=b['ownerEmail'], phone=b['ownerPhone'],
#                                 role='school_owner', email_verified=True, password_hash=hash_password(b['password']))
#     try:
#         reg = SchoolRegistration.objects.create(
#             school_name=b['schoolName'], school_type=b['schoolType'], school_email=b['ownerEmail'], school_phone=b['ownerPhone'],
#             owner_name=f"{b['firstName']} {b['lastName']}", owner_email=b['ownerEmail'], owner_phone=b['ownerPhone'], email_verified=True,
#             consent_at=timezone.now(), signup_ip=client_ip(request), owner=owner, state=b['state'], city=b['city'], locality='',
#             address=b.get('address') or f"{b['city']}, {b['state']}")
#     except Exception:
#         owner.delete()  # never leave an owner without a registration
#         raise
#     notify_registration_received(reg, b['ownerEmail'])
#     return JsonResponse({'success': True, 'message': 'Your registration request is pending. We will email you once the admin approves it.',
#                          'data': {'id': reg.pk, 'status': reg.status}}, status=201)


# @owner_view
# def my_registrations(request):
#     return done([registration_json(r) for r in SchoolRegistration.objects.filter(owner=request.me).order_by('-created_at')])


# # ================================================================== public: facility catalog + enquiries
# def facility_catalog(request):
#     """Every facility name already used on the site, grouped. The wizard shows these as checkboxes."""
#     rows = Facility.objects.values('group', 'name').annotate(n=Count('id')).order_by('group', '-n', 'name')
#     out: dict[str, list[str]] = {}
#     for r in rows:
#         out.setdefault(r['group'], []).append(r['name'])
#     return done(out)


# @rate_limit(60, 10, 'Too many enquiries from this network. Please try again later.', scope='enquiry')
# def school_enquiry_create(request, key):
#     s = School.objects.filter(pk=int(key)).first() if key.isdigit() else School.objects.filter(slug=key).first()
#     if not s or s.status != 'approved':
#         raise ApiError(404, 'School not found')
#     d = parse(EnquiryBody, json_body(request))
#     e = Enquiry.objects.create(school=s, parent_name=d['parentName'], email=d.get('email'), phone=d['phone'],
#                                class_applying=d.get('classApplying'), message=d.get('message') or '')
#     if s.owner_id:
#         notify(s.owner_id, 'enquiry.new', 'New enquiry', f'{e.parent_name} asked about {s.name}', '/owner/dashboard')
#     return done(enquiry_json(e), status=201)


# # ================================================================== OWNER PANEL
# EDITABLE_STATES = ['draft', 'rejected', 'info_requested']
# IDENTITY = ['name', 'city', 'state', 'type', 'branchName', 'isMainCampus', 'udiseCode']  # locked once a school is live


# def owned(request, id) -> School:
#     """An owner only ever reaches their own schools. Another owner's id answers 404, never 403."""
#     s = School.objects.filter(pk=int(id), owner=request.me).first() if str(id).isdigit() else None
#     if not s:
#         raise ApiError(404, 'School not found')
#     return s


# def slug_of(name, branch, area, city, id_) -> str:
#     from .helpers import slug_for
#     return f"{slug_for(f'{name} {branch or ''}'.strip(), area or '', city)}-{id_}"


# def my_institution(request) -> Institution:
#     inst = Institution.objects.filter(owner=request.me).first()
#     if not inst:
#         reg = SchoolRegistration.objects.filter(owner=request.me).order_by('-created_at').first()
#         inst = Institution.objects.create(owner=request.me, name=reg.school_name if reg else f'{request.me.first_name} {request.me.last_name}'.strip())
#     return inst


# @owner_view
# def owner_dashboard(request):
#     """Counts + to-do list for the owner's home screen."""
#     mine = School.objects.filter(owner=request.me)
#     by_status = {r['status']: r['n'] for r in mine.values('status').annotate(n=Count('id'))}
#     pending_photos = Photo.objects.filter(owner=request.me, status='pending').count()
#     todo: list[str] = []
#     for s in mine.order_by('id')[:20]:
#         todo += todo_for(s, pending_photos)
#     return done({
#         'schoolsByStatus': by_status, 'schools': sum(by_status.values()), 'pendingPhotos': pending_photos,
#         'openEnquiries': Enquiry.objects.filter(school__owner=request.me, status='new').count(),
#         'unreadNotifications': Notification.objects.filter(user=request.me, read_at__isnull=True).count(),
#         'todo': todo,
#         'registrations': [registration_json(r) for r in SchoolRegistration.objects.filter(owner=request.me).order_by('-created_at')],
#     })


# @owner_view
# def owner_school(request):
#     """Legacy single-school endpoint kept for the existing dashboard page."""
#     def get(r):
#         regs = SchoolRegistration.objects.filter(owner=r.me).order_by('-created_at')
#         s = School.objects.filter(owner=r.me).order_by('id').first()
#         return done({'registrations': [registration_json(x) for x in regs], 'school': school_json(s) if s else None})

#     def patch(r):
#         data = parse_partial(OwnerPatchSchool, json_body(r))
#         s = School.objects.filter(owner=r.me).order_by('id').first()
#         if not s:
#             raise ApiError(404, 'Your school is not approved yet. You can edit its profile once it is approved.')
#         if 'feeMin' in data and 'feeMax' in data and data['feeMax'] < data['feeMin']:
#             raise ApiError(400, 'Validation failed', {'feeMax': ['Maximum fee cannot be lower than the minimum fee']})
#         apply_school(s, data)
#         s.save()
#         audit(r.me, 'owner.school.update', 'School', s.pk, {'fields': list(data)}, r)
#         return done(school_json(s))
#     return by_method(request, GET=get, PATCH=patch)


# @owner_view
# def owner_institution(request):
#     inst = my_institution(request)

#     def put(r):
#         d = parse(InstitutionBody, json_body(r))
#         for k, a in [('name', 'name'), ('trustName', 'trust_name'), ('website', 'website'), ('description', 'description'), ('foundedYear', 'founded_year')]:
#             if k in d:
#                 setattr(inst, a, d[k])
#         inst.save()
#         audit(r.me, 'owner.institution.update', 'Institution', inst.pk, None, r)
#         return done(institution_json(inst))
#     return by_method(request, GET=lambda r: done(institution_json(inst)), PUT=put)


# @owner_view
# def owner_schools(request):
#     def get(r):
#         out = []
#         for s in School.objects.filter(owner=r.me).order_by('-is_main_campus', 'created_at'):
#             j = school_json(s)
#             j['contentScore'] = content_score(s)
#             out.append(j)
#         return done(out)

#     def post(r):
#         inst = my_institution(r)
#         d = parse(OwnerCreateSchool, json_body(r))
#         udise = d.pop('udiseCode', None)
#         first = not School.objects.filter(owner=r.me).exists()
#         s = School(institution=inst, owner=r.me, status='draft', verified=False, is_main_campus=d.pop('isMainCampus', first))
#         apply_school(s, d)
#         if udise:
#             vset(s, udiseCode=udise)
#         s.slug = f'tmp-{random.randrange(10 ** 12)}'
#         s.save()  # assigns the numeric id
#         s.slug = slug_of(s.name, s.branch_name, s.area, s.city, s.pk)
#         s.save()
#         audit(r.me, 'owner.school.create', 'School', s.pk, {'name': s.name}, r)
#         notify_school_built(s)
#         return done(school_json(s), status=201)
#     return by_method(request, GET=get, POST=post)


# @owner_view
# def owner_branch(request, id):
#     """Add a branch = the wizard with step 1 'branch of ...': copies institution, name, board, logo, fees and a same-domain website."""
#     src = owned(request, id)
#     d = parse(BranchBody, json_body(request))
#     keys = ['name', 'type', 'classes', 'boards', 'gender', 'medium', 'description', 'hostel', 'facilities', 'highlights', 'languages', 'website', 'fee_min', 'fee_max', 'logo']
#     b = School(institution_id=src.institution_id, owner=request.me, status='draft', verified=False, is_main_campus=False, **{k: getattr(src, k) for k in keys})
#     apply_school(b, d)
#     if vget(src, 'websiteVerifiedAt'):
#         vset(b, websiteVerifiedAt=vget(src, 'websiteVerifiedAt'))
#     b.slug = f'tmp-{random.randrange(10 ** 12)}'
#     b.save()
#     b.slug = slug_of(src.name, d['branchName'], d.get('area'), d['city'], b.pk)
#     b.save()
#     audit(request.me, 'owner.school.branch', 'School', b.pk, {'from': src.pk}, request)
#     notify_school_built(b)
#     return done(school_json(b), status=201)


# @owner_view
# def owner_school_detail(request, id):
#     def get(r):
#         s = owned(r, id)
#         j = school_json(s)
#         j['contentScore'] = content_score(s)
#         return done(j)

#     def patch(r):
#         s = owned(r, id)
#         data = parse_partial(OwnerUpdateSchool, json_body(r))  # autosave: any subset of fields
#         live = s.status not in EDITABLE_STATES
#         if live and any(k in data for k in IDENTITY):
#             raise ApiError(403, 'Name, type, city, state and UDISE code are locked on a live school. Ask the admin to change them.')
#         if isinstance(data.get('email'), str) and data['email'] != s.email:
#             vset(s, emailVerifiedAt=None)
#         if isinstance(data.get('website'), str) and data['website'] != s.website:
#             vset(s, websiteVerifiedAt=None)
#         apply_school(s, data)
#         s.save()
#         audit(r.me, 'owner.school.update', 'School', s.pk, {'fields': list(data)}, r)
#         return done(school_json(s))

#     def delete(r):
#         s = owned(r, id)
#         if s.status == 'approved':  # live schools are hidden, never hard-deleted
#             s.status = 'archived'
#             s.save()
#         else:
#             s.delete()
#         audit(r.me, 'owner.school.delete', 'School', id, None, r)
#         return done()
#     return by_method(request, GET=get, PATCH=patch, PUT=patch, DELETE=delete)


# @owner_view
# def owner_check_website(request):
#     """Wizard step 5 [Check website]. If it is for a saved school (`schoolId`), a reachable site is recorded on it."""
#     raw = json_body(request)
#     d = parse(WebsiteCheckBody, raw)
#     res = check_website(d['url'])
#     sid = raw.get('schoolId')
#     if res['ok'] and sid is not None and str(sid).isdigit():
#         s = owned(request, sid)
#         s.website = res['url']
#         vset(s, websiteCheckedAt=now_iso())
#         s.save()
#     return done(res)


# @owner_view
# def owner_missing(request, id):
#     """Wizard step 8: the exact list of what is still missing before [Submit for review]."""
#     s = owned(request, id)
#     m = missing_for_submit(s)
#     return done({'ready': not m, 'missing': m, 'contentScore': content_score(s)})


# @owner_view
# def owner_verify_request(request, id):
#     s = owned(request, id)
#     if not s.email:
#         raise ApiError(422, 'Save the school email first')
#     code = str(random.SystemRandom().randrange(100000, 1000000))
#     cache.set(f'verify:{s.pk}', code, 600)
#     send_verify_code(s, 'email', code)
#     extra = {} if conf.IS_PROD else {'demoCode': code}  # DEMO: outside production the code is returned (and 123456 always works)
#     return done(message='Code sent to your registered email.', **extra)


# @owner_view
# def owner_verify_confirm(request, id):
#     s = owned(request, id)
#     code = parse(CodeBody, json_body(request))['code']
#     saved = cache.get(f'verify:{s.pk}')
#     if not ((saved and saved == code) or (not conf.IS_PROD and code == '123456')):
#         raise ApiError(400, 'That code is wrong or expired. Request a new one.')
#     cache.delete(f'verify:{s.pk}')
#     vset(s, emailVerifiedAt=now_iso(), level='contact')
#     s.save()
#     audit(request.me, 'owner.school.verify', 'School', s.pk, {'channel': 'email'}, request)
#     notify_verified(s, 'Email')
#     return done(school_json(s))


# @owner_view
# def owner_submit(request, id):
#     s = owned(request, id)
#     if s.status not in EDITABLE_STATES:
#         raise ApiError(409, 'This school is already submitted or live')
#     m = missing_for_submit(s)  # website is re-checked right now; at least one photo (even pending) must exist
#     if m:
#         raise ApiError(422, 'Complete these before submitting: ' + ', '.join(x['message'] for x in m), {'missing': m})
#     s.status, s.submitted_at, s.review_note = 'pending', timezone.now(), ''
#     vset(s, websiteVerifiedAt=now_iso())
#     s.save()
#     audit(request.me, 'owner.school.submit', 'School', s.pk, None, request)
#     notify_profile_submitted(s)
#     return done(school_json(s))


# @owner_view
# def owner_facilities(request, id):
#     """Facilities tab / wizard step 4: pick from the catalog (or add your own). PUT replaces the school's list."""
#     s = owned(request, id)

#     def get(r):
#         return done([{'id': f.id, 'group': f.group, 'name': f.name, 'description': f.description, 'available': f.available}
#                      for f in Facility.objects.filter(school=s).order_by('group', 'sort_order', 'name')])

#     def put(r):
#         items = parse(FacilitiesBody, json_body(r))['items']
#         keep = {(i['group'], i['name']) for i in items}
#         for f in Facility.objects.filter(school=s):
#             if (f.group, f.name) not in keep:
#                 f.delete()
#         have = {(f.group, f.name) for f in Facility.objects.filter(school=s)}
#         for n, i in enumerate(items):
#             if (i['group'], i['name']) not in have:
#                 Facility.objects.create(school=s, group=i['group'], name=i['name'], description=i.get('description') or '', sort_order=n)
#         s.facilities = [i['name'] for i in items]
#         s.save()
#         audit(r.me, 'owner.facilities.update', 'School', s.pk, {'count': len(items)}, r)
#         return get(r)
#     return by_method(request, GET=get, PUT=put)


# @owner_view
# def owner_sections(request, id):
#     """Highlights, awards, languages, YouTube videos, alumni and board results (one save per tab)."""
#     s = owned(request, id)
#     d = parse_partial(ListItemsBody, json_body(request))
#     for k, v in d.items():
#         if k == 'videos':
#             v = [{'title': x['title'], 'youtubeId': x.get('youtubeId')} for x in v]
#         setattr(s, snake(k), v)
#     s.save()
#     audit(request.me, 'owner.school.sections', 'School', s.pk, {'fields': list(d)}, request)
#     return done(school_json(s))


# @owner_view
# def owner_history(request, id):
#     """Who changed what and when."""
#     s = owned(request, id)
#     qs = AuditLog.objects.filter(target_type='School', target_id=str(s.pk)).select_related('actor').order_by('-created_at')[:80]
#     out = []
#     for a in qs:
#         j = audit_json(a)
#         j['actorName'] = f'{a.actor.first_name} {a.actor.last_name}'.strip() if a.actor else None
#         out.append(j)
#     return done(out)


# @owner_view
# def owner_school_photos(request, id):
#     s = owned(request, id)

#     def get(r):
#         return done([photo_json(p) for p in Photo.objects.filter(school=s).order_by('-created_at')])

#     def post(r):
#         d = parse(PhotoUpload, json_body(r))
#         p = add_photo(s.pk, r.me.pk, d, False)
#         audit(r.me, 'owner.photo.upload', 'Photo', p.pk, {'schoolId': s.pk, 'role': p.role}, r)
#         notify_photo_submitted(s, p.role)
#         return done(photo_json(p), status=201)
#     return by_method(request, GET=get, POST=post)


# @owner_view
# def owner_photo(request, photo_id):
#     p = Photo.objects.filter(pk=int(photo_id), owner=request.me).first() if str(photo_id).isdigit() else None
#     if not p:
#         raise ApiError(404, 'Photo not found')

#     def patch(r):  # caption / order only (CRUD matrix)
#         raw = json_body(r)
#         if isinstance(raw.get('caption'), str):
#             p.caption = raw['caption'].strip()[:200]
#         if isinstance(raw.get('sortOrder'), int):
#             p.sort_order = raw['sortOrder']
#         p.save()
#         return done(photo_json(p))

#     def delete(r):
#         pid = p.pk
#         remove_photo(p)
#         audit(r.me, 'owner.photo.delete', 'Photo', pid, None, r)
#         return done()
#     return by_method(request, PATCH=patch, DELETE=delete)


# @owner_view
# def owner_enquiries(request):
#     """Inbox for all of the owner's schools. ?status=new|contacted|closed  ?schoolId=  ?format=csv"""
#     qs = Enquiry.objects.filter(school__owner=request.me).select_related('school').order_by('-created_at')
#     if request.GET.get('status') in Enquiry.ENQUIRY_STATUSES:
#         qs = qs.filter(status=request.GET['status'])
#     if str(request.GET.get('schoolId') or '').isdigit():
#         qs = qs.filter(school_id=int(request.GET['schoolId']))
#     if request.GET.get('format') == 'csv':
#         resp = HttpResponse(content_type='text/csv')
#         resp['Content-Disposition'] = 'attachment; filename="enquiries.csv"'
#         w = csv.writer(resp)
#         w.writerow(['Date', 'School', 'Parent', 'Phone', 'Email', 'Class', 'Message', 'Status'])
#         for e in qs:
#             w.writerow([e.created_at.strftime('%Y-%m-%d %H:%M'), e.school.name, e.parent_name, e.phone, e.email or '', e.class_applying or '', e.message, e.status])
#         return resp
#     page, limit = paging(request)
#     total = qs.count()
#     rows = []
#     for e in qs[(page - 1) * limit: page * limit]:
#         j = enquiry_json(e)
#         j['schoolName'] = e.school.name
#         rows.append(j)
#     return done(rows, meta=meta(total, page, limit))


# @owner_view
# def owner_enquiry(request, id):
#     e = Enquiry.objects.filter(pk=oid(id), school__owner=request.me).first()
#     if not e:
#         raise ApiError(404, 'Enquiry not found')
#     e.status = parse(EnquiryPatch, json_body(request))['status']
#     e.save()
#     return done(enquiry_json(e))


# # ================================================================== ADMIN API
# def last7days(model):
#     days = [(timezone.now() - timedelta(days=6 - i)).date() for i in range(7)]
#     rows = model.objects.filter(created_at__date__gte=days[0]).annotate(d=TruncDate('created_at')).values('d').annotate(n=Count('pk'))
#     by = {r['d']: r['n'] for r in rows}
#     return [d.isoformat() for d in days], [by.get(d, 0) for d in days]


# @admin_view
# def admin_stats(request):
#     days, users_trend = last7days(User)
#     _, regs_trend = last7days(SchoolRegistration)
#     R = SchoolRegistration.objects
#     return done({
#         'users': User.objects.exclude(status='deleted').count(), 'schools': School.objects.count(),
#         'pendingRegistrations': R.filter(status='pending').count(), 'approvedSchools': School.objects.filter(status='approved').count(),
#         'rejectedRegistrations': R.filter(status='rejected').count(), 'suspendedRegistrations': R.filter(status='suspended').count(),
#         'approvedRegistrations': R.filter(status='approved').count(),
#         'pendingSubmissions': School.objects.filter(status='pending').count(), 'pendingPhotos': Photo.objects.filter(status='pending').count(),
#         'newEnquiries': Enquiry.objects.filter(status='new').count(),
#         'recentUsers': [user_full_json(u) for u in User.objects.exclude(status='deleted').order_by('-created_at')[:5]],
#         'recentRegistrations': [registration_json(r) for r in R.order_by('-created_at')[:5]],
#         'trend': {'days': days, 'users': users_trend, 'registrations': regs_trend},
#     })


# @admin_view
# def admin_users(request):
#     page, limit = paging(request)
#     qs = User.objects.all()
#     q = request.GET.get('q')
#     if q:
#         qs = qs.filter(Q(first_name__icontains=q) | Q(last_name__icontains=q) | Q(email__icontains=q))
#     if request.GET.get('role') in ('parent', 'school_owner', 'admin'):
#         qs = qs.filter(role=request.GET['role'])
#     if request.GET.get('status'):
#         qs = qs.filter(status=request.GET['status'])
#     total = qs.count()
#     items = qs.order_by('-created_at')[(page - 1) * limit: page * limit]
#     return done([user_full_json(u) for u in items], meta=meta(total, page, limit))


# def _guard_last_admin(target: User) -> None:
#     if target.role == 'admin' and target.status == 'active' and User.objects.filter(role='admin', status='active').count() <= 1:
#         raise ApiError(409, 'You cannot remove or suspend the last active administrator')


# @admin_view
# def admin_user(request, id):
#     u = User.objects.filter(pk=oid(id)).first()
#     if not u:
#         raise ApiError(404, 'User not found')

#     def patch(r):
#         d = parse_partial(AdminUserPatch, json_body(r))
#         if d.get('status') == 'suspended':
#             if u.pk == r.me.pk:
#                 raise ApiError(409, 'You cannot suspend your own account')
#             _guard_last_admin(u)
#         for k, v in d.items():
#             setattr(u, snake(k), v)
#         u.save()
#         if u.status != 'active':
#             revoke_all_sessions(u.pk)
#         audit(r.me, 'user.update', 'User', u.pk, {'fields': list(d)}, r)
#         return done(user_full_json(u))

#     def delete(r):  # soft delete: the record stays for audit; the account can no longer sign in
#         if u.pk == r.me.pk:
#             raise ApiError(409, 'You cannot delete your own account')
#         _guard_last_admin(u)
#         u.status = 'deleted'
#         u.save()
#         revoke_all_sessions(u.pk)
#         audit(r.me, 'user.delete', 'User', u.pk, None, r)
#         return done(user_full_json(u))
#     return by_method(request, GET=lambda r: done(user_full_json(u)), PATCH=patch, DELETE=delete)


# @admin_view
# def admin_user_revoke(request, id):
#     revoke_all_sessions(oid(id))
#     audit(request.me, 'user.revoke_sessions', 'User', id, None, request)
#     return done()


# @admin_view
# def admin_schools(request):
#     def get(r):
#         page, limit = paging(r)
#         qs = School.objects.all()
#         if r.GET.get('q'):
#             qs = qs.filter(Q(name__icontains=r.GET['q']) | Q(city__icontains=r.GET['q']))
#         if r.GET.get('status'):
#             qs = qs.filter(status=r.GET['status'])
#         total = qs.count()
#         return done([school_row_json(s) for s in qs.order_by('-created_at', 'id')[(page - 1) * limit: page * limit]], meta=meta(total, page, limit))

#     def post(r):
#         b = parse(AdminCreateSchool, json_body(r))
#         s = School(status=b.get('status', 'approved'), slug=b.get('slug') or unique_slug(b['name'], b.get('area') or '', b['city']))
#         apply_school(s, b)
#         s.save()
#         audit(r.me, 'admin.school.create', 'School', s.pk, {'name': s.name}, r)
#         return done(school_json(s), status=201)
#     return by_method(request, GET=get, POST=post)


# @admin_view
# def admin_school(request, id):
#     s = get_school(id)

#     def get(r):
#         owner = User.objects.filter(pk=s.owner_id).first() if s.owner_id else None
#         o = {'_id': owner.pk, 'id': owner.pk, 'firstName': owner.first_name, 'lastName': owner.last_name, 'email': owner.email, 'phone': owner.phone} if owner else None
#         return JsonResponse({'success': True, 'data': school_json(s), 'owner': o})

#     def put(r):
#         d = parse_partial(AdminPatchSchool, json_body(r))
#         before = s.status
#         apply_school(s, d)
#         s.save()
#         audit(r.me, 'admin.school.update', 'School', s.pk, {'fields': list(d), 'statusFrom': before}, r)
#         return done(school_json(s))

#     def delete(r):
#         for p in Photo.objects.filter(school=s):
#             remove_photo(p)
#         name = s.name
#         s.delete()
#         audit(r.me, 'admin.school.delete', 'School', id, {'name': name}, r)
#         return done()
#     return by_method(request, GET=get, PUT=put, PATCH=put, DELETE=delete)


# @admin_view
# def admin_school_status(request, id):
#     s = get_school(id)
#     s.status = parse(SchoolStatusBody, json_body(request))['status']
#     s.save()
#     audit(request.me, 'school.status', 'School', s.pk, {'status': s.status}, request)
#     return done(school_json(s))


# @admin_view
# def admin_school_placement(request, id):
#     s = get_school(id)
#     d = parse(PlacementBody, json_body(request))
#     if d.get('featured') is not None:
#         s.partner = d['featured']
#     if d.get('recommended') is not None:
#         s.pin_recommended = d['recommended']
#     s.save()
#     audit(request.me, 'admin.school.placement', 'School', s.pk, d, request)
#     return done({'partner': s.partner, 'pinRecommended': s.pin_recommended})


# @admin_view
# def admin_submissions(request):
#     return done([school_json(s) for s in School.objects.filter(status='pending').order_by('submitted_at')])


# @admin_view
# def admin_school_review(request, id):
#     s = School.objects.filter(pk=num(id), status='pending').first()
#     if not s:
#         raise ApiError(404, 'No pending submission for this school')
#     d = parse(ListingReviewBody, json_body(request))
#     sent = review_listing(s, d['decision'], request.me, d.get('note'), request)
#     return done(school_json(s), emailSent=sent)


# @admin_view
# def admin_school_photos(request, id):
#     s = get_school(id)

#     def get(r):
#         return done([photo_json(p) for p in Photo.objects.filter(school=s).order_by('-created_at')])

#     def post(r):
#         p = add_photo(s.pk, r.me.pk, parse(PhotoUpload, json_body(r)), True)  # admin uploads go live at once
#         audit(r.me, 'admin.photo.upload', 'Photo', p.pk, {'schoolId': s.pk}, r)
#         return done(photo_json(p), status=201)
#     return by_method(request, GET=get, POST=post)


# @admin_view
# def admin_photos(request):
#     status = request.GET.get('status') or 'pending'
#     items = list(Photo.objects.filter(status=status).select_related('school').order_by('created_at')[:100])
#     out = []
#     for p in items:
#         j = photo_json(p)
#         j['school'] = {'name': p.school.name, 'branchName': p.school.branch_name, 'city': p.school.city}
#         out.append(j)
#     return done(out)


# @admin_view
# def admin_photo(request, id):
#     p = Photo.objects.filter(pk=num(id)).first()
#     if not p:
#         raise ApiError(404, 'Photo not found')
#     pid = p.pk
#     remove_photo(p)
#     audit(request.me, 'admin.photo.delete', 'Photo', pid, None, request)
#     return done()


# @admin_view
# def admin_photo_review(request, id):
#     p = Photo.objects.filter(pk=num(id)).first()
#     if not p:
#         raise ApiError(404, 'Photo not found')
#     d = parse(PhotoReviewBody, json_body(request))
#     review_photo(p, d['decision'], request.me, d.get('note'), request)
#     return done(photo_json(p))


# @admin_view
# def admin_owners(request):
#     page, limit = paging(request)
#     qs = User.objects.filter(role='school_owner').exclude(status='deleted')
#     if request.GET.get('q'):
#         q = request.GET['q']
#         qs = qs.filter(Q(first_name__icontains=q) | Q(last_name__icontains=q) | Q(email__icontains=q))
#     total = qs.count()
#     users = list(qs.order_by('-created_at')[(page - 1) * limit: page * limit])
#     counts = {r['owner_id']: r for r in School.objects.filter(owner_id__in=[u.pk for u in users]).values('owner_id')
#               .annotate(n=Count('id'), live=Count('id', filter=Q(status='approved')))}
#     out = []
#     for u in users:
#         j = user_full_json(u)
#         j.update(schools=counts.get(u.pk, {}).get('n', 0), live=counts.get(u.pk, {}).get('live', 0))
#         out.append(j)
#     return done(out, meta=meta(total, page, limit))


# @admin_view
# def admin_owner(request, id):
#     u = User.objects.filter(pk=oid(id), role='school_owner').first()
#     if not u:
#         raise ApiError(404, 'Owner not found')
#     inst = Institution.objects.filter(owner=u).first()
#     return done({
#         'user': user_full_json(u),
#         'registrations': [registration_json(r) for r in SchoolRegistration.objects.filter(owner=u).order_by('-created_at')],
#         'institution': institution_json(inst) if inst else None,
#         'schools': [school_json(s) for s in School.objects.filter(owner=u).order_by('-is_main_campus', 'created_at')],
#         'photos': [photo_json(p) for p in Photo.objects.filter(owner=u).order_by('-created_at')[:60]],
#         'logs': [audit_json(a) for a in AuditLog.objects.filter(actor=u).order_by('-created_at')[:40]],
#     })


# @admin_view
# def admin_registrations(request):
#     page, limit = paging(request)
#     qs = SchoolRegistration.objects.all()
#     if request.GET.get('status') in ('pending', 'info_requested', 'approved', 'rejected', 'suspended'):
#         qs = qs.filter(status=request.GET['status'])
#     total = qs.count()
#     return done([registration_json(r) for r in qs.order_by('-created_at')[(page - 1) * limit: page * limit]], meta=meta(total, page, limit))


# def _reg(id) -> SchoolRegistration:
#     r = SchoolRegistration.objects.filter(pk=oid(id)).first()
#     if not r:
#         raise ApiError(404, 'Registration not found')
#     return r


# @admin_view
# def admin_registration_approve(request, id):
#     reg = _reg(id)
#     sent = decide_registration(reg, 'approved', request.me, None, request)
#     return done(registration_json(reg), emailSent=sent)


# def _decision_view(decision: str):
#     @admin_view
#     def view(request, id):
#         reg = _reg(id)
#         d = parse(OptionalReasonBody if decision == 'pending' else ReasonBody, json_body(request))
#         sent = decide_registration(reg, decision, request.me, d.get('reason'), request)
#         return done(registration_json(reg), emailSent=sent)
#     return view


# admin_registration_reject = _decision_view('rejected')
# admin_registration_suspend = _decision_view('suspended')
# admin_registration_request_info = _decision_view('info_requested')
# admin_registration_pending = _decision_view('pending')


# @admin_view
# def admin_audit_logs(request):
#     page, limit = paging(request)
#     return done([audit_json(a) for a in AuditLog.objects.order_by('-created_at')[(page - 1) * limit: page * limit]])


# @admin_view
# def admin_enquiries(request):
#     page, limit = paging(request)
#     qs = Enquiry.objects.select_related('school').order_by('-created_at')
#     total = qs.count()
#     rows = []
#     for e in qs[(page - 1) * limit: page * limit]:
#         j = enquiry_json(e)
#         j['schoolName'] = e.school.name
#         rows.append(j)
#     return done(rows, meta=meta(total, page, limit))














# """Owner panel, add-school wizard, enquiries, notifications, owner sign-up and the admin screens' API.
# Ported from the Express routers (owner/admin/notification/registration/ownerSignup routes) onto PostgreSQL + Django ORM."""
# import csv
# import random
# import re
# from datetime import timedelta
# from functools import wraps

# from django.core.cache import cache
# from django.db.models import Count, Q
# from django.db.models.functions import TruncDate
# from django.http import HttpResponse, JsonResponse
# from django.utils import timezone

# from . import conf
# from .auth import authenticate, clear_session_cookies, hash_password, require_roles, revoke_all_sessions
# from .captcha import consume_captcha, issue_captcha
# from .email_check import check_email_domain
# from .errors import ApiError
# from .helpers import snake
# from .mail import mail_configured, send_mail
# from .middleware import client_ip
# from .models import (AuditLog, Counter, Enquiry, Facility, Institution, Notification, Photo, School, SchoolRegistration, User)
# from .notify import (notify, notify_photo_submitted, notify_profile_submitted, notify_registration_received, notify_school_built,
#                      notify_verified, send_verify_code)
# from .panel_services import (audit, check_website, content_score, decide_registration, missing_for_submit, now_iso, review_listing,
#                              review_photo, todo_for, unique_slug, vget, vset)
# from .photo_service import add_photo, remove_photo
# from .rate import rate_limit
# from .schemas import (AdminCreateSchool, AdminPatchSchool, AdminUserPatch, BranchBody, CodeBody, EmailCode, EmailOnly, EnquiryBody, EnquiryPatch,
#                       FacilitiesBody, InstitutionBody, ListItemsBody, ListingReviewBody, OptionalReasonBody, OwnerCreateSchool, OwnerPatchSchool,
#                       OwnerSignupBody, OwnerUpdateSchool, PhotoReviewBody, PhotoUpload, PlacementBody, ReasonBody, SchoolStatusBody,
#                       WebsiteCheckBody, parse, parse_partial)
# from .serializers import (audit_json, enquiry_json, institution_json, notification_json, photo_json, registration_json, school_json,
#                           school_row_json, user_full_json)
# from .signup_codes import CODE_TTL_SECONDS, RESEND_AFTER_SECONDS, consume_proof, issue_signup_code, read_proof, verify_signup_code
# from .validators import json_body


# # ------------------------------------------------------------------ helpers
# def done(data=None, status=200, **extra) -> JsonResponse:
#     out = {'success': True}
#     if data is not None:
#         out['data'] = data
#     out.update(extra)
#     return JsonResponse(out, status=status, json_dumps_params={'ensure_ascii': False})


# def meta(total, page, limit):
#     return {'total': total, 'page': page, 'limit': limit, 'pages': max(1, -(-total // limit))}


# def paging(request, default=20, maximum=100):
#     def n(k, d):
#         try:
#             return int(request.GET.get(k) or d)
#         except ValueError:
#             return d
#     return max(1, n('page', 1)), min(maximum, max(1, n('limit', default)))


# def by_method(request, **handlers):
#     h = handlers.get(request.method.upper())
#     if not h:
#         raise ApiError(404, f'Route not found: {request.method} {request.get_full_path()}')
#     return h(request)


# def role_view(*roles):
#     """Decorator: signed-in user with one of the roles (none = any signed-in user). The user is `request.me`."""
#     def deco(fn):
#         @wraps(fn)
#         def wrapped(request, *a, **kw):
#             request.me = require_roles(request, *roles) if roles else authenticate(request)
#             return fn(request, *a, **kw)
#         return wrapped
#     return deco


# owner_view, admin_view, user_view = role_view('school_owner'), role_view('admin'), role_view()
# OID = re.compile(r'^[0-9a-f]{24}$')


# def oid(v) -> str:
#     if not OID.fullmatch(str(v)):
#         raise ApiError(400, 'Invalid id')
#     return str(v)


# def num(v) -> int:
#     if not re.fullmatch(r'\d+', str(v)):
#         raise ApiError(400, 'id must be a number')
#     return int(v)


# def apply_school(s: School, data: dict, skip=()) -> None:
#     for k, v in data.items():
#         if k in skip:
#             continue
#         if k == 'udiseCode':
#             vset(s, udiseCode=v)
#         elif k == 'verificationLevel':
#             vset(s, level=v)
#         elif k == 'ownerId':
#             if v:
#                 s.owner_id = oid(v)
#         else:
#             setattr(s, snake(k), v)


# def get_school(id) -> School:
#     s = School.objects.filter(pk=num(id)).first()
#     if not s:
#         raise ApiError(404, 'School not found')
#     return s


# # ================================================================== notifications
# @user_view
# def notifications(request):
#     qs = Notification.objects.filter(user=request.me).order_by('-created_at')
#     return JsonResponse({'success': True, 'data': [notification_json(n) for n in qs[:30]],
#                          'unread': Notification.objects.filter(user=request.me, read_at__isnull=True).count()})


# @user_view
# def notifications_read_all(request):
#     Notification.objects.filter(user=request.me, read_at__isnull=True).update(read_at=timezone.now())
#     return done()


# @user_view
# def notification_read(request, id):
#     if OID.fullmatch(id):
#         Notification.objects.filter(pk=id, user=request.me).update(read_at=timezone.now())
#     return done()


# @user_view
# def logout_all(request):
#     revoke_all_sessions(request.me.pk)
#     resp = done()
#     clear_session_cookies(resp)
#     return resp


# # ================================================================== owner sign-up (public)
# LIMIT_MSG = 'Too many attempts. Please wait a few minutes and try again.'


# def _email_usable(email: str) -> None:
#     if User.objects.filter(email=email).exists():
#         raise ApiError(409, 'An account with this email already exists. Please sign in instead.')
#     good, reason = check_email_domain(email)
#     if not good:
#         raise ApiError(422, reason)


# @rate_limit(10, 40, LIMIT_MSG, scope='captcha')
# def captcha(request):
#     resp = done(issue_captcha())
#     resp['Cache-Control'] = 'no-store'
#     return resp


# @rate_limit(10, 40, LIMIT_MSG, scope='check-email')
# def check_email(request):
#     _email_usable(parse(EmailOnly, json_body(request))['email'])
#     return JsonResponse({'success': True, 'message': 'This email can be used'})


# @rate_limit(15, 10, LIMIT_MSG, scope='email-send')
# def email_send(request):
#     email = parse(EmailOnly, json_body(request))['email']
#     if conf.IS_PROD and not mail_configured():
#         raise ApiError(503, 'Email delivery is not set up on the server yet.')
#     _email_usable(email)
#     code = issue_signup_code('email', email, client_ip(request))
#     try:
#         send_mail(email, 'Your GurukulGateway verification code',
#                   f'Your verification code is {code}.\n\nIt is valid for 10 minutes. If you did not ask for it, you can ignore this email. Never share this code with anyone.')
#     except Exception as e:  # noqa: BLE001
#         print('Signup email failed:', e)
#         raise ApiError(502, 'We could not send the email right now. Please try again in a moment.')
#     return JsonResponse({'success': True, 'message': f'We sent a 6-digit code to {email}',
#                          'data': {'expiresInSeconds': CODE_TTL_SECONDS, 'resendAfterSeconds': RESEND_AFTER_SECONDS,
#                                   'delivery': 'sent' if mail_configured() else 'console'}})


# @rate_limit(15, 20, LIMIT_MSG, scope='email-verify')
# def email_verify(request):
#     d = parse(EmailCode, json_body(request))
#     return JsonResponse({'success': True, 'message': 'Email verified', 'data': {'proof': verify_signup_code('email', d['email'], d['code'])}})


# def _fail(message, field):
#     return ApiError(400, message, {field: [message]})


# @rate_limit(60, 10, 'Too many registrations from this network. Please try again later.', scope='owner-register')
# def school_registration_create(request):
#     """Dormant owner account + PENDING registration. No session is started: the owner can sign in only after an admin approves."""
#     b = parse(OwnerSignupBody, json_body(request))
#     if not consume_captcha(b['captchaId'], b['captchaText']):
#         raise _fail('The captcha is wrong or expired. Please try the new image.', 'captchaText')
#     email_id = read_proof(b['emailProof'], 'email', b['ownerEmail'])
#     if not email_id:
#         raise _fail('Please verify this email address with the code we send you.', 'ownerEmail')
#     if User.objects.filter(email=b['ownerEmail']).exists():
#         raise ApiError(409, 'An account with this email already exists. Please sign in instead.', {'ownerEmail': ['An account with this email already exists']})
#     if User.objects.filter(phone=b['ownerPhone'], role='school_owner').exists():
#         raise ApiError(409, 'This mobile number is already registered with a school owner account.', {'ownerPhone': ['Already registered']})
#     if not consume_proof(email_id, 'email', b['ownerEmail']):
#         raise ApiError(400, 'Your verification expired or was already used. Please verify your email again.')
#     owner = User.objects.create(first_name=b['firstName'], last_name=b['lastName'], email=b['ownerEmail'], phone=b['ownerPhone'],
#                                 role='school_owner', email_verified=True, password_hash=hash_password(b['password']))
#     try:
#         reg = SchoolRegistration.objects.create(
#             school_name=b['schoolName'], school_type=b['schoolType'], school_email=b['ownerEmail'], school_phone=b['ownerPhone'],
#             owner_name=f"{b['firstName']} {b['lastName']}", owner_email=b['ownerEmail'], owner_phone=b['ownerPhone'], email_verified=True,
#             consent_at=timezone.now(), signup_ip=client_ip(request), owner=owner, state=b['state'], city=b['city'], locality='',
#             address=b.get('address') or f"{b['city']}, {b['state']}")
#     except Exception:
#         owner.delete()  # never leave an owner without a registration
#         raise
#     notify_registration_received(reg, b['ownerEmail'])
#     return JsonResponse({'success': True, 'message': 'Your registration request is pending. We will email you once the admin approves it.',
#                          'data': {'id': reg.pk, 'status': reg.status}}, status=201)


# @owner_view
# def my_registrations(request):
#     return done([registration_json(r) for r in SchoolRegistration.objects.filter(owner=request.me).order_by('-created_at')])


# # ================================================================== public: facility catalog + enquiries
# def facility_catalog(request):
#     """Every facility name already used on the site, grouped. The wizard shows these as checkboxes."""
#     rows = Facility.objects.values('group', 'name').annotate(n=Count('id')).order_by('group', '-n', 'name')
#     out: dict[str, list[str]] = {}
#     for r in rows:
#         out.setdefault(r['group'], []).append(r['name'])
#     return done(out)


# @rate_limit(60, 10, 'Too many enquiries from this network. Please try again later.', scope='enquiry')
# def school_enquiry_create(request, key):
#     s = School.objects.filter(pk=int(key)).first() if key.isdigit() else School.objects.filter(slug=key).first()
#     if not s or s.status != 'approved':
#         raise ApiError(404, 'School not found')
#     d = parse(EnquiryBody, json_body(request))
#     e = Enquiry.objects.create(school=s, parent_name=d['parentName'], email=d.get('email'), phone=d['phone'],
#                                class_applying=d.get('classApplying'), message=d.get('message') or '')
#     if s.owner_id:
#         notify(s.owner_id, 'enquiry.new', 'New enquiry', f'{e.parent_name} asked about {s.name}', '/owner/dashboard')
#     return done(enquiry_json(e), status=201)


# # ================================================================== OWNER PANEL
# EDITABLE_STATES = ['draft', 'rejected', 'info_requested']
# IDENTITY = ['name', 'city', 'state', 'type', 'branchName', 'isMainCampus', 'udiseCode']  # locked once a school is live


# def owned(request, id) -> School:
#     """An owner only ever reaches their own schools. Another owner's id answers 404, never 403."""
#     s = School.objects.filter(pk=int(id), owner=request.me).first() if str(id).isdigit() else None
#     if not s:
#         raise ApiError(404, 'School not found')
#     return s


# def slug_of(name, branch, area, city, id_) -> str:
#     from .helpers import slug_for
#     return f"{slug_for(f'{name} {branch or ''}'.strip(), area or '', city)}-{id_}"


# def my_institution(request) -> Institution:
#     inst = Institution.objects.filter(owner=request.me).first()
#     if not inst:
#         reg = SchoolRegistration.objects.filter(owner=request.me).order_by('-created_at').first()
#         inst = Institution.objects.create(owner=request.me, name=reg.school_name if reg else f'{request.me.first_name} {request.me.last_name}'.strip())
#     return inst


# @owner_view
# def owner_dashboard(request):
#     """Counts + to-do list for the owner's home screen."""
#     mine = School.objects.filter(owner=request.me)
#     by_status = {r['status']: r['n'] for r in mine.values('status').annotate(n=Count('id'))}
#     pending_photos = Photo.objects.filter(owner=request.me, status='pending').count()
#     todo: list[str] = []
#     for s in mine.order_by('id')[:20]:
#         todo += todo_for(s, pending_photos)
#     return done({
#         'schoolsByStatus': by_status, 'schools': sum(by_status.values()), 'pendingPhotos': pending_photos,
#         'openEnquiries': Enquiry.objects.filter(school__owner=request.me, status='new').count(),
#         'unreadNotifications': Notification.objects.filter(user=request.me, read_at__isnull=True).count(),
#         'todo': todo,
#         'registrations': [registration_json(r) for r in SchoolRegistration.objects.filter(owner=request.me).order_by('-created_at')],
#     })


# @owner_view
# def owner_school(request):
#     """Legacy single-school endpoint kept for the existing dashboard page."""
#     def get(r):
#         regs = SchoolRegistration.objects.filter(owner=r.me).order_by('-created_at')
#         s = School.objects.filter(owner=r.me).order_by('id').first()
#         return done({'registrations': [registration_json(x) for x in regs], 'school': school_json(s) if s else None})

#     def patch(r):
#         data = parse_partial(OwnerPatchSchool, json_body(r))
#         s = School.objects.filter(owner=r.me).order_by('id').first()
#         if not s:
#             raise ApiError(404, 'Your school is not approved yet. You can edit its profile once it is approved.')
#         if 'feeMin' in data and 'feeMax' in data and data['feeMax'] < data['feeMin']:
#             raise ApiError(400, 'Validation failed', {'feeMax': ['Maximum fee cannot be lower than the minimum fee']})
#         apply_school(s, data)
#         s.save()
#         audit(r.me, 'owner.school.update', 'School', s.pk, {'fields': list(data)}, r)
#         return done(school_json(s))
#     return by_method(request, GET=get, PATCH=patch)


# @owner_view
# def owner_institution(request):
#     inst = my_institution(request)

#     def put(r):
#         d = parse(InstitutionBody, json_body(r))
#         for k, a in [('name', 'name'), ('trustName', 'trust_name'), ('website', 'website'), ('description', 'description'), ('foundedYear', 'founded_year')]:
#             if k in d:
#                 setattr(inst, a, d[k])
#         inst.save()
#         audit(r.me, 'owner.institution.update', 'Institution', inst.pk, None, r)
#         return done(institution_json(inst))
#     return by_method(request, GET=lambda r: done(institution_json(inst)), PUT=put)


# @owner_view
# def owner_schools(request):
#     def get(r):
#         out = []
#         for s in School.objects.filter(owner=r.me).order_by('-is_main_campus', 'created_at'):
#             j = school_json(s)
#             j['contentScore'] = content_score(s)
#             out.append(j)
#         return done(out)

#     def post(r):
#         inst = my_institution(r)
#         d = parse(OwnerCreateSchool, json_body(r))
#         udise = d.pop('udiseCode', None)
#         first = not School.objects.filter(owner=r.me).exists()
#         s = School(institution=inst, owner=r.me, status='draft', verified=False, is_main_campus=d.pop('isMainCampus', first))
#         apply_school(s, d)
#         if udise:
#             vset(s, udiseCode=udise)
#         s.slug = f'tmp-{random.randrange(10 ** 12)}'
#         s.save()  # assigns the numeric id
#         s.slug = slug_of(s.name, s.branch_name, s.area, s.city, s.pk)
#         s.save()
#         audit(r.me, 'owner.school.create', 'School', s.pk, {'name': s.name}, r)
#         notify_school_built(s)
#         return done(school_json(s), status=201)
#     return by_method(request, GET=get, POST=post)


# @owner_view
# def owner_branch(request, id):
#     """Add a branch = the wizard with step 1 'branch of ...': copies institution, name, board, logo, fees and a same-domain website."""
#     src = owned(request, id)
#     d = parse(BranchBody, json_body(request))
#     keys = ['name', 'type', 'classes', 'boards', 'gender', 'medium', 'description', 'hostel', 'facilities', 'highlights', 'languages', 'website', 'fee_min', 'fee_max', 'logo']
#     b = School(institution_id=src.institution_id, owner=request.me, status='draft', verified=False, is_main_campus=False, **{k: getattr(src, k) for k in keys})
#     apply_school(b, d)
#     if vget(src, 'websiteVerifiedAt'):
#         vset(b, websiteVerifiedAt=vget(src, 'websiteVerifiedAt'))
#     b.slug = f'tmp-{random.randrange(10 ** 12)}'
#     b.save()
#     b.slug = slug_of(src.name, d['branchName'], d.get('area'), d['city'], b.pk)
#     b.save()
#     audit(request.me, 'owner.school.branch', 'School', b.pk, {'from': src.pk}, request)
#     notify_school_built(b)
#     return done(school_json(b), status=201)


# @owner_view
# def owner_school_detail(request, id):
#     def get(r):
#         s = owned(r, id)
#         j = school_json(s)
#         j['contentScore'] = content_score(s)
#         return done(j)

#     def patch(r):
#         s = owned(r, id)
#         data = parse_partial(OwnerUpdateSchool, json_body(r))  # autosave: any subset of fields
#         live = s.status not in EDITABLE_STATES
#         if live and any(k in data for k in IDENTITY):
#             raise ApiError(403, 'Name, type, city, state and UDISE code are locked on a live school. Ask the admin to change them.')
#         if isinstance(data.get('email'), str) and data['email'] != s.email:
#             vset(s, emailVerifiedAt=None)
#         if isinstance(data.get('website'), str) and data['website'] != s.website:
#             vset(s, websiteVerifiedAt=None)
#         apply_school(s, data)
#         s.save()
#         audit(r.me, 'owner.school.update', 'School', s.pk, {'fields': list(data)}, r)
#         return done(school_json(s))

#     def delete(r):
#         s = owned(r, id)
#         if s.status == 'approved':  # live schools are hidden, never hard-deleted
#             s.status = 'archived'
#             s.save()
#         else:
#             s.delete()
#         audit(r.me, 'owner.school.delete', 'School', id, None, r)
#         return done()
#     return by_method(request, GET=get, PATCH=patch, PUT=patch, DELETE=delete)


# @owner_view
# def owner_check_website(request):
#     """Wizard step 5 [Check website]. If it is for a saved school (`schoolId`), a reachable site is recorded on it."""
#     raw = json_body(request)
#     d = parse(WebsiteCheckBody, raw)
#     res = check_website(d['url'])
#     sid = raw.get('schoolId')
#     if res['ok'] and sid is not None and str(sid).isdigit():
#         s = owned(request, sid)
#         s.website = res['url']
#         vset(s, websiteCheckedAt=now_iso())
#         s.save()
#     return done(res)


# @owner_view
# def owner_missing(request, id):
#     """Wizard step 8: the exact list of what is still missing before [Submit for review]."""
#     s = owned(request, id)
#     m = missing_for_submit(s)
#     return done({'ready': not m, 'missing': m, 'contentScore': content_score(s)})


# @owner_view
# def owner_verify_request(request, id):
#     s = owned(request, id)
#     if not s.email:
#         raise ApiError(422, 'Save the school email first')
#     code = str(random.SystemRandom().randrange(100000, 1000000))
#     cache.set(f'verify:{s.pk}', code, 600)
#     send_verify_code(s, 'email', code)
#     extra = {} if conf.IS_PROD else {'demoCode': code}  # DEMO: outside production the code is returned (and 123456 always works)
#     return done(message='Code sent to your registered email.', **extra)


# @owner_view
# def owner_verify_confirm(request, id):
#     s = owned(request, id)
#     code = parse(CodeBody, json_body(request))['code']
#     saved = cache.get(f'verify:{s.pk}')
#     if not ((saved and saved == code) or (not conf.IS_PROD and code == '123456')):
#         raise ApiError(400, 'That code is wrong or expired. Request a new one.')
#     cache.delete(f'verify:{s.pk}')
#     vset(s, emailVerifiedAt=now_iso(), level='contact')
#     s.save()
#     audit(request.me, 'owner.school.verify', 'School', s.pk, {'channel': 'email'}, request)
#     notify_verified(s, 'Email')
#     return done(school_json(s))


# @owner_view
# def owner_submit(request, id):
#     s = owned(request, id)
#     if s.status not in EDITABLE_STATES:
#         raise ApiError(409, 'This school is already submitted or live')
#     m = missing_for_submit(s)  # website is re-checked right now; at least one photo (even pending) must exist
#     if m:
#         raise ApiError(422, 'Complete these before submitting: ' + ', '.join(x['message'] for x in m), {'missing': m})
#     s.status, s.submitted_at, s.review_note = 'pending', timezone.now(), ''
#     vset(s, websiteVerifiedAt=now_iso())
#     s.save()
#     audit(request.me, 'owner.school.submit', 'School', s.pk, None, request)
#     notify_profile_submitted(s)
#     return done(school_json(s))


# @owner_view
# def owner_facilities(request, id):
#     """Facilities tab / wizard step 4: pick from the catalog (or add your own). PUT replaces the school's list."""
#     s = owned(request, id)

#     def get(r):
#         return done([{'id': f.id, 'group': f.group, 'name': f.name, 'description': f.description, 'available': f.available}
#                      for f in Facility.objects.filter(school=s).order_by('group', 'sort_order', 'name')])

#     def put(r):
#         items = parse(FacilitiesBody, json_body(r))['items']
#         keep = {(i['group'], i['name']) for i in items}
#         for f in Facility.objects.filter(school=s):
#             if (f.group, f.name) not in keep:
#                 f.delete()
#         have = {(f.group, f.name) for f in Facility.objects.filter(school=s)}
#         for n, i in enumerate(items):
#             if (i['group'], i['name']) not in have:
#                 Facility.objects.create(school=s, group=i['group'], name=i['name'], description=i.get('description') or '', sort_order=n)
#         s.facilities = [i['name'] for i in items]
#         s.save()
#         audit(r.me, 'owner.facilities.update', 'School', s.pk, {'count': len(items)}, r)
#         return get(r)
#     return by_method(request, GET=get, PUT=put)


# @owner_view
# def owner_sections(request, id):
#     """Highlights, awards, languages, YouTube videos, alumni and board results (one save per tab)."""
#     s = owned(request, id)
#     d = parse_partial(ListItemsBody, json_body(request))
#     for k, v in d.items():
#         if k == 'videos':
#             v = [{'title': x['title'], 'youtubeId': x.get('youtubeId')} for x in v]
#         setattr(s, snake(k), v)
#     s.save()
#     audit(request.me, 'owner.school.sections', 'School', s.pk, {'fields': list(d)}, request)
#     return done(school_json(s))


# @owner_view
# def owner_history(request, id):
#     """Who changed what and when."""
#     s = owned(request, id)
#     qs = AuditLog.objects.filter(target_type='School', target_id=str(s.pk)).select_related('actor').order_by('-created_at')[:80]
#     out = []
#     for a in qs:
#         j = audit_json(a)
#         j['actorName'] = f'{a.actor.first_name} {a.actor.last_name}'.strip() if a.actor else None
#         out.append(j)
#     return done(out)


# @owner_view
# def owner_school_photos(request, id):
#     s = owned(request, id)

#     def get(r):
#         return done([photo_json(p) for p in Photo.objects.filter(school=s).order_by('-created_at')])

#     def post(r):
#         d = parse(PhotoUpload, json_body(r))
#         p = add_photo(s.pk, r.me.pk, d, False)
#         audit(r.me, 'owner.photo.upload', 'Photo', p.pk, {'schoolId': s.pk, 'role': p.role}, r)
#         notify_photo_submitted(s, p.role)
#         return done(photo_json(p), status=201)
#     return by_method(request, GET=get, POST=post)


# @owner_view
# def owner_photo(request, photo_id):
#     p = Photo.objects.filter(pk=int(photo_id), owner=request.me).first() if str(photo_id).isdigit() else None
#     if not p:
#         raise ApiError(404, 'Photo not found')

#     def patch(r):  # caption / order only (CRUD matrix)
#         raw = json_body(r)
#         if isinstance(raw.get('caption'), str):
#             p.caption = raw['caption'].strip()[:200]
#         if isinstance(raw.get('sortOrder'), int):
#             p.sort_order = raw['sortOrder']
#         p.save()
#         return done(photo_json(p))

#     def delete(r):
#         pid = p.pk
#         remove_photo(p)
#         audit(r.me, 'owner.photo.delete', 'Photo', pid, None, r)
#         return done()
#     return by_method(request, PATCH=patch, DELETE=delete)


# @owner_view
# def owner_enquiries(request):
#     """Inbox for all of the owner's schools. ?status=new|contacted|closed  ?schoolId=  ?format=csv"""
#     qs = Enquiry.objects.filter(school__owner=request.me).select_related('school').order_by('-created_at')
#     if request.GET.get('status') in Enquiry.ENQUIRY_STATUSES:
#         qs = qs.filter(status=request.GET['status'])
#     if str(request.GET.get('schoolId') or '').isdigit():
#         qs = qs.filter(school_id=int(request.GET['schoolId']))
#     if request.GET.get('format') == 'csv':
#         resp = HttpResponse(content_type='text/csv')
#         resp['Content-Disposition'] = 'attachment; filename="enquiries.csv"'
#         w = csv.writer(resp)
#         w.writerow(['Date', 'School', 'Parent', 'Phone', 'Email', 'Class', 'Message', 'Status'])
#         for e in qs:
#             w.writerow([e.created_at.strftime('%Y-%m-%d %H:%M'), e.school.name, e.parent_name, e.phone, e.email or '', e.class_applying or '', e.message, e.status])
#         return resp
#     page, limit = paging(request)
#     total = qs.count()
#     rows = []
#     for e in qs[(page - 1) * limit: page * limit]:
#         j = enquiry_json(e)
#         j['schoolName'] = e.school.name
#         rows.append(j)
#     return done(rows, meta=meta(total, page, limit))


# @owner_view
# def owner_enquiry(request, id):
#     e = Enquiry.objects.filter(pk=oid(id), school__owner=request.me).first()
#     if not e:
#         raise ApiError(404, 'Enquiry not found')
#     e.status = parse(EnquiryPatch, json_body(request))['status']
#     e.save()
#     return done(enquiry_json(e))


# # ================================================================== ADMIN API
# def last7days(model):
#     days = [(timezone.now() - timedelta(days=6 - i)).date() for i in range(7)]
#     rows = model.objects.filter(created_at__date__gte=days[0]).annotate(d=TruncDate('created_at')).values('d').annotate(n=Count('pk'))
#     by = {r['d']: r['n'] for r in rows}
#     return [d.isoformat() for d in days], [by.get(d, 0) for d in days]


# @admin_view
# def admin_stats(request):
#     days, users_trend = last7days(User)
#     _, regs_trend = last7days(SchoolRegistration)
#     R = SchoolRegistration.objects
#     return done({
#         'users': User.objects.exclude(status='deleted').count(), 'schools': School.objects.count(),
#         'pendingRegistrations': R.filter(status='pending').count(), 'approvedSchools': School.objects.filter(status='approved').count(),
#         'rejectedRegistrations': R.filter(status='rejected').count(), 'suspendedRegistrations': R.filter(status='suspended').count(),
#         'approvedRegistrations': R.filter(status='approved').count(),
#         'pendingSubmissions': School.objects.filter(status='pending').count(), 'pendingPhotos': Photo.objects.filter(status='pending').count(),
#         'newEnquiries': Enquiry.objects.filter(status='new').count(),
#         'recentUsers': [user_full_json(u) for u in User.objects.exclude(status='deleted').order_by('-created_at')[:5]],
#         'recentRegistrations': [registration_json(r) for r in R.order_by('-created_at')[:5]],
#         'trend': {'days': days, 'users': users_trend, 'registrations': regs_trend},
#     })


# @admin_view
# def admin_users(request):
#     page, limit = paging(request)
#     qs = User.objects.all()
#     q = request.GET.get('q')
#     if q:
#         qs = qs.filter(Q(first_name__icontains=q) | Q(last_name__icontains=q) | Q(email__icontains=q))
#     if request.GET.get('role') in ('parent', 'school_owner', 'admin'):
#         qs = qs.filter(role=request.GET['role'])
#     if request.GET.get('status'):
#         qs = qs.filter(status=request.GET['status'])
#     total = qs.count()
#     items = qs.order_by('-created_at')[(page - 1) * limit: page * limit]
#     return done([user_full_json(u) for u in items], meta=meta(total, page, limit))


# def _guard_last_admin(target: User) -> None:
#     if target.role == 'admin' and target.status == 'active' and User.objects.filter(role='admin', status='active').count() <= 1:
#         raise ApiError(409, 'You cannot remove or suspend the last active administrator')


# @admin_view
# def admin_user(request, id):
#     u = User.objects.filter(pk=oid(id)).first()
#     if not u:
#         raise ApiError(404, 'User not found')

#     def patch(r):
#         d = parse_partial(AdminUserPatch, json_body(r))
#         if d.get('status') == 'suspended':
#             if u.pk == r.me.pk:
#                 raise ApiError(409, 'You cannot suspend your own account')
#             _guard_last_admin(u)
#         for k, v in d.items():
#             setattr(u, snake(k), v)
#         u.save()
#         if u.status != 'active':
#             revoke_all_sessions(u.pk)
#         audit(r.me, 'user.update', 'User', u.pk, {'fields': list(d)}, r)
#         return done(user_full_json(u))

#     def delete(r):  # soft delete: the record stays for audit; the account can no longer sign in
#         if u.pk == r.me.pk:
#             raise ApiError(409, 'You cannot delete your own account')
#         _guard_last_admin(u)
#         u.status = 'deleted'
#         u.save()
#         revoke_all_sessions(u.pk)
#         audit(r.me, 'user.delete', 'User', u.pk, None, r)
#         return done(user_full_json(u))
#     return by_method(request, GET=lambda r: done(user_full_json(u)), PATCH=patch, DELETE=delete)


# @admin_view
# def admin_user_revoke(request, id):
#     revoke_all_sessions(oid(id))
#     audit(request.me, 'user.revoke_sessions', 'User', id, None, request)
#     return done()


# @admin_view
# def admin_schools(request):
#     def get(r):
#         page, limit = paging(r)
#         qs = School.objects.all()
#         if r.GET.get('q'):
#             qs = qs.filter(Q(name__icontains=r.GET['q']) | Q(city__icontains=r.GET['q']))
#         if r.GET.get('status'):
#             qs = qs.filter(status=r.GET['status'])
#         total = qs.count()
#         return done([school_row_json(s) for s in qs.order_by('-created_at', 'id')[(page - 1) * limit: page * limit]], meta=meta(total, page, limit))

#     def post(r):
#         b = parse(AdminCreateSchool, json_body(r))
#         s = School(status=b.get('status', 'approved'), slug=b.get('slug') or unique_slug(b['name'], b.get('area') or '', b['city']))
#         apply_school(s, b)
#         s.save()
#         audit(r.me, 'admin.school.create', 'School', s.pk, {'name': s.name}, r)
#         return done(school_json(s), status=201)
#     return by_method(request, GET=get, POST=post)


# @admin_view
# def admin_school(request, id):
#     s = get_school(id)

#     def get(r):
#         owner = User.objects.filter(pk=s.owner_id).first() if s.owner_id else None
#         o = {'_id': owner.pk, 'id': owner.pk, 'firstName': owner.first_name, 'lastName': owner.last_name, 'email': owner.email, 'phone': owner.phone} if owner else None
#         return JsonResponse({'success': True, 'data': school_json(s), 'owner': o})

#     def put(r):
#         d = parse_partial(AdminPatchSchool, json_body(r))
#         before = s.status
#         apply_school(s, d)
#         s.save()
#         audit(r.me, 'admin.school.update', 'School', s.pk, {'fields': list(d), 'statusFrom': before}, r)
#         return done(school_json(s))

#     def delete(r):
#         for p in Photo.objects.filter(school=s):
#             remove_photo(p)
#         name = s.name
#         s.delete()
#         audit(r.me, 'admin.school.delete', 'School', id, {'name': name}, r)
#         return done()
#     return by_method(request, GET=get, PUT=put, PATCH=put, DELETE=delete)


# @admin_view
# def admin_school_status(request, id):
#     s = get_school(id)
#     s.status = parse(SchoolStatusBody, json_body(request))['status']
#     s.save()
#     audit(request.me, 'school.status', 'School', s.pk, {'status': s.status}, request)
#     return done(school_json(s))


# @admin_view
# def admin_school_placement(request, id):
#     s = get_school(id)
#     d = parse(PlacementBody, json_body(request))
#     if d.get('featured') is not None:
#         s.partner = d['featured']
#     if d.get('recommended') is not None:
#         s.pin_recommended = d['recommended']
#     s.save()
#     audit(request.me, 'admin.school.placement', 'School', s.pk, d, request)
#     return done({'partner': s.partner, 'pinRecommended': s.pin_recommended})


# @admin_view
# def admin_submissions(request):
#     return done([school_json(s) for s in School.objects.filter(status='pending').order_by('submitted_at')])


# @admin_view
# def admin_school_review(request, id):
#     s = School.objects.filter(pk=num(id), status='pending').first()
#     if not s:
#         raise ApiError(404, 'No pending submission for this school')
#     d = parse(ListingReviewBody, json_body(request))
#     sent = review_listing(s, d['decision'], request.me, d.get('note'), request)
#     return done(school_json(s), emailSent=sent)


# @admin_view
# def admin_school_photos(request, id):
#     s = get_school(id)

#     def get(r):
#         return done([photo_json(p) for p in Photo.objects.filter(school=s).order_by('-created_at')])

#     def post(r):
#         p = add_photo(s.pk, r.me.pk, parse(PhotoUpload, json_body(r)), True)  # admin uploads go live at once
#         audit(r.me, 'admin.photo.upload', 'Photo', p.pk, {'schoolId': s.pk}, r)
#         return done(photo_json(p), status=201)
#     return by_method(request, GET=get, POST=post)


# @admin_view
# def admin_photos(request):
#     status = request.GET.get('status') or 'pending'
#     items = list(Photo.objects.filter(status=status).select_related('school').order_by('created_at')[:100])
#     out = []
#     for p in items:
#         j = photo_json(p)
#         j['school'] = {'name': p.school.name, 'branchName': p.school.branch_name, 'city': p.school.city}
#         out.append(j)
#     return done(out)


# @admin_view
# def admin_photo(request, id):
#     p = Photo.objects.filter(pk=num(id)).first()
#     if not p:
#         raise ApiError(404, 'Photo not found')
#     pid = p.pk
#     remove_photo(p)
#     audit(request.me, 'admin.photo.delete', 'Photo', pid, None, request)
#     return done()


# @admin_view
# def admin_photo_review(request, id):
#     p = Photo.objects.filter(pk=num(id)).first()
#     if not p:
#         raise ApiError(404, 'Photo not found')
#     d = parse(PhotoReviewBody, json_body(request))
#     review_photo(p, d['decision'], request.me, d.get('note'), request)
#     return done(photo_json(p))


# @admin_view
# def admin_owners(request):
#     page, limit = paging(request)
#     qs = User.objects.filter(role='school_owner').exclude(status='deleted')
#     if request.GET.get('q'):
#         q = request.GET['q']
#         qs = qs.filter(Q(first_name__icontains=q) | Q(last_name__icontains=q) | Q(email__icontains=q))
#     total = qs.count()
#     users = list(qs.order_by('-created_at')[(page - 1) * limit: page * limit])
#     counts = {r['owner_id']: r for r in School.objects.filter(owner_id__in=[u.pk for u in users]).values('owner_id')
#               .annotate(n=Count('id'), live=Count('id', filter=Q(status='approved')))}
#     out = []
#     for u in users:
#         j = user_full_json(u)
#         j.update(schools=counts.get(u.pk, {}).get('n', 0), live=counts.get(u.pk, {}).get('live', 0))
#         out.append(j)
#     return done(out, meta=meta(total, page, limit))


# @admin_view
# def admin_owner(request, id):
#     u = User.objects.filter(pk=oid(id), role='school_owner').first()
#     if not u:
#         raise ApiError(404, 'Owner not found')
#     inst = Institution.objects.filter(owner=u).first()
#     return done({
#         'user': user_full_json(u),
#         'registrations': [registration_json(r) for r in SchoolRegistration.objects.filter(owner=u).order_by('-created_at')],
#         'institution': institution_json(inst) if inst else None,
#         'schools': [school_json(s) for s in School.objects.filter(owner=u).order_by('-is_main_campus', 'created_at')],
#         'photos': [photo_json(p) for p in Photo.objects.filter(owner=u).order_by('-created_at')[:60]],
#         'logs': [audit_json(a) for a in AuditLog.objects.filter(actor=u).order_by('-created_at')[:40]],
#     })


# @admin_view
# def admin_registrations(request):
#     page, limit = paging(request)
#     qs = SchoolRegistration.objects.all()
#     if request.GET.get('status') in ('pending', 'info_requested', 'approved', 'rejected', 'suspended'):
#         qs = qs.filter(status=request.GET['status'])
#     total = qs.count()
#     return done([registration_json(r) for r in qs.order_by('-created_at')[(page - 1) * limit: page * limit]], meta=meta(total, page, limit))


# def _reg(id) -> SchoolRegistration:
#     r = SchoolRegistration.objects.filter(pk=oid(id)).first()
#     if not r:
#         raise ApiError(404, 'Registration not found')
#     return r


# @admin_view
# def admin_registration_approve(request, id):
#     reg = _reg(id)
#     sent = decide_registration(reg, 'approved', request.me, None, request)
#     return done(registration_json(reg), emailSent=sent)


# def _decision_view(decision: str):
#     @admin_view
#     def view(request, id):
#         reg = _reg(id)
#         d = parse(OptionalReasonBody if decision == 'pending' else ReasonBody, json_body(request))
#         sent = decide_registration(reg, decision, request.me, d.get('reason'), request)
#         return done(registration_json(reg), emailSent=sent)
#     return view


# admin_registration_reject = _decision_view('rejected')
# admin_registration_suspend = _decision_view('suspended')
# admin_registration_request_info = _decision_view('info_requested')
# admin_registration_pending = _decision_view('pending')


# @admin_view
# def admin_audit_logs(request):
#     page, limit = paging(request)
#     return done([audit_json(a) for a in AuditLog.objects.order_by('-created_at')[(page - 1) * limit: page * limit]])


# @admin_view
# def admin_enquiries(request):
#     page, limit = paging(request)
#     qs = Enquiry.objects.select_related('school').order_by('-created_at')
#     total = qs.count()
#     rows = []
#     for e in qs[(page - 1) * limit: page * limit]:
#         j = enquiry_json(e)
#         j['schoolName'] = e.school.name
#         rows.append(j)
#     return done(rows, meta=meta(total, page, limit))























"""Owner panel, add-school wizard, enquiries, notifications, owner sign-up and the admin screens' API.
Ported from the Express routers (owner/admin/notification/registration/ownerSignup routes) onto PostgreSQL + Django ORM."""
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
from .auth import authenticate, clear_session_cookies, hash_password, require_roles, revoke_all_sessions
from .captcha import consume_captcha, issue_captcha
from .email_check import check_email_domain
from .errors import ApiError
from .helpers import snake
from .mail import mail_configured, send_mail
from .middleware import client_ip
from .models import (AuditLog, Counter, Enquiry, Facility, Institution, Notification, Photo, School, SchoolRegistration, User)
from .notify import (notify, notify_photo_submitted, notify_profile_submitted, notify_registration_received, notify_school_built,
                     notify_verified, send_verify_code)
from .panel_services import (audit, check_website, content_score, decide_registration, missing_for_submit, now_iso, review_listing,
                             review_photo, todo_for, unique_slug, vget, vset)
from .photo_service import add_photo, remove_photo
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
            request.me = require_roles(request, *roles) if roles else authenticate(request)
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
    qs = Notification.objects.filter(user=request.me).order_by('-created_at')
    return JsonResponse({'success': True, 'data': [notification_json(n) for n in qs[:30]],
                         'unread': Notification.objects.filter(user=request.me, read_at__isnull=True).count()})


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


def _email_usable(email: str) -> None:
    if User.objects.filter(email=email).exists():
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
    email = parse(EmailOnly, json_body(request))['email']
    if conf.IS_PROD and not mail_configured():
        raise ApiError(503, 'Email delivery is not set up on the server yet.')
    _email_usable(email)
    code = issue_signup_code('email', email, client_ip(request))
    try:
        send_mail(email, 'Your GurukulGateway verification code',
                  f'Your verification code is {code}.\n\nIt is valid for 10 minutes. If you did not ask for it, you can ignore this email. Never share this code with anyone.')
    except Exception as e:  # noqa: BLE001
        print('Signup email failed:', e)
        raise ApiError(502, 'We could not send the email right now. Please try again in a moment.')
    return JsonResponse({'success': True, 'message': f'We sent a 6-digit code to {email}',
                         'data': {'expiresInSeconds': CODE_TTL_SECONDS, 'resendAfterSeconds': RESEND_AFTER_SECONDS,
                                  'delivery': 'sent' if mail_configured() else 'console'}})


@rate_limit(15, 20, LIMIT_MSG, scope='email-verify')
def email_verify(request):
    d = parse(EmailCode, json_body(request))
    return JsonResponse({'success': True, 'message': 'Email verified', 'data': {'proof': verify_signup_code('email', d['email'], d['code'])}})


def _fail(message, field):
    return ApiError(400, message, {field: [message]})


@rate_limit(60, 10, 'Too many registrations from this network. Please try again later.', scope='owner-register')
def school_registration_create(request):
    """Dormant owner account + PENDING registration. No session is started: the owner can sign in only after an admin approves."""
    b = parse(OwnerSignupBody, json_body(request))
    if not consume_captcha(b['captchaId'], b['captchaText']):
        raise _fail('The captcha is wrong or expired. Please try the new image.', 'captchaText')
    email_id = read_proof(b['emailProof'], 'email', b['ownerEmail'])
    if not email_id:
        raise _fail('Please verify this email address with the code we send you.', 'ownerEmail')
    if User.objects.filter(email=b['ownerEmail']).exists():
        raise ApiError(409, 'An account with this email already exists. Please sign in instead.', {'ownerEmail': ['An account with this email already exists']})
    if User.objects.filter(phone=b['ownerPhone'], role='school_owner').exists():
        raise ApiError(409, 'This mobile number is already registered with a school owner account.', {'ownerPhone': ['Already registered']})
    if not consume_proof(email_id, 'email', b['ownerEmail']):
        raise ApiError(400, 'Your verification expired or was already used. Please verify your email again.')
    owner = User.objects.create(first_name=b['firstName'], last_name=b['lastName'], email=b['ownerEmail'], phone=b['ownerPhone'],
                                role='school_owner', email_verified=True, password_hash=hash_password(b['password']))
    try:
        reg = SchoolRegistration.objects.create(
            school_name=b['schoolName'], school_type=b['schoolType'], school_email=b['ownerEmail'], school_phone=b['ownerPhone'],
            owner_name=f"{b['firstName']} {b['lastName']}", owner_email=b['ownerEmail'], owner_phone=b['ownerPhone'], email_verified=True,
            consent_at=timezone.now(), signup_ip=client_ip(request), owner=owner, state=b['state'], city=b['city'], locality='',
            address=b.get('address') or f"{b['city']}, {b['state']}")
    except Exception:
        owner.delete()  # never leave an owner without a registration
        raise
    notify_registration_received(reg, b['ownerEmail'])
    return JsonResponse({'success': True, 'message': 'Your registration request is pending. We will email you once the admin approves it.',
                         'data': {'id': reg.pk, 'status': reg.status}}, status=201)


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
    e = Enquiry.objects.create(school=s, parent_name=d['parentName'], email=d.get('email'), phone=d['phone'],
                               class_applying=d.get('classApplying'), message=d.get('message') or '')
    if s.owner_id:
        notify(s.owner_id, 'enquiry.new', 'New enquiry', f'{e.parent_name} asked about {s.name}', '/owner/dashboard')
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
    return f"{slug_for(f'{name} {branch or ''}'.strip(), area or '', city)}-{id_}"


def my_institution(request) -> Institution:
    inst = Institution.objects.filter(owner=request.me).first()
    if not inst:
        reg = SchoolRegistration.objects.filter(owner=request.me).order_by('-created_at').first()
        inst = Institution.objects.create(owner=request.me, name=reg.school_name if reg else f'{request.me.first_name} {request.me.last_name}'.strip())
    return inst


@owner_view
def owner_dashboard(request):
    """Counts + to-do list for the owner's home screen."""
    mine = School.objects.filter(owner=request.me)
    by_status = {r['status']: r['n'] for r in mine.values('status').annotate(n=Count('id'))}
    pending_photos = Photo.objects.filter(owner=request.me, status='pending').count()
    todo: list[str] = []
    for s in mine.order_by('id')[:20]:
        todo += todo_for(s, pending_photos)
    return done({
        'schoolsByStatus': by_status, 'schools': sum(by_status.values()), 'pendingPhotos': pending_photos,
        'openEnquiries': Enquiry.objects.filter(school__owner=request.me, status='new').count(),
        'unreadNotifications': Notification.objects.filter(user=request.me, read_at__isnull=True).count(),
        'todo': todo,
        'registrations': [registration_json(r) for r in SchoolRegistration.objects.filter(owner=request.me).order_by('-created_at')],
    })


@owner_view
def owner_school(request):
    """Legacy single-school endpoint kept for the existing dashboard page."""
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
        apply_school(s, data)
        s.save()
        audit(r.me, 'owner.school.update', 'School', s.pk, {'fields': list(data)}, r)
        return done(school_json(s))
    return by_method(request, GET=get, PATCH=patch)


@owner_view
def owner_institution(request):
    inst = my_institution(request)

    def put(r):
        d = parse(InstitutionBody, json_body(r))
        for k, a in [('name', 'name'), ('trustName', 'trust_name'), ('website', 'website'), ('description', 'description'), ('foundedYear', 'founded_year')]:
            if k in d:
                setattr(inst, a, d[k])
        inst.save()
        audit(r.me, 'owner.institution.update', 'Institution', inst.pk, None, r)
        return done(institution_json(inst))
    return by_method(request, GET=lambda r: done(institution_json(inst)), PUT=put)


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
        s = owned(r, id)
        data = parse_partial(OwnerUpdateSchool, json_body(r))  # autosave: any subset of fields
        live = s.status not in EDITABLE_STATES
        if live and any(k in data for k in IDENTITY):
            raise ApiError(403, 'Name, type, city, state and UDISE code are locked on a live school. Ask the admin to change them.')
        if isinstance(data.get('email'), str) and data['email'] != s.email:
            vset(s, emailVerifiedAt=None)
        if isinstance(data.get('website'), str) and data['website'] != s.website:
            vset(s, websiteVerifiedAt=None)
        apply_school(s, data)
        s.save()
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
    send_verify_code(s, 'email', code)
    extra = {} if conf.IS_PROD else {'demoCode': code}  # DEMO: outside production the code is returned (and 123456 always works)
    return done(message='Code sent to your registered email.', **extra)


@owner_view
def owner_verify_confirm(request, id):
    s = owned(request, id)
    code = parse(CodeBody, json_body(request))['code']
    saved = cache.get(f'verify:{s.pk}')
    if not ((saved and saved == code) or (not conf.IS_PROD and code == '123456')):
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
        d = parse(PhotoUpload, json_body(r))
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
    qs = Enquiry.objects.filter(school__owner=request.me).select_related('school').order_by('-created_at')
    if request.GET.get('status') in Enquiry.ENQUIRY_STATUSES:
        qs = qs.filter(status=request.GET['status'])
    if str(request.GET.get('schoolId') or '').isdigit():
        qs = qs.filter(school_id=int(request.GET['schoolId']))
    if request.GET.get('format') == 'csv':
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
        j = enquiry_json(e)
        j['schoolName'] = e.school.name
        rows.append(j)
    return done(rows, meta=meta(total, page, limit))


@owner_view
def owner_enquiry(request, id):
    e = Enquiry.objects.filter(pk=oid(id), school__owner=request.me).first()
    if not e:
        raise ApiError(404, 'Enquiry not found')
    e.status = parse(EnquiryPatch, json_body(request))['status']
    e.save()
    return done(enquiry_json(e))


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
        'pendingRegistrations': R.filter(status='pending').count(), 'approvedSchools': School.objects.filter(status='approved').count(),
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

    def delete(r):  # soft delete: the record stays for audit; the account can no longer sign in
        if u.pk == r.me.pk:
            raise ApiError(409, 'You cannot delete your own account')
        _guard_last_admin(u)
        u.status = 'deleted'
        u.save()
        revoke_all_sessions(u.pk)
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
        if st and st != 'all':
            qs = qs.filter(status=st)
        elif not st:
            qs = qs.exclude(status='archived')  # default list: everything except archived (see the Archived tab)
        total = qs.count()
        archived = School.objects.filter(status='archived').count()
        return done([school_row_json(s) for s in qs.order_by('-created_at', 'id')[(page - 1) * limit: page * limit]], meta=meta(total, page, limit),
                    archivedCount=archived)

    def post(r):
        b = parse(AdminCreateSchool, json_body(r))
        s = School(status=b.get('status', 'approved'), slug=b.get('slug') or unique_slug(b['name'], b.get('area') or '', b['city']))
        apply_school(s, b)
        s.save()
        audit(r.me, 'admin.school.create', 'School', s.pk, {'name': s.name}, r)
        return done(school_json(s), status=201)
    return by_method(request, GET=get, POST=post)


@admin_view
def admin_school(request, id):
    s = get_school(id)

    def get(r):
        owner = User.objects.filter(pk=s.owner_id).first() if s.owner_id else None
        o = {'_id': owner.pk, 'id': owner.pk, 'firstName': owner.first_name, 'lastName': owner.last_name, 'email': owner.email, 'phone': owner.phone} if owner else None
        return JsonResponse({'success': True, 'data': school_json(s), 'owner': o})

    def put(r):
        d = parse_partial(AdminPatchSchool, json_body(r))
        before = s.status
        apply_school(s, d)
        s.save()
        audit(r.me, 'admin.school.update', 'School', s.pk, {'fields': list(d), 'statusFrom': before}, r)
        return done(school_json(s))

    def delete(r):
        for p in Photo.objects.filter(school=s):
            remove_photo(p)
        name = s.name
        s.delete()
        audit(r.me, 'admin.school.delete', 'School', id, {'name': name}, r)
        return done()
    return by_method(request, GET=get, PUT=put, PATCH=put, DELETE=delete)


@admin_view
def admin_school_status(request, id):
    s = get_school(id)
    s.status = parse(SchoolStatusBody, json_body(request))['status']
    s.save()
    audit(request.me, 'school.status', 'School', s.pk, {'status': s.status}, request)
    return done(school_json(s))


@admin_view
def admin_school_placement(request, id):
    s = get_school(id)
    d = parse(PlacementBody, json_body(request))
    if d.get('featured') is not None:
        s.partner = d['featured']
    if d.get('recommended') is not None:
        s.pin_recommended = d['recommended']
    s.save()
    audit(request.me, 'admin.school.placement', 'School', s.pk, d, request)
    return done({'partner': s.partner, 'pinRecommended': s.pin_recommended})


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
def admin_school_photos(request, id):
    s = get_school(id)

    def get(r):
        return done([photo_json(p) for p in Photo.objects.filter(school=s).order_by('-created_at')])

    def post(r):
        p = add_photo(s.pk, r.me.pk, parse(PhotoUpload, json_body(r)), True)  # admin uploads go live at once
        audit(r.me, 'admin.photo.upload', 'Photo', p.pk, {'schoolId': s.pk}, r)
        return done(photo_json(p), status=201)
    return by_method(request, GET=get, POST=post)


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
        rows.append(j)
    return done(rows, meta=meta(total, page, limit))
