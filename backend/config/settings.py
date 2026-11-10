# # #=====================================================================================================================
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
# # ACCESS_TOKEN_MINUTES = int(env('ACCESS_TOKEN_MINUTES', '15'))
# # REFRESH_TOKEN_DAYS = int(env('REFRESH_TOKEN_DAYS', '30'))
# # # --- DEPLOY FIX 2 (new setting) ---
# # # Login cookies. Frontend (vercel.app) and API (onrender.com) are different sites, so production needs 'None' (requires HTTPS).
# # # If both run under ONE domain (www.x.com + api.x.com) set COOKIE_SAMESITE=Lax on Render instead.
# # COOKIE_SAMESITE = env('COOKIE_SAMESITE', 'None' if IS_PROD else 'Lax')
# # TRUST_PROXY = True  # same as app.set('trust proxy', 1): client IP comes from X-Forwarded-For

# # INSTALLED_APPS = [
# #     'django.contrib.admin',
# #     'django.contrib.staticfiles',  # was missing: the built-in /admin page had no CSS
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
# #     'whitenoise.middleware.WhiteNoiseMiddleware',           # serves /static/ (admin CSS) in production
# #     'core.middleware.CorsMiddleware',                       # [cors]
# #     'django.middleware.gzip.GZipMiddleware',                # [compression]
# #     'core.middleware.AdminLoginThrottleMiddleware',         # max 8 admin sign-in attempts / 15 min / IP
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
# #     'BACKEND': 'django.template.backends.django.DjangoTemplates', 'DIRS': [BASE_DIR / 'templates'], 'APP_DIRS': True,  # DIRS first: overrides the admin templates
# #     'OPTIONS': {'context_processors': [
# #         'django.template.context_processors.request',
# #         'django.contrib.auth.context_processors.auth',
# #         'django.contrib.messages.context_processors.messages',
# #     ]},
# # }]
# # STATIC_URL = '/static/'
# # STATIC_ROOT = BASE_DIR / 'staticfiles'  # run `collectstatic` and serve it (e.g. WhiteNoise/nginx) in production

# # ROOT_URLCONF = 'config.urls'
# # WSGI_APPLICATION = 'config.wsgi.application'
# # APPEND_SLASH = False  # Express routes have no trailing slash

# # DATA_UPLOAD_MAX_MEMORY_SIZE = 7 * 1024 * 1024  # photo uploads arrive as base64; BodyLimitMiddleware enforces 100 KB elsewhere
# # SECURE_CONTENT_TYPE_NOSNIFF = True
# # # 'no-referrer' makes browsers send `Origin: null` on same-origin form POSTs, which breaks Django admin login (CSRF 403).
# # # 'same-origin' keeps the referrer private from other sites and is Django's own default.
# # SECURE_REFERRER_POLICY = 'same-origin'
# # CSRF_TRUSTED_ORIGINS = [o.strip() for o in env('CSRF_TRUSTED_ORIGINS', 'http://localhost:8000,http://127.0.0.1:8000').split(',') if o.strip()]
# # X_FRAME_OPTIONS = 'SAMEORIGIN'

# # # --- DEPLOY FIX 1 START (moved here from above IS_PROD; WhiteNoise static files, admin session security, HTTPS, password rules) ---
# # STORAGES = {
# #     'default': {'BACKEND': 'django.core.files.storage.FileSystemStorage'},
# #     'staticfiles': {'BACKEND': 'whitenoise.storage.CompressedManifestStaticFilesStorage' if IS_PROD
# #                     else 'django.contrib.staticfiles.storage.StaticFilesStorage'},
# # }

# # # --- Django admin (/admin/) session security ---------------------------------------------------------------
# # ADMIN_IDLE_MINUTES = int(env('ADMIN_IDLE_MINUTES', '20'))
# # SESSION_EXPIRE_AT_BROWSER_CLOSE = True
# # SESSION_COOKIE_AGE = ADMIN_IDLE_MINUTES * 60
# # SESSION_SAVE_EVERY_REQUEST = True          # every request pushes the idle timer forward
# # SESSION_COOKIE_HTTPONLY = True
# # SESSION_COOKIE_SAMESITE = 'Lax'
# # SESSION_COOKIE_SECURE = IS_PROD
# # CSRF_COOKIE_SECURE = IS_PROD
# # CSRF_COOKIE_HTTPONLY = True
# # if IS_PROD:  # Render (and most hosts) terminate HTTPS at a proxy and pass X-Forwarded-Proto
# #     SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')
# #     SECURE_SSL_REDIRECT = env('SECURE_SSL_REDIRECT', '1') == '1'
# #     SECURE_REDIRECT_EXEMPT = [r'^api/health']
# #     SECURE_HSTS_SECONDS = 31536000
# #     SECURE_HSTS_INCLUDE_SUBDOMAINS = True
# # AUTH_PASSWORD_VALIDATORS = [
# #     {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
# #     {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator', 'OPTIONS': {'min_length': 12}},
# #     {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
# #     {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
# # ]
# # # --- DEPLOY FIX 1 END ---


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

