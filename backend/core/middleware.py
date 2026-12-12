# # """Django middleware: the replacement for the Express middleware stack in backend/src/app.ts."""
# # import json
# # import logging
# # import os
# # import threading
# # import time
# # import urllib.error
# # import urllib.request
# # from collections import defaultdict, deque

# # from django.conf import settings
# # from django.http import HttpResponse, JsonResponse
# # from django.middleware.csrf import CsrfViewMiddleware
# # from django.urls import Resolver404, resolve

# # from .auth import load_user
# # from .errors import ApiError

# # log = logging.getLogger('core')
# # SAFE = ('GET', 'HEAD', 'OPTIONS')


# # def fail(status: int, message: str, details=None) -> JsonResponse:
# #     body = {'success': False, 'message': message}
# #     if details is not None:
# #         body['details'] = details
# #     return JsonResponse(body, status=status)


# # def client_ip(request) -> str:
# #     if settings.TRUST_PROXY:
# #         fwd = request.META.get('HTTP_X_FORWARDED_FOR')
# #         if fwd:
# #             return fwd.split(',')[-1].strip()  # trust proxy = 1 hop: the address our proxy saw
# #     return request.META.get('REMOTE_ADDR', '')


# # class CorsMiddleware:
# #     """cors({ origin: CORS_ORIGINS, credentials: true, methods, allowedHeaders })."""
# #     METHODS = 'GET, POST, PUT, PATCH, DELETE'
# #     HEADERS = 'Content-Type, X-Requested-With'

# #     def __init__(self, get_response):
# #         self.get_response = get_response

# #     def __call__(self, request):
# #         origin = request.META.get('HTTP_ORIGIN')
# #         allowed = bool(origin) and (origin in settings.CORS_ORIGINS or origin.endswith('.vercel.app'))
# #         if request.method == 'OPTIONS' and request.META.get('HTTP_ACCESS_CONTROL_REQUEST_METHOD'):
# #             response = HttpResponse(status=204)
# #             if allowed:
# #                 response['Access-Control-Allow-Methods'] = self.METHODS
# #                 response['Access-Control-Allow-Headers'] = self.HEADERS
# #         else:
# #             response = self.get_response(request)
# #         if allowed:
# #             response['Access-Control-Allow-Origin'] = origin
# #             response['Access-Control-Allow-Credentials'] = 'true'
# #         response['Vary'] = ', '.join(filter(None, [response.get('Vary'), 'Origin']))
# #         return response


# # class RateLimitMiddleware:
# #     """300 requests / minute / IP on /api (express-rate-limit). In-memory per process: use Redis if you run many workers."""
# #     WINDOW, LIMIT = 60.0, 300

# #     def __init__(self, get_response):
# #         self.get_response = get_response
# #         self.hits: dict[str, deque] = defaultdict(deque)
# #         self.lock = threading.Lock()

# #     def __call__(self, request):
# #         if request.path.startswith('/api') and request.method != 'OPTIONS':
# #             now = time.monotonic()
# #             ip = client_ip(request)
# #             with self.lock:
# #                 q = self.hits[ip]
# #                 while q and now - q[0] > self.WINDOW:
# #                     q.popleft()
# #                 if len(q) >= self.LIMIT:
# #                     retry = int(self.WINDOW - (now - q[0])) + 1
# #                     resp = fail(429, 'Too many requests, please try again later.')
# #                     resp['Retry-After'] = str(retry)
# #                     return resp
# #                 q.append(now)
# #                 if len(self.hits) > 10_000:  # keep memory bounded
# #                     for k in [k for k, v in self.hits.items() if not v or now - v[-1] > self.WINDOW]:
# #                         del self.hits[k]
# #         return self.get_response(request)


# # class AdminLoginThrottleMiddleware:
# #     """Slows down password guessing on the Django admin sign-in form: 8 POSTs / 15 minutes / IP (per process)."""
# #     WINDOW, LIMIT = 900.0, 8

# #     def __init__(self, get_response):
# #         self.get_response = get_response
# #         self.hits: dict[str, deque] = defaultdict(deque)
# #         self.lock = threading.Lock()

# #     def __call__(self, request):
# #         if request.method == 'POST' and request.path.rstrip('/') == '/admin/login':
# #             now = time.monotonic()
# #             ip = client_ip(request)
# #             with self.lock:
# #                 q = self.hits[ip]
# #                 while q and now - q[0] > self.WINDOW:
# #                     q.popleft()
# #                 if len(q) >= self.LIMIT:
# #                     return HttpResponse('Too many sign-in attempts. Try again in 15 minutes.', status=429, content_type='text/plain')
# #                 q.append(now)
# #         return self.get_response(request)


# # class BodyLimitMiddleware:
# #     """express.json({limit:'100kb'}), except 7 MB on owner/admin school routes (base64 photo uploads)."""
# #     BIG = ('/api/owner/schools', '/api/admin/schools', '/api/admissions', '/admin/')  # /admin/: photo uploads from the school form

# #     def __init__(self, get_response):
# #         self.get_response = get_response

# #     def __call__(self, request):
# #         limit = 30_000_000 if request.path.startswith('/admin/') else 7_000_000 if request.path.startswith(self.BIG) else 100_000
# #         try:
# #             size = int(request.META.get('CONTENT_LENGTH') or 0)
# #         except ValueError:
# #             size = 0
# #         if size > limit:
# #             return fail(413, 'Request body too large')
# #         return self.get_response(request)


# # class CsrfHeaderMiddleware:
# #     """Cookie-based requests that change data must carry X-Requested-With: gurukul."""

# #     def __init__(self, get_response):
# #         self.get_response = get_response

# #     def __call__(self, request):
# #         if request.path.startswith('/api') and request.method not in SAFE:
# #             if request.META.get('HTTP_X_REQUESTED_WITH') != 'gurukul':
# #                 return fail(403, 'Missing CSRF header')
# #         return self.get_response(request)


# # class AuthMiddleware:
# #     """Gives every request `request.get_user()` (cached, hits the DB only if a view asks for it)."""

# #     def __init__(self, get_response):
# #         self.get_response = get_response

# #     def __call__(self, request):
# #         cache: dict = {}

# #         def get_user():
# #             if 'u' not in cache:
# #                 cache['u'] = load_user(request)
# #             return cache['u']

# #         request.get_user = get_user
# #         return self.get_response(request)


# # class ApiErrorMiddleware:
# #     """One place that turns every error into { success:false, message, details? }."""

# #     def __init__(self, get_response):
# #         self.get_response = get_response

# #     def __call__(self, request):
# #         return self.get_response(request)

# #     def process_exception(self, request, exc):
# #         if isinstance(exc, ApiError):
# #             return fail(exc.status, exc.message, exc.details)
# #         if isinstance(exc, json.JSONDecodeError):
# #             return fail(400, 'Invalid JSON body')
# #         from pydantic import ValidationError as PydanticError
# #         if isinstance(exc, PydanticError):  # request-body schemas in core/schemas.py
# #             details: dict[str, list[str]] = {}
# #             for e in exc.errors():
# #                 details.setdefault('.'.join(str(x) for x in e['loc']) or '_', []).append(e['msg'])
# #             return fail(400, 'Validation failed', details)
# #         from django.db import IntegrityError
# #         if isinstance(exc, IntegrityError):
# #             return fail(409, 'Duplicate value: this record already exists')
# #         log.exception('Unhandled error on %s %s', request.method, request.path)
# #         return fail(500, str(exc) if settings.DEBUG else 'Internal server error')


# # class AdminCsrfMiddleware(CsrfViewMiddleware):
# #     """Django's CSRF protection for the admin panel. The JSON API is protected by CsrfHeaderMiddleware instead."""

# #     def process_view(self, request, callback, callback_args, callback_kwargs):
# #         if request.path.startswith('/api'):
# #             return None
# #         return super().process_view(request, callback, callback_args, callback_kwargs)


# # class LegacyProxyMiddleware:
# #     """Bridge for routes not ported to Django yet (owner-signup, owner/*, admin/*, notifications, school-registrations).
# #     If LEGACY_API_URL is set and no Django route matches an /api path, the request is forwarded unchanged to the old Express
# #     server (cookies, body, headers) and its answer is returned. Remove it when everything is ported (leave LEGACY_API_URL empty)."""
# #     SKIP_REQ = {'host', 'content-length', 'connection', 'accept-encoding'}
# #     SKIP_RESP = {'transfer-encoding', 'connection', 'content-length', 'content-encoding', 'set-cookie',
# #                  'access-control-allow-origin', 'access-control-allow-credentials', 'vary'}

# #     def __init__(self, get_response):
# #         self.get_response = get_response
# #         self.base = os.environ.get('LEGACY_API_URL', '').rstrip('/')

# #     def __call__(self, request):
# #         if self.base and request.path.startswith('/api') and not self._routed(request.path_info):
# #             return self._forward(request)
# #         return self.get_response(request)

# #     @staticmethod
# #     def _routed(path):
# #         try:
# #             resolve(path)
# #             return True
# #         except Resolver404:
# #             return False

# #     def _forward(self, request):
# #         headers = {}
# #         for k, v in request.META.items():
# #             if k.startswith('HTTP_'):
# #                 name = k[5:].replace('_', '-').title()
# #                 if name.lower() not in self.SKIP_REQ:
# #                     headers[name] = v
# #         if request.META.get('CONTENT_TYPE'):
# #             headers['Content-Type'] = request.META['CONTENT_TYPE']
# #         headers['X-Forwarded-For'] = client_ip(request)
# #         body = request.body if request.method not in ('GET', 'HEAD') else None
# #         req = urllib.request.Request(self.base + request.get_full_path(), data=body, headers=headers, method=request.method)

# #         class NoRedirect(urllib.request.HTTPRedirectHandler):
# #             def redirect_request(self, *args, **kwargs):
# #                 return None

# #         try:
# #             try:
# #                 upstream = urllib.request.build_opener(NoRedirect).open(req, timeout=30)
# #             except urllib.error.HTTPError as e:  # 4xx/5xx still carry the JSON body we must pass on
# #                 upstream = e
# #             resp = HttpResponse(upstream.read(), status=upstream.getcode())
# #             for k, v in upstream.headers.items():
# #                 if k.lower() not in self.SKIP_RESP:
# #                     resp[k] = v
# #             for cookie in upstream.headers.get_all('Set-Cookie') or []:
# #                 resp.cookies.load(cookie)
# #             return resp
# #         except (urllib.error.URLError, TimeoutError):
# #             return fail(502, 'The legacy API (Express) is not reachable. Start it, or finish porting this route.')


























# """Django middleware: the replacement for the Express middleware stack in backend/src/app.ts."""
# import json
# import logging
# import os
# import threading
# import time
# import urllib.error
# import urllib.request
# from collections import defaultdict, deque

# from django.conf import settings
# from django.http import HttpResponse, JsonResponse
# from django.middleware.csrf import CsrfViewMiddleware
# from django.urls import Resolver404, resolve

# from .auth import load_user
# from .errors import ApiError

# log = logging.getLogger('core')
# SAFE = ('GET', 'HEAD', 'OPTIONS')


# def fail(status: int, message: str, details=None) -> JsonResponse:
#     body = {'success': False, 'message': message}
#     if details is not None:
#         body['details'] = details
#     return JsonResponse(body, status=status)


# def client_ip(request) -> str:
#     if settings.TRUST_PROXY:
#         fwd = request.META.get('HTTP_X_FORWARDED_FOR')
#         if fwd:
#             return fwd.split(',')[-1].strip()  # trust proxy = 1 hop: the address our proxy saw
#     return request.META.get('REMOTE_ADDR', '')


# class CorsMiddleware:
#     """cors({ origin: CORS_ORIGINS, credentials: true, methods, allowedHeaders })."""
#     METHODS = 'GET, POST, PUT, PATCH, DELETE'
#     HEADERS = 'Content-Type, X-Requested-With'

#     def __init__(self, get_response):
#         self.get_response = get_response

#     def __call__(self, request):
#         origin = request.META.get('HTTP_ORIGIN')
#         allowed = bool(origin) and origin in settings.CORS_ORIGINS
#         if request.method == 'OPTIONS' and request.META.get('HTTP_ACCESS_CONTROL_REQUEST_METHOD'):
#             response = HttpResponse(status=204)
#             if allowed:
#                 response['Access-Control-Allow-Methods'] = self.METHODS
#                 response['Access-Control-Allow-Headers'] = self.HEADERS
#         else:
#             response = self.get_response(request)
#         if allowed:
#             response['Access-Control-Allow-Origin'] = origin
#             response['Access-Control-Allow-Credentials'] = 'true'
#         response['Vary'] = ', '.join(filter(None, [response.get('Vary'), 'Origin']))
#         return response


# class RateLimitMiddleware:
#     """300 requests / minute / IP on /api (express-rate-limit). In-memory per process: use Redis if you run many workers."""
#     WINDOW, LIMIT = 60.0, 300

#     def __init__(self, get_response):
#         self.get_response = get_response
#         self.hits: dict[str, deque] = defaultdict(deque)
#         self.lock = threading.Lock()

#     def __call__(self, request):
#         if request.path.startswith('/api') and request.method != 'OPTIONS':
#             now = time.monotonic()
#             ip = client_ip(request)
#             with self.lock:
#                 q = self.hits[ip]
#                 while q and now - q[0] > self.WINDOW:
#                     q.popleft()
#                 if len(q) >= self.LIMIT:
#                     retry = int(self.WINDOW - (now - q[0])) + 1
#                     resp = fail(429, 'Too many requests, please try again later.')
#                     resp['Retry-After'] = str(retry)
#                     return resp
#                 q.append(now)
#                 if len(self.hits) > 10_000:  # keep memory bounded
#                     for k in [k for k, v in self.hits.items() if not v or now - v[-1] > self.WINDOW]:
#                         del self.hits[k]
#         return self.get_response(request)


# class AdminLoginThrottleMiddleware:
#     """Slows down password guessing on the Django admin sign-in form: 8 POSTs / 15 minutes / IP (per process)."""
#     WINDOW, LIMIT = 900.0, 8

#     def __init__(self, get_response):
#         self.get_response = get_response
#         self.hits: dict[str, deque] = defaultdict(deque)
#         self.lock = threading.Lock()

#     def __call__(self, request):
#         if request.method == 'POST' and request.path.rstrip('/') == '/admin/login':
#             now = time.monotonic()
#             ip = client_ip(request)
#             with self.lock:
#                 q = self.hits[ip]
#                 while q and now - q[0] > self.WINDOW:
#                     q.popleft()
#                 if len(q) >= self.LIMIT:
#                     return HttpResponse('Too many sign-in attempts. Try again in 15 minutes.', status=429, content_type='text/plain')
#                 q.append(now)
#         return self.get_response(request)


# class BodyLimitMiddleware:
#     """express.json({limit:'100kb'}), except 7 MB on owner/admin school routes (base64 photo uploads)."""
#     BIG = ('/api/owner/schools', '/api/admin/schools', '/api/admissions', '/admin/')  # /admin/: photo uploads from the school form

#     def __init__(self, get_response):
#         self.get_response = get_response

#     def __call__(self, request):
#         limit = 60_000_000 if request.path.rstrip('/') == '/admin/core/school/import' else 30_000_000 if request.path.startswith('/admin/') else 7_000_000 if request.path.startswith(self.BIG) else 100_000
#         try:
#             size = int(request.META.get('CONTENT_LENGTH') or 0)
#         except ValueError:
#             size = 0
#         if size > limit:
#             return fail(413, 'Request body too large')
#         return self.get_response(request)


# class CsrfHeaderMiddleware:
#     """Cookie-based requests that change data must carry X-Requested-With: gurukul."""

#     def __init__(self, get_response):
#         self.get_response = get_response

#     def __call__(self, request):
#         if request.path.startswith('/api') and request.method not in SAFE:
#             if request.META.get('HTTP_X_REQUESTED_WITH') != 'gurukul':
#                 return fail(403, 'Missing CSRF header')
#         return self.get_response(request)


# class AuthMiddleware:
#     """Gives every request `request.get_user()` (cached, hits the DB only if a view asks for it)."""

#     def __init__(self, get_response):
#         self.get_response = get_response

#     def __call__(self, request):
#         cache: dict = {}

#         def get_user():
#             if 'u' not in cache:
#                 cache['u'] = load_user(request)
#             return cache['u']

#         request.get_user = get_user
#         return self.get_response(request)


# class ApiErrorMiddleware:
#     """One place that turns every error into { success:false, message, details? }."""

#     def __init__(self, get_response):
#         self.get_response = get_response

#     def __call__(self, request):
#         return self.get_response(request)

#     def process_exception(self, request, exc):
#         if isinstance(exc, ApiError):
#             return fail(exc.status, exc.message, exc.details)
#         if isinstance(exc, json.JSONDecodeError):
#             return fail(400, 'Invalid JSON body')
#         from pydantic import ValidationError as PydanticError
#         if isinstance(exc, PydanticError):  # request-body schemas in core/schemas.py
#             details: dict[str, list[str]] = {}
#             for e in exc.errors():
#                 details.setdefault('.'.join(str(x) for x in e['loc']) or '_', []).append(e['msg'])
#             return fail(400, 'Validation failed', details)
#         from django.db import IntegrityError
#         if isinstance(exc, IntegrityError):
#             return fail(409, 'Duplicate value: this record already exists')
#         log.exception('Unhandled error on %s %s', request.method, request.path)
#         return fail(500, str(exc) if settings.DEBUG else 'Internal server error')


# class AdminCsrfMiddleware(CsrfViewMiddleware):
#     """Django's CSRF protection for the admin panel. The JSON API is protected by CsrfHeaderMiddleware instead."""

#     def process_view(self, request, callback, callback_args, callback_kwargs):
#         if request.path.startswith('/api'):
#             return None
#         return super().process_view(request, callback, callback_args, callback_kwargs)


# class LegacyProxyMiddleware:
#     """Bridge for routes not ported to Django yet (owner-signup, owner/*, admin/*, notifications, school-registrations).
#     If LEGACY_API_URL is set and no Django route matches an /api path, the request is forwarded unchanged to the old Express
#     server (cookies, body, headers) and its answer is returned. Remove it when everything is ported (leave LEGACY_API_URL empty)."""
#     SKIP_REQ = {'host', 'content-length', 'connection', 'accept-encoding'}
#     SKIP_RESP = {'transfer-encoding', 'connection', 'content-length', 'content-encoding', 'set-cookie',
#                  'access-control-allow-origin', 'access-control-allow-credentials', 'vary'}

#     def __init__(self, get_response):
#         self.get_response = get_response
#         self.base = os.environ.get('LEGACY_API_URL', '').rstrip('/')

#     def __call__(self, request):
#         if self.base and request.path.startswith('/api') and not self._routed(request.path_info):
#             return self._forward(request)
#         return self.get_response(request)

#     @staticmethod
#     def _routed(path):
#         try:
#             resolve(path)
#             return True
#         except Resolver404:
#             return False

#     def _forward(self, request):
#         headers = {}
#         for k, v in request.META.items():
#             if k.startswith('HTTP_'):
#                 name = k[5:].replace('_', '-').title()
#                 if name.lower() not in self.SKIP_REQ:
#                     headers[name] = v
#         if request.META.get('CONTENT_TYPE'):
#             headers['Content-Type'] = request.META['CONTENT_TYPE']
#         headers['X-Forwarded-For'] = client_ip(request)
#         body = request.body if request.method not in ('GET', 'HEAD') else None
#         req = urllib.request.Request(self.base + request.get_full_path(), data=body, headers=headers, method=request.method)

#         class NoRedirect(urllib.request.HTTPRedirectHandler):
#             def redirect_request(self, *args, **kwargs):
#                 return None

#         try:
#             try:
#                 upstream = urllib.request.build_opener(NoRedirect).open(req, timeout=30)
#             except urllib.error.HTTPError as e:  # 4xx/5xx still carry the JSON body we must pass on
#                 upstream = e
#             resp = HttpResponse(upstream.read(), status=upstream.getcode())
#             for k, v in upstream.headers.items():
#                 if k.lower() not in self.SKIP_RESP:
#                     resp[k] = v
#             for cookie in upstream.headers.get_all('Set-Cookie') or []:
#                 resp.cookies.load(cookie)
#             return resp
#         except (urllib.error.URLError, TimeoutError):
#             return fail(502, 'The legacy API (Express) is not reachable. Start it, or finish porting this route.')




























# # """Django middleware: the replacement for the Express middleware stack in backend/src/app.ts."""
# # import json
# # import logging
# # import os
# # import threading
# # import time
# # import urllib.error
# # import urllib.request
# # from collections import defaultdict, deque

# # from django.conf import settings
# # from django.http import HttpResponse, JsonResponse
# # from django.middleware.csrf import CsrfViewMiddleware
# # from django.urls import Resolver404, resolve

# # from .auth import load_user
# # from .errors import ApiError

# # log = logging.getLogger('core')
# # SAFE = ('GET', 'HEAD', 'OPTIONS')


# # def fail(status: int, message: str, details=None) -> JsonResponse:
# #     body = {'success': False, 'message': message}
# #     if details is not None:
# #         body['details'] = details
# #     return JsonResponse(body, status=status)


# # def client_ip(request) -> str:
# #     if settings.TRUST_PROXY:
# #         fwd = request.META.get('HTTP_X_FORWARDED_FOR')
# #         if fwd:
# #             return fwd.split(',')[-1].strip()  # trust proxy = 1 hop: the address our proxy saw
# #     return request.META.get('REMOTE_ADDR', '')


# # class CorsMiddleware:
# #     """cors({ origin: CORS_ORIGINS, credentials: true, methods, allowedHeaders })."""
# #     METHODS = 'GET, POST, PUT, PATCH, DELETE'
# #     HEADERS = 'Content-Type, X-Requested-With'

# #     def __init__(self, get_response):
# #         self.get_response = get_response

# #     def __call__(self, request):
# #         origin = request.META.get('HTTP_ORIGIN')
# #         allowed = bool(origin) and origin in settings.CORS_ORIGINS
# #         if request.method == 'OPTIONS' and request.META.get('HTTP_ACCESS_CONTROL_REQUEST_METHOD'):
# #             response = HttpResponse(status=204)
# #             if allowed:
# #                 response['Access-Control-Allow-Methods'] = self.METHODS
# #                 response['Access-Control-Allow-Headers'] = self.HEADERS
# #         else:
# #             response = self.get_response(request)
# #         if allowed:
# #             response['Access-Control-Allow-Origin'] = origin
# #             response['Access-Control-Allow-Credentials'] = 'true'
# #         response['Vary'] = ', '.join(filter(None, [response.get('Vary'), 'Origin']))
# #         return response


# # class RateLimitMiddleware:
# #     """300 requests / minute / IP on /api (express-rate-limit). In-memory per process: use Redis if you run many workers."""
# #     WINDOW, LIMIT = 60.0, 300

# #     def __init__(self, get_response):
# #         self.get_response = get_response
# #         self.hits: dict[str, deque] = defaultdict(deque)
# #         self.lock = threading.Lock()

# #     def __call__(self, request):
# #         if request.path.startswith('/api') and request.method != 'OPTIONS':
# #             now = time.monotonic()
# #             ip = client_ip(request)
# #             with self.lock:
# #                 q = self.hits[ip]
# #                 while q and now - q[0] > self.WINDOW:
# #                     q.popleft()
# #                 if len(q) >= self.LIMIT:
# #                     retry = int(self.WINDOW - (now - q[0])) + 1
# #                     resp = fail(429, 'Too many requests, please try again later.')
# #                     resp['Retry-After'] = str(retry)
# #                     return resp
# #                 q.append(now)
# #                 if len(self.hits) > 10_000:  # keep memory bounded
# #                     for k in [k for k, v in self.hits.items() if not v or now - v[-1] > self.WINDOW]:
# #                         del self.hits[k]
# #         return self.get_response(request)


# # class AdminLoginThrottleMiddleware:
# #     """Slows down password guessing on the Django admin sign-in form: 8 POSTs / 15 minutes / IP (per process)."""
# #     WINDOW, LIMIT = 900.0, 8

# #     def __init__(self, get_response):
# #         self.get_response = get_response
# #         self.hits: dict[str, deque] = defaultdict(deque)
# #         self.lock = threading.Lock()

# #     def __call__(self, request):
# #         if request.method == 'POST' and request.path.rstrip('/') == '/admin/login':
# #             now = time.monotonic()
# #             ip = client_ip(request)
# #             with self.lock:
# #                 q = self.hits[ip]
# #                 while q and now - q[0] > self.WINDOW:
# #                     q.popleft()
# #                 if len(q) >= self.LIMIT:
# #                     return HttpResponse('Too many sign-in attempts. Try again in 15 minutes.', status=429, content_type='text/plain')
# #                 q.append(now)
# #         return self.get_response(request)


# # class BodyLimitMiddleware:
# #     """express.json({limit:'100kb'}), except 7 MB on owner/admin school routes (base64 photo uploads)."""
# #     BIG = ('/api/owner/schools', '/api/admin/schools', '/api/admissions', '/admin/')  # /admin/: photo uploads from the school form

# #     def __init__(self, get_response):
# #         self.get_response = get_response

# #     def __call__(self, request):
# #         limit = 30_000_000 if request.path.startswith('/admin/') else 7_000_000 if request.path.startswith(self.BIG) else 100_000
# #         try:
# #             size = int(request.META.get('CONTENT_LENGTH') or 0)
# #         except ValueError:
# #             size = 0
# #         if size > limit:
# #             return fail(413, 'Request body too large')
# #         return self.get_response(request)


# # class CsrfHeaderMiddleware:
# #     """Cookie-based requests that change data must carry X-Requested-With: gurukul."""

# #     def __init__(self, get_response):
# #         self.get_response = get_response

# #     def __call__(self, request):
# #         if request.path.startswith('/api') and request.method not in SAFE:
# #             if request.META.get('HTTP_X_REQUESTED_WITH') != 'gurukul':
# #                 return fail(403, 'Missing CSRF header')
# #         return self.get_response(request)


# # class AuthMiddleware:
# #     """Gives every request `request.get_user()` (cached, hits the DB only if a view asks for it)."""

# #     def __init__(self, get_response):
# #         self.get_response = get_response

# #     def __call__(self, request):
# #         cache: dict = {}

# #         def get_user():
# #             if 'u' not in cache:
# #                 cache['u'] = load_user(request)
# #             return cache['u']

# #         request.get_user = get_user
# #         return self.get_response(request)


# # class ApiErrorMiddleware:
# #     """One place that turns every error into { success:false, message, details? }."""

# #     def __init__(self, get_response):
# #         self.get_response = get_response

# #     def __call__(self, request):
# #         return self.get_response(request)

# #     def process_exception(self, request, exc):
# #         if isinstance(exc, ApiError):
# #             return fail(exc.status, exc.message, exc.details)
# #         if isinstance(exc, json.JSONDecodeError):
# #             return fail(400, 'Invalid JSON body')
# #         from pydantic import ValidationError as PydanticError
# #         if isinstance(exc, PydanticError):  # request-body schemas in core/schemas.py
# #             details: dict[str, list[str]] = {}
# #             for e in exc.errors():
# #                 details.setdefault('.'.join(str(x) for x in e['loc']) or '_', []).append(e['msg'])
# #             return fail(400, 'Validation failed', details)
# #         from django.db import IntegrityError
# #         if isinstance(exc, IntegrityError):
# #             return fail(409, 'Duplicate value: this record already exists')
# #         log.exception('Unhandled error on %s %s', request.method, request.path)
# #         return fail(500, str(exc) if settings.DEBUG else 'Internal server error')


# # class AdminCsrfMiddleware(CsrfViewMiddleware):
# #     """Django's CSRF protection for the admin panel. The JSON API is protected by CsrfHeaderMiddleware instead."""

# #     def process_view(self, request, callback, callback_args, callback_kwargs):
# #         if request.path.startswith('/api'):
# #             return None
# #         return super().process_view(request, callback, callback_args, callback_kwargs)


# # class LegacyProxyMiddleware:
# #     """Bridge for routes not ported to Django yet (owner-signup, owner/*, admin/*, notifications, school-registrations).
# #     If LEGACY_API_URL is set and no Django route matches an /api path, the request is forwarded unchanged to the old Express
# #     server (cookies, body, headers) and its answer is returned. Remove it when everything is ported (leave LEGACY_API_URL empty)."""
# #     SKIP_REQ = {'host', 'content-length', 'connection', 'accept-encoding'}
# #     SKIP_RESP = {'transfer-encoding', 'connection', 'content-length', 'content-encoding', 'set-cookie',
# #                  'access-control-allow-origin', 'access-control-allow-credentials', 'vary'}

# #     def __init__(self, get_response):
# #         self.get_response = get_response
# #         self.base = os.environ.get('LEGACY_API_URL', '').rstrip('/')

# #     def __call__(self, request):
# #         if self.base and request.path.startswith('/api') and not self._routed(request.path_info):
# #             return self._forward(request)
# #         return self.get_response(request)

# #     @staticmethod
# #     def _routed(path):
# #         try:
# #             resolve(path)
# #             return True
# #         except Resolver404:
# #             return False

# #     def _forward(self, request):
# #         headers = {}
# #         for k, v in request.META.items():
# #             if k.startswith('HTTP_'):
# #                 name = k[5:].replace('_', '-').title()
# #                 if name.lower() not in self.SKIP_REQ:
# #                     headers[name] = v
# #         if request.META.get('CONTENT_TYPE'):
# #             headers['Content-Type'] = request.META['CONTENT_TYPE']
# #         headers['X-Forwarded-For'] = client_ip(request)
# #         body = request.body if request.method not in ('GET', 'HEAD') else None
# #         req = urllib.request.Request(self.base + request.get_full_path(), data=body, headers=headers, method=request.method)

# #         class NoRedirect(urllib.request.HTTPRedirectHandler):
# #             def redirect_request(self, *args, **kwargs):
# #                 return None

# #         try:
# #             try:
# #                 upstream = urllib.request.build_opener(NoRedirect).open(req, timeout=30)
# #             except urllib.error.HTTPError as e:  # 4xx/5xx still carry the JSON body we must pass on
# #                 upstream = e
# #             resp = HttpResponse(upstream.read(), status=upstream.getcode())
# #             for k, v in upstream.headers.items():
# #                 if k.lower() not in self.SKIP_RESP:
# #                     resp[k] = v
# #             for cookie in upstream.headers.get_all('Set-Cookie') or []:
# #                 resp.cookies.load(cookie)
# #             return resp
# #         except (urllib.error.URLError, TimeoutError):
# #             return fail(502, 'The legacy API (Express) is not reachable. Start it, or finish porting this route.')


























# """Django middleware: the replacement for the Express middleware stack in backend/src/app.ts."""
# import json
# import logging
# import os
# import threading
# import time
# import urllib.error
# import urllib.request
# from collections import defaultdict, deque

# from django.conf import settings
# from django.http import HttpResponse, JsonResponse
# from django.middleware.csrf import CsrfViewMiddleware
# from django.urls import Resolver404, resolve

# from .auth import load_user
# from .errors import ApiError

# log = logging.getLogger('core')
# SAFE = ('GET', 'HEAD', 'OPTIONS')


# def fail(status: int, message: str, details=None) -> JsonResponse:
#     body = {'success': False, 'message': message}
#     if details is not None:
#         body['details'] = details
#     return JsonResponse(body, status=status)


# def client_ip(request) -> str:
#     if settings.TRUST_PROXY:
#         fwd = request.META.get('HTTP_X_FORWARDED_FOR')
#         if fwd:
#             return fwd.split(',')[-1].strip()  # trust proxy = 1 hop: the address our proxy saw
#     return request.META.get('REMOTE_ADDR', '')


# class CorsMiddleware:
#     """cors({ origin: CORS_ORIGINS, credentials: true, methods, allowedHeaders })."""
#     METHODS = 'GET, POST, PUT, PATCH, DELETE'
#     HEADERS = 'Content-Type, X-Requested-With'

#     def __init__(self, get_response):
#         self.get_response = get_response

#     def __call__(self, request):
#         origin = request.META.get('HTTP_ORIGIN')
#         allowed = bool(origin) and origin in settings.CORS_ORIGINS
#         if request.method == 'OPTIONS' and request.META.get('HTTP_ACCESS_CONTROL_REQUEST_METHOD'):
#             response = HttpResponse(status=204)
#             if allowed:
#                 response['Access-Control-Allow-Methods'] = self.METHODS
#                 response['Access-Control-Allow-Headers'] = self.HEADERS
#         else:
#             response = self.get_response(request)
#         if allowed:
#             response['Access-Control-Allow-Origin'] = origin
#             response['Access-Control-Allow-Credentials'] = 'true'
#         response['Vary'] = ', '.join(filter(None, [response.get('Vary'), 'Origin']))
#         return response


# class RateLimitMiddleware:
#     """300 requests / minute / IP on /api (express-rate-limit). In-memory per process: use Redis if you run many workers."""
#     WINDOW, LIMIT = 60.0, 300

#     def __init__(self, get_response):
#         self.get_response = get_response
#         self.hits: dict[str, deque] = defaultdict(deque)
#         self.lock = threading.Lock()

#     def __call__(self, request):
#         if request.path.startswith('/api') and request.method != 'OPTIONS':
#             now = time.monotonic()
#             ip = client_ip(request)
#             with self.lock:
#                 q = self.hits[ip]
#                 while q and now - q[0] > self.WINDOW:
#                     q.popleft()
#                 if len(q) >= self.LIMIT:
#                     retry = int(self.WINDOW - (now - q[0])) + 1
#                     resp = fail(429, 'Too many requests, please try again later.')
#                     resp['Retry-After'] = str(retry)
#                     return resp
#                 q.append(now)
#                 if len(self.hits) > 10_000:  # keep memory bounded
#                     for k in [k for k, v in self.hits.items() if not v or now - v[-1] > self.WINDOW]:
#                         del self.hits[k]
#         return self.get_response(request)


# class AdminLoginThrottleMiddleware:
#     """Slows down password guessing on the Django admin sign-in form: 8 POSTs / 15 minutes / IP (per process)."""
#     WINDOW, LIMIT = 900.0, 8

#     def __init__(self, get_response):
#         self.get_response = get_response
#         self.hits: dict[str, deque] = defaultdict(deque)
#         self.lock = threading.Lock()

#     def __call__(self, request):
#         if request.method == 'POST' and request.path.rstrip('/') == '/admin/login':
#             now = time.monotonic()
#             ip = client_ip(request)
#             with self.lock:
#                 q = self.hits[ip]
#                 while q and now - q[0] > self.WINDOW:
#                     q.popleft()
#                 if len(q) >= self.LIMIT:
#                     return HttpResponse('Too many sign-in attempts. Try again in 15 minutes.', status=429, content_type='text/plain')
#                 q.append(now)
#         return self.get_response(request)


# class BodyLimitMiddleware:
#     """express.json({limit:'100kb'}), except 7 MB on owner/admin school routes (base64 photo uploads)."""
#     BIG = ('/api/owner/schools', '/api/admin/schools', '/api/admissions', '/admin/')  # /admin/: photo uploads from the school form

#     def __init__(self, get_response):
#         self.get_response = get_response

#     def __call__(self, request):
#         limit = 60_000_000 if request.path.rstrip('/') == '/admin/core/school/import' else 30_000_000 if request.path.startswith('/admin/') else 7_000_000 if request.path.startswith(self.BIG) else 100_000
#         try:
#             size = int(request.META.get('CONTENT_LENGTH') or 0)
#         except ValueError:
#             size = 0
#         if size > limit:
#             return fail(413, 'Request body too large')
#         return self.get_response(request)


# class CsrfHeaderMiddleware:
#     """Cookie-based requests that change data must carry X-Requested-With: gurukul."""

#     def __init__(self, get_response):
#         self.get_response = get_response

#     def __call__(self, request):
#         if request.path.startswith('/api') and request.method not in SAFE:
#             if request.META.get('HTTP_X_REQUESTED_WITH') != 'gurukul':
#                 return fail(403, 'Missing CSRF header')
#         return self.get_response(request)


# class AuthMiddleware:
#     """Gives every request `request.get_user()` (cached, hits the DB only if a view asks for it)."""

#     def __init__(self, get_response):
#         self.get_response = get_response

#     def __call__(self, request):
#         cache: dict = {}

#         def get_user():
#             if 'u' not in cache:
#                 cache['u'] = load_user(request)
#             return cache['u']

#         request.get_user = get_user
#         return self.get_response(request)


# class ApiErrorMiddleware:
#     """One place that turns every error into { success:false, message, details? }."""

#     def __init__(self, get_response):
#         self.get_response = get_response

#     def __call__(self, request):
#         return self.get_response(request)

#     def process_exception(self, request, exc):
#         if isinstance(exc, ApiError):
#             return fail(exc.status, exc.message, exc.details)
#         if isinstance(exc, json.JSONDecodeError):
#             return fail(400, 'Invalid JSON body')
#         from pydantic import ValidationError as PydanticError
#         if isinstance(exc, PydanticError):  # request-body schemas in core/schemas.py
#             details: dict[str, list[str]] = {}
#             for e in exc.errors():
#                 details.setdefault('.'.join(str(x) for x in e['loc']) or '_', []).append(e['msg'])
#             return fail(400, 'Validation failed', details)
#         from django.db import IntegrityError
#         if isinstance(exc, IntegrityError):
#             return fail(409, 'Duplicate value: this record already exists')
#         log.exception('Unhandled error on %s %s', request.method, request.path)
#         return fail(500, str(exc) if settings.DEBUG else 'Internal server error')


# class AdminCsrfMiddleware(CsrfViewMiddleware):
#     """Django's CSRF protection for the admin panel. The JSON API is protected by CsrfHeaderMiddleware instead."""

#     def process_view(self, request, callback, callback_args, callback_kwargs):
#         if request.path.startswith('/api'):
#             return None
#         return super().process_view(request, callback, callback_args, callback_kwargs)


# class LegacyProxyMiddleware:
#     """Bridge for routes not ported to Django yet (owner-signup, owner/*, admin/*, notifications, school-registrations).
#     If LEGACY_API_URL is set and no Django route matches an /api path, the request is forwarded unchanged to the old Express
#     server (cookies, body, headers) and its answer is returned. Remove it when everything is ported (leave LEGACY_API_URL empty)."""
#     SKIP_REQ = {'host', 'content-length', 'connection', 'accept-encoding'}
#     SKIP_RESP = {'transfer-encoding', 'connection', 'content-length', 'content-encoding', 'set-cookie',
#                  'access-control-allow-origin', 'access-control-allow-credentials', 'vary'}

#     def __init__(self, get_response):
#         self.get_response = get_response
#         self.base = os.environ.get('LEGACY_API_URL', '').rstrip('/')

#     def __call__(self, request):
#         if self.base and request.path.startswith('/api') and not self._routed(request.path_info):
#             return self._forward(request)
#         return self.get_response(request)

#     @staticmethod
#     def _routed(path):
#         try:
#             resolve(path)
#             return True
#         except Resolver404:
#             return False

#     def _forward(self, request):
#         headers = {}
#         for k, v in request.META.items():
#             if k.startswith('HTTP_'):
#                 name = k[5:].replace('_', '-').title()
#                 if name.lower() not in self.SKIP_REQ:
#                     headers[name] = v
#         if request.META.get('CONTENT_TYPE'):
#             headers['Content-Type'] = request.META['CONTENT_TYPE']
#         headers['X-Forwarded-For'] = client_ip(request)
#         body = request.body if request.method not in ('GET', 'HEAD') else None
#         req = urllib.request.Request(self.base + request.get_full_path(), data=body, headers=headers, method=request.method)

#         class NoRedirect(urllib.request.HTTPRedirectHandler):
#             def redirect_request(self, *args, **kwargs):
#                 return None

#         try:
#             try:
#                 upstream = urllib.request.build_opener(NoRedirect).open(req, timeout=30)
#             except urllib.error.HTTPError as e:  # 4xx/5xx still carry the JSON body we must pass on
#                 upstream = e
#             resp = HttpResponse(upstream.read(), status=upstream.getcode())
#             for k, v in upstream.headers.items():
#                 if k.lower() not in self.SKIP_RESP:
#                     resp[k] = v
#             for cookie in upstream.headers.get_all('Set-Cookie') or []:
#                 resp.cookies.load(cookie)
#             return resp
#         except (urllib.error.URLError, TimeoutError):
#             return fail(502, 'The legacy API (Express) is not reachable. Start it, or finish porting this route.')





























































"""Django middleware: the replacement for the Express middleware stack in backend/src/app.ts."""
import json
import logging
import os
import threading
import time
import urllib.error
import urllib.request
from collections import defaultdict, deque

from django.conf import settings
from django.http import HttpResponse, JsonResponse
from django.middleware.csrf import CsrfViewMiddleware
from django.urls import Resolver404, resolve

from .auth import load_user
from .errors import ApiError

log = logging.getLogger('core')
SAFE = ('GET', 'HEAD', 'OPTIONS')


def fail(status: int, message: str, details=None) -> JsonResponse:
    body = {'success': False, 'message': message}
    if details is not None:
        body['details'] = details
    return JsonResponse(body, status=status)


def client_ip(request) -> str:
    if settings.TRUST_PROXY:
        fwd = request.META.get('HTTP_X_FORWARDED_FOR')
        if fwd:
            parts = [x.strip() for x in fwd.split(',') if x.strip()]
            if parts:  # PROXY_HOPS = proxies in front of Django (1 = Render only, 2 = Vercel rewrite + Render)
                return parts[-min(settings.PROXY_HOPS, len(parts))]
    return request.META.get('REMOTE_ADDR', '')


class CorsMiddleware:
    """cors({ origin: CORS_ORIGINS, credentials: true, methods, allowedHeaders })."""
    METHODS = 'GET, POST, PUT, PATCH, DELETE'
    HEADERS = 'Content-Type, X-Requested-With, X-Portal'

    def __init__(self, get_response):
        self.get_response = get_response

    def _is_allowed(self, origin: str | None) -> bool:
        if not origin:
            return False
        norm = origin.rstrip('/')
        if any(norm == a.rstrip('/') for a in settings.CORS_ORIGINS):
            return True
        if norm in {'https://gurukulgateway-bay.vercel.app', 'https://gurukulgateway-git-main-pradnya18.vercel.app'}:
            return True
        if (norm.startswith('https://gurukulgateway') or norm.startswith('https://gurukul-gateway')) and norm.endswith('.vercel.app'):
            return True
        return False

    def __call__(self, request):
        from .serializers import clear_request_display_cache
        clear_request_display_cache()
        try:
            return self._handle_cors(request)
        finally:
            clear_request_display_cache()

    def _handle_cors(self, request):
        origin = request.META.get('HTTP_ORIGIN')
        allowed = self._is_allowed(origin)
        if request.method == 'OPTIONS' and request.META.get('HTTP_ACCESS_CONTROL_REQUEST_METHOD'):
            response = HttpResponse(status=204)
            if allowed:
                response['Access-Control-Allow-Methods'] = self.METHODS
                response['Access-Control-Allow-Headers'] = self.HEADERS
        else:
            response = self.get_response(request)
        if allowed:
            response['Access-Control-Allow-Origin'] = origin
            response['Access-Control-Allow-Credentials'] = 'true'
        response['Vary'] = ', '.join(filter(None, [response.get('Vary'), 'Origin']))
        return response


class RateLimitMiddleware:
    """300 requests / minute / IP on /api (express-rate-limit). In-memory per process: use Redis if you run many workers."""
    WINDOW, LIMIT = 60.0, 300

    def __init__(self, get_response):
        self.get_response = get_response
        self.hits: dict[str, deque] = defaultdict(deque)
        self.lock = threading.Lock()

    def __call__(self, request):
        if request.path.startswith('/api') and request.method != 'OPTIONS':
            now = time.monotonic()
            ip = client_ip(request)
            with self.lock:
                q = self.hits[ip]
                while q and now - q[0] > self.WINDOW:
                    q.popleft()
                if len(q) >= self.LIMIT:
                    retry = int(self.WINDOW - (now - q[0])) + 1
                    resp = fail(429, 'Too many requests, please try again later.')
                    resp['Retry-After'] = str(retry)
                    return resp
                q.append(now)
                if len(self.hits) > 10_000:  # keep memory bounded
                    for k in [k for k, v in self.hits.items() if not v or now - v[-1] > self.WINDOW]:
                        del self.hits[k]
        return self.get_response(request)


class AdminLoginThrottleMiddleware:
    """Slows down password guessing on the Django admin sign-in form: 8 POSTs / 15 minutes / IP (per process)."""
    WINDOW, LIMIT = 900.0, 8

    def __init__(self, get_response):
        self.get_response = get_response
        self.hits: dict[str, deque] = defaultdict(deque)
        self.lock = threading.Lock()

    def __call__(self, request):
        if request.method == 'POST' and request.path.rstrip('/') == '/admin/login':
            now = time.monotonic()
            ip = client_ip(request)
            with self.lock:
                q = self.hits[ip]
                while q and now - q[0] > self.WINDOW:
                    q.popleft()
                if len(q) >= self.LIMIT:
                    return HttpResponse('Too many sign-in attempts. Try again in 15 minutes.', status=429, content_type='text/plain')
                q.append(now)
        return self.get_response(request)


class BodyLimitMiddleware:
    """express.json({limit:'100kb'}), except 7 MB on owner/admin school routes (base64 photo uploads)."""
    BIG = ('/api/owner/schools', '/api/admin/schools', '/api/admissions', '/api/super-admin/')

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        limit = 60_000_000 if request.path.rstrip('/') == '/api/super-admin/import' else 7_000_000 if request.path.startswith(self.BIG) else 100_000
        try:
            size = int(request.META.get('CONTENT_LENGTH') or 0)
        except ValueError:
            size = 0
        if size > limit:
            return fail(413, 'Request body too large')
        return self.get_response(request)


class CsrfHeaderMiddleware:
    """Cookie-based requests that change data must carry X-Requested-With: gurukul."""
    EXEMPT_PATHS = (
        '/api/auth/forgot-password',
        '/api/auth/reset-password',
        '/api/leads/submit',
        '/api/careers/apply',
    )

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if request.path.startswith('/api') and request.method not in SAFE:
            clean_path = request.path.rstrip('/')
            is_public_view = clean_path.startswith('/api/schools/') and clean_path.endswith('/view')
            if not is_public_view and not any(clean_path == p or clean_path.startswith(p) for p in self.EXEMPT_PATHS):
                if request.META.get('HTTP_X_REQUESTED_WITH') != 'gurukul':
                    return fail(403, 'Missing CSRF header')
        return self.get_response(request)


class AuthMiddleware:
    """Gives every request `request.get_user()` (cached, hits the DB only if a view asks for it)."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        cache: dict = {}

        def get_user():
            if 'u' not in cache:
                cache['u'] = load_user(request)
            return cache['u']

        request.get_user = get_user
        response = self.get_response(request)
        new_cookie = getattr(request, 'sa_new_cookie', None)
        if new_cookie:  # super-admin inactivity timer slides forward on every authenticated request
            from .auth import sa_set_cookie
            sa_set_cookie(response, new_cookie)
        return response


class ApiErrorMiddleware:
    """One place that turns every error into { success:false, message, details? }."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        return self.get_response(request)

    def process_exception(self, request, exc):
        if isinstance(exc, ApiError):
            return fail(exc.status, exc.message, exc.details)
        if isinstance(exc, json.JSONDecodeError):
            return fail(400, 'Invalid JSON body')
        from pydantic import ValidationError as PydanticError
        if isinstance(exc, PydanticError):  # request-body schemas in core/schemas.py
            details: dict[str, list[str]] = {}
            for e in exc.errors():
                details.setdefault('.'.join(str(x) for x in e['loc']) or '_', []).append(e['msg'])
            return fail(400, 'Validation failed', details)
        from django.db import IntegrityError
        if isinstance(exc, IntegrityError):
            return fail(409, 'Duplicate value: this record already exists')
        log.exception('Unhandled error on %s %s', request.method, request.path)
        return fail(500, f"Backend error [{type(exc).__name__}]: {exc}")


class AdminCsrfMiddleware(CsrfViewMiddleware):
    """Django's CSRF protection for the admin panel. The JSON API is protected by CsrfHeaderMiddleware instead."""

    def process_view(self, request, callback, callback_args, callback_kwargs):
        if request.path.startswith('/api'):
            return None
        return super().process_view(request, callback, callback_args, callback_kwargs)


class LegacyProxyMiddleware:
    """Bridge for routes not ported to Django yet (owner-signup, owner/*, admin/*, notifications, school-registrations).
    If LEGACY_API_URL is set and no Django route matches an /api path, the request is forwarded unchanged to the old Express
    server (cookies, body, headers) and its answer is returned. Remove it when everything is ported (leave LEGACY_API_URL empty)."""
    SKIP_REQ = {'host', 'content-length', 'connection', 'accept-encoding'}
    SKIP_RESP = {'transfer-encoding', 'connection', 'content-length', 'content-encoding', 'set-cookie',
                 'access-control-allow-origin', 'access-control-allow-credentials', 'vary'}

    def __init__(self, get_response):
        self.get_response = get_response
        self.base = os.environ.get('LEGACY_API_URL', '').rstrip('/')

    def __call__(self, request):
        if self.base and request.path.startswith('/api') and not self._routed(request.path_info):
            return self._forward(request)
        return self.get_response(request)

    @staticmethod
    def _routed(path):
        try:
            resolve(path)
            return True
        except Resolver404:
            return False

    def _forward(self, request):
        headers = {}
        for k, v in request.META.items():
            if k.startswith('HTTP_'):
                name = k[5:].replace('_', '-').title()
                if name.lower() not in self.SKIP_REQ:
                    headers[name] = v
        if request.META.get('CONTENT_TYPE'):
            headers['Content-Type'] = request.META['CONTENT_TYPE']
        headers['X-Forwarded-For'] = client_ip(request)
        body = request.body if request.method not in ('GET', 'HEAD') else None
        req = urllib.request.Request(self.base + request.get_full_path(), data=body, headers=headers, method=request.method)

        class NoRedirect(urllib.request.HTTPRedirectHandler):
            def redirect_request(self, *args, **kwargs):
                return None

        try:
            try:
                upstream = urllib.request.build_opener(NoRedirect).open(req, timeout=30)
            except urllib.error.HTTPError as e:  # 4xx/5xx still carry the JSON body we must pass on
                upstream = e
            resp = HttpResponse(upstream.read(), status=upstream.getcode())
            for k, v in upstream.headers.items():
                if k.lower() not in self.SKIP_RESP:
                    resp[k] = v
            for cookie in upstream.headers.get_all('Set-Cookie') or []:
                resp.cookies.load(cookie)
            return resp
        except (urllib.error.URLError, TimeoutError):
            return fail(502, 'The legacy API (Express) is not reachable. Start it, or finish porting this route.')
