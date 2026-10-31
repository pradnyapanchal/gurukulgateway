# # """Django settings. Reads the same variable names as the old Express backend/.env where they overlap."""
# # import os
# # from pathlib import Path
# # from urllib.parse import unquote, urlparse

# # BASE_DIR = Path(__file__).resolve().parent.parent


# # def _load_dotenv() -> None:
# #     """Tiny .env reader (no extra package). Real environment variables always win."""
# #     f = BASE_DIR / '.env'
# #     if not f.exists():
# #         return
# #     for line in f.read_text(encoding='utf-8').splitlines():
# #         line = line.strip()
# #         if not line or line.startswith('#') or '=' not in line:
# #             continue
# #         k, v = line.split('=', 1)
# #         v = v.split(' #')[0].strip().strip('"').strip("'")
# #         os.environ.setdefault(k.strip(), v)


# # _load_dotenv()
# # env = os.environ.get

# # APP_ENV = env('APP_ENV', env('NODE_ENV', 'development'))
# # IS_PROD = APP_ENV == 'production'
# # DEBUG = not IS_PROD

# # SECRET_KEY = env('DJANGO_SECRET_KEY', 'dev-only-django-secret-change-me')
# # JWT_ACCESS_SECRET = env('JWT_ACCESS_SECRET', 'dev-only-access-secret-change-me-0123456789')
# # if IS_PROD and (SECRET_KEY.startswith('dev-only') or JWT_ACCESS_SECRET.startswith('dev-only')):
# #     raise RuntimeError('Set DJANGO_SECRET_KEY and JWT_ACCESS_SECRET in production')

# # ALLOWED_HOSTS = [h.strip() for h in env('ALLOWED_HOSTS', 'localhost,127.0.0.1').split(',') if h.strip()]
# # CORS_ORIGINS = [o.strip() for o in env('CORS_ORIGINS', 'http://localhost:3000').split(',') if o.strip()]




# # # CSRF_TRUSTED_ORIGINS = [
# # #     'http://localhost:3000',
# # #     'http://127.0.0.1:3000',
# # # ]


# # CSRF_TRUSTED_ORIGINS = [
# #     'http://localhost:3000',
# #     'http://127.0.0.1:3000',
# #     'http://localhost:8000',
# #     'http://127.0.0.1:8000',
# # ]
# # ACCESS_TOKEN_MINUTES = int(env('ACCESS_TOKEN_MINUTES', '15'))
# # REFRESH_TOKEN_DAYS = int(env('REFRESH_TOKEN_DAYS', '30'))
# # TRUST_PROXY = True  # same as app.set('trust proxy', 1): client IP comes from X-Forwarded-For

# # INSTALLED_APPS = [
# #     'django.contrib.admin',
# #     'django.contrib.contenttypes',
# #     'django.contrib.auth',
# #     'django.contrib.sessions',
# #     'django.contrib.messages',
# #     'django.contrib.postgres',
# #     'core',
# # ]

# # # Middleware (Express equivalents in brackets). Order matters: CORS must answer preflights first.
# # MIDDLEWARE = [
# #     'django.middleware.security.SecurityMiddleware',        # [helmet]
# #     'core.middleware.CorsMiddleware',                       # [cors]
# #     'django.middleware.gzip.GZipMiddleware',                # [compression]
# #     'core.middleware.RateLimitMiddleware',                  # [express-rate-limit: 300 req/min on /api]
# #     'core.middleware.LegacyProxyMiddleware',                 # forwards not-yet-ported /api routes to Express (LEGACY_API_URL)
# #     'core.middleware.BodyLimitMiddleware',                  # [express.json limit]
# #     'django.contrib.sessions.middleware.SessionMiddleware',     # admin panel only
# #     'core.middleware.AdminCsrfMiddleware',                      # Django CSRF for /admin only (the API uses the header check below)
# #     'django.contrib.auth.middleware.AuthenticationMiddleware',  # admin panel only
# #     'django.contrib.messages.middleware.MessageMiddleware',     # admin panel only
# #     'core.middleware.CsrfHeaderMiddleware',                 # [csrfGuard: X-Requested-With: gurukul]
# #     'core.middleware.AuthMiddleware',                       # [authenticate: gg_at JWT cookie]
# #     'core.middleware.ApiErrorMiddleware',                   # [errorHandler: {success:false,message,details}]
# # ]

# # TEMPLATES = [{
# #     'BACKEND': 'django.template.backends.django.DjangoTemplates', 'APP_DIRS': True,
# #     'OPTIONS': {'context_processors': [
# #         'django.template.context_processors.request',
# #         'django.contrib.auth.context_processors.auth',
# #         'django.contrib.messages.context_processors.messages',
# #     ]},
# # }]
# # STATIC_URL = '/static/'
# # STATIC_ROOT = BASE_DIR / 'staticfiles'  # `collectstatic` fills it; WhiteNoise serves it
# STORAGES = {
#     'default': {'BACKEND': 'django.core.files.storage.FileSystemStorage'},
#     'staticfiles': {'BACKEND': 'whitenoise.storage.CompressedManifestStaticFilesStorage' if IS_PROD
#                     else 'django.contrib.staticfiles.storage.StaticFilesStorage'},
# }

# # ROOT_URLCONF = 'config.urls'
# # WSGI_APPLICATION = 'config.wsgi.application'
# # APPEND_SLASH = False  # Express routes have no trailing slash

# # DATA_UPLOAD_MAX_MEMORY_SIZE = 7 * 1024 * 1024  # photo uploads arrive as base64; BodyLimitMiddleware enforces 100 KB elsewhere
# # SECURE_CONTENT_TYPE_NOSNIFF = True
# # SECURE_REFERRER_POLICY = 'no-referrer'
# # X_FRAME_OPTIONS = 'SAMEORIGIN'

# # --- Django admin (/admin/) session security ---------------------------------------------------------------
# # The staff login ends when the browser is closed (a cookie with no expiry date), and also after ADMIN_IDLE_MINUTES
# # without any request. A browser cannot tell the server "this tab was closed", so the idle timeout is what covers a
# # tab that is simply left open or closed while the browser keeps running.
# ADMIN_IDLE_MINUTES = int(env('ADMIN_IDLE_MINUTES', '20'))
# SESSION_EXPIRE_AT_BROWSER_CLOSE = True
# SESSION_COOKIE_AGE = ADMIN_IDLE_MINUTES * 60
# SESSION_SAVE_EVERY_REQUEST = True          # every request pushes the idle timer forward
# SESSION_COOKIE_HTTPONLY = True
# SESSION_COOKIE_SAMESITE = 'Lax'
# SESSION_COOKIE_SECURE = IS_PROD
# CSRF_COOKIE_SECURE = IS_PROD
# CSRF_COOKIE_HTTPONLY = True
# if IS_PROD:  # Render (and most hosts) terminate HTTPS at a proxy and pass X-Forwarded-Proto
#     SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')
#     SECURE_SSL_REDIRECT = env('SECURE_SSL_REDIRECT', '1') == '1'
#     SECURE_REDIRECT_EXEMPT = [r'^api/health']
#     SECURE_HSTS_SECONDS = 31536000
#     SECURE_HSTS_INCLUDE_SUBDOMAINS = True
# AUTH_PASSWORD_VALIDATORS = [
#     {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
#     {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator', 'OPTIONS': {'min_length': 12}},
#     {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
#     {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
# ]


# # def _database() -> dict:
# #     url = env('DATABASE_URL')
# #     if url:
# #         u = urlparse(url)
# #         return {
# #             'ENGINE': 'django.db.backends.postgresql',
# #             'NAME': u.path.lstrip('/'), 'USER': unquote(u.username or ''), 'PASSWORD': unquote(u.password or ''),
# #             'HOST': u.hostname or '127.0.0.1', 'PORT': str(u.port or 5432),
# #             'CONN_MAX_AGE': 60,
# #         }
# #     return {
# #         'ENGINE': 'django.db.backends.postgresql',
# #         'NAME': env('PGDATABASE', 'gurukulgateway'), 'USER': env('PGUSER', 'postgres'),
# #         'PASSWORD': env('PGPASSWORD', ''), 'HOST': env('PGHOST', '127.0.0.1'), 'PORT': env('PGPORT', '5432'),
# #         'CONN_MAX_AGE': 60,
# #     }


# # DATABASES = {'default': _database()}
# # DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# # USE_TZ = True
# # TIME_ZONE = 'UTC'
# # LANGUAGE_CODE = 'en-us'

# # LOGGING = {
# #     'version': 1, 'disable_existing_loggers': False,
# #     'handlers': {'console': {'class': 'logging.StreamHandler'}},
# #     'root': {'handlers': ['console'], 'level': 'INFO'},
# # }




# """Django settings. Reads the same variable names as the old Express backend/.env where they overlap."""
# import os
# from pathlib import Path
# from urllib.parse import unquote, urlparse

# BASE_DIR = Path(__file__).resolve().parent.parent


# def _load_dotenv() -> None:
#     """Tiny .env reader (no extra package). Real environment variables always win."""
#     f = BASE_DIR / '.env'
#     if not f.exists():
#         return
#     for line in f.read_text(encoding='utf-8').splitlines():
#         line = line.strip()
#         if not line or line.startswith('#') or '=' not in line:
#             continue
#         k, v = line.split('=', 1)
#         v = v.split(' #')[0].strip().strip('"').strip("'")
#         os.environ.setdefault(k.strip(), v)


# _load_dotenv()
# env = os.environ.get

# APP_ENV = env('APP_ENV', env('NODE_ENV', 'development'))
# IS_PROD = APP_ENV == 'production'
# DEBUG = not IS_PROD

# SECRET_KEY = env('DJANGO_SECRET_KEY', 'dev-only-django-secret-change-me')
# JWT_ACCESS_SECRET = env('JWT_ACCESS_SECRET', 'dev-only-access-secret-change-me-0123456789')
# if IS_PROD and (SECRET_KEY.startswith('dev-only') or JWT_ACCESS_SECRET.startswith('dev-only')):
#     raise RuntimeError('Set DJANGO_SECRET_KEY and JWT_ACCESS_SECRET in production')

# ALLOWED_HOSTS = [h.strip() for h in env('ALLOWED_HOSTS', 'localhost,127.0.0.1').split(',') if h.strip()]
# CORS_ORIGINS = [o.strip() for o in env('CORS_ORIGINS', 'http://localhost:3000').split(',') if o.strip()]
# ACCESS_TOKEN_MINUTES = int(env('ACCESS_TOKEN_MINUTES', '15'))
# REFRESH_TOKEN_DAYS = int(env('REFRESH_TOKEN_DAYS', '30'))
# TRUST_PROXY = True  # same as app.set('trust proxy', 1): client IP comes from X-Forwarded-For

# INSTALLED_APPS = [
#     'django.contrib.admin',
#     'django.contrib.staticfiles',  # was missing: the built-in /admin page had no CSS
#     'django.contrib.contenttypes',
#     'django.contrib.auth',
#     'django.contrib.sessions',
#     'django.contrib.messages',
#     'django.contrib.postgres',
#     'core',
# ]

# # Middleware (Express equivalents in brackets). Order matters: CORS must answer preflights first.
# MIDDLEWARE = [
#     'django.middleware.security.SecurityMiddleware',        # [helmet]
#     'whitenoise.middleware.WhiteNoiseMiddleware',           # serves /static/ (admin CSS) in production
#     'core.middleware.CorsMiddleware',                       # [cors]
#     'django.middleware.gzip.GZipMiddleware',                # [compression]
#     'core.middleware.AdminLoginThrottleMiddleware',         # max 8 admin sign-in attempts / 15 min / IP
#     'core.middleware.RateLimitMiddleware',                  # [express-rate-limit: 300 req/min on /api]
#     'core.middleware.LegacyProxyMiddleware',                 # forwards not-yet-ported /api routes to Express (LEGACY_API_URL)
#     'core.middleware.BodyLimitMiddleware',                  # [express.json limit]
#     'django.contrib.sessions.middleware.SessionMiddleware',     # admin panel only
#     'core.middleware.AdminCsrfMiddleware',                      # Django CSRF for /admin only (the API uses the header check below)
#     'django.contrib.auth.middleware.AuthenticationMiddleware',  # admin panel only
#     'django.contrib.messages.middleware.MessageMiddleware',     # admin panel only
#     'core.middleware.CsrfHeaderMiddleware',                 # [csrfGuard: X-Requested-With: gurukul]
#     'core.middleware.AuthMiddleware',                       # [authenticate: gg_at JWT cookie]
#     'core.middleware.ApiErrorMiddleware',                   # [errorHandler: {success:false,message,details}]
# ]

# TEMPLATES = [{
#     'BACKEND': 'django.template.backends.django.DjangoTemplates', 'DIRS': [BASE_DIR / 'templates'], 'APP_DIRS': True,  # DIRS first: overrides the admin templates
#     'OPTIONS': {'context_processors': [
#         'django.template.context_processors.request',
#         'django.contrib.auth.context_processors.auth',
#         'django.contrib.messages.context_processors.messages',
#     ]},
# }]
# STATIC_URL = '/static/'
# STATIC_ROOT = BASE_DIR / 'staticfiles'  # run `collectstatic` and serve it (e.g. WhiteNoise/nginx) in production

# ROOT_URLCONF = 'config.urls'
# WSGI_APPLICATION = 'config.wsgi.application'
# APPEND_SLASH = False  # Express routes have no trailing slash

# DATA_UPLOAD_MAX_MEMORY_SIZE = 7 * 1024 * 1024  # photo uploads arrive as base64; BodyLimitMiddleware enforces 100 KB elsewhere
# SECURE_CONTENT_TYPE_NOSNIFF = True
# # 'no-referrer' makes browsers send `Origin: null` on same-origin form POSTs, which breaks Django admin login (CSRF 403).
# # 'same-origin' keeps the referrer private from other sites and is Django's own default.
# SECURE_REFERRER_POLICY = 'same-origin'
# CSRF_TRUSTED_ORIGINS = [o.strip() for o in env('CSRF_TRUSTED_ORIGINS', 'http://localhost:8000,http://127.0.0.1:8000').split(',') if o.strip()]
# X_FRAME_OPTIONS = 'SAMEORIGIN'


# def _database() -> dict:
#     url = env('DATABASE_URL')
#     if url:
#         u = urlparse(url)
#         return {
#             'ENGINE': 'django.db.backends.postgresql',
#             'NAME': u.path.lstrip('/'), 'USER': unquote(u.username or ''), 'PASSWORD': unquote(u.password or ''),
#             'HOST': u.hostname or '127.0.0.1', 'PORT': str(u.port or 5432),
#             'CONN_MAX_AGE': 60,
#         }
#     return {
#         'ENGINE': 'django.db.backends.postgresql',
#         'NAME': env('PGDATABASE', 'gurukulgateway'), 'USER': env('PGUSER', 'postgres'),
#         'PASSWORD': env('PGPASSWORD', ''), 'HOST': env('PGHOST', '127.0.0.1'), 'PORT': env('PGPORT', '5432'),
#         'CONN_MAX_AGE': 60,
#     }


# DATABASES = {'default': _database()}
# DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# USE_TZ = True
# TIME_ZONE = 'UTC'
# LANGUAGE_CODE = 'en-us'

# LOGGING = {
#     'version': 1, 'disable_existing_loggers': False,
#     'handlers': {'console': {'class': 'logging.StreamHandler'}},
#     'root': {'handlers': ['console'], 'level': 'INFO'},
# }

# # Cache: Redis when REDIS_URL is set (free tiers: Upstash, Redis Cloud), otherwise per-process memory. `pip install redis` for Redis.
# REDIS_URL = env('REDIS_URL', '')
# CACHES = {'default': ({'BACKEND': 'django.core.cache.backends.redis.RedisCache', 'LOCATION': REDIS_URL, 'KEY_PREFIX': 'gg'}
#                       if REDIS_URL else {'BACKEND': 'django.core.cache.backends.locmem.LocMemCache', 'LOCATION': 'gg-local'})}








































# """Django settings. Reads the same variable names as the old Express backend/.env where they overlap."""
# import os
# from pathlib import Path
# from urllib.parse import unquote, urlparse

# BASE_DIR = Path(__file__).resolve().parent.parent


# def _load_dotenv() -> None:
#     """Tiny .env reader (no extra package). Real environment variables always win."""
#     f = BASE_DIR / '.env'
#     if not f.exists():
#         return
#     for line in f.read_text(encoding='utf-8').splitlines():
#         line = line.strip()
#         if not line or line.startswith('#') or '=' not in line:
#             continue
#         k, v = line.split('=', 1)
#         v = v.split(' #')[0].strip().strip('"').strip("'")
#         os.environ.setdefault(k.strip(), v)


# _load_dotenv()
# env = os.environ.get

# APP_ENV = env('APP_ENV', env('NODE_ENV', 'development'))
# IS_PROD = APP_ENV == 'production'
# DEBUG = not IS_PROD

# SECRET_KEY = env('DJANGO_SECRET_KEY', 'dev-only-django-secret-change-me')
# JWT_ACCESS_SECRET = env('JWT_ACCESS_SECRET', 'dev-only-access-secret-change-me-0123456789')
# if IS_PROD and (SECRET_KEY.startswith('dev-only') or JWT_ACCESS_SECRET.startswith('dev-only')):
#     raise RuntimeError('Set DJANGO_SECRET_KEY and JWT_ACCESS_SECRET in production')

# ALLOWED_HOSTS = [h.strip() for h in env('ALLOWED_HOSTS', 'localhost,127.0.0.1').split(',') if h.strip()]
# CORS_ORIGINS = [o.strip() for o in env('CORS_ORIGINS', 'http://localhost:3000').split(',') if o.strip()]
# ACCESS_TOKEN_MINUTES = int(env('ACCESS_TOKEN_MINUTES', '15'))
# REFRESH_TOKEN_DAYS = int(env('REFRESH_TOKEN_DAYS', '30'))
# # Login cookies. Frontend (vercel.app) and API (onrender.com) are different sites, so production needs 'None' (requires HTTPS).
# # If both run under ONE domain (www.x.com + api.x.com) set COOKIE_SAMESITE=Lax on Render instead.
# COOKIE_SAMESITE = env('COOKIE_SAMESITE', 'None' if IS_PROD else 'Lax')
# TRUST_PROXY = True  # same as app.set('trust proxy', 1): client IP comes from X-Forwarded-For

# INSTALLED_APPS = [
#     'django.contrib.admin',
#     'django.contrib.staticfiles',  # was missing: the built-in /admin page had no CSS
#     'django.contrib.contenttypes',
#     'django.contrib.auth',
#     'django.contrib.sessions',
#     'django.contrib.messages',
#     'django.contrib.postgres',
#     'core',
# ]

# # Middleware (Express equivalents in brackets). Order matters: CORS must answer preflights first.
# MIDDLEWARE = [
#     'django.middleware.security.SecurityMiddleware',        # [helmet]
#     'whitenoise.middleware.WhiteNoiseMiddleware',           # serves /static/ (admin CSS) in production
#     'core.middleware.CorsMiddleware',                       # [cors]
#     'django.middleware.gzip.GZipMiddleware',                # [compression]
#     'core.middleware.AdminLoginThrottleMiddleware',         # max 8 admin sign-in attempts / 15 min / IP
#     'core.middleware.RateLimitMiddleware',                  # [express-rate-limit: 300 req/min on /api]
#     'core.middleware.LegacyProxyMiddleware',                 # forwards not-yet-ported /api routes to Express (LEGACY_API_URL)
#     'core.middleware.BodyLimitMiddleware',                  # [express.json limit]
#     'django.contrib.sessions.middleware.SessionMiddleware',     # admin panel only
#     'core.middleware.AdminCsrfMiddleware',                      # Django CSRF for /admin only (the API uses the header check below)
#     'django.contrib.auth.middleware.AuthenticationMiddleware',  # admin panel only
#     'django.contrib.messages.middleware.MessageMiddleware',     # admin panel only
#     'core.middleware.CsrfHeaderMiddleware',                 # [csrfGuard: X-Requested-With: gurukul]
#     'core.middleware.AuthMiddleware',                       # [authenticate: gg_at JWT cookie]
#     'core.middleware.ApiErrorMiddleware',                   # [errorHandler: {success:false,message,details}]
# ]

# TEMPLATES = [{
#     'BACKEND': 'django.template.backends.django.DjangoTemplates', 'DIRS': [BASE_DIR / 'templates'], 'APP_DIRS': True,  # DIRS first: overrides the admin templates
#     'OPTIONS': {'context_processors': [
#         'django.template.context_processors.request',
#         'django.contrib.auth.context_processors.auth',
#         'django.contrib.messages.context_processors.messages',
#     ]},
# }]
# STATIC_URL = '/static/'
# STATIC_ROOT = BASE_DIR / 'staticfiles'  # run `collectstatic` and serve it (e.g. WhiteNoise/nginx) in production

# ROOT_URLCONF = 'config.urls'
# WSGI_APPLICATION = 'config.wsgi.application'
# APPEND_SLASH = False  # Express routes have no trailing slash

# DATA_UPLOAD_MAX_MEMORY_SIZE = 7 * 1024 * 1024  # photo uploads arrive as base64; BodyLimitMiddleware enforces 100 KB elsewhere
# SECURE_CONTENT_TYPE_NOSNIFF = True
# # 'no-referrer' makes browsers send `Origin: null` on same-origin form POSTs, which breaks Django admin login (CSRF 403).
# # 'same-origin' keeps the referrer private from other sites and is Django's own default.
# SECURE_REFERRER_POLICY = 'same-origin'
# CSRF_TRUSTED_ORIGINS = [o.strip() for o in env('CSRF_TRUSTED_ORIGINS', 'http://localhost:8000,http://127.0.0.1:8000').split(',') if o.strip()]
# X_FRAME_OPTIONS = 'SAMEORIGIN'

# STORAGES = {
#     'default': {'BACKEND': 'django.core.files.storage.FileSystemStorage'},
#     'staticfiles': {'BACKEND': 'whitenoise.storage.CompressedManifestStaticFilesStorage' if IS_PROD
#                     else 'django.contrib.staticfiles.storage.StaticFilesStorage'},
# }

# # --- Django admin (/admin/) session security ---------------------------------------------------------------
# ADMIN_IDLE_MINUTES = int(env('ADMIN_IDLE_MINUTES', '20'))
# SESSION_EXPIRE_AT_BROWSER_CLOSE = True
# SESSION_COOKIE_AGE = ADMIN_IDLE_MINUTES * 60
# SESSION_SAVE_EVERY_REQUEST = True          # every request pushes the idle timer forward
# SESSION_COOKIE_HTTPONLY = True
# SESSION_COOKIE_SAMESITE = 'Lax'
# SESSION_COOKIE_SECURE = IS_PROD
# CSRF_COOKIE_SECURE = IS_PROD
# CSRF_COOKIE_HTTPONLY = True
# if IS_PROD:  # Render (and most hosts) terminate HTTPS at a proxy and pass X-Forwarded-Proto
#     SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')
#     SECURE_SSL_REDIRECT = env('SECURE_SSL_REDIRECT', '1') == '1'
#     SECURE_REDIRECT_EXEMPT = [r'^api/health']
#     SECURE_HSTS_SECONDS = 31536000
#     SECURE_HSTS_INCLUDE_SUBDOMAINS = True
# AUTH_PASSWORD_VALIDATORS = [
#     {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
#     {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator', 'OPTIONS': {'min_length': 12}},
#     {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
#     {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
# ]


# def _database() -> dict:
#     url = env('DATABASE_URL')
#     if url:
#         u = urlparse(url)
#         return {
#             'ENGINE': 'django.db.backends.postgresql',
#             'NAME': u.path.lstrip('/'), 'USER': unquote(u.username or ''), 'PASSWORD': unquote(u.password or ''),
#             'HOST': u.hostname or '127.0.0.1', 'PORT': str(u.port or 5432),
#             'CONN_MAX_AGE': 60,
#         }
#     return {
#         'ENGINE': 'django.db.backends.postgresql',
#         'NAME': env('PGDATABASE', 'gurukulgateway'), 'USER': env('PGUSER', 'postgres'),
#         'PASSWORD': env('PGPASSWORD', ''), 'HOST': env('PGHOST', '127.0.0.1'), 'PORT': env('PGPORT', '5432'),
#         'CONN_MAX_AGE': 60,
#     }


# DATABASES = {'default': _database()}
# DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# USE_TZ = True
# TIME_ZONE = 'UTC'
# LANGUAGE_CODE = 'en-us'

# LOGGING = {
#     'version': 1, 'disable_existing_loggers': False,
#     'handlers': {'console': {'class': 'logging.StreamHandler'}},
#     'root': {'handlers': ['console'], 'level': 'INFO'},
# }

# # Cache: Redis when REDIS_URL is set (free tiers: Upstash, Redis Cloud), otherwise per-process memory. `pip install redis` for Redis.
# REDIS_URL = env('REDIS_URL', '')
# CACHES = {'default': ({'BACKEND': 'django.core.cache.backends.redis.RedisCache', 'LOCATION': REDIS_URL, 'KEY_PREFIX': 'gg'}
#                       if REDIS_URL else {'BACKEND': 'django.core.cache.backends.locmem.LocMemCache', 'LOCATION': 'gg-local'})}


















































# =====================================================================================================================
# DEPLOYMENT FIX (made by Claude for the Render + Vercel deployment). Search this file for "DEPLOY FIX" to see every change.
#   1. The block that starts at "DEPLOY FIX 1" was ABOVE the line that defines IS_PROD in the old file, which crashed Django with
#      "NameError: name 'IS_PROD' is not defined". It now sits below X_FRAME_OPTIONS (STORAGES, admin session security, HTTPS, password rules).
#   2. "DEPLOY FIX 2": new COOKIE_SAMESITE setting (used by core/auth.py) so login works between vercel.app and onrender.com.
#   3. The old fully commented-out copy of this file at the top was removed.
# Paste this whole file over backend/config/settings.py (verified: your v12 settings.py is identical to the one this was made from).
# =====================================================================================================================
"""Django settings. Reads the same variable names as the old Express backend/.env where they overlap."""
import os
from pathlib import Path
from urllib.parse import unquote, urlparse

BASE_DIR = Path(__file__).resolve().parent.parent


def _load_dotenv() -> None:
    """Tiny .env reader (no extra package). Real environment variables always win."""
    f = BASE_DIR / '.env'
    if not f.exists():
        return
    for line in f.read_text(encoding='utf-8').splitlines():
        line = line.strip()
        if not line or line.startswith('#') or '=' not in line:
            continue
        k, v = line.split('=', 1)
        v = v.split(' #')[0].strip().strip('"').strip("'")
        os.environ.setdefault(k.strip(), v)


_load_dotenv()
env = os.environ.get

APP_ENV = env('APP_ENV', env('NODE_ENV', 'development'))
IS_PROD = APP_ENV == 'production'
DEBUG = not IS_PROD

SECRET_KEY = env('DJANGO_SECRET_KEY', 'dev-only-django-secret-change-me')
JWT_ACCESS_SECRET = env('JWT_ACCESS_SECRET', 'dev-only-access-secret-change-me-0123456789')
if IS_PROD and (SECRET_KEY.startswith('dev-only') or JWT_ACCESS_SECRET.startswith('dev-only')):
    raise RuntimeError('Set DJANGO_SECRET_KEY and JWT_ACCESS_SECRET in production')

ALLOWED_HOSTS = [h.strip() for h in env('ALLOWED_HOSTS', 'localhost,127.0.0.1').split(',') if h.strip()]
CORS_ORIGINS = [o.strip() for o in env('CORS_ORIGINS', 'http://localhost:3000').split(',') if o.strip()]
ACCESS_TOKEN_MINUTES = int(env('ACCESS_TOKEN_MINUTES', '15'))
REFRESH_TOKEN_DAYS = int(env('REFRESH_TOKEN_DAYS', '30'))
# --- DEPLOY FIX 2 (new setting) ---
# Login cookies. Frontend (vercel.app) and API (onrender.com) are different sites, so production needs 'None' (requires HTTPS).
# If both run under ONE domain (www.x.com + api.x.com) set COOKIE_SAMESITE=Lax on Render instead.
COOKIE_SAMESITE = env('COOKIE_SAMESITE', 'None' if IS_PROD else 'Lax')
TRUST_PROXY = True  # same as app.set('trust proxy', 1): client IP comes from X-Forwarded-For

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.staticfiles',  # was missing: the built-in /admin page had no CSS
    'django.contrib.contenttypes',
    'django.contrib.auth',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.postgres',
    'core',
]

# Middleware (Express equivalents in brackets). Order matters: CORS must answer preflights first.
MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',        # [helmet]
    'whitenoise.middleware.WhiteNoiseMiddleware',           # serves /static/ (admin CSS) in production
    'core.middleware.CorsMiddleware',                       # [cors]
    'django.middleware.gzip.GZipMiddleware',                # [compression]
    'core.middleware.AdminLoginThrottleMiddleware',         # max 8 admin sign-in attempts / 15 min / IP
    'core.middleware.RateLimitMiddleware',                  # [express-rate-limit: 300 req/min on /api]
    'core.middleware.LegacyProxyMiddleware',                 # forwards not-yet-ported /api routes to Express (LEGACY_API_URL)
    'core.middleware.BodyLimitMiddleware',                  # [express.json limit]
    'django.contrib.sessions.middleware.SessionMiddleware',     # admin panel only
    'core.middleware.AdminCsrfMiddleware',                      # Django CSRF for /admin only (the API uses the header check below)
    'django.contrib.auth.middleware.AuthenticationMiddleware',  # admin panel only
    'django.contrib.messages.middleware.MessageMiddleware',     # admin panel only
    'core.middleware.CsrfHeaderMiddleware',                 # [csrfGuard: X-Requested-With: gurukul]
    'core.middleware.AuthMiddleware',                       # [authenticate: gg_at JWT cookie]
    'core.middleware.ApiErrorMiddleware',                   # [errorHandler: {success:false,message,details}]
]

TEMPLATES = [{
    'BACKEND': 'django.template.backends.django.DjangoTemplates', 'DIRS': [BASE_DIR / 'templates'], 'APP_DIRS': True,  # DIRS first: overrides the admin templates
    'OPTIONS': {'context_processors': [
        'django.template.context_processors.request',
        'django.contrib.auth.context_processors.auth',
        'django.contrib.messages.context_processors.messages',
    ]},
}]
STATIC_URL = '/static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'  # run `collectstatic` and serve it (e.g. WhiteNoise/nginx) in production

ROOT_URLCONF = 'config.urls'
WSGI_APPLICATION = 'config.wsgi.application'
APPEND_SLASH = False  # Express routes have no trailing slash

DATA_UPLOAD_MAX_MEMORY_SIZE = 7 * 1024 * 1024  # photo uploads arrive as base64; BodyLimitMiddleware enforces 100 KB elsewhere
SECURE_CONTENT_TYPE_NOSNIFF = True
# 'no-referrer' makes browsers send `Origin: null` on same-origin form POSTs, which breaks Django admin login (CSRF 403).
# 'same-origin' keeps the referrer private from other sites and is Django's own default.
SECURE_REFERRER_POLICY = 'same-origin'
CSRF_TRUSTED_ORIGINS = [o.strip() for o in env('CSRF_TRUSTED_ORIGINS', 'http://localhost:8000,http://127.0.0.1:8000').split(',') if o.strip()]
X_FRAME_OPTIONS = 'SAMEORIGIN'

# --- DEPLOY FIX 1 START (moved here from above IS_PROD; WhiteNoise static files, admin session security, HTTPS, password rules) ---
STORAGES = {
    'default': {'BACKEND': 'django.core.files.storage.FileSystemStorage'},
    'staticfiles': {'BACKEND': 'whitenoise.storage.CompressedManifestStaticFilesStorage' if IS_PROD
                    else 'django.contrib.staticfiles.storage.StaticFilesStorage'},
}

# --- Django admin (/admin/) session security ---------------------------------------------------------------
ADMIN_IDLE_MINUTES = int(env('ADMIN_IDLE_MINUTES', '20'))
SESSION_EXPIRE_AT_BROWSER_CLOSE = True
SESSION_COOKIE_AGE = ADMIN_IDLE_MINUTES * 60
SESSION_SAVE_EVERY_REQUEST = True          # every request pushes the idle timer forward
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = 'Lax'
SESSION_COOKIE_SECURE = IS_PROD
CSRF_COOKIE_SECURE = IS_PROD
CSRF_COOKIE_HTTPONLY = True
if IS_PROD:  # Render (and most hosts) terminate HTTPS at a proxy and pass X-Forwarded-Proto
    SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')
    SECURE_SSL_REDIRECT = env('SECURE_SSL_REDIRECT', '1') == '1'
    SECURE_REDIRECT_EXEMPT = [r'^api/health']
    SECURE_HSTS_SECONDS = 31536000
    SECURE_HSTS_INCLUDE_SUBDOMAINS = True
AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator', 'OPTIONS': {'min_length': 12}},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]
# --- DEPLOY FIX 1 END ---
LOGGING = {
       "version": 1,
       "disable_existing_loggers": False,
       "handlers": {"console": {"class": "logging.StreamHandler"}},
       "loggers": {
           "django.request": {"handlers": ["console"], "level": "ERROR"},
           "core.errors": {"handlers": ["console"], "level": "ERROR"},
       },
   }

def _database() -> dict:
    url = env('DATABASE_URL')
    if url:
        u = urlparse(url)
        return {
            'ENGINE': 'django.db.backends.postgresql',
            'NAME': u.path.lstrip('/'), 'USER': unquote(u.username or ''), 'PASSWORD': unquote(u.password or ''),
            'HOST': u.hostname or '127.0.0.1', 'PORT': str(u.port or 5432),
            'CONN_MAX_AGE': 60,
        }
    return {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': env('PGDATABASE', 'gurukulgateway'), 'USER': env('PGUSER', 'postgres'),
        'PASSWORD': env('PGPASSWORD', ''), 'HOST': env('PGHOST', '127.0.0.1'), 'PORT': env('PGPORT', '5432'),
        'CONN_MAX_AGE': 60,
    }


DATABASES = {'default': _database()}
DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

USE_TZ = True
TIME_ZONE = 'UTC'
LANGUAGE_CODE = 'en-us'

LOGGING = {
    'version': 1, 'disable_existing_loggers': False,
    'handlers': {'console': {'class': 'logging.StreamHandler'}},
    'root': {'handlers': ['console'], 'level': 'INFO'},
}

# Cache: Redis when REDIS_URL is set (free tiers: Upstash, Redis Cloud), otherwise per-process memory. `pip install redis` for Redis.
REDIS_URL = env('REDIS_URL', '')
CACHES = {'default': ({'BACKEND': 'django.core.cache.backends.redis.RedisCache', 'LOCATION': REDIS_URL, 'KEY_PREFIX': 'gg'}
                      if REDIS_URL else {'BACKEND': 'django.core.cache.backends.locmem.LocMemCache', 'LOCATION': 'gg-local'})}
