# # # """API views for Home, Listing and Profile. Response shapes match the Express controllers exactly."""
# # # import math

# # # from django.db.models import Case, IntegerField, When
# # # from django.db import connection
# # # from django.http import JsonResponse

# # # from .auth import (REFRESH_COOKIE, authenticate, clear_session_cookies, hash_password, owner_access_block, rotate_session,
# # #                    sha256, start_session, verify_password)
# # # from .errors import ApiError
# # # from .models import HIDDEN_SCHOOL_STATUSES, RATING_KEYS, Facility, Photo, RefreshSession, Review, School, User
# # # from .middleware import fail
# # # from .serializers import _clean, facility_json, photo_json, review_json, school_json, school_profile_json, user_json
# # # from .validators import json_body, login_body, public_review_body, register_body, related_list_query, school_list_query
# # # from django.utils import timezone


# # # def ok(data, status=200, **extra) -> JsonResponse:
# # #     return JsonResponse({'success': True, 'data': data, **extra}, status=status, json_dumps_params={'ensure_ascii': False})


# # # def meta(total, page, limit) -> dict:
# # #     return {'total': total, 'page': page, 'limit': limit, 'pages': max(1, math.ceil(total / limit))}


# # # def route(request, handlers: dict, *args, **kwargs):
# # #     h = handlers.get('GET' if request.method == 'HEAD' else request.method)
# # #     if h is None:
# # #         raise ApiError(405, f'Method not allowed: {request.method} {request.path}')
# # #     return h(request, *args, **kwargs)


# # # def is_admin(request) -> bool:
# # #     u = request.get_user()
# # #     return bool(u and u.role == 'admin')


# # # # ----------------------------------------------------------------------------- schools
# # # SCHOOL_SORTS = {
# # #     'rating': ['rating', '-reviews', 'id'], '-rating': ['-rating', '-reviews', 'id'],
# # #     'fee': ['fee_max', 'id'], '-fee': ['-fee_max', 'id'],
# # #     'name': ['name', 'id'], '-name': ['-name', 'id'],
# # #     'newest': ['-created_at', 'id'],
# # #     'recommended': ['-pin_recommended','-rating','-reviews','id'],
# # #     'fee-low': [Case(When(fee_max=0, then=1), default=0, output_field=IntegerField()), 'fee_max', 'id']
# # # }


# # # def published():
# # #     """Only published schools (same list the Express $nin filter used)."""
# # #     return School.objects.exclude(status__in=HIDDEN_SCHOOL_STATUSES)


# # # def by_id_or_slug(qs, key: str):
# # #     return qs.filter(id=int(key)) if key.isdigit() else qs.filter(slug=key)


# # # def build_school_qs(q: dict):
# # #     qs = published()
# # #     if q['q']:
# # #         from django.db.models import Q
# # #         qs = qs.filter(Q(name__icontains=q['q']) | Q(city__icontains=q['q']) | Q(area__icontains=q['q']) | Q(state__icontains=q['q']))
# # #     if q['city']:
# # #         qs = qs.filter(city__iexact=q['city'])
# # #     if q['state']:
# # #         qs = qs.filter(state__iexact=q['state'])
# # #     if q['type']:
# # #         qs = qs.filter(type=q['type'])
# # #     if q['board']:  # one of the boards equals the value, case-insensitive
# # #         qs = qs.extra(where=['EXISTS (SELECT 1 FROM unnest("schools"."boards") b WHERE lower(b) = lower(%s))'], params=[q['board']])
# # #     if q['gender']:
# # #         qs = qs.filter(gender=q['gender'])
# # #     if q['admissionsOpen'] is not None:
# # #         qs = qs.filter(admissions_open=q['admissionsOpen'])
# # #     if q['hostel'] is not None:
# # #         qs = qs.filter(hostel=q['hostel'])
# # #     # Fee range overlap; undisclosed (0) fees are excluded from minFee matches.
# # #     if q['minFee'] is not None:
# # #         qs = qs.filter(fee_max__gte=q['minFee'], fee_max__gt=0)
# # #     if q['maxFee'] is not None:
# # #         qs = qs.filter(fee_min__lte=q['maxFee'])
# # #     return qs


# # # def schools_list(request):
# # #     return route(request, {'GET': _schools_list})


# # # def _schools_list(request):
# # #     q = school_list_query(request.GET)
# # #     qs = build_school_qs(q)
# # #     total = qs.count()
# # #     start = (q['page'] - 1) * q['limit']
# # #     items = qs.order_by(*SCHOOL_SORTS[q['sort']])[start:start + q['limit']]
# # #     return ok([school_json(s) for s in items], meta=meta(total, q['page'], q['limit']))


# # # def school_detail(request, key):
# # #     return route(request, {'GET': _school_detail}, key)






# # # def home_sections(request):
# # #     return route(request, {'GET': _home_sections})


# # # def _home_sections(request):
# # #     """Curated home-page blocks from /admin/ > Home sections. Only live sections with at least one visible school are returned;
# # #     the website falls back to its automatic rules for everything else."""
# # #     from .models import HomeSection
# # #     visible = set(published().values_list('id', flat=True))
# # #     out = []
# # #     for sec in HomeSection.objects.prefetch_related('items').order_by('sort_order', 'key'):
# # #         if not sec.is_live():
# # #             continue
# # #         ids = [i.school_id for i in sec.items.all() if i.school_id in visible]
# # #         if ids:
# # #             out.append({'key': sec.key, 'title': sec.title, 'order': sec.sort_order, 'schoolIds': ids})
# # #     resp = ok(out)
# # #     resp['Cache-Control'] = 'public, max-age=1'
# # #     return resp


















# # # def _school_detail(request, key):
# # #     school = by_id_or_slug(published(), key).first()
# # #     if not school:
# # #         raise ApiError(404, 'School not found')
# # #     return ok(school_profile_json(school))


# # # def school_or_404(key: str, *, any_status: bool = False) -> School:
# # #     school = by_id_or_slug(School.objects if any_status else published(), key).first()
# # #     if not school:
# # #         raise ApiError(404, 'School not found')
# # #     return school


# # # # ----------------------------------------------------------------------------- review summary + profile
# # # def _round_half_up(x: float) -> int:
# # #     return math.floor(x + 0.5)  # JS Math.round


# # # def review_summary(school_id: int) -> dict:
# # #     rows = Review.objects.filter(school_id=school_id, status='published').values_list('rating', 'ratings')
# # #     stars = {'1': 0, '2': 0, '3': 0, '4': 0, '5': 0}
# # #     sums: dict[str, list[float]] = {}
# # #     total, count = 0.0, 0
# # #     for rating, ratings in rows:
# # #         count += 1
# # #         total += rating
# # #         stars[str(min(5, max(1, _round_half_up(rating))))] += 1
# # #         for p in RATING_KEYS:
# # #             v = (ratings or {}).get(p)
# # #             if isinstance(v, (int, float)) and not isinstance(v, bool):
# # #                 acc = sums.setdefault(p, [0.0, 0])
# # #                 acc[0] += v
# # #                 acc[1] += 1
# # #     r1 = lambda n: _clean(_round_half_up(n * 10) / 10)  # noqa: E731
# # #     return {
# # #         'count': count, 'average': r1(total / count) if count else 0, 'stars': stars,
# # #         'parameters': {k: r1(s / n) for k, (s, n) in sums.items()},
# # #     }


# # # def school_profile(request, key):
# # #     return route(request, {'GET': _school_profile}, key)


# # # def _school_profile(request, key):
# # #     # Published schools only, approved photos only, published reviews only (the Express version also returned drafts and pending photos).
# # #     school = school_or_404(key)
# # #     reviews = Review.objects.filter(school_id=school.id, status='published').order_by('-reviewed_on')[:100]
# # #     facilities = Facility.objects.filter(school_id=school.id).order_by('group', 'sort_order', 'name')
# # #     photos = Photo.objects.filter(school_id=school.id).exclude(status__in=['pending', 'rejected']).order_by('-is_cover', 'sort_order', 'id')
# # #     return ok({
# # #         'school': school_profile_json(school),
# # #         'reviews': [review_json(r) for r in reviews],
# # #         'facilities': [facility_json(f) for f in facilities],
# # #         'photos': [photo_json(p) for p in photos],
# # #         'reviewSummary': review_summary(school.id),
# # #     })


# # # # ----------------------------------------------------------------------------- reviews / facilities / photos
# # # REVIEW_ORDER = {'oldest': ['reviewed_on'], 'helpful': ['-helpful', '-reviewed_on'], 'rating': ['rating', '-reviewed_on'],
# # #                 '-rating': ['-rating', '-reviewed_on'], 'newest': ['-reviewed_on']}


# # # def _page(qs, q, to_json):
# # #     total = qs.count()
# # #     start = (q['page'] - 1) * q['limit']
# # #     return ok([to_json(o) for o in qs[start:start + q['limit']]], meta=meta(total, q['page'], q['limit']))


# # # def _review_qs(request, q, school_id=None):
# # #     qs = Review.objects.all()
# # #     # Only admins may read unpublished reviews (the Express list endpoint let anyone ask for ?status=pending).
# # #     status = q['status'] if (q['status'] and is_admin(request)) else 'published'
# # #     qs = qs.filter(status=status)
# # #     if q['minRating']:
# # #         qs = qs.filter(rating__gte=q['minRating'])
# # #     sid = school_id or q['schoolId']
# # #     if sid:
# # #         qs = qs.filter(school_id=sid)
# # #     return qs.order_by(*REVIEW_ORDER[q['sort']], 'id')


# # # def _facility_qs(q, school_id=None):
# # #     qs = Facility.objects.all()
# # #     if q['group']:
# # #         qs = qs.filter(group=q['group'])
# # #     sid = school_id or q['schoolId']
# # #     if sid:
# # #         qs = qs.filter(school_id=sid)
# # #     return qs.order_by('group', 'sort_order', 'name')


# # # def _photo_qs(q, school_id=None):
# # #     qs = Photo.objects.exclude(status__in=['pending', 'rejected'])
# # #     if q['category']:
# # #         qs = qs.filter(category=q['category'])
# # #     sid = school_id or q['schoolId']
# # #     if sid:
# # #         qs = qs.filter(school_id=sid)
# # #     return qs.order_by('-is_cover', 'sort_order', 'id')


# # # def reviews_list(request):
# # #     return route(request, {'GET': lambda r: _page(_review_qs(r, related_list_query(r.GET)), related_list_query(r.GET), review_json)})


# # # def facilities_list(request):
# # #     return route(request, {'GET': lambda r: _page(_facility_qs(related_list_query(r.GET)), related_list_query(r.GET), facility_json)})


# # # def photos_list(request):
# # #     return route(request, {'GET': lambda r: _page(_photo_qs(related_list_query(r.GET)), related_list_query(r.GET), photo_json)})


# # # def _pk(pk: str) -> int:
# # #     if not pk.isdigit():
# # #         raise ApiError(400, 'id must be a number')
# # #     return int(pk)


# # # def review_detail(request, pk):
# # #     def get(r, pk):
# # #         qs = Review.objects.filter(id=_pk(pk))
# # #         if not is_admin(r):
# # #             qs = qs.filter(status='published')
# # #         o = qs.first()
# # #         if not o:
# # #             raise ApiError(404, 'Review not found')
# # #         return ok(review_json(o))
# # #     return route(request, {'GET': get}, pk)


# # # def facility_detail(request, pk):
# # #     def get(r, pk):
# # #         o = Facility.objects.filter(id=_pk(pk)).first()
# # #         if not o:
# # #             raise ApiError(404, 'Facility not found')
# # #         return ok(facility_json(o))
# # #     return route(request, {'GET': get}, pk)


# # # def photo_detail(request, pk):
# # #     def get(r, pk):
# # #         qs = Photo.objects.filter(id=_pk(pk))
# # #         if not is_admin(r):
# # #             qs = qs.exclude(status__in=['pending', 'rejected'])
# # #         o = qs.first()
# # #         if not o:
# # #             raise ApiError(404, 'Photo not found')
# # #         return ok(photo_json(o))
# # #     return route(request, {'GET': get}, pk)


# # # def _school_id(key: str) -> int:
# # #     return school_or_404(key).id


# # # def school_reviews(request, key):
# # #     def get(r, key):
# # #         q = related_list_query(r.GET)
# # #         return _page(_review_qs(r, q, _school_id(key)), q, review_json)

# # #     def post(r, key):  # parents may post reviews; held as "pending" until an admin publishes them
# # #         body = public_review_body(json_body(r))
# # #         review = Review.objects.create(school_id=_school_id(key), **body)
# # #         return ok(review_json(review), status=201)
# # #     return route(request, {'GET': get, 'POST': post}, key)


# # # def school_facilities(request, key):
# # #     def get(r, key):
# # #         q = related_list_query(r.GET)
# # #         return _page(_facility_qs(q, _school_id(key)), q, facility_json)
# # #     return route(request, {'GET': get}, key)


# # # def school_photos(request, key):
# # #     def get(r, key):
# # #         q = related_list_query(r.GET)
# # #         return _page(_photo_qs(q, _school_id(key)), q, photo_json)
# # #     return route(request, {'GET': get}, key)


# # # # ----------------------------------------------------------------------------- health + auth
# # # def health(request):
# # #     try:
# # #         connection.ensure_connection()
# # #         db = 'connected'
# # #     except Exception:  # noqa: BLE001
# # #         db = 'disconnected'
# # #     return JsonResponse({'success': True, 'status': 'ok', 'db': db})


# # # _failed_logins: dict[str, list[float]] = {}  # ip -> timestamps of FAILED sign-ins (successes never count)


# # # def _login_throttled(ip: str, record: bool = False) -> bool:
# # #     import time
# # #     now = time.monotonic()
# # #     hits = [t for t in _failed_logins.get(ip, []) if now - t < 900]
# # #     if record:
# # #         hits.append(now)
# # #     _failed_logins[ip] = hits
# # #     return len(hits) >= 15


# # # def auth_register(request):
# # #     def post(r):
# # #         raw = json_body(r)
# # #         b = register_body(raw)
# # #         if User.objects.filter(email=b['email']).exists():
# # #             raise ApiError(409, 'An account with this email already exists')
# # #         from .signup_codes import consume_proof, read_proof  # email authentication: the 6-digit code must have been verified first
# # #         vid = read_proof(raw.get('emailProof'), 'email', b['email'])
# # #         if not vid or not consume_proof(vid, 'email', b['email']):
# # #             raise ApiError(400, 'Verify your email first', {'emailProof': ['Verify your email with the 6-digit code we send you']})
# # #         user = User.objects.create(first_name=b['firstName'], last_name=b['lastName'], class_applying=b['classApplying'], email=b['email'],
# # #                                    phone=b['phone'], role='parent', email_verified=True, password_hash=hash_password(b['password']))
# # #         resp = ok(user_json(user), status=201)
# # #         start_session(r, resp, user)
# # #         return resp
# # #     return route(request, {'POST': post})


# # # def auth_login(request):
# # #     def post(r):
# # #         from .middleware import client_ip
# # #         ip = client_ip(r)
# # #         if _login_throttled(ip):
# # #             return fail(429, 'Too many failed sign-in attempts. Please wait 15 minutes and try again.')
# # #         b = login_body(json_body(r))
# # #         user = User.objects.filter(email=b['email']).first()
# # #         good = bool(user and user.password_hash and verify_password(user.password_hash, b['password']))
# # #         if not good:  # same message for unknown email and wrong password
# # #             _login_throttled(ip, record=True)
# # #             raise ApiError(401, 'Incorrect email or password')
# # #         if user.status != 'active':
# # #             raise ApiError(403, 'This account is not active')
# # #         if b['portal'] == 'owner' and user.role != 'school_owner':
# # #             raise ApiError(403, 'This sign in is only for school owners. Please use the main sign in page.')
# # #         if user.role == 'school_owner':
# # #             blocked = owner_access_block(user.id)
# # #             if blocked:
# # #                 raise ApiError(403, blocked)
# # #         user.last_login_at = timezone.now()
# # #         user.save(update_fields=['last_login_at'])
# # #         resp = ok(user_json(user))
# # #         start_session(r, resp, user)
# # #         return resp
# # #     return route(request, {'POST': post})


# # # def auth_refresh(request):
# # #     def post(r):
# # #         token = r.COOKIES.get(REFRESH_COOKIE)
# # #         old = rotate_session(token) if token else None
# # #         user = User.objects.filter(pk=old.user_id).first() if old else None
# # #         if not old or not user or user.status != 'active' or (user.role == 'school_owner' and owner_access_block(user.id)):
# # #             resp = fail(401, 'Session expired')
# # #             clear_session_cookies(resp)
# # #             return resp
# # #         resp = ok(user_json(user))
# # #         start_session(r, resp, user, old.family_id)
# # #         return resp
# # #     return route(request, {'POST': post})


# # # def auth_me(request):
# # #     return route(request, {'GET': lambda r: ok(user_json(authenticate(r)))})


# # # def auth_logout(request):
# # #     def post(r):
# # #         token = r.COOKIES.get(REFRESH_COOKIE)
# # #         if token:
# # #             RefreshSession.objects.filter(token_hash=sha256(token)).update(revoked_at=timezone.now())
# # #         resp = JsonResponse({'success': True})
# # #         clear_session_cookies(resp)
# # #         return resp
# # #     return route(request, {'POST': post})


# # # # ----------------------------------------------------------------------------- fallbacks
# # # def not_found(request, exception=None):
# # #     return fail(404, f'Route not found: {request.method} {request.get_full_path()}')


# # # def server_error(request):
# # #     return fail(500, 'Internal server error')



































































# # """API views for Home, Listing and Profile. Response shapes match the Express controllers exactly."""
# # import math

# # from django.db.models import Case, IntegerField, When
# # from django.db import connection
# # from django.http import JsonResponse

# # from .auth import (REFRESH_COOKIE, authenticate, clear_session_cookies, hash_password, owner_access_block, rotate_session,
# #                    sha256, start_session, verify_password)
# # from .errors import ApiError
# # from .models import HIDDEN_SCHOOL_STATUSES, RATING_KEYS, Facility, Photo, RefreshSession, Review, School, User
# # from .middleware import fail
# # from .serializers import _clean, facility_json, photo_json, review_json, school_json, school_profile_json, user_json
# # from .validators import json_body, login_body, public_review_body, register_body, related_list_query, school_list_query
# # from django.utils import timezone


# # def ok(data, status=200, **extra) -> JsonResponse:
# #     return JsonResponse({'success': True, 'data': data, **extra}, status=status, json_dumps_params={'ensure_ascii': False})


# # def meta(total, page, limit) -> dict:
# #     return {'total': total, 'page': page, 'limit': limit, 'pages': max(1, math.ceil(total / limit))}


# # def route(request, handlers: dict, *args, **kwargs):
# #     h = handlers.get('GET' if request.method == 'HEAD' else request.method)
# #     if h is None:
# #         raise ApiError(405, f'Method not allowed: {request.method} {request.path}')
# #     return h(request, *args, **kwargs)


# # def is_admin(request) -> bool:
# #     u = request.get_user()
# #     return bool(u and u.role == 'admin')


# # # ----------------------------------------------------------------------------- schools
# # SCHOOL_SORTS = {
# #     'rating': ['rating', '-reviews', 'id'], '-rating': ['-rating', '-reviews', 'id'],
# #     'fee': ['fee_max', 'id'], '-fee': ['-fee_max', 'id'],
# #     'name': ['name', 'id'], '-name': ['-name', 'id'],
# #     'newest': ['-created_at', 'id'],
# #     'recommended': ['-pin_recommended','-rating','-reviews','id'],
# #     'fee-low': [Case(When(fee_max=0, then=1), default=0, output_field=IntegerField()), 'fee_max', 'id']
# # }


# # def published():
# #     """Only published schools (same list the Express $nin filter used)."""
# #     return School.objects.exclude(status__in=HIDDEN_SCHOOL_STATUSES)


# # def by_id_or_slug(qs, key: str):
# #     return qs.filter(id=int(key)) if key.isdigit() else qs.filter(slug=key)


# # def build_school_qs(q: dict):
# #     qs = published()
# #     if q['q']:
# #         from django.db.models import Q
# #         qs = qs.filter(Q(name__icontains=q['q']) | Q(city__icontains=q['q']) | Q(area__icontains=q['q']) | Q(state__icontains=q['q']))
# #     if q['city']:
# #         qs = qs.filter(city__iexact=q['city'])
# #     if q['state']:
# #         qs = qs.filter(state__iexact=q['state'])
# #     if q['type']:
# #         qs = qs.filter(type=q['type'])
# #     if q['board']:  # one of the boards equals the value, case-insensitive
# #         qs = qs.extra(where=['EXISTS (SELECT 1 FROM unnest("schools"."boards") b WHERE lower(b) = lower(%s))'], params=[q['board']])
# #     if q['gender']:
# #         qs = qs.filter(gender=q['gender'])
# #     if q['admissionsOpen'] is not None:
# #         qs = qs.filter(admissions_open=q['admissionsOpen'])
# #     if q['hostel'] is not None:
# #         qs = qs.filter(hostel=q['hostel'])
# #     # Fee range overlap; undisclosed (0) fees are excluded from minFee matches.
# #     if q['minFee'] is not None:
# #         qs = qs.filter(fee_max__gte=q['minFee'], fee_max__gt=0)
# #     if q['maxFee'] is not None:
# #         qs = qs.filter(fee_min__lte=q['maxFee'])
# #     return qs


# # def schools_list(request):
# #     return route(request, {'GET': _schools_list})


# # def _schools_list(request):
# #     q = school_list_query(request.GET)
# #     qs = build_school_qs(q)
# #     total = qs.count()
# #     start = (q['page'] - 1) * q['limit']
# #     items = qs.order_by(*SCHOOL_SORTS[q['sort']])[start:start + q['limit']]
# #     return ok([school_json(s) for s in items], meta=meta(total, q['page'], q['limit']))


# # def school_detail(request, key):
# #     return route(request, {'GET': _school_detail}, key)






# # def home_sections(request):
# #     return route(request, {'GET': _home_sections})


# # def _home_sections(request):
# #     """Curated home-page blocks from /admin/ > Home sections. Only live sections with at least one visible school are returned;
# #     the website falls back to its automatic rules for everything else."""
# #     from .models import HomeSection
# #     visible = set(published().values_list('id', flat=True))
# #     out = []
# #     for sec in HomeSection.objects.prefetch_related('items').order_by('sort_order', 'key'):
# #         if not sec.is_live():
# #             continue
# #         ids = [i.school_id for i in sec.items.all() if i.school_id in visible]
# #         if ids:
# #             out.append({'key': sec.key, 'title': sec.title, 'order': sec.sort_order, 'schoolIds': ids})
# #     resp = ok(out)
# #     resp['Cache-Control'] = 'public, max-age=1'
# #     return resp


















# # def _school_detail(request, key):
# #     school = by_id_or_slug(published(), key).first()
# #     if not school:
# #         raise ApiError(404, 'School not found')
# #     return ok(school_profile_json(school))


# # def school_or_404(key: str, *, any_status: bool = False) -> School:
# #     school = by_id_or_slug(School.objects if any_status else published(), key).first()
# #     if not school:
# #         raise ApiError(404, 'School not found')
# #     return school


# # # ----------------------------------------------------------------------------- review summary + profile
# # def _round_half_up(x: float) -> int:
# #     return math.floor(x + 0.5)  # JS Math.round


# # def review_summary(school_id: int) -> dict:
# #     rows = Review.objects.filter(school_id=school_id, status='published').values_list('rating', 'ratings')
# #     stars = {'1': 0, '2': 0, '3': 0, '4': 0, '5': 0}
# #     sums: dict[str, list[float]] = {}
# #     total, count = 0.0, 0
# #     for rating, ratings in rows:
# #         count += 1
# #         total += rating
# #         stars[str(min(5, max(1, _round_half_up(rating))))] += 1
# #         for p in RATING_KEYS:
# #             v = (ratings or {}).get(p)
# #             if isinstance(v, (int, float)) and not isinstance(v, bool):
# #                 acc = sums.setdefault(p, [0.0, 0])
# #                 acc[0] += v
# #                 acc[1] += 1
# #     r1 = lambda n: _clean(_round_half_up(n * 10) / 10)  # noqa: E731
# #     return {
# #         'count': count, 'average': r1(total / count) if count else 0, 'stars': stars,
# #         'parameters': {k: r1(s / n) for k, (s, n) in sums.items()},
# #     }


# # def school_profile(request, key):
# #     return route(request, {'GET': _school_profile}, key)


# # def _school_profile(request, key):
# #     # Published schools only, approved photos only, published reviews only (the Express version also returned drafts and pending photos).
# #     school = school_or_404(key)
# #     reviews = Review.objects.filter(school_id=school.id, status='published').order_by('-reviewed_on')[:100]
# #     facilities = Facility.objects.filter(school_id=school.id).order_by('group', 'sort_order', 'name')
# #     photos = Photo.objects.filter(school_id=school.id).exclude(status__in=['pending', 'rejected']).order_by('-is_cover', 'sort_order', 'id')
# #     return ok({
# #         'school': school_profile_json(school),
# #         'reviews': [review_json(r) for r in reviews],
# #         'facilities': [facility_json(f) for f in facilities],
# #         'photos': [photo_json(p) for p in photos],
# #         'reviewSummary': review_summary(school.id),
# #     })


# # # ----------------------------------------------------------------------------- reviews / facilities / photos
# # REVIEW_ORDER = {'oldest': ['reviewed_on'], 'helpful': ['-helpful', '-reviewed_on'], 'rating': ['rating', '-reviewed_on'],
# #                 '-rating': ['-rating', '-reviewed_on'], 'newest': ['-reviewed_on']}


# # def _page(qs, q, to_json):
# #     total = qs.count()
# #     start = (q['page'] - 1) * q['limit']
# #     return ok([to_json(o) for o in qs[start:start + q['limit']]], meta=meta(total, q['page'], q['limit']))


# # def _review_qs(request, q, school_id=None):
# #     qs = Review.objects.all()
# #     # Only admins may read unpublished reviews (the Express list endpoint let anyone ask for ?status=pending).
# #     status = q['status'] if (q['status'] and is_admin(request)) else 'published'
# #     qs = qs.filter(status=status)
# #     if q['minRating']:
# #         qs = qs.filter(rating__gte=q['minRating'])
# #     sid = school_id or q['schoolId']
# #     if sid:
# #         qs = qs.filter(school_id=sid)
# #     return qs.order_by(*REVIEW_ORDER[q['sort']], 'id')


# # def _facility_qs(q, school_id=None):
# #     qs = Facility.objects.all()
# #     if q['group']:
# #         qs = qs.filter(group=q['group'])
# #     sid = school_id or q['schoolId']
# #     if sid:
# #         qs = qs.filter(school_id=sid)
# #     return qs.order_by('group', 'sort_order', 'name')


# # def _photo_qs(q, school_id=None):
# #     qs = Photo.objects.exclude(status__in=['pending', 'rejected'])
# #     if q['category']:
# #         qs = qs.filter(category=q['category'])
# #     sid = school_id or q['schoolId']
# #     if sid:
# #         qs = qs.filter(school_id=sid)
# #     return qs.order_by('-is_cover', 'sort_order', 'id')


# # def reviews_list(request):
# #     return route(request, {'GET': lambda r: _page(_review_qs(r, related_list_query(r.GET)), related_list_query(r.GET), review_json)})


# # def facilities_list(request):
# #     return route(request, {'GET': lambda r: _page(_facility_qs(related_list_query(r.GET)), related_list_query(r.GET), facility_json)})


# # def photos_list(request):
# #     return route(request, {'GET': lambda r: _page(_photo_qs(related_list_query(r.GET)), related_list_query(r.GET), photo_json)})


# # def _pk(pk: str) -> int:
# #     if not pk.isdigit():
# #         raise ApiError(400, 'id must be a number')
# #     return int(pk)


# # def review_detail(request, pk):
# #     def get(r, pk):
# #         qs = Review.objects.filter(id=_pk(pk))
# #         if not is_admin(r):
# #             qs = qs.filter(status='published')
# #         o = qs.first()
# #         if not o:
# #             raise ApiError(404, 'Review not found')
# #         return ok(review_json(o))
# #     return route(request, {'GET': get}, pk)


# # def facility_detail(request, pk):
# #     def get(r, pk):
# #         o = Facility.objects.filter(id=_pk(pk)).first()
# #         if not o:
# #             raise ApiError(404, 'Facility not found')
# #         return ok(facility_json(o))
# #     return route(request, {'GET': get}, pk)


# # def photo_detail(request, pk):
# #     def get(r, pk):
# #         qs = Photo.objects.filter(id=_pk(pk))
# #         if not is_admin(r):
# #             qs = qs.exclude(status__in=['pending', 'rejected'])
# #         o = qs.first()
# #         if not o:
# #             raise ApiError(404, 'Photo not found')
# #         return ok(photo_json(o))
# #     return route(request, {'GET': get}, pk)


# # def _school_id(key: str) -> int:
# #     return school_or_404(key).id


# # def school_reviews(request, key):
# #     def get(r, key):
# #         q = related_list_query(r.GET)
# #         return _page(_review_qs(r, q, _school_id(key)), q, review_json)

# #     def post(r, key):  # parents may post reviews; held as "pending" until an admin publishes them
# #         body = public_review_body(json_body(r))
# #         review = Review.objects.create(school_id=_school_id(key), **body)
# #         return ok(review_json(review), status=201)
# #     return route(request, {'GET': get, 'POST': post}, key)


# # def school_facilities(request, key):
# #     def get(r, key):
# #         q = related_list_query(r.GET)
# #         return _page(_facility_qs(q, _school_id(key)), q, facility_json)
# #     return route(request, {'GET': get}, key)


# # def school_photos(request, key):
# #     def get(r, key):
# #         q = related_list_query(r.GET)
# #         return _page(_photo_qs(q, _school_id(key)), q, photo_json)
# #     return route(request, {'GET': get}, key)


# # # ----------------------------------------------------------------------------- health + auth
# # def health(request):
# #     try:
# #         connection.ensure_connection()
# #         db = 'connected'
# #     except Exception:  # noqa: BLE001
# #         db = 'disconnected'
# #     return JsonResponse({'success': True, 'status': 'ok', 'db': db})


# # _failed_logins: dict[str, list[float]] = {}  # ip -> timestamps of FAILED sign-ins (successes never count)


# # def _login_throttled(ip: str, record: bool = False) -> bool:
# #     import time
# #     now = time.monotonic()
# #     hits = [t for t in _failed_logins.get(ip, []) if now - t < 900]
# #     if record:
# #         hits.append(now)
# #     _failed_logins[ip] = hits
# #     return len(hits) >= 15


# # def auth_register(request):
# #     def post(r):
# #         raw = json_body(r)
# #         b = register_body(raw)
# #         if User.objects.filter(email=b['email']).exists():
# #             raise ApiError(409, 'An account with this email already exists')
# #         from .signup_codes import consume_proof, read_proof  # email authentication: the 6-digit code must have been verified first
# #         vid = read_proof(raw.get('emailProof'), 'email', b['email'])
# #         if not vid or not consume_proof(vid, 'email', b['email']):
# #             raise ApiError(400, 'Verify your email first', {'emailProof': ['Verify your email with the 6-digit code we send you']})
# #         user = User.objects.create(first_name=b['firstName'], last_name=b['lastName'], class_applying=b['classApplying'], email=b['email'],
# #                                    phone=b['phone'], role='parent', email_verified=True, password_hash=hash_password(b['password']))
# #         resp = ok(user_json(user), status=201)
# #         start_session(r, resp, user)
# #         return resp
# #     return route(request, {'POST': post})


# # def auth_login(request):
# #     def post(r):
# #         from .middleware import client_ip
# #         ip = client_ip(r)
# #         if _login_throttled(ip):
# #             return fail(429, 'Too many failed sign-in attempts. Please wait 15 minutes and try again.')
# #         b = login_body(json_body(r))
# #         user = User.objects.filter(email=b['email']).first()
# #         good = bool(user and user.password_hash and verify_password(user.password_hash, b['password']))
# #         if not good:  # same message for unknown email and wrong password
# #             _login_throttled(ip, record=True)
# #             raise ApiError(401, 'Incorrect email or password')
# #         if user.role == 'admin':  # administrators sign in only at /super-admin/login (captcha, lockout, audit)
# #             _login_throttled(ip, record=True)
# #             raise ApiError(401, 'Incorrect email or password')
# #         if user.status != 'active':
# #             raise ApiError(403, 'This account is not active')
# #         if b['portal'] == 'owner' and user.role != 'school_owner':
# #             raise ApiError(403, 'This sign in is only for school owners. Please use the main sign in page.')
# #         if user.role == 'school_owner':
# #             blocked = owner_access_block(user.id)
# #             if blocked:
# #                 raise ApiError(403, blocked)
# #         user.last_login_at = timezone.now()
# #         user.save(update_fields=['last_login_at'])
# #         resp = ok(user_json(user))
# #         start_session(r, resp, user)
# #         return resp
# #     return route(request, {'POST': post})


# # def auth_refresh(request):
# #     def post(r):
# #         token = r.COOKIES.get(REFRESH_COOKIE)
# #         old = rotate_session(token) if token else None
# #         user = User.objects.filter(pk=old.user_id).first() if old else None
# #         if not old or not user or user.status != 'active' or (user.role == 'school_owner' and owner_access_block(user.id)):
# #             resp = fail(401, 'Session expired')
# #             clear_session_cookies(resp)
# #             return resp
# #         resp = ok(user_json(user))
# #         start_session(r, resp, user, old.family_id)
# #         return resp
# #     return route(request, {'POST': post})


# # def auth_me(request):
# #     return route(request, {'GET': lambda r: ok(user_json(authenticate(r)))})


# # def auth_logout(request):
# #     def post(r):
# #         token = r.COOKIES.get(REFRESH_COOKIE)
# #         if token:
# #             RefreshSession.objects.filter(token_hash=sha256(token)).update(revoked_at=timezone.now())
# #         resp = JsonResponse({'success': True})
# #         clear_session_cookies(resp)
# #         return resp
# #     return route(request, {'POST': post})


# # # ----------------------------------------------------------------------------- fallbacks
# # def not_found(request, exception=None):
# #     return fail(404, f'Route not found: {request.method} {request.get_full_path()}')


# # def server_error(request):
# #     return fail(500, 'Internal server error')


























































# # """API views for Home, Listing and Profile. Response shapes match the Express controllers exactly."""
# # import math

# # from django.db.models import Case, IntegerField, When
# # from django.db import connection
# # from django.http import JsonResponse

# # from .auth import (REFRESH_COOKIE, authenticate, clear_session_cookies, hash_password, owner_access_block, rotate_session,
# #                    sha256, start_session, verify_password)
# # from .errors import ApiError
# # from .models import HIDDEN_SCHOOL_STATUSES, RATING_KEYS, Facility, Photo, RefreshSession, Review, School, User
# # from .middleware import fail
# # from .serializers import _clean, facility_json, photo_json, review_json, school_json, school_profile_json, user_json
# # from .validators import json_body, login_body, public_review_body, register_body, related_list_query, school_list_query
# # from django.utils import timezone


# # def ok(data, status=200, **extra) -> JsonResponse:
# #     return JsonResponse({'success': True, 'data': data, **extra}, status=status, json_dumps_params={'ensure_ascii': False})


# # def meta(total, page, limit) -> dict:
# #     return {'total': total, 'page': page, 'limit': limit, 'pages': max(1, math.ceil(total / limit))}


# # def route(request, handlers: dict, *args, **kwargs):
# #     h = handlers.get('GET' if request.method == 'HEAD' else request.method)
# #     if h is None:
# #         raise ApiError(405, f'Method not allowed: {request.method} {request.path}')
# #     return h(request, *args, **kwargs)


# # def is_admin(request) -> bool:
# #     u = request.get_user()
# #     return bool(u and u.role == 'admin')


# # # ----------------------------------------------------------------------------- schools
# # SCHOOL_SORTS = {
# #     'rating': ['rating', '-reviews', 'id'], '-rating': ['-rating', '-reviews', 'id'],
# #     'fee': ['fee_max', 'id'], '-fee': ['-fee_max', 'id'],
# #     'name': ['name', 'id'], '-name': ['-name', 'id'],
# #     'newest': ['-created_at', 'id'],
# #     'recommended': ['-pin_recommended','-rating','-reviews','id'],
# #     'fee-low': [Case(When(fee_max=0, then=1), default=0, output_field=IntegerField()), 'fee_max', 'id']
# # }


# # def published():
# #     """Only published schools (same list the Express $nin filter used)."""
# #     return School.objects.exclude(status__in=HIDDEN_SCHOOL_STATUSES)


# # def by_id_or_slug(qs, key: str):
# #     return qs.filter(id=int(key)) if key.isdigit() else qs.filter(slug=key)


# # def build_school_qs(q: dict):
# #     qs = published()
# #     if q['q']:
# #         from django.db.models import Q
# #         qs = qs.filter(Q(name__icontains=q['q']) | Q(city__icontains=q['q']) | Q(area__icontains=q['q']) | Q(state__icontains=q['q']))
# #     if q['city']:
# #         qs = qs.filter(city__iexact=q['city'])
# #     if q['state']:
# #         qs = qs.filter(state__iexact=q['state'])
# #     if q['type']:
# #         qs = qs.filter(type=q['type'])
# #     if q['board']:  # one of the boards equals the value, case-insensitive
# #         qs = qs.extra(where=['EXISTS (SELECT 1 FROM unnest("schools"."boards") b WHERE lower(b) = lower(%s))'], params=[q['board']])
# #     if q['gender']:
# #         qs = qs.filter(gender=q['gender'])
# #     if q['admissionsOpen'] is not None:
# #         qs = qs.filter(admissions_open=q['admissionsOpen'])
# #     if q['hostel'] is not None:
# #         qs = qs.filter(hostel=q['hostel'])
# #     # Fee range overlap; undisclosed (0) fees are excluded from minFee matches.
# #     if q['minFee'] is not None:
# #         qs = qs.filter(fee_max__gte=q['minFee'], fee_max__gt=0)
# #     if q['maxFee'] is not None:
# #         qs = qs.filter(fee_min__lte=q['maxFee'])
# #     return qs


# # def schools_list(request):
# #     return route(request, {'GET': _schools_list})


# # def _schools_list(request):
# #     q = school_list_query(request.GET)
# #     qs = build_school_qs(q)
# #     total = qs.count()
# #     start = (q['page'] - 1) * q['limit']
# #     items = qs.order_by(*SCHOOL_SORTS[q['sort']])[start:start + q['limit']]
# #     return ok([school_json(s) for s in items], meta=meta(total, q['page'], q['limit']))


# # def school_detail(request, key):
# #     return route(request, {'GET': _school_detail}, key)






# # def home_sections(request):
# #     return route(request, {'GET': _home_sections})


# # def _home_sections(request):
# #     """Curated home-page blocks from /admin/ > Home sections. Only live sections with at least one visible school are returned;
# #     the website falls back to its automatic rules for everything else."""
# #     from .models import HomeSection
# #     visible = set(published().values_list('id', flat=True))
# #     out = []
# #     for sec in HomeSection.objects.prefetch_related('items').order_by('sort_order', 'key'):
# #         if not sec.is_live():
# #             continue
# #         ids = [i.school_id for i in sec.items.all() if i.school_id in visible]
# #         if ids:
# #             out.append({'key': sec.key, 'title': sec.title, 'order': sec.sort_order, 'schoolIds': ids})
# #     resp = ok(out)
# #     resp['Cache-Control'] = 'public, max-age=1'
# #     return resp


















# # def _school_detail(request, key):
# #     school = by_id_or_slug(published(), key).first()
# #     if not school:
# #         raise ApiError(404, 'School not found')
# #     return ok(school_profile_json(school))


# # def school_or_404(key: str, *, any_status: bool = False) -> School:
# #     school = by_id_or_slug(School.objects if any_status else published(), key).first()
# #     if not school:
# #         raise ApiError(404, 'School not found')
# #     return school


# # # ----------------------------------------------------------------------------- review summary + profile
# # def _round_half_up(x: float) -> int:
# #     return math.floor(x + 0.5)  # JS Math.round


# # def review_summary(school_id: int) -> dict:
# #     rows = Review.objects.filter(school_id=school_id, status='published').values_list('rating', 'ratings')
# #     stars = {'1': 0, '2': 0, '3': 0, '4': 0, '5': 0}
# #     sums: dict[str, list[float]] = {}
# #     total, count = 0.0, 0
# #     for rating, ratings in rows:
# #         count += 1
# #         total += rating
# #         stars[str(min(5, max(1, _round_half_up(rating))))] += 1
# #         for p in RATING_KEYS:
# #             v = (ratings or {}).get(p)
# #             if isinstance(v, (int, float)) and not isinstance(v, bool):
# #                 acc = sums.setdefault(p, [0.0, 0])
# #                 acc[0] += v
# #                 acc[1] += 1
# #     r1 = lambda n: _clean(_round_half_up(n * 10) / 10)  # noqa: E731
# #     return {
# #         'count': count, 'average': r1(total / count) if count else 0, 'stars': stars,
# #         'parameters': {k: r1(s / n) for k, (s, n) in sums.items()},
# #     }


# # def school_profile(request, key):
# #     return route(request, {'GET': _school_profile}, key)


# # def _school_profile(request, key):
# #     # Published schools only, approved photos only, published reviews only (the Express version also returned drafts and pending photos).
# #     school = school_or_404(key)
# #     reviews = Review.objects.filter(school_id=school.id, status='published').order_by('-reviewed_on')[:100]
# #     facilities = Facility.objects.filter(school_id=school.id).order_by('group', 'sort_order', 'name')
# #     photos = Photo.objects.filter(school_id=school.id).exclude(status__in=['pending', 'rejected']).order_by('-is_cover', 'sort_order', 'id')
# #     return ok({
# #         'school': school_profile_json(school),
# #         'reviews': [review_json(r) for r in reviews],
# #         'facilities': [facility_json(f) for f in facilities],
# #         'photos': [photo_json(p) for p in photos],
# #         'reviewSummary': review_summary(school.id),
# #     })


# # # ----------------------------------------------------------------------------- reviews / facilities / photos
# # REVIEW_ORDER = {'oldest': ['reviewed_on'], 'helpful': ['-helpful', '-reviewed_on'], 'rating': ['rating', '-reviewed_on'],
# #                 '-rating': ['-rating', '-reviewed_on'], 'newest': ['-reviewed_on']}


# # def _page(qs, q, to_json):
# #     total = qs.count()
# #     start = (q['page'] - 1) * q['limit']
# #     return ok([to_json(o) for o in qs[start:start + q['limit']]], meta=meta(total, q['page'], q['limit']))


# # def _review_qs(request, q, school_id=None):
# #     qs = Review.objects.all()
# #     # Only admins may read unpublished reviews (the Express list endpoint let anyone ask for ?status=pending).
# #     status = q['status'] if (q['status'] and is_admin(request)) else 'published'
# #     qs = qs.filter(status=status)
# #     if q['minRating']:
# #         qs = qs.filter(rating__gte=q['minRating'])
# #     sid = school_id or q['schoolId']
# #     if sid:
# #         qs = qs.filter(school_id=sid)
# #     return qs.order_by(*REVIEW_ORDER[q['sort']], 'id')


# # def _facility_qs(q, school_id=None):
# #     qs = Facility.objects.all()
# #     if q['group']:
# #         qs = qs.filter(group=q['group'])
# #     sid = school_id or q['schoolId']
# #     if sid:
# #         qs = qs.filter(school_id=sid)
# #     return qs.order_by('group', 'sort_order', 'name')


# # def _photo_qs(q, school_id=None):
# #     qs = Photo.objects.exclude(status__in=['pending', 'rejected'])
# #     if q['category']:
# #         qs = qs.filter(category=q['category'])
# #     sid = school_id or q['schoolId']
# #     if sid:
# #         qs = qs.filter(school_id=sid)
# #     return qs.order_by('-is_cover', 'sort_order', 'id')


# # def reviews_list(request):
# #     return route(request, {'GET': lambda r: _page(_review_qs(r, related_list_query(r.GET)), related_list_query(r.GET), review_json)})


# # def facilities_list(request):
# #     return route(request, {'GET': lambda r: _page(_facility_qs(related_list_query(r.GET)), related_list_query(r.GET), facility_json)})


# # def photos_list(request):
# #     return route(request, {'GET': lambda r: _page(_photo_qs(related_list_query(r.GET)), related_list_query(r.GET), photo_json)})


# # def _pk(pk: str) -> int:
# #     if not pk.isdigit():
# #         raise ApiError(400, 'id must be a number')
# #     return int(pk)


# # def review_detail(request, pk):
# #     def get(r, pk):
# #         qs = Review.objects.filter(id=_pk(pk))
# #         if not is_admin(r):
# #             qs = qs.filter(status='published')
# #         o = qs.first()
# #         if not o:
# #             raise ApiError(404, 'Review not found')
# #         return ok(review_json(o))
# #     return route(request, {'GET': get}, pk)


# # def facility_detail(request, pk):
# #     def get(r, pk):
# #         o = Facility.objects.filter(id=_pk(pk)).first()
# #         if not o:
# #             raise ApiError(404, 'Facility not found')
# #         return ok(facility_json(o))
# #     return route(request, {'GET': get}, pk)


# # def photo_detail(request, pk):
# #     def get(r, pk):
# #         qs = Photo.objects.filter(id=_pk(pk))
# #         if not is_admin(r):
# #             qs = qs.exclude(status__in=['pending', 'rejected'])
# #         o = qs.first()
# #         if not o:
# #             raise ApiError(404, 'Photo not found')
# #         return ok(photo_json(o))
# #     return route(request, {'GET': get}, pk)


# # def _school_id(key: str) -> int:
# #     return school_or_404(key).id


# # def school_reviews(request, key):
# #     def get(r, key):
# #         q = related_list_query(r.GET)
# #         return _page(_review_qs(r, q, _school_id(key)), q, review_json)

# #     def post(r, key):  # parents may post reviews; held as "pending" until an admin publishes them
# #         body = public_review_body(json_body(r))
# #         review = Review.objects.create(school_id=_school_id(key), **body)
# #         return ok(review_json(review), status=201)
# #     return route(request, {'GET': get, 'POST': post}, key)


# # def school_facilities(request, key):
# #     def get(r, key):
# #         q = related_list_query(r.GET)
# #         return _page(_facility_qs(q, _school_id(key)), q, facility_json)
# #     return route(request, {'GET': get}, key)


# # def school_photos(request, key):
# #     def get(r, key):
# #         q = related_list_query(r.GET)
# #         return _page(_photo_qs(q, _school_id(key)), q, photo_json)
# #     return route(request, {'GET': get}, key)


# # # ----------------------------------------------------------------------------- health + auth
# # def health(request):
# #     try:
# #         connection.ensure_connection()
# #         db = 'connected'
# #     except Exception:  # noqa: BLE001
# #         db = 'disconnected'
# #     return JsonResponse({'success': True, 'status': 'ok', 'db': db})


# # _failed_logins: dict[str, list[float]] = {}  # ip -> timestamps of FAILED sign-ins (successes never count)


# # def _login_throttled(ip: str, record: bool = False) -> bool:
# #     import time
# #     now = time.monotonic()
# #     hits = [t for t in _failed_logins.get(ip, []) if now - t < 900]
# #     if record:
# #         hits.append(now)
# #     _failed_logins[ip] = hits
# #     return len(hits) >= 15


# # def auth_register(request):
# #     def post(r):
# #         raw = json_body(r)
# #         b = register_body(raw)
# #         if User.objects.filter(email=b['email']).exists():
# #             raise ApiError(409, 'An account with this email already exists')
# #         from .signup_codes import consume_proof, read_proof  # email authentication: the 6-digit code must have been verified first
# #         vid = read_proof(raw.get('emailProof'), 'email', b['email'])
# #         if not vid or not consume_proof(vid, 'email', b['email']):
# #             raise ApiError(400, 'Verify your email first', {'emailProof': ['Verify your email with the 6-digit code we send you']})
# #         user = User.objects.create(first_name=b['firstName'], last_name=b['lastName'], class_applying=b['classApplying'], email=b['email'],
# #                                    phone=b['phone'], role='parent', email_verified=True, password_hash=hash_password(b['password']))
# #         resp = ok(user_json(user), status=201)
# #         start_session(r, resp, user)
# #         return resp
# #     return route(request, {'POST': post})