# # # Cache: Redis when REDIS_URL is set (free tiers: Upstash, Redis Cloud), otherwise per-process memory. `pip install redis` for Redis.
# # REDIS_URL = env('REDIS_URL', '')
# # CACHES = {'default': ({'BACKEND': 'django.core.cache.backends.redis.RedisCache', 'LOCATION': REDIS_URL, 'KEY_PREFIX': 'gg'}
# #                       if REDIS_URL else {'BACKEND': 'django.core.cache.backends.locmem.LocMemCache', 'LOCATION': 'gg-local'})}






















































# #=====================================================================================================================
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
# # --- DEPLOY FIX 2 (new setting) ---
# # Login cookies. Frontend (vercel.app) and API (onrender.com) are different sites, so production needs 'None' (requires HTTPS).
# # If both run under ONE domain (www.x.com + api.x.com) set COOKIE_SAMESITE=Lax on Render instead.
# COOKIE_SAMESITE = env('COOKIE_SAMESITE', 'None' if IS_PROD else 'Lax')
# TRUST_PROXY = True  # same as app.set('trust proxy', 1): client IP comes from X-Forwarded-For
# # How many proxies sit in front of Django. Render alone = 1. Vercel rewrite (/api -> Render) + Render = 2.
# PROXY_HOPS = max(1, int(env('PROXY_HOPS', '1')))
# # Super-admin cookie. The browser only talks to the Next.js address (Next forwards /api), so Lax is correct and safest.
# SA_COOKIE_SAMESITE = env('SA_COOKIE_SAMESITE', 'Lax')

# # INSTALLED_APPS = [
# #     'django.contrib.contenttypes',
# #     'django.contrib.auth',
# #     'django.contrib.postgres',
# #     'core',
# # ]




# INSTALLED_APPS = [
#     'django.contrib.admin',
#     'django.contrib.auth',
#     'django.contrib.contenttypes',
#     'django.contrib.sessions',
#     'django.contrib.messages',
#     'django.contrib.staticfiles',
#     'django.contrib.postgres',
#     'core',
# ]










# # Middleware (Express equivalents in brackets). Order matters: CORS must answer preflights first.
# MIDDLEWARE = [
#     'django.middleware.security.SecurityMiddleware',        # [helmet]
#     'whitenoise.middleware.WhiteNoiseMiddleware',
#     'core.middleware.CorsMiddleware',                       # [cors]
#     'django.middleware.gzip.GZipMiddleware',                # [compression]
#     'core.middleware.RateLimitMiddleware',                  # [express-rate-limit: 300 req/min on /api]
#     'core.middleware.LegacyProxyMiddleware',                 # forwards not-yet-ported /api routes to Express (LEGACY_API_URL)
#     'core.middleware.BodyLimitMiddleware',                  # [express.json limit]
#     'core.middleware.CsrfHeaderMiddleware',                 # [csrfGuard: X-Requested-With: gurukul]
#     'core.middleware.AuthMiddleware',                       # [authenticate: gg_at JWT cookie]
#     'core.middleware.ApiErrorMiddleware',                   # [errorHandler: {success:false,message,details}]
# ]

# TEMPLATES = [{
#     'BACKEND': 'django.template.backends.django.DjangoTemplates', 'DIRS': [], 'APP_DIRS': True,
#     'OPTIONS': {'context_processors': [
#         'django.template.context_processors.request',
#         'django.contrib.auth.context_processors.auth',
#     ]},
# }]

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

# # --- DEPLOY FIX 1 START (moved here from above IS_PROD; WhiteNoise static files, admin session security, HTTPS, password rules) ---
# # STORAGES = {'default': {'BACKEND': 'django.core.files.storage.FileSystemStorage'}}  # no static files: the Django admin is gone
# STORAGES = {
#     'default': {
#         'BACKEND': 'django.core.files.storage.FileSystemStorage',
#     },
#     'staticfiles': {
#         'BACKEND': 'whitenoise.storage.CompressedManifestStaticFilesStorage'
#         if IS_PROD
#         else 'django.contrib.staticfiles.storage.StaticFilesStorage',
#     },
# }

# STATIC_URL = '/static/'
# STATIC_ROOT = BASE_DIR / 'staticfiles'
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
# # --- DEPLOY FIX 1 END ---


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