# # def auth_login(request):
# #     def post(r):
# #         from .middleware import client_ip
# #         ip = client_ip(r)
# #         if _login_throttled(ip):
# #             return fail(429, 'Too many failed sign-in attempts. Please wait 15 minutes and try again.')
# #         b = login_body(json_body(r))
# #         user = User.objects.filter(email=b['email']).first()
# #         good = bool(user and user.password_hash and verify_password(user.password_hash, b['password']))
# #         if not good:  # same message for unknown email and wrong password
# #             _login_throttled(ip, record=True)
# #             raise ApiError(401, 'Incorrect email or password')
# #         if user.status != 'active':
# #             raise ApiError(403, 'This account is not active')
# #         if b['portal'] == 'owner' and user.role != 'school_owner':
# #             raise ApiError(403, 'This sign in is only for school owners. Please use the main sign in page.')
# #         if user.role == 'school_owner':
# #             blocked = owner_access_block(user.id)
# #             if blocked:
# #                 raise ApiError(403, blocked)
# #         user.last_login_at = timezone.now()
# #         user.save(update_fields=['last_login_at'])
# #         resp = ok(user_json(user))
# #         start_session(r, resp, user)
# #         return resp
# #     return route(request, {'POST': post})


# # def auth_refresh(request):
# #     def post(r):
# #         token = r.COOKIES.get(REFRESH_COOKIE)
# #         old = rotate_session(token) if token else None
# #         user = User.objects.filter(pk=old.user_id).first() if old else None
# #         if not old or not user or user.status != 'active' or (user.role == 'school_owner' and owner_access_block(user.id)):
# #             resp = fail(401, 'Session expired')
# #             clear_session_cookies(resp)
# #             return resp
# #         resp = ok(user_json(user))
# #         start_session(r, resp, user, old.family_id)
# #         return resp
# #     return route(request, {'POST': post})


# # def auth_me(request):
# #     return route(request, {'GET': lambda r: ok(user_json(authenticate(r)))})


# # def auth_logout(request):
# #     def post(r):
# #         token = r.COOKIES.get(REFRESH_COOKIE)
# #         if token:
# #             RefreshSession.objects.filter(token_hash=sha256(token)).update(revoked_at=timezone.now())
# #         resp = JsonResponse({'success': True})
# #         clear_session_cookies(resp)
# #         return resp
# #     return route(request, {'POST': post})


# # # ----------------------------------------------------------------------------- fallbacks
# # def not_found(request, exception=None):
# #     return fail(404, f'Route not found: {request.method} {request.get_full_path()}')


# # def server_error(request):
# #     return fail(500, 'Internal server error')



































































# """API views for Home, Listing and Profile. Response shapes match the Express controllers exactly."""
# import math

# from django.db.models import Case, IntegerField, When
# from django.db import connection
# from django.http import JsonResponse

# from .auth import (REFRESH_COOKIE, authenticate, clear_session_cookies, hash_password, owner_access_block, rotate_session,
#                    sha256, start_session, verify_password)
# from .errors import ApiError
# from .models import HIDDEN_SCHOOL_STATUSES, RATING_KEYS, Facility, Photo, RefreshSession, Review, School, User
# from .middleware import fail
# from .serializers import LIGHT_SCHOOL_FIELDS, _clean, facility_json, photo_json, review_json, school_json, school_light_json, school_profile_json, user_json
# from .validators import json_body, login_body, public_review_body, register_body, related_list_query, school_list_query
# from django.utils import timezone


# def ok(data, status=200, **extra) -> JsonResponse:
#     return JsonResponse({'success': True, 'data': data, **extra}, status=status, json_dumps_params={'ensure_ascii': False})


# def meta(total, page, limit) -> dict:
#     return {'total': total, 'page': page, 'limit': limit, 'pages': max(1, math.ceil(total / limit))}


# def route(request, handlers: dict, *args, **kwargs):
#     h = handlers.get('GET' if request.method == 'HEAD' else request.method)
#     if h is None:
#         raise ApiError(405, f'Method not allowed: {request.method} {request.path}')
#     return h(request, *args, **kwargs)


# def is_admin(request) -> bool:
#     u = request.get_user()
#     return bool(u and u.role == 'admin')


# # ----------------------------------------------------------------------------- schools
# SCHOOL_SORTS = {
#     'rating': ['rating', '-reviews', 'id'], '-rating': ['-rating', '-reviews', 'id'],
#     'fee': ['fee_max', 'id'], '-fee': ['-fee_max', 'id'],
#     'name': ['name', 'id'], '-name': ['-name', 'id'],
#     'newest': ['-created_at', 'id'],
#     'recommended': ['-pin_recommended','-rating','-reviews','id'],
#     'fee-low': [Case(When(fee_max=0, then=1), default=0, output_field=IntegerField()), 'fee_max', 'id']
# }


# def published():
#     """Only published schools (same list the Express $nin filter used)."""
#     return School.objects.exclude(status__in=HIDDEN_SCHOOL_STATUSES)


# def by_id_or_slug(qs, key: str):
#     return qs.filter(id=int(key)) if key.isdigit() else qs.filter(slug=key)


# def build_school_qs(q: dict):
#     qs = published()
#     if q['q']:
#         from django.db.models import Q
#         qs = qs.filter(Q(name__icontains=q['q']) | Q(city__icontains=q['q']) | Q(area__icontains=q['q']) | Q(state__icontains=q['q']))
#     if q['city']:
#         qs = qs.filter(city__iexact=q['city'])
#     if q['state']:
#         qs = qs.filter(state__iexact=q['state'])
#     if q['type']:
#         qs = qs.filter(type=q['type'])
#     if q['board']:  # one of the boards equals the value, case-insensitive
#         qs = qs.extra(where=['EXISTS (SELECT 1 FROM unnest("schools"."boards") b WHERE lower(b) = lower(%s))'], params=[q['board']])
#     if q['gender']:
#         qs = qs.filter(gender=q['gender'])
#     if q['admissionsOpen'] is not None:
#         qs = qs.filter(admissions_open=q['admissionsOpen'])
#     if q['hostel'] is not None:
#         qs = qs.filter(hostel=q['hostel'])
#     # Fee range overlap; undisclosed (0) fees are excluded from minFee matches.
#     if q['minFee'] is not None:
#         qs = qs.filter(fee_max__gte=q['minFee'], fee_max__gt=0)
#     if q['maxFee'] is not None:
#         qs = qs.filter(fee_min__lte=q['maxFee'])
#     return qs


# def schools_list(request):
#     return route(request, {'GET': _schools_list})


# def _schools_list(request):
#     q = school_list_query(request.GET)
#     light = request.GET.get('light') == '1'   # ?light=1 -> card fields only, up to 300 per page (home / browse pages)
#     if not light:
#         q['limit'] = min(q['limit'], 100)     # the full record keeps its old cap of 100
#     qs = build_school_qs(q).order_by(*SCHOOL_SORTS[q['sort']])
#     total = qs.count()
#     start = (q['page'] - 1) * q['limit']
#     if light:
#         items = qs.only(*LIGHT_SCHOOL_FIELDS)[start:start + q['limit']]   # skips the big text/JSON columns in SQL
#         resp = ok([school_light_json(s) for s in items], meta=meta(total, q['page'], q['limit']))
#         resp['Cache-Control'] = 'public, max-age=60, stale-while-revalidate=300'
#         return resp
#     items = qs[start:start + q['limit']]
#     return ok([school_json(s) for s in items], meta=meta(total, q['page'], q['limit']))


# def school_detail(request, key):
#     return route(request, {'GET': _school_detail}, key)






# def home_sections(request):
#     return route(request, {'GET': _home_sections})


# def _home_sections(request):
#     """Curated home-page blocks from /admin/ > Home sections. Only live sections with at least one visible school are returned;
#     the website falls back to its automatic rules for everything else."""
#     from .models import HomeSection
#     visible = set(published().values_list('id', flat=True))
#     out = []
#     for sec in HomeSection.objects.prefetch_related('items').order_by('sort_order', 'key'):
#         if not sec.is_live():
#             continue
#         ids = [i.school_id for i in sec.items.all() if i.school_id in visible]
#         if ids:
#             out.append({'key': sec.key, 'title': sec.title, 'order': sec.sort_order, 'schoolIds': ids})
#     resp = ok(out)
#     resp['Cache-Control'] = 'public, max-age=1'
#     return resp


















# def _school_detail(request, key):
#     school = by_id_or_slug(published(), key).first()
#     if not school:
#         raise ApiError(404, 'School not found')
#     return ok(school_profile_json(school))


# def school_or_404(key: str, *, any_status: bool = False) -> School:
#     school = by_id_or_slug(School.objects if any_status else published(), key).first()
#     if not school:
#         raise ApiError(404, 'School not found')
#     return school


# # ----------------------------------------------------------------------------- review summary + profile
# def _round_half_up(x: float) -> int:
#     return math.floor(x + 0.5)  # JS Math.round


# def review_summary(school_id: int) -> dict:
#     rows = Review.objects.filter(school_id=school_id, status='published').values_list('rating', 'ratings')
#     stars = {'1': 0, '2': 0, '3': 0, '4': 0, '5': 0}
#     sums: dict[str, list[float]] = {}
#     total, count = 0.0, 0
#     for rating, ratings in rows:
#         count += 1
#         total += rating
#         stars[str(min(5, max(1, _round_half_up(rating))))] += 1
#         for p in RATING_KEYS:
#             v = (ratings or {}).get(p)
#             if isinstance(v, (int, float)) and not isinstance(v, bool):
#                 acc = sums.setdefault(p, [0.0, 0])
#                 acc[0] += v
#                 acc[1] += 1
#     r1 = lambda n: _clean(_round_half_up(n * 10) / 10)  # noqa: E731
#     return {
#         'count': count, 'average': r1(total / count) if count else 0, 'stars': stars,
#         'parameters': {k: r1(s / n) for k, (s, n) in sums.items()},
#     }


# def school_profile(request, key):
#     return route(request, {'GET': _school_profile}, key)


# def _school_profile(request, key):
#     # Published schools only, approved photos only, published reviews only (the Express version also returned drafts and pending photos).
#     school = school_or_404(key)
#     reviews = Review.objects.filter(school_id=school.id, status='published').order_by('-reviewed_on')[:100]
#     facilities = Facility.objects.filter(school_id=school.id).order_by('group', 'sort_order', 'name')
#     photos = Photo.objects.filter(school_id=school.id).exclude(status__in=['pending', 'rejected']).order_by('-is_cover', 'sort_order', 'id')
#     return ok({
#         'school': school_profile_json(school),
#         'reviews': [review_json(r) for r in reviews],
#         'facilities': [facility_json(f) for f in facilities],
#         'photos': [photo_json(p) for p in photos],
#         'reviewSummary': review_summary(school.id),
#     })


# # ----------------------------------------------------------------------------- reviews / facilities / photos
# REVIEW_ORDER = {'oldest': ['reviewed_on'], 'helpful': ['-helpful', '-reviewed_on'], 'rating': ['rating', '-reviewed_on'],
#                 '-rating': ['-rating', '-reviewed_on'], 'newest': ['-reviewed_on']}


# def _page(qs, q, to_json):
#     total = qs.count()
#     start = (q['page'] - 1) * q['limit']
#     return ok([to_json(o) for o in qs[start:start + q['limit']]], meta=meta(total, q['page'], q['limit']))


# def _review_qs(request, q, school_id=None):
#     qs = Review.objects.all()
#     # Only admins may read unpublished reviews (the Express list endpoint let anyone ask for ?status=pending).
#     status = q['status'] if (q['status'] and is_admin(request)) else 'published'
#     qs = qs.filter(status=status)
#     if q['minRating']:
#         qs = qs.filter(rating__gte=q['minRating'])
#     sid = school_id or q['schoolId']
#     if sid:
#         qs = qs.filter(school_id=sid)
#     return qs.order_by(*REVIEW_ORDER[q['sort']], 'id')


# def _facility_qs(q, school_id=None):
#     qs = Facility.objects.all()
#     if q['group']:
#         qs = qs.filter(group=q['group'])
#     sid = school_id or q['schoolId']
#     if sid:
#         qs = qs.filter(school_id=sid)
#     return qs.order_by('group', 'sort_order', 'name')


# def _photo_qs(q, school_id=None):
#     qs = Photo.objects.exclude(status__in=['pending', 'rejected'])
#     if q['category']:
#         qs = qs.filter(category=q['category'])
#     sid = school_id or q['schoolId']
#     if sid:
#         qs = qs.filter(school_id=sid)
#     return qs.order_by('-is_cover', 'sort_order', 'id')


# def reviews_list(request):
#     return route(request, {'GET': lambda r: _page(_review_qs(r, related_list_query(r.GET)), related_list_query(r.GET), review_json)})


# def facilities_list(request):
#     return route(request, {'GET': lambda r: _page(_facility_qs(related_list_query(r.GET)), related_list_query(r.GET), facility_json)})


# def photos_list(request):
#     return route(request, {'GET': lambda r: _page(_photo_qs(related_list_query(r.GET)), related_list_query(r.GET), photo_json)})


# def _pk(pk: str) -> int:
#     if not pk.isdigit():
#         raise ApiError(400, 'id must be a number')
#     return int(pk)


# def review_detail(request, pk):
#     def get(r, pk):
#         qs = Review.objects.filter(id=_pk(pk))
#         if not is_admin(r):
#             qs = qs.filter(status='published')
#         o = qs.first()
#         if not o:
#             raise ApiError(404, 'Review not found')
#         return ok(review_json(o))
#     return route(request, {'GET': get}, pk)


# def facility_detail(request, pk):
#     def get(r, pk):
#         o = Facility.objects.filter(id=_pk(pk)).first()
#         if not o:
#             raise ApiError(404, 'Facility not found')
#         return ok(facility_json(o))
#     return route(request, {'GET': get}, pk)


# def photo_detail(request, pk):
#     def get(r, pk):
#         qs = Photo.objects.filter(id=_pk(pk))
#         if not is_admin(r):
#             qs = qs.exclude(status__in=['pending', 'rejected'])
#         o = qs.first()
#         if not o:
#             raise ApiError(404, 'Photo not found')
#         return ok(photo_json(o))
#     return route(request, {'GET': get}, pk)


# def _school_id(key: str) -> int:
#     return school_or_404(key).id


# def school_reviews(request, key):
#     def get(r, key):
#         q = related_list_query(r.GET)
#         return _page(_review_qs(r, q, _school_id(key)), q, review_json)

#     def post(r, key):  # parents may post reviews; held as "pending" until an admin publishes them
#         body = public_review_body(json_body(r))
#         review = Review.objects.create(school_id=_school_id(key), **body)
#         return ok(review_json(review), status=201)
#     return route(request, {'GET': get, 'POST': post}, key)


# def school_facilities(request, key):
#     def get(r, key):
#         q = related_list_query(r.GET)
#         return _page(_facility_qs(q, _school_id(key)), q, facility_json)
#     return route(request, {'GET': get}, key)


# def school_photos(request, key):
#     def get(r, key):
#         q = related_list_query(r.GET)
#         return _page(_photo_qs(q, _school_id(key)), q, photo_json)
#     return route(request, {'GET': get}, key)


# # ----------------------------------------------------------------------------- health + auth
# def health(request):
#     try:
#         connection.ensure_connection()
#         db = 'connected'
#     except Exception:  # noqa: BLE001
#         db = 'disconnected'
#     return JsonResponse({'success': True, 'status': 'ok', 'db': db})


# _failed_logins: dict[str, list[float]] = {}  # ip -> timestamps of FAILED sign-ins (successes never count)


# def _login_throttled(ip: str, record: bool = False) -> bool:
#     import time
#     now = time.monotonic()
#     hits = [t for t in _failed_logins.get(ip, []) if now - t < 900]
#     if record:
#         hits.append(now)
#     _failed_logins[ip] = hits
#     return len(hits) >= 15


# def auth_register(request):
#     def post(r):
#         raw = json_body(r)
#         b = register_body(raw)
#         if User.objects.filter(email=b['email']).exists():
#             raise ApiError(409, 'An account with this email already exists')
#         from .signup_codes import consume_proof, read_proof  # email authentication: the 6-digit code must have been verified first
#         vid = read_proof(raw.get('emailProof'), 'email', b['email'])
#         if not vid or not consume_proof(vid, 'email', b['email']):
#             raise ApiError(400, 'Verify your email first', {'emailProof': ['Verify your email with the 6-digit code we send you']})
#         user = User.objects.create(first_name=b['firstName'], last_name=b['lastName'], class_applying=b['classApplying'], email=b['email'],
#                                    phone=b['phone'], role='parent', email_verified=True, password_hash=hash_password(b['password']))
#         resp = ok(user_json(user), status=201)
#         start_session(r, resp, user)
#         return resp
#     return route(request, {'POST': post})


# def auth_login(request):
#     def post(r):
#         from .middleware import client_ip
#         ip = client_ip(r)
#         if _login_throttled(ip):
#             return fail(429, 'Too many failed sign-in attempts. Please wait 15 minutes and try again.')
#         b = login_body(json_body(r))
#         user = User.objects.filter(email=b['email']).first()
#         good = bool(user and user.password_hash and verify_password(user.password_hash, b['password']))
#         if not good:  # same message for unknown email and wrong password
#             _login_throttled(ip, record=True)
#             raise ApiError(401, 'Incorrect email or password')
#         if user.role == 'admin':  # administrators sign in only at /super-admin/login (captcha, lockout, audit)
#             _login_throttled(ip, record=True)
#             raise ApiError(401, 'Incorrect email or password')
#         if user.status != 'active':
#             raise ApiError(403, 'This account is not active')
#         if b['portal'] == 'owner' and user.role != 'school_owner':
#             raise ApiError(403, 'This sign in is only for school owners. Please use the main sign in page.')
#         if user.role == 'school_owner':
#             blocked = owner_access_block(user.id)
#             if blocked:
#                 raise ApiError(403, blocked)
#         user.last_login_at = timezone.now()
#         user.save(update_fields=['last_login_at'])
#         resp = ok(user_json(user))
#         start_session(r, resp, user)
#         return resp
#     return route(request, {'POST': post})


# def auth_refresh(request):
#     def post(r):
#         token = r.COOKIES.get(REFRESH_COOKIE)
#         old = rotate_session(token) if token else None
#         user = User.objects.filter(pk=old.user_id).first() if old else None
#         if not old or not user or user.status != 'active' or (user.role == 'school_owner' and owner_access_block(user.id)):
#             resp = fail(401, 'Session expired')
#             clear_session_cookies(resp)
#             return resp
#         resp = ok(user_json(user))
#         start_session(r, resp, user, old.family_id)
#         return resp
#     return route(request, {'POST': post})


# def auth_me(request):
#     return route(request, {'GET': lambda r: ok(user_json(authenticate(r)))})


# def auth_logout(request):
#     def post(r):
#         token = r.COOKIES.get(REFRESH_COOKIE)
#         if token:
#             RefreshSession.objects.filter(token_hash=sha256(token)).update(revoked_at=timezone.now())
#         resp = JsonResponse({'success': True})
#         clear_session_cookies(resp)
#         return resp
#     return route(request, {'POST': post})


# # ----------------------------------------------------------------------------- fallbacks
# def not_found(request, exception=None):
#     return fail(404, f'Route not found: {request.method} {request.get_full_path()}')


# def server_error(request):
#     return fail(500, 'Internal server error')




































# """API views for Home, Listing and Profile. Response shapes match the Express controllers exactly."""
# import math

# from django.db.models import Case, IntegerField, When
# from django.db import connection
# from django.http import JsonResponse

# from .auth import (REFRESH_COOKIE, authenticate, clear_session_cookies, hash_password, owner_access_block, rotate_session,
#                    sha256, start_session, verify_password)
# from .errors import ApiError
# from .models import HIDDEN_SCHOOL_STATUSES, RATING_KEYS, Facility, Photo, RefreshSession, Review, School, User
# from .middleware import fail
# from .serializers import _clean, facility_json, photo_json, review_json, school_json, school_profile_json, user_json
# from .validators import json_body, login_body, public_review_body, register_body, related_list_query, school_list_query
# from django.utils import timezone


# def ok(data, status=200, **extra) -> JsonResponse:
#     return JsonResponse({'success': True, 'data': data, **extra}, status=status, json_dumps_params={'ensure_ascii': False})


# def meta(total, page, limit) -> dict:
#     return {'total': total, 'page': page, 'limit': limit, 'pages': max(1, math.ceil(total / limit))}


# def route(request, handlers: dict, *args, **kwargs):
#     h = handlers.get('GET' if request.method == 'HEAD' else request.method)
#     if h is None:
#         raise ApiError(405, f'Method not allowed: {request.method} {request.path}')
#     return h(request, *args, **kwargs)


# def is_admin(request) -> bool:
#     u = request.get_user()
#     return bool(u and u.role == 'admin')


# # ----------------------------------------------------------------------------- schools
# SCHOOL_SORTS = {
#     'rating': ['rating', '-reviews', 'id'], '-rating': ['-rating', '-reviews', 'id'],
#     'fee': ['fee_max', 'id'], '-fee': ['-fee_max', 'id'],
#     'name': ['name', 'id'], '-name': ['-name', 'id'],
#     'newest': ['-created_at', 'id'],
#     'recommended': ['-pin_recommended','-rating','-reviews','id'],
#     'fee-low': [Case(When(fee_max=0, then=1), default=0, output_field=IntegerField()), 'fee_max', 'id']
# }


# def published():
#     """Only published schools (same list the Express $nin filter used)."""
#     return School.objects.exclude(status__in=HIDDEN_SCHOOL_STATUSES)


# def by_id_or_slug(qs, key: str):
#     return qs.filter(id=int(key)) if key.isdigit() else qs.filter(slug=key)


# def build_school_qs(q: dict):
#     qs = published()
#     if q['q']:
#         from django.db.models import Q
#         qs = qs.filter(Q(name__icontains=q['q']) | Q(city__icontains=q['q']) | Q(area__icontains=q['q']) | Q(state__icontains=q['q']))
#     if q['city']:
#         qs = qs.filter(city__iexact=q['city'])
#     if q['state']:
#         qs = qs.filter(state__iexact=q['state'])
#     if q['type']:
#         qs = qs.filter(type=q['type'])
#     if q['board']:  # one of the boards equals the value, case-insensitive
#         qs = qs.extra(where=['EXISTS (SELECT 1 FROM unnest("schools"."boards") b WHERE lower(b) = lower(%s))'], params=[q['board']])
#     if q['gender']:
#         qs = qs.filter(gender=q['gender'])
#     if q['admissionsOpen'] is not None:
#         qs = qs.filter(admissions_open=q['admissionsOpen'])
#     if q['hostel'] is not None:
#         qs = qs.filter(hostel=q['hostel'])
#     # Fee range overlap; undisclosed (0) fees are excluded from minFee matches.
#     if q['minFee'] is not None:
#         qs = qs.filter(fee_max__gte=q['minFee'], fee_max__gt=0)
#     if q['maxFee'] is not None:
#         qs = qs.filter(fee_min__lte=q['maxFee'])
#     return qs


# def schools_list(request):
#     return route(request, {'GET': _schools_list})


# def _schools_list(request):
#     q = school_list_query(request.GET)
#     qs = build_school_qs(q)
#     total = qs.count()
#     start = (q['page'] - 1) * q['limit']
#     items = qs.order_by(*SCHOOL_SORTS[q['sort']])[start:start + q['limit']]
#     return ok([school_json(s) for s in items], meta=meta(total, q['page'], q['limit']))


# def school_detail(request, key):
#     return route(request, {'GET': _school_detail}, key)






# def home_sections(request):
#     return route(request, {'GET': _home_sections})


# def _home_sections(request):
#     """Curated home-page blocks from /admin/ > Home sections. Only live sections with at least one visible school are returned;
#     the website falls back to its automatic rules for everything else."""
#     from .models import HomeSection
#     visible = set(published().values_list('id', flat=True))
#     out = []
#     for sec in HomeSection.objects.prefetch_related('items').order_by('sort_order', 'key'):
#         if not sec.is_live():
#             continue
#         ids = [i.school_id for i in sec.items.all() if i.school_id in visible]
#         if ids:
#             out.append({'key': sec.key, 'title': sec.title, 'order': sec.sort_order, 'schoolIds': ids})
#     resp = ok(out)
#     resp['Cache-Control'] = 'public, max-age=1'
#     return resp


















# def _school_detail(request, key):
#     school = by_id_or_slug(published(), key).first()
#     if not school:
#         raise ApiError(404, 'School not found')
#     return ok(school_profile_json(school))


# def school_or_404(key: str, *, any_status: bool = False) -> School:
#     school = by_id_or_slug(School.objects if any_status else published(), key).first()
#     if not school:
#         raise ApiError(404, 'School not found')
#     return school


# # ----------------------------------------------------------------------------- review summary + profile
# def _round_half_up(x: float) -> int:
#     return math.floor(x + 0.5)  # JS Math.round


# def review_summary(school_id: int) -> dict:
#     rows = Review.objects.filter(school_id=school_id, status='published').values_list('rating', 'ratings')
#     stars = {'1': 0, '2': 0, '3': 0, '4': 0, '5': 0}
#     sums: dict[str, list[float]] = {}
#     total, count = 0.0, 0
#     for rating, ratings in rows:
#         count += 1
#         total += rating
#         stars[str(min(5, max(1, _round_half_up(rating))))] += 1
#         for p in RATING_KEYS:
#             v = (ratings or {}).get(p)
#             if isinstance(v, (int, float)) and not isinstance(v, bool):
#                 acc = sums.setdefault(p, [0.0, 0])
#                 acc[0] += v
#                 acc[1] += 1
#     r1 = lambda n: _clean(_round_half_up(n * 10) / 10)  # noqa: E731
#     return {
#         'count': count, 'average': r1(total / count) if count else 0, 'stars': stars,
#         'parameters': {k: r1(s / n) for k, (s, n) in sums.items()},
#     }


# def school_profile(request, key):
#     return route(request, {'GET': _school_profile}, key)


# def _school_profile(request, key):
#     # Published schools only, approved photos only, published reviews only (the Express version also returned drafts and pending photos).
#     school = school_or_404(key)
#     reviews = Review.objects.filter(school_id=school.id, status='published').order_by('-reviewed_on')[:100]
#     facilities = Facility.objects.filter(school_id=school.id).order_by('group', 'sort_order', 'name')
#     photos = Photo.objects.filter(school_id=school.id).exclude(status__in=['pending', 'rejected']).order_by('-is_cover', 'sort_order', 'id')
#     return ok({
#         'school': school_profile_json(school),
#         'reviews': [review_json(r) for r in reviews],
#         'facilities': [facility_json(f) for f in facilities],
#         'photos': [photo_json(p) for p in photos],
#         'reviewSummary': review_summary(school.id),
#     })


# # ----------------------------------------------------------------------------- reviews / facilities / photos
# REVIEW_ORDER = {'oldest': ['reviewed_on'], 'helpful': ['-helpful', '-reviewed_on'], 'rating': ['rating', '-reviewed_on'],
#                 '-rating': ['-rating', '-reviewed_on'], 'newest': ['-reviewed_on']}


# def _page(qs, q, to_json):
#     total = qs.count()
#     start = (q['page'] - 1) * q['limit']
#     return ok([to_json(o) for o in qs[start:start + q['limit']]], meta=meta(total, q['page'], q['limit']))


# def _review_qs(request, q, school_id=None):
#     qs = Review.objects.all()
#     # Only admins may read unpublished reviews (the Express list endpoint let anyone ask for ?status=pending).
#     status = q['status'] if (q['status'] and is_admin(request)) else 'published'
#     qs = qs.filter(status=status)
#     if q['minRating']:
#         qs = qs.filter(rating__gte=q['minRating'])
#     sid = school_id or q['schoolId']
#     if sid:
#         qs = qs.filter(school_id=sid)
#     return qs.order_by(*REVIEW_ORDER[q['sort']], 'id')


# def _facility_qs(q, school_id=None):
#     qs = Facility.objects.all()
#     if q['group']:
#         qs = qs.filter(group=q['group'])
#     sid = school_id or q['schoolId']
#     if sid:
#         qs = qs.filter(school_id=sid)
#     return qs.order_by('group', 'sort_order', 'name')


# def _photo_qs(q, school_id=None):
#     qs = Photo.objects.exclude(status__in=['pending', 'rejected'])
#     if q['category']:
#         qs = qs.filter(category=q['category'])
#     sid = school_id or q['schoolId']
#     if sid:
#         qs = qs.filter(school_id=sid)
#     return qs.order_by('-is_cover', 'sort_order', 'id')


# def reviews_list(request):
#     return route(request, {'GET': lambda r: _page(_review_qs(r, related_list_query(r.GET)), related_list_query(r.GET), review_json)})


# def facilities_list(request):
#     return route(request, {'GET': lambda r: _page(_facility_qs(related_list_query(r.GET)), related_list_query(r.GET), facility_json)})


# def photos_list(request):
#     return route(request, {'GET': lambda r: _page(_photo_qs(related_list_query(r.GET)), related_list_query(r.GET), photo_json)})


# def _pk(pk: str) -> int:
#     if not pk.isdigit():
#         raise ApiError(400, 'id must be a number')
#     return int(pk)


# def review_detail(request, pk):
#     def get(r, pk):
#         qs = Review.objects.filter(id=_pk(pk))
#         if not is_admin(r):
#             qs = qs.filter(status='published')
#         o = qs.first()
#         if not o:
#             raise ApiError(404, 'Review not found')
#         return ok(review_json(o))
#     return route(request, {'GET': get}, pk)


# def facility_detail(request, pk):
#     def get(r, pk):
#         o = Facility.objects.filter(id=_pk(pk)).first()
#         if not o:
#             raise ApiError(404, 'Facility not found')
#         return ok(facility_json(o))
#     return route(request, {'GET': get}, pk)


# def photo_detail(request, pk):
#     def get(r, pk):
#         qs = Photo.objects.filter(id=_pk(pk))
#         if not is_admin(r):
#             qs = qs.exclude(status__in=['pending', 'rejected'])
#         o = qs.first()
#         if not o:
#             raise ApiError(404, 'Photo not found')
#         return ok(photo_json(o))
#     return route(request, {'GET': get}, pk)


# def _school_id(key: str) -> int:
#     return school_or_404(key).id


# def school_reviews(request, key):
#     def get(r, key):
#         q = related_list_query(r.GET)
#         return _page(_review_qs(r, q, _school_id(key)), q, review_json)

#     def post(r, key):  # parents may post reviews; held as "pending" until an admin publishes them
#         body = public_review_body(json_body(r))
#         review = Review.objects.create(school_id=_school_id(key), **body)
#         return ok(review_json(review), status=201)
#     return route(request, {'GET': get, 'POST': post}, key)


# def school_facilities(request, key):
#     def get(r, key):
#         q = related_list_query(r.GET)
#         return _page(_facility_qs(q, _school_id(key)), q, facility_json)
#     return route(request, {'GET': get}, key)


# def school_photos(request, key):
#     def get(r, key):
#         q = related_list_query(r.GET)
#         return _page(_photo_qs(q, _school_id(key)), q, photo_json)
#     return route(request, {'GET': get}, key)


# # ----------------------------------------------------------------------------- health + auth
# def health(request):
#     try:
#         connection.ensure_connection()
#         db = 'connected'
#     except Exception:  # noqa: BLE001
#         db = 'disconnected'
#     return JsonResponse({'success': True, 'status': 'ok', 'db': db})


# _failed_logins: dict[str, list[float]] = {}  # ip -> timestamps of FAILED sign-ins (successes never count)


# def _login_throttled(ip: str, record: bool = False) -> bool:
#     import time
#     now = time.monotonic()
#     hits = [t for t in _failed_logins.get(ip, []) if now - t < 900]
#     if record:
#         hits.append(now)
#     _failed_logins[ip] = hits
#     return len(hits) >= 15


# def auth_register(request):
#     def post(r):
#         raw = json_body(r)
#         b = register_body(raw)
#         if User.objects.filter(email=b['email']).exists():
#             raise ApiError(409, 'An account with this email already exists')
#         from .signup_codes import consume_proof, read_proof  # email authentication: the 6-digit code must have been verified first
#         vid = read_proof(raw.get('emailProof'), 'email', b['email'])
#         if not vid or not consume_proof(vid, 'email', b['email']):
#             raise ApiError(400, 'Verify your email first', {'emailProof': ['Verify your email with the 6-digit code we send you']})
#         user = User.objects.create(first_name=b['firstName'], last_name=b['lastName'], class_applying=b['classApplying'], email=b['email'],
#                                    phone=b['phone'], role='parent', email_verified=True, password_hash=hash_password(b['password']))
#         resp = ok(user_json(user), status=201)
#         start_session(r, resp, user)
#         return resp
#     return route(request, {'POST': post})


# def auth_login(request):
#     def post(r):
#         from .middleware import client_ip
#         ip = client_ip(r)
#         if _login_throttled(ip):
#             return fail(429, 'Too many failed sign-in attempts. Please wait 15 minutes and try again.')
#         b = login_body(json_body(r))
#         user = User.objects.filter(email=b['email']).first()
#         good = bool(user and user.password_hash and verify_password(user.password_hash, b['password']))
#         if not good:  # same message for unknown email and wrong password
#             _login_throttled(ip, record=True)
#             raise ApiError(401, 'Incorrect email or password')
#         if user.status != 'active':
#             raise ApiError(403, 'This account is not active')
#         if b['portal'] == 'owner' and user.role != 'school_owner':
#             raise ApiError(403, 'This sign in is only for school owners. Please use the main sign in page.')
#         if user.role == 'school_owner':
#             blocked = owner_access_block(user.id)
#             if blocked:
#                 raise ApiError(403, blocked)
#         user.last_login_at = timezone.now()
#         user.save(update_fields=['last_login_at'])
#         resp = ok(user_json(user))
#         start_session(r, resp, user)
#         return resp
#     return route(request, {'POST': post})


# def auth_refresh(request):
#     def post(r):
#         token = r.COOKIES.get(REFRESH_COOKIE)
#         old = rotate_session(token) if token else None
#         user = User.objects.filter(pk=old.user_id).first() if old else None
#         if not old or not user or user.status != 'active' or (user.role == 'school_owner' and owner_access_block(user.id)):
#             resp = fail(401, 'Session expired')
#             clear_session_cookies(resp)
#             return resp
#         resp = ok(user_json(user))
#         start_session(r, resp, user, old.family_id)
#         return resp
#     return route(request, {'POST': post})


# def auth_me(request):
#     return route(request, {'GET': lambda r: ok(user_json(authenticate(r)))})


# def auth_logout(request):
#     def post(r):
#         token = r.COOKIES.get(REFRESH_COOKIE)
#         if token:
#             RefreshSession.objects.filter(token_hash=sha256(token)).update(revoked_at=timezone.now())
#         resp = JsonResponse({'success': True})
#         clear_session_cookies(resp)
#         return resp
#     return route(request, {'POST': post})


# # ----------------------------------------------------------------------------- fallbacks
# def not_found(request, exception=None):
#     return fail(404, f'Route not found: {request.method} {request.get_full_path()}')


# def server_error(request):
#     return fail(500, 'Internal server error')



































































"""API views for Home, Listing and Profile. Response shapes match the Express controllers exactly."""
import hashlib
import math

from django.core.cache import cache
from django.db.models import Case, IntegerField, When
from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver
from django.db import connection
from django.http import JsonResponse

from .auth import (REFRESH_COOKIE, authenticate, clear_session_cookies, hash_password, owner_access_block, rotate_session,
                   sha256, start_session, verify_password)
from .errors import ApiError
from .models import HIDDEN_SCHOOL_STATUSES, RATING_KEYS, Facility, Photo, RefreshSession, Review, School, User
from .middleware import fail
from .serializers import LIGHT_SCHOOL_FIELDS, _clean, facility_json, photo_json, review_json, school_json, school_light_json, school_profile_json, user_json
from .validators import json_body, login_body, public_review_body, register_body, related_list_query, school_list_query
from .views_panel import done
from django.utils import timezone


def ok(data, status=200, **extra) -> JsonResponse:
    return JsonResponse({'success': True, 'data': data, **extra}, status=status, json_dumps_params={'ensure_ascii': False})


def meta(total, page, limit) -> dict:
    return {'total': total, 'page': page, 'limit': limit, 'pages': max(1, math.ceil(total / limit))}


def route(request, handlers: dict, *args, **kwargs):
    h = handlers.get('GET' if request.method == 'HEAD' else request.method)
    if h is None:
        raise ApiError(405, f'Method not allowed: {request.method} {request.path}')
    return h(request, *args, **kwargs)


def is_admin(request) -> bool:
    u = request.get_user()
    return bool(u and u.role == 'admin')


# ----------------------------------------------------------------------------- schools
SCHOOL_SORTS = {
    'rating': ['rating', '-reviews', 'id'], '-rating': ['-rating', '-reviews', 'id'],
    'fee': ['fee_max', 'id'], '-fee': ['-fee_max', 'id'],
    'name': ['name', 'id'], '-name': ['-name', 'id'],
    'newest': ['-created_at', 'id'],
    'recommended': ['-pin_recommended','-rating','-reviews','id'],
    'popularity': ['-featured', '-rating', '-reviews', 'id'],
    'fee-low': [Case(When(fee_max=0, then=1), default=0, output_field=IntegerField()), 'fee_max', 'id']
}


def published():
    """Only published schools (same list the Express $nin filter used)."""
    return School.objects.exclude(status__in=HIDDEN_SCHOOL_STATUSES)


def by_id_or_slug(qs, key: str):
    return qs.filter(id=int(key)) if key.isdigit() else qs.filter(slug=key)


def build_school_qs(q: dict):
    qs = published()
    if q['q']:
        from django.db.models import Q
        qs = qs.filter(Q(name__icontains=q['q']) | Q(city__icontains=q['q']) | Q(area__icontains=q['q']) | Q(state__icontains=q['q']))
    if q['city']:
        qs = qs.filter(city__iexact=q['city'])
    if q['state']:
        qs = qs.filter(state__iexact=q['state'])
    if q['type']:
        if q['type'] == 'Day School':
            from django.db.models import Q
            qs = qs.filter(Q(type='Day School') | Q(boarding_type__icontains='Day'))
        else:
            qs = qs.filter(type=q['type'])
    if q['board']:  # one of the boards equals the value, case-insensitive
        qs = qs.extra(where=['EXISTS (SELECT 1 FROM unnest("schools"."boards") b WHERE lower(b) = lower(%s))'], params=[q['board']])
    if q['gender']:
        qs = qs.filter(gender=q['gender'])
    if q['admissionsOpen'] is not None:
        qs = qs.filter(admissions_open=q['admissionsOpen'])
    if q['hostel'] is not None:
        qs = qs.filter(hostel=q['hostel'])
    # Fee range overlap; undisclosed (0) fees are excluded from minFee matches.
    if q['minFee'] is not None:
        qs = qs.filter(fee_max__gte=q['minFee'], fee_max__gt=0)
    if q['maxFee'] is not None:
        qs = qs.filter(fee_max__gt=0, fee_min__lte=q['maxFee'])
    return qs


def _auto_seed_if_needed():
    try:
        from core.models import School
        if School.objects.filter(status='approved').count() < 1500:
            from core.management.commands.seed_schools import Command
            Command().handle(force=True)
    except Exception as e:
        import logging
        logging.getLogger(__name__).error(f"Auto-seed failed: {e}")


def seed_database_view(request):
    from .views_superadmin import sa_view

    @sa_view
    def _post(req):
        if req.method != 'POST':
            return JsonResponse({'success': False, 'error': 'Method not allowed'}, status=405)
        try:
            from core.models import School
            from core.management.commands.seed_schools import Command
            Command().handle(force=True)
            count = School.objects.filter(status='approved').count()
            total_all = School.objects.count()
            return JsonResponse({'success': True, 'approved_schools': count, 'total_schools': total_all})
        except Exception as e:
            return JsonResponse({'success': False, 'error': str(e)}, status=500)

    return _post(request)


def schools_list(request):
    return route(request, {'GET': _schools_list})


def schools_home_showcase(request):
    return route(request, {'GET': _schools_home_showcase})


def _schools_home_showcase(request):
    """Slim homepage payload (~180 showcase cards + exact DB aggregate counts) so /home SSR stays <350 KB."""
    from collections import defaultdict
    from .models import HomeSection
    from .serializers import clear_request_display_cache

    clear_request_display_cache()
    ver = _schools_cache_ver()
    ckey = f'gg_home_showcase_v{ver}'
    cached = cache.get(ckey)
    if cached is not None:
        resp = ok(cached)
        resp['Cache-Control'] = 'public, max-age=60, stale-while-revalidate=300'
        return resp

    qs = published()
    all_rows = list(
        qs.values_list(
            'id', 'type', 'boards', 'city', 'state',
            'partner', 'pin_recommended', 'admissions_open', 'views', 'rating',
        )
    )
    board_names = ('CBSE', 'ICSE', 'IB', 'Cambridge', 'IGCSE', 'State Board')
    cities_set = set()
    states_set = set()
    boards_set = set()
    boarding_count = 0
    featured_count = 0
    board_counts_by_type = {
        t: {b: 0 for b in board_names}
        for t in ('Boarding School', 'Day School', 'Play School')
    }
    picked_ids = []
    seen_ids = set()

    def _add_id(sid):
        if sid not in seen_ids:
            seen_ids.add(sid)
            picked_ids.append(sid)

    # Always include Super Admin HomeSection curated school IDs
    try:
        for sec in HomeSection.objects.prefetch_related('items').all():
            for it in sec.items.all():
                _add_id(it.school_id)
    except Exception:
        pass

    # Bucket candidates by priority so every homepage tab & filter gets populated
    partner_by_type = defaultdict(list)
    open_by_type = defaultdict(list)
    by_type_board = defaultdict(list)

    for sid, stype, sboards, scity, sstate, is_partner, is_pin, is_open, views_cnt, rating_val in all_rows:
        if scity and str(scity).strip():
            cities_set.add(str(scity).strip().lower())
        if sstate and str(sstate).strip():
            states_set.add(str(sstate).strip().lower())
        if stype == 'Boarding School':
            boarding_count += 1
        if is_partner:
            featured_count += 1
        norm_boards = [str(b).strip() for b in (sboards or []) if str(b).strip()]
        for b in norm_boards:
            boards_set.add(b)
        if stype in board_counts_by_type:
            for bn in board_names:
                if bn in norm_boards:
                    board_counts_by_type[stype][bn] += 1

        score = (1 if is_pin else 0, 1 if is_partner else 0, int(views_cnt or 0), float(rating_val or 0))
        if is_partner:
            partner_by_type[stype].append((score, sid))
        if is_open or is_pin:
            open_by_type[stype].append((score, sid))
        for bn in board_names:
            if bn in norm_boards:
                by_type_board[(stype, bn)].append((score, sid))

    for stype in ('Boarding School', 'Day School', 'Play School'):
        for _, sid in sorted(partner_by_type[stype], reverse=True)[:14]:
            _add_id(sid)
        for _, sid in sorted(open_by_type[stype], reverse=True)[:14]:
            _add_id(sid)
        for bn in board_names:
            for _, sid in sorted(by_type_board[(stype, bn)], reverse=True)[:6]:
                _add_id(sid)

    showcase_qs = qs.filter(id__in=picked_ids).only(*LIGHT_SCHOOL_FIELDS)
    school_map = {s.id: school_light_json(s) for s in showcase_qs}
    ordered_schools = [school_map[sid] for sid in picked_ids if sid in school_map]

    stats_pairs = [
        [str(len(all_rows)), 'Schools listed'],
        [str(len(cities_set)), 'Cities covered'],
        [str(len(states_set)), 'States covered'],
        [str(boarding_count), 'Boarding schools'],
        [str(len(boards_set)), 'Boards & curricula'],
        [str(featured_count), 'Featured schools'],
    ]
    payload = {
        'schools': ordered_schools,
        'stats': stats_pairs,
        'boardCountsByType': board_counts_by_type,
    }
    cache.set(ckey, payload, timeout=60)
    resp = ok(payload)
    resp['Cache-Control'] = 'public, max-age=60, stale-while-revalidate=300'
    return resp


def _schools_cache_ver() -> str:
    from .cache_epoch import get_cache_epoch
    return get_cache_epoch()


def _bump_schools_cache(**kwargs) -> None:
    from .cache_epoch import bump_cache_epoch
    bump_cache_epoch()


def _schools_list(request):
    from .serializers import clear_request_display_cache
    clear_request_display_cache()
    q = school_list_query(request.GET)
    light = request.GET.get('light') == '1'   # ?light=1 -> card fields only, up to 300 per page (home / browse pages)
    if not light:
        q['limit'] = min(q['limit'], 100)     # the full record keeps its old cap of 100
    if light:
        ver = _schools_cache_ver()
        qsig = hashlib.md5(request.GET.urlencode().encode('utf-8')).hexdigest()[:16]
        ckey = f'gg_schools_light_v{ver}:{qsig}'
        cached = cache.get(ckey)
        if cached is not None:
            resp = ok(cached['data'], meta=cached['meta'])
            resp['Cache-Control'] = 'public, max-age=60, stale-while-revalidate=300'
            return resp
    qs = build_school_qs(q).order_by(*SCHOOL_SORTS[q['sort']])
    total = qs.count()
    start = (q['page'] - 1) * q['limit']
    if light:
        items = qs.only(*LIGHT_SCHOOL_FIELDS)[start:start + q['limit']]   # skips the big text/JSON columns in SQL
        rows = [school_light_json(s) for s in items]
        meta_obj = meta(total, q['page'], q['limit'])
        cache.set(ckey, {'data': rows, 'meta': meta_obj}, timeout=60)
        resp = ok(rows, meta=meta_obj)
        resp['Cache-Control'] = 'public, max-age=60, stale-while-revalidate=300'
        return resp
    items = qs[start:start + q['limit']]
    return ok([school_json(s) for s in items], meta=meta(total, q['page'], q['limit']))


def school_detail(request, key):
    return route(request, {'GET': _school_detail}, key)






def home_sections(request):
    return route(request, {'GET': _home_sections})


def _home_sections(request):
    """Curated home-page blocks from /admin/ > Home sections. Only live sections with at least one visible school are returned;
    the website falls back to its automatic rules for everything else."""
    from .cache_epoch import get_cache_epoch
    from .serializers import clear_request_display_cache
    clear_request_display_cache()
    epoch = get_cache_epoch()
    hkey = f'gg_home_sections_v2:{epoch}'
    cached = cache.get(hkey)
    if cached is not None:
        resp = ok(cached)
        resp['Cache-Control'] = 'public, max-age=30, stale-while-revalidate=60'
        return resp
    from .models import HomeSection
    visible = set(published().values_list('id', flat=True))
    out = []
    for sec in HomeSection.objects.prefetch_related('items').order_by('sort_order', 'key'):
        if not sec.is_live():
            continue
        ids = [i.school_id for i in sec.items.all() if i.school_id in visible]
        if ids:
            out.append({'key': sec.key, 'title': sec.title, 'order': sec.sort_order, 'schoolIds': ids})
    cache.set(hkey, out, timeout=60)
    resp = ok(out)
    resp['Cache-Control'] = 'public, max-age=30, stale-while-revalidate=60'
    return resp


















def _school_detail(request, key):
    school = by_id_or_slug(published(), key).first()
    if not school:
        raise ApiError(404, 'School not found')
    return ok(school_profile_json(school))


def school_or_404(key: str, *, any_status: bool = False) -> School:
    school = by_id_or_slug(School.objects if any_status else published(), key).first()
    if not school:
        raise ApiError(404, 'School not found')
    return school


# ----------------------------------------------------------------------------- review summary + profile
def _round_half_up(x: float) -> int:
    return math.floor(x + 0.5)  # JS Math.round


def review_summary(school_id: int) -> dict:
    rows = Review.objects.filter(school_id=school_id, status='published').values_list('rating', 'ratings')
    stars = {'1': 0, '2': 0, '3': 0, '4': 0, '5': 0}
    sums: dict[str, list[float]] = {}
    total, count = 0.0, 0
    for rating, ratings in rows:
        count += 1
        total += rating
        stars[str(min(5, max(1, _round_half_up(rating))))] += 1
        for p in RATING_KEYS:
            v = (ratings or {}).get(p)
            if isinstance(v, (int, float)) and not isinstance(v, bool):
                acc = sums.setdefault(p, [0.0, 0])
                acc[0] += v
                acc[1] += 1
    r1 = lambda n: _clean(_round_half_up(n * 10) / 10)  # noqa: E731
    return {
        'count': count, 'average': r1(total / count) if count else 0, 'stars': stars,
        'parameters': {k: r1(s / n) for k, (s, n) in sums.items()},
    }


def school_view(request, key):
    return route(request, {'POST': _school_view, 'GET': _school_view_read}, key)


def _school_view_read(request, key):
    from .serializers import _apply_display_counts, clear_request_display_cache
    school = school_or_404(key)
    clear_request_display_cache()
    actual_views = int(school.views or 0)
    payload = _apply_display_counts({'views': actual_views, 'reviews': int(school.reviews or 0)}, school)
    resp = ok({
        'views': int(payload.get('views') or 0),
        'actualViews': actual_views,
        'viewsMode': payload.get('viewsMode', 'dynamic'),
        'counted': False,
        'reason': 'read_only',
    })
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


def _school_view(request, key):
    from .serializers import _apply_display_counts, clear_request_display_cache
    from .view_tracking import attach_vid_cookie, record_school_view
    school = school_or_404(key)
    result = record_school_view(request, school)
    clear_request_display_cache()
    actual_views = int(result['actual_views'])
    payload = _apply_display_counts({'views': actual_views, 'reviews': int(school.reviews or 0)}, school)
    resp = ok({
        'views': int(payload.get('views') or 0),
        'actualViews': actual_views,
        'viewsMode': payload.get('viewsMode', 'dynamic'),
        'counted': bool(result['counted']),
        'reason': result['reason'],
        'ipLimit': int(result['ip_limit']),
    })
    attach_vid_cookie(resp, request, result['vid'])
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


def school_profile(request, key):
    return route(request, {'GET': _school_profile}, key)


def _sync_school_actual_reviews(school_id: int) -> int:
    from django.db.models import Avg, Count
    from .serializers import clear_request_display_cache
    agg = Review.objects.filter(school_id=school_id, status='published').aggregate(c=Count('id'), avg=Avg('rating'))
    actual_pub = int(agg.get('c') or 0)
    avg_rating = round(float(agg.get('avg') or 0.0), 1) if actual_pub > 0 else 0.0
    School.objects.filter(id=school_id).update(
        reviews=actual_pub,
        rating=avg_rating,
        parent_rating=avg_rating if actual_pub > 0 else None,
    )
    clear_request_display_cache()
    return actual_pub


def _school_profile(request, key):
    from .serializers import _apply_display_counts, clear_request_display_cache
    # Published schools only, approved photos only, published reviews only (the Express version also returned drafts and pending photos).
    school = school_or_404(key)
    clear_request_display_cache()
    reviews = Review.objects.filter(school_id=school.id, status='published').order_by('-reviewed_on')[:100]
    facilities = Facility.objects.filter(school_id=school.id).order_by('group', 'sort_order', 'name')
    photos = Photo.objects.filter(school_id=school.id).exclude(status__in=['pending', 'rejected']).order_by('-is_cover', 'sort_order', 'id')
    summary = review_summary(school.id)
    actual_review_count = int(summary.get('count') or 0)
    applied = _apply_display_counts({'views': int(school.views or 0), 'reviews': actual_review_count}, school)
    summary['actualCount'] = actual_review_count
    summary['count'] = int(applied.get('reviews') or 0)
    summary['reviewsMode'] = applied.get('reviewsMode', 'dynamic')
    resp = ok({
        'school': school_profile_json(school),
        'reviews': [review_json(r) for r in reviews],
        'facilities': [facility_json(f) for f in facilities],
        'photos': [photo_json(p) for p in photos],
        'reviewSummary': summary,
    })
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


# ----------------------------------------------------------------------------- reviews / facilities / photos
REVIEW_ORDER = {'oldest': ['reviewed_on'], 'helpful': ['-helpful', '-reviewed_on'], 'rating': ['rating', '-reviewed_on'],
                '-rating': ['-rating', '-reviewed_on'], 'newest': ['-reviewed_on']}


def _page(qs, q, to_json):
    total = qs.count()
    start = (q['page'] - 1) * q['limit']
    return ok([to_json(o) for o in qs[start:start + q['limit']]], meta=meta(total, q['page'], q['limit']))


def _review_qs(request, q, school_id=None):
    qs = Review.objects.all()
    # Only admins may read unpublished reviews
    if is_admin(request):
        status = q.get('status') if isinstance(q, dict) else getattr(q, 'get', lambda k, d=None: None)('status')
        if status and status != 'all':
            qs = qs.filter(status=status)
    else:
        qs = qs.filter(status='published')
    min_rating = q.get('minRating') if isinstance(q, dict) else None
    if min_rating:
        qs = qs.filter(rating__gte=min_rating)
    sid = school_id or (q.get('schoolId') if isinstance(q, dict) else None)
    if sid:
        qs = qs.filter(school_id=sid)
    sort_key = q.get('sort', 'newest') if isinstance(q, dict) else 'newest'
    order = REVIEW_ORDER.get(sort_key, ('-created_at',))
    return qs.order_by(*order, 'id')


def _facility_qs(q, school_id=None):
    qs = Facility.objects.all()
    if q['group']:
        qs = qs.filter(group=q['group'])
    sid = school_id or q['schoolId']
    if sid:
        qs = qs.filter(school_id=sid)
    return qs.order_by('group', 'sort_order', 'name')


def _photo_qs(q, school_id=None):
    qs = Photo.objects.exclude(status__in=['pending', 'rejected'])
    if q['category']:
        qs = qs.filter(category=q['category'])
    sid = school_id or q['schoolId']
    if sid:
        qs = qs.filter(school_id=sid)
    return qs.order_by('-is_cover', 'sort_order', 'id')


def reviews_list(request):
    @admin_view
    def post(r):
        b = json_body(r)
        sid = int(b.get('schoolId') or b.get('school_id') or 0)
        sc = School.objects.filter(id=sid).first()
        if not sc:
            raise ApiError(404, 'School not found')
        author = str(b.get('author') or '').strip() or 'Parent'
        rating = float(b.get('rating') or 5)
        rating = max(1.0, min(5.0, rating))
        title = str(b.get('title') or '').strip()
        text = str(b.get('text') or '').strip()
        status_val = str(b.get('status') or 'published').strip()
        if status_val not in ('published', 'pending', 'hidden'):
            status_val = 'published'
        source_val = str(b.get('source') or 'admin').strip()
        role_val = str(b.get('role') or 'Parent').strip()
        reviewed_on = timezone.now()
        if b.get('reviewedOn'):
            from django.utils.dateparse import parse_datetime, parse_date
            dt = parse_datetime(str(b['reviewedOn']))
            if dt:
                reviewed_on = dt
            else:
                d = parse_date(str(b['reviewedOn'])[:10])
                if d:
                    reviewed_on = timezone.make_aware(timezone.datetime.combine(d, timezone.datetime.min.time()))
        rv = Review.objects.create(
            school=sc,
            author=author,
            role=role_val,
            rating=rating,
            title=title or None,
            text=text,
            verified=True,
            reviewed_on=reviewed_on,
            source=source_val,
            status=status_val,
        )
        _sync_school_actual_reviews(sc.id)
        try:
            from .parity_extra_views import record_change_and_notify
            record_change_and_notify(
                r.me,
                'review',
                rv.id,
                f'Review for {sc.name} by {rv.author}',
                'create',
                {'school_id': sc.id},
                {'school_id': sc.id, 'author': rv.author, 'role': rv.role, 'rating': rv.rating, 'title': rv.title, 'text': rv.text, 'status': rv.status, 'verified': rv.verified, 'source': rv.source},
                notify_owners=True,
                notify_admins=True,
                owner_user_ids=[sc.owner_id] if getattr(sc, 'owner_id', None) else None,
                admin_link='/super-admin/reviews',
            )
        except Exception:
            pass
        return ok(review_json(rv), status=201)

    return route(request, {
        'GET': lambda r: _page(_review_qs(r, related_list_query(r.GET)), related_list_query(r.GET), review_json),
        'POST': post,
    })


def facilities_list(request):
    return route(request, {'GET': lambda r: _page(_facility_qs(related_list_query(r.GET)), related_list_query(r.GET), facility_json)})


def photos_list(request):
    return route(request, {'GET': lambda r: _page(_photo_qs(related_list_query(r.GET)), related_list_query(r.GET), photo_json)})


def _pk(pk: str) -> int:
    if not pk.isdigit():
        raise ApiError(400, 'id must be a number')
    return int(pk)


def review_detail(request, pk):
    def get(r, pk):
        qs = Review.objects.filter(id=_pk(pk))
        if not is_admin(r):
            qs = qs.filter(status='published')
        o = qs.first()
        if not o:
            raise ApiError(404, 'Review not found')
        return ok(review_json(o))

    @admin_view
    def patch(r, pk):
        o = Review.objects.select_related('school').filter(id=_pk(pk)).first()
        if not o:
            raise ApiError(404, 'Review not found')
        before_rv = {
            'school_id': o.school_id, 'author': o.author, 'role': o.role, 'rating': o.rating,
            'title': o.title, 'text': o.text, 'status': o.status, 'verified': o.verified, 'source': o.source,
        }
        b = json_body(r)
        if 'status' in b:
            o.status = b['status']
        if 'rating' in b:
            o.rating = num(b['rating'])
        if 'text' in b:
            o.text = str(b['text'])
        if 'title' in b:
            o.title = str(b['title']) or None
        if 'author' in b:
            o.author = str(b['author']).strip() or o.author
        if 'role' in b:
            o.role = str(b['role']).strip() or o.role
        if 'source' in b:
            o.source = str(b['source']).strip() or None
        if 'reviewedOn' in b and b['reviewedOn']:
            from django.utils.dateparse import parse_datetime, parse_date
            dt = parse_datetime(str(b['reviewedOn']))
            if dt:
                o.reviewed_on = dt
            else:
                d = parse_date(str(b['reviewedOn'])[:10])
                if d:
                    o.reviewed_on = timezone.make_aware(timezone.datetime.combine(d, timezone.datetime.min.time()))
        o.save()
        _sync_school_actual_reviews(o.school_id)
        try:
            from .parity_extra_views import record_change_and_notify
            after_rv = {
                'school_id': o.school_id, 'author': o.author, 'role': o.role, 'rating': o.rating,
                'title': o.title, 'text': o.text, 'status': o.status, 'verified': o.verified, 'source': o.source,
            }
            sc_name = o.school.name if o.school else f'School #{o.school_id}'
            record_change_and_notify(
                r.me,
                'review',
                o.id,
                f'Review for {sc_name} ({o.status})',
                'update',
                before_rv,
                after_rv,
                notify_owners=True,
                notify_admins=True,
                owner_user_ids=[o.school.owner_id] if (o.school and getattr(o.school, 'owner_id', None)) else None,
                admin_link='/super-admin/reviews',
            )
        except Exception:
            pass
        return ok(review_json(o))

    @admin_view
    def delete(r, pk):
        o = Review.objects.select_related('school').filter(id=_pk(pk)).first()
        if not o:
            raise ApiError(404, 'Review not found')
        before_rv = {
            'school_id': o.school_id, 'author': o.author, 'role': o.role, 'rating': o.rating,
            'title': o.title, 'text': o.text, 'status': o.status, 'verified': o.verified, 'source': o.source,
        }
        sc_id = o.school_id
        sc_name = o.school.name if o.school else f'School #{sc_id}'
        owner_id = o.school.owner_id if (o.school and getattr(o.school, 'owner_id', None)) else None
        o.delete()
        _sync_school_actual_reviews(sc_id)
        try:
            from .parity_extra_views import record_change_and_notify
            record_change_and_notify(
                r.me,
                'review',
                pk,
                f'Deleted Review for {sc_name} by {before_rv["author"]}',
                'delete',
                before_rv,
                None,
                notify_owners=True,
                notify_admins=True,
                owner_user_ids=[owner_id] if owner_id else None,
                admin_link='/super-admin/reviews',
            )
        except Exception:
            pass
        return ok({'deleted': True, 'id': pk})

    return route(request, {'GET': get, 'PATCH': patch, 'DELETE': delete}, pk)


def facility_detail(request, pk):
    def get(r, pk):
        o = Facility.objects.filter(id=_pk(pk)).first()
        if not o:
            raise ApiError(404, 'Facility not found')
        return ok(facility_json(o))
    return route(request, {'GET': get}, pk)


def photo_detail(request, pk):
    def get(r, pk):
        qs = Photo.objects.filter(id=_pk(pk))
        if not is_admin(r):
            qs = qs.exclude(status__in=['pending', 'rejected'])
        o = qs.first()
        if not o:
            raise ApiError(404, 'Photo not found')
        return ok(photo_json(o))
    return route(request, {'GET': get}, pk)


def _school_id(key: str) -> int:
    return school_or_404(key).id


def school_reviews(request, key):
    def get(r, key):
        q = related_list_query(r.GET)
        return _page(_review_qs(r, q, _school_id(key)), q, review_json)

    def post(r, key):  # Only logged-in users may post reviews; held as "pending" until admin publishes (admins auto-publish)
        from .auth import authenticate
        u = authenticate(r)
        raw = json_body(r)
        body = public_review_body(raw)
        school = school_or_404(key)
        body['source'] = f"{u.role}:{u.email}"[:80]
        full_name = f"{getattr(u, 'first_name', '')} {getattr(u, 'last_name', '')}".strip()
        if not body.get('author') or body['author'] == 'Anonymous Parent':
            body['author'] = full_name or u.email
        if u.role == 'admin':
            body['status'] = 'published'
            body['verified'] = True
        review = Review.objects.create(school_id=school.id, **body)
        if review.status == 'published':
            _sync_school_actual_reviews(school.id)
        try:
            if u.role in ('parent', 'student'):
                Notification.objects.create(
                    user=u,
                    type='review_submitted',
                    title=f'Review Submitted for {school.name}',
                    body=f'Your {review.rating}/5 review for {school.name} has been received and queued for moderation.',
                    link='/account/reviews',
                )
        except Exception:
            pass
        try:
            from .parity_extra_views import record_change_and_notify
            record_change_and_notify(
                u,
                'review',
                review.id,
                f'New Review for {school.name} by {review.author}',
                'create',
                {'school_id': school.id},
                {'school_id': school.id, 'author': review.author, 'rating': review.rating, 'status': review.status},
                notify_owners=True,
                notify_admins=True,
                owner_user_ids=[school.owner_id] if getattr(school, 'owner_id', None) else None,
                admin_link='/super-admin/reviews',
            )
        except Exception:
            pass
        return ok(review_json(review), status=201)
    return route(request, {'GET': get, 'POST': post}, key)


def school_facilities(request, key):
    def get(r, key):
        q = related_list_query(r.GET)
        return _page(_facility_qs(q, _school_id(key)), q, facility_json)
    return route(request, {'GET': get}, key)


def school_photos(request, key):
    def get(r, key):
        q = related_list_query(r.GET)
        return _page(_photo_qs(q, _school_id(key)), q, photo_json)
    return route(request, {'GET': get}, key)


# ----------------------------------------------------------------------------- health + auth
def health(request):
    try:
        connection.ensure_connection()
        db = 'connected'
    except Exception:  # noqa: BLE001
        db = 'disconnected'
    return JsonResponse({'success': True, 'status': 'ok', 'db': db})


def _login_throttled(ip: str, record: bool = False) -> bool:
    """Shared brute-force login throttle using Counter/DB fallback + cache across Gunicorn workers."""
    import json as _j
    import time
    now = int(time.time())
    key = f'login_fail:{(ip or "unknown")[:48]}'
    hits: list[int] = []
    try:
        from .models import SiteSetting
        row = SiteSetting.objects.filter(key=key).first()
        if row and row.value:
            parsed = _j.loads(row.value)
            if isinstance(parsed, list):
                hits = [int(t) for t in parsed if now - int(t) < 900]
        if record:
            hits.append(now)
            SiteSetting.objects.update_or_create(
                key=key,
                defaults={'value': _j.dumps(hits[-20:]), 'note': 'Login brute-force window'},
            )
    except Exception:
        ck = f'gg_{key}'
        hits = [int(t) for t in (cache.get(ck) or []) if now - int(t) < 900]
        if record:
            hits.append(now)
            cache.set(ck, hits[-20:], timeout=900)
    return len(hits) >= 15


def auth_register(request):
    def post(r):
        raw = json_body(r)
        cid = raw.get('captchaId')
        c_ans = raw.get('captcha') or raw.get('captchaText') or raw.get('captchaAnswer')
        if cid:
            from .captcha import consume_captcha
            if not consume_captcha(cid, str(c_ans or '')):
                raise ApiError(400, 'Security code incorrect. A fresh code has been loaded automatically.', {'captcha': ['Security code refreshed. Please type the new code.']})
        b = register_body(raw)
        # Automatically release email/phone held by previously soft-deleted accounts
        for stale in User.objects.filter(email__iexact=b['email'], status='deleted'):
            stale.email = f'deleted_{stale.pk}@deleted.local'
            stale.phone = None
            stale.save(update_fields=['email', 'phone'])
        if User.objects.filter(email__iexact=b['email']).exclude(status='deleted').exists():
            raise ApiError(409, 'An account with this email already exists')
        # Prevent duplicate accounts using verified/existing mobile number (excluding deleted accounts)
        raw_phone = str(b.get('phone') or '').strip()
        phone_digits = re.sub(r'\D', '', raw_phone)
        if len(phone_digits) >= 7:
            tail10 = phone_digits[-10:]
            for stale_u in User.objects.filter(status='deleted').exclude(phone__isnull=True).exclude(phone=''):
                sd = re.sub(r'\D', '', str(stale_u.phone or ''))
                if len(sd) >= 7 and sd[-10:] == tail10:
                    stale_u.phone = None
                    stale_u.save(update_fields=['phone'])
            for existing_phone in User.objects.exclude(status='deleted').exclude(phone__isnull=True).exclude(phone='').values_list('phone', flat=True):
                ex_digits = re.sub(r'\D', '', str(existing_phone or ''))
                if len(ex_digits) >= 7 and ex_digits[-10:] == tail10:
                    raise ApiError(409, 'An account with this mobile number already exists. Please sign in or reset your password.')
        from .signup_codes import consume_proof, read_proof  # email authentication: the 6-digit code must have been verified first
        vid = read_proof(raw.get('emailProof'), 'email', b['email'])
        if not vid or not consume_proof(vid, 'email', b['email']):
            raise ApiError(400, 'Verify your email first', {'emailProof': ['Verify your email with the 6-digit code we send you']})
        user = User.objects.create(first_name=b['firstName'], last_name=b['lastName'], class_applying=b['classApplying'], email=b['email'],
                                   phone=raw_phone, city=b.get('preferredCity') or '', role='parent', email_verified=True, password_hash=hash_password(b['password']))
        try:
            Notification.objects.create(
                user=user,
                type='welcome',
                title='Welcome to GurukulGateway!',
                body='Your verified student & parent account is active. Explore schools, track enquiries, and view important admission dates.',
                link='/account',
            )
            from .email_templates_service import send_templated_email
            from . import conf as app_conf
            site_url = (app_conf.FRONTEND_URL or 'https://gurukulgateway.com').rstrip('/')
            send_templated_email(
                key='welcome_registration',
                to_email=user.email,
                context={
                    'student_name': f"{user.first_name} {user.last_name}".strip() or user.email,
                    'role': 'Student / Parent',
                    'profile_url': f'{site_url}/account',
                },
            )
        except Exception as _reg_err:
            print('[auth_register welcome notify/email note]:', _reg_err)
        resp = ok(user_json(user), status=201)
        start_session(r, resp, user)
        try:
            from .panel_services import audit
            from .notify import notify_admins, admin_emails, send_all
            audit(user, 'user.register', 'User', user.pk, {'email': user.email, 'role': user.role}, r)
            full_name = f"{user.first_name} {user.last_name}".strip() or user.email
            notify_admins(
                'user.register',
                f'New Student Registered: {full_name}',
                f'{user.email} ({raw_phone or "No phone"}) registered from {user.city or "India"}.',
                '/super-admin/users',
                dedup_key=f'student_reg:{user.pk}',
            )
            send_all(
                admin_emails(),
                f'New Student Registered: {full_name}',
                f'{full_name} ({user.email}) registered on GurukulGateway from {user.city or "India"}.\n\nView users: {app_conf.FRONTEND_URL}/super-admin/users',
            )
        except Exception:
            pass
        return resp
    return route(request, {'POST': post})


def auth_login(request):
    def post(r):
        from .middleware import client_ip
        ip = client_ip(r)
        if _login_throttled(ip):
            return fail(429, 'Too many failed sign-in attempts. Please wait 15 minutes and try again.')
        raw = json_body(r)
        cid = raw.get('captchaId')
        c_ans = raw.get('captcha') or raw.get('captchaText') or raw.get('captchaAnswer')
        if cid:
            from .captcha import consume_captcha
            if not consume_captcha(cid, str(c_ans or '')):
                raise ApiError(400, 'Security code incorrect. A fresh code has been loaded automatically.', {'captcha': ['Security code refreshed. Please type the new code.']})
        b = login_body(raw)
        user = User.objects.filter(email__iexact=b['email']).first()
        good = bool(user and user.password_hash and verify_password(user.password_hash, b['password']))
        if not good:  # same message for unknown email and wrong password
            _login_throttled(ip, record=True)
            try:
                from .notify import notify_admins
                notify_admins(
                    'security.login_failed',
                    f"Failed Sign-In: {b['email']}",
                    f"Portal: {b['portal']} • IP: {ip}",
                    '/super-admin/audit',
                )
            except Exception:
                pass
            raise ApiError(401, 'Incorrect email or password')
        if user.role == 'admin':  # administrators sign in only at /super-admin/login (captcha, lockout, audit)
            _login_throttled(ip, record=True)
            raise ApiError(401, 'Incorrect email or password')
        if user.status != 'active':
            raise ApiError(403, 'This account is not active')
        if b['portal'] == 'owner' and user.role != 'school_owner':
            raise ApiError(403, 'This sign in is only for school owners. Please use the main sign in page.')
        if user.role == 'school_owner':
            blocked = owner_access_block(user.id)
            if blocked:
                raise ApiError(403, blocked)
        user.last_login_at = timezone.now()
        user.save(update_fields=['last_login_at'])
        try:
            from .panel_services import audit
            from .notify import notify_admins, admin_emails, send_all, notify, try_send
            audit(user, f"{user.role}.login.ok", 'User', user.pk, {'email': user.email, 'portal': b['portal']}, r)
            full_name = f"{user.first_name} {user.last_name}".strip() or user.email
            role_label = 'School Owner' if user.role == 'school_owner' else 'Student / Parent'
            notify_admins(
                f'{user.role}.login',
                f'{role_label} Signed In: {full_name}',
                f'{user.email} signed into the {"Owner Panel" if user.role == "school_owner" else "Student Portal"} from IP {ip}.',
                '/super-admin/owners' if user.role == 'school_owner' else '/super-admin/users',
            )
            send_all(
                admin_emails(),
                f'GurukulGateway {role_label} Sign-In: {full_name}',
                f'{full_name} ({user.email}) signed in from IP {ip}.',
            )
            notify(
                user.pk,
                'security.login',
                'New Sign-In Detected',
                f'Signed in from IP {ip}.',
                '/owner/dashboard' if user.role == 'school_owner' else '/account',
            )
            if user.email:
                try_send(
                    user.email,
                    'GurukulGateway: New sign-in to your account',
                    f'Hello {full_name},\n\nYour account was signed in from IP {ip}.\nIf this was not you, reset your password immediately.\n\n- GurukulGateway',
                )
        except Exception:
            pass
        resp = ok(user_json(user))
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        start_session(r, resp, user)
        return resp
    return route(request, {'POST': post})


def auth_refresh(request):
    def post(r):
        token = r.COOKIES.get(REFRESH_COOKIE)
        old = rotate_session(token) if token else None
        user = User.objects.filter(pk=old.user_id).first() if old else None
        if not old or not user or user.status != 'active' or (user.role == 'school_owner' and owner_access_block(user.id)):
            resp = fail(401, 'Session expired')
            clear_session_cookies(resp)
            return resp
        resp = ok(user_json(user))
        start_session(r, resp, user, old.family_id)
        return resp
    return route(request, {'POST': post})


def auth_me(request):
    def get(r):
        try:
            resp = ok(user_json(authenticate(r)))
            resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
            return resp
        except ApiError:
            # If access cookie expired but refresh cookie is valid, silently restore session
            portal_hdr = (r.META.get('HTTP_X_PORTAL') or '').strip().lower()
            if portal_hdr != 'super-admin':
                rt = r.COOKIES.get(REFRESH_COOKIE)
                if rt:
                    old = rotate_session(rt)
                    user = User.objects.filter(pk=old.user_id, status='active').first() if old else None
                    if old and user and user.role != 'admin' and not (user.role == 'school_owner' and owner_access_block(user.id)):
                        resp = ok(user_json(user))
                        start_session(r, resp, user, old.family_id)
                        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
                        return resp
            resp = ok(None)
            resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
            return resp
    return route(request, {'GET': get})


def auth_logout(request):
    def post(r):
        token = r.COOKIES.get(REFRESH_COOKIE)
        if token:
            RefreshSession.objects.filter(token_hash=sha256(token)).update(revoked_at=timezone.now())
        resp = JsonResponse({'success': True})
        clear_session_cookies(resp)
        return resp
    return route(request, {'POST': post})


def auth_forgot_password(request):
    def get(r):
        accept = r.META.get('HTTP_ACCEPT', '')
        portal = r.GET.get('portal', '')
        query = f'?portal={portal}' if portal else ''
        from . import conf as settings
        frontend_url = getattr(settings, 'FRONTEND_URL', 'https://gurukulgateway.com').rstrip('/')
        if 'text/html' in accept:
            from django.shortcuts import redirect
            return redirect(f'{frontend_url}/forgot-password{query}')
        return JsonResponse({
            'success': True,
            'status': 'active',
            'endpoint': '/api/auth/forgot-password',
            'allowed_methods': ['POST', 'GET'],
            'message': 'Password recovery endpoint is active. Submit a POST request with {"email": "..."} to receive a password reset verification code.',
            'web_recovery_url': f'{frontend_url}/forgot-password{query}',
        })

    def post(r):
        raw = json_body(r)
        email = str(raw.get('email') or '').strip().lower()[:254]
        portal = str(raw.get('portal') or '').strip().lower()
        if not email or '@' not in email:
            raise ApiError(400, 'Please enter a valid email address.')

        user = User.objects.filter(email=email).first()
        if user and portal:
            if portal == 'owner' and user.role != 'school_owner':
                raise ApiError(403, 'This email is not registered as a school owner account.')
            elif portal == 'super-admin' and user.role != 'admin':
                raise ApiError(403, 'This email is not registered as an administrator account.')

        from . import conf as settings
        from .signup_codes import issue_signup_code, CODE_TTL_SECONDS, RESEND_AFTER_SECONDS
        from .middleware import client_ip
        from .mail import send_mail_detailed
        target_key = f'pwd_reset:{email}'
        code = issue_signup_code('email', target_key, client_ip(r))

        res = send_mail_detailed(
            email,
            'GurukulGateway Password Reset Code',
            f'Your password reset verification code is: {code}\n\n'
            f'This code is valid for 10 minutes. If you did not request a password reset, you can safely ignore this email.\n\n'
            f'Never share this verification code with anyone.',
        )
        if not res.get('sent'):
            log.warning('Password reset email failed for %s: %s', email, res.get('error'))
            raise ApiError(503, res.get('error') or 'Could not send verification email to your address. Please check server email settings or try again later.')

        msg = f'We sent a 6-digit verification code to {email}. Please check your inbox and spam folder.'
        return JsonResponse({
            'success': True,
            'message': msg,
            'data': {
                'email': email,
                'expiresInSeconds': CODE_TTL_SECONDS,
                'resendAfterSeconds': RESEND_AFTER_SECONDS,
                'delivery': 'sent',
            }
        })
    return route(request, {'GET': get, 'POST': post})


def auth_reset_password(request):
    def get(r):
        accept = r.META.get('HTTP_ACCEPT', '')
        from . import conf as settings
        frontend_url = getattr(settings, 'FRONTEND_URL', 'https://gurukulgateway.com').rstrip('/')
        if 'text/html' in accept:
            from django.shortcuts import redirect
            return redirect(f'{frontend_url}/forgot-password')
        return JsonResponse({
            'success': True,
            'status': 'active',
            'endpoint': '/api/auth/reset-password',
            'allowed_methods': ['POST', 'GET'],
            'message': 'Password reset verification endpoint is active. Submit a POST request with {"email": "...", "code": "...", "newPassword": "..."} to update your password.',
            'web_recovery_url': f'{frontend_url}/forgot-password',
        })

    def post(r):
        raw = json_body(r)
        email = str(raw.get('email') or '').strip().lower()[:254]
        code = str(raw.get('code') or '').strip()[:10]
        new_password = str(raw.get('newPassword') or raw.get('password') or '')[:200]
        portal = str(raw.get('portal') or '').strip().lower()

        if not email or '@' not in email:
            raise ApiError(400, 'Please enter a valid email address.')
        if not code or len(code) < 4:
            raise ApiError(400, 'Please enter the 6-digit verification code.')
        if not new_password or len(new_password) < 6:
            raise ApiError(400, 'Password must be at least 6 characters long.')

        from .signup_codes import verify_signup_code
        target_key = f'pwd_reset:{email}'
        try:
            verify_signup_code('email', target_key, code)
        except ApiError:
            raise
        except Exception as e:
            log.warning('Password reset verification exception: %s', e)
            raise ApiError(400, 'Verification code is invalid or has expired.')

        user = User.objects.filter(email__iexact=email).first()
        if not user:
            return JsonResponse({
                'success': True,
                'message': 'Password has been reset successfully. You can now sign in with your new password.',
            })

        if portal:
            if portal == 'owner' and user.role != 'school_owner':
                raise ApiError(403, 'Account role mismatch.')
            elif portal == 'super-admin' and user.role != 'admin':
                raise ApiError(403, 'Account role mismatch.')

        user.password_hash = hash_password(new_password)
        user.save(update_fields=['password_hash'])
        try:
            from .auth import revoke_all_sessions
            revoke_all_sessions(user.pk)
        except Exception:
            pass

        return JsonResponse({
            'success': True,
            'message': 'Password has been reset successfully. You can now sign in with your new password.',
        })
    return route(request, {'GET': get, 'POST': post})


# ----------------------------------------------------------------------------- fallbacks
def not_found(request, exception=None):
    return fail(404, f'Route not found: {request.method} {request.get_full_path()}')


def server_error(request):
    return fail(500, 'Internal server error')


try:
    from .models import HomeSection as _HomeSectionModel, HomeSectionItem as _HomeSectionItemModel
    for _m in (School, _HomeSectionModel, _HomeSectionItemModel):
        post_save.connect(_bump_schools_cache, sender=_m, dispatch_uid=f'gg_cache_bump_save_{_m.__name__}')
        post_delete.connect(_bump_schools_cache, sender=_m, dispatch_uid=f'gg_cache_bump_del_{_m.__name__}')
except Exception:
    pass