ALLOWED_HOSTS = list({h.strip() for h in env('ALLOWED_HOSTS', 'localhost,127.0.0.1,.onrender.com').split(',') if h.strip()} | {'localhost', '127.0.0.1', '.onrender.com'})
DEFAULT_CORS_ORIGINS = {
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'https://gurukulgateway.vercel.app',
    'https://gurukulgateway-git-main-pradnya18.vercel.app',
}
CORS_ORIGINS = list({o.strip() for o in env('CORS_ORIGINS', '').split(',') if o.strip()} | DEFAULT_CORS_ORIGINS)
ACCESS_TOKEN_MINUTES = int(env('ACCESS_TOKEN_MINUTES', '15'))
REFRESH_TOKEN_DAYS = int(env('REFRESH_TOKEN_DAYS', '30'))

# Login cookies. Frontend (vercel.app) and API (onrender.com) are different sites, so production needs 'None' (requires HTTPS).
# If both run under ONE domain (www.x.com + api.x.com) set COOKIE_SAMESITE=Lax on Render instead.
COOKIE_SAMESITE = env('COOKIE_SAMESITE', 'None' if IS_PROD else 'Lax')
TRUST_PROXY = True  # same as app.set('trust proxy', 1): client IP comes from X-Forwarded-For
# How many proxies sit in front of Django. Render alone = 1. Vercel rewrite (/api -> Render) + Render = 2.
PROXY_HOPS = max(1, int(env('PROXY_HOPS', '1')))
# Super-admin cookie. The browser only talks to the Next.js address (Next forwards /api), so Lax is correct and safest.
SA_COOKIE_SAMESITE = env('SA_COOKIE_SAMESITE', 'Lax')

INSTALLED_APPS = [
    'django.contrib.contenttypes',
    'django.contrib.auth',
    'django.contrib.staticfiles',   # needed for collectstatic + WhiteNoise
    'django.contrib.postgres',
    'core',
]

# Order matters: CORS must answer preflights first. WhiteNoise sits right after SecurityMiddleware.
MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'whitenoise.middleware.WhiteNoiseMiddleware',
    'core.middleware.CorsMiddleware',
    'django.middleware.gzip.GZipMiddleware',
    'core.middleware.RateLimitMiddleware',
    'core.middleware.LegacyProxyMiddleware',
    'core.middleware.BodyLimitMiddleware',
    'core.middleware.CsrfHeaderMiddleware',
    'core.middleware.AuthMiddleware',
    'core.middleware.ApiErrorMiddleware',
]

TEMPLATES = [{
    'BACKEND': 'django.template.backends.django.DjangoTemplates',
    'DIRS': [],
    'APP_DIRS': True,
    'OPTIONS': {'context_processors': [
        'django.template.context_processors.request',
        'django.contrib.auth.context_processors.auth',
    ]},
}]

ROOT_URLCONF = 'config.urls'
WSGI_APPLICATION = 'config.wsgi.application'
APPEND_SLASH = False  # Express routes have no trailing slash

DATA_UPLOAD_MAX_MEMORY_SIZE = 7 * 1024 * 1024  # photo uploads arrive as base64; BodyLimitMiddleware enforces 100 KB elsewhere
SECURE_CONTENT_TYPE_NOSNIFF = True
SECURE_REFERRER_POLICY = 'same-origin'
DEFAULT_CSRF_ORIGINS = {
    'http://localhost:8000',
    'http://127.0.0.1:8000',
    'http://localhost:3000',
    'https://gurukulgateway.vercel.app',
    'https://gurukulgateway-git-main-pradnya18.vercel.app',
}
CSRF_TRUSTED_ORIGINS = list({o.strip() for o in env('CSRF_TRUSTED_ORIGINS', '').split(',') if o.strip()} | DEFAULT_CSRF_ORIGINS)
X_FRAME_OPTIONS = 'SAMEORIGIN'

STORAGES = {
    'default': {
        'BACKEND': 'django.core.files.storage.FileSystemStorage',
    },
    'staticfiles': {
        'BACKEND': 'whitenoise.storage.CompressedManifestStaticFilesStorage'
        if IS_PROD
        else 'django.contrib.staticfiles.storage.StaticFilesStorage',
    },
}

STATIC_URL = '/static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'

CSRF_COOKIE_SECURE = IS_PROD
CSRF_COOKIE_HTTPONLY = True
if IS_PROD:  # Render terminates HTTPS at a proxy and passes X-Forwarded-Proto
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

# Cache: Redis when REDIS_URL is set, otherwise per-process memory.
REDIS_URL = env('REDIS_URL', '')
CACHES = {'default': ({'BACKEND': 'django.core.cache.backends.redis.RedisCache', 'LOCATION': REDIS_URL, 'KEY_PREFIX': 'gg'}
                      if REDIS_URL else {'BACKEND': 'django.core.cache.backends.locmem.LocMemCache', 'LOCATION': 'gg-local'})}