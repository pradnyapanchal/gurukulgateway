# # """Access-token (gg_at cookie) handling. Same cookie names, secret and claims as backend/src/utils/auth.ts,
# # so users who are already signed in stay signed in after the switch."""
# # import hashlib
# # import secrets
# # import uuid
# # from datetime import timedelta

# # import jwt
# # from argon2 import PasswordHasher
# # from argon2.exceptions import InvalidHashError, VerificationError
# # from django.conf import settings
# # from django.utils import timezone

# # from .errors import ApiError
# # from .models import RefreshSession, SchoolRegistration, User

# # ACCESS_COOKIE = 'gg_at'
# # REFRESH_COOKIE = 'gg_rt'


# # def verify_access_token(token: str) -> dict | None:
# #     try:
# #         p = jwt.decode(token, settings.JWT_ACCESS_SECRET, algorithms=['HS256'])
# #     except jwt.PyJWTError:
# #         return None
# #     return p if isinstance(p.get('sub'), str) else None


# # def sha256(s: str) -> str:
# #     return hashlib.sha256(s.encode()).hexdigest()


# # def load_user(request) -> User | None:
# #     """Checks the database each time, so suspending an account works immediately (same as the Express version)."""
# #     token = request.COOKIES.get(ACCESS_COOKIE)
# #     payload = verify_access_token(token) if token else None
# #     if not payload:
# #         return None
# #     return User.objects.filter(pk=payload['sub'], status='active').first()


# # def clear_session_cookies(response) -> None:
# #     response.delete_cookie(ACCESS_COOKIE, path='/', samesite='Lax')
# #     response.delete_cookie(REFRESH_COOKIE, path='/api/auth', samesite='Lax')


# # def authenticate(request) -> User:
# #     user = request.get_user()
# #     if user is None:
# #         raise ApiError(401, 'Please sign in')
# #     return user


# # def require_roles(request, *roles: str) -> User:
# #     user = authenticate(request)
# #     if user.role not in roles:
# #         raise ApiError(403, 'You do not have access to this')
# #     return user


# # def require_admin(request) -> User:
# #     return require_roles(request, 'admin')


# # _hasher = PasswordHasher()  # argon2id; verifies hashes created by the Node `argon2` package (standard PHC strings)


# # def hash_password(plain: str) -> str:
# #     return _hasher.hash(plain)


# # def verify_password(hashed: str, plain: str) -> bool:
# #     try:
# #         return _hasher.verify(hashed, plain)
# #     except (VerificationError, InvalidHashError):
# #         return False


# # def sign_access_token(user: User) -> str:
# #     now = timezone.now()
# #     return jwt.encode({'sub': user.id, 'role': user.role, 'iat': now,
# #                        'exp': now + timedelta(minutes=settings.ACCESS_TOKEN_MINUTES)}, settings.JWT_ACCESS_SECRET, algorithm='HS256')


# # def start_session(request, response, user: User, family_id: str | None = None) -> None:
# #     """Creates a refresh-token row and sets both cookies (same names/paths/lifetimes as the Express version)."""
# #     from .middleware import client_ip
# #     refresh = secrets.token_urlsafe(48)
# #     RefreshSession.objects.create(
# #         user=user, family_id=family_id or str(uuid.uuid4()), token_hash=sha256(refresh),
# #         expires_at=timezone.now() + timedelta(days=settings.REFRESH_TOKEN_DAYS),
# #         user_agent=(request.META.get('HTTP_USER_AGENT') or '')[:200] or None, ip=client_ip(request),
# #     )
# #     flags = {'httponly': True, 'secure': settings.IS_PROD, 'samesite': 'Lax'}
# #     response.set_cookie(ACCESS_COOKIE, sign_access_token(user), max_age=settings.ACCESS_TOKEN_MINUTES * 60, path='/', **flags)
# #     response.set_cookie(REFRESH_COOKIE, refresh, max_age=settings.REFRESH_TOKEN_DAYS * 86400, path='/api/auth', **flags)


# # def rotate_session(refresh: str) -> RefreshSession | None:
# #     """A token that was already used revokes its whole family (theft detection)."""
# #     row = RefreshSession.objects.filter(token_hash=sha256(refresh)).first()
# #     if not row:
# #         return None
# #     now = timezone.now()
# #     if row.revoked_at or row.expires_at < now:
# #         RefreshSession.objects.filter(family_id=row.family_id, revoked_at__isnull=True).update(revoked_at=now)
# #         return None
# #     row.revoked_at = now
# #     row.save(update_fields=['revoked_at'])
# #     return row


# # def owner_access_block(owner_id: str) -> str | None:
# #     """A school owner may sign in only once an admin approved their registration."""
# #     regs = list(SchoolRegistration.objects.filter(owner_id=owner_id).order_by('-created_at'))
# #     if not regs or any(r.status == 'approved' for r in regs):
# #         return None
# #     latest = regs[0]
# #     note = f' Reason: {latest.review_note}' if latest.review_note else ''
# #     return {
# #         'rejected': f'Your school registration was not approved.{note} Please contact support if you think this is a mistake.',
# #         'suspended': f'Your school account has been suspended.{note} Please contact support.',
# #         'info_requested': f'The admin needs more information about your registration.{note} Check your email, or contact support.',
# #     }.get(latest.status, 'Your registration is pending admin approval. We will email you as soon as it is approved, then you can sign in here.')


# # def revoke_all_sessions(user_id) -> None:
# #     """Signs a user out everywhere (suspend / reject / delete)."""
# #     RefreshSession.objects.filter(user_id=str(user_id), revoked_at__isnull=True).update(revoked_at=timezone.now())


























# """Access-token (gg_at cookie) handling. Same cookie names, secret and claims as backend/src/utils/auth.ts,
# so users who are already signed in stay signed in after the switch."""
# import hashlib
# import secrets
# import uuid
# from datetime import timedelta

# import jwt
# from argon2 import PasswordHasher
# from argon2.exceptions import InvalidHashError, VerificationError
# from django.conf import settings
# from django.utils import timezone

# from .errors import ApiError
# from .models import RefreshSession, SchoolRegistration, User

# ACCESS_COOKIE = 'gg_at'
# REFRESH_COOKIE = 'gg_rt'


# def verify_access_token(token: str) -> dict | None:
#     try:
#         p = jwt.decode(token, settings.JWT_ACCESS_SECRET, algorithms=['HS256'])
#     except jwt.PyJWTError:
#         return None
#     return p if isinstance(p.get('sub'), str) else None


# def sha256(s: str) -> str:
#     return hashlib.sha256(s.encode()).hexdigest()


# def load_user(request) -> User | None:
#     """Checks the database each time, so suspending an account works immediately (same as the Express version)."""
#     token = request.COOKIES.get(ACCESS_COOKIE)
#     payload = verify_access_token(token) if token else None
#     if not payload:
#         return None
#     return User.objects.filter(pk=payload['sub'], status='active').first()


# def clear_session_cookies(response) -> None:
#     # DEPLOY FIX 3: samesite below was 'Lax'; now settings.COOKIE_SAMESITE so deleting the cookie matches how it was set (see config/settings.py)
#     response.delete_cookie(ACCESS_COOKIE, path='/', samesite=settings.COOKIE_SAMESITE)
#     response.delete_cookie(REFRESH_COOKIE, path='/api/auth', samesite=settings.COOKIE_SAMESITE)


# def authenticate(request) -> User:
#     user = request.get_user()
#     if user is None:
#         raise ApiError(401, 'Please sign in')
#     return user


# def require_roles(request, *roles: str) -> User:
#     user = authenticate(request)
#     if user.role not in roles:
#         raise ApiError(403, 'You do not have access to this')
#     return user


# def require_admin(request) -> User:
#     return require_roles(request, 'admin')


# _hasher = PasswordHasher()  # argon2id; verifies hashes created by the Node `argon2` package (standard PHC strings)


# def hash_password(plain: str) -> str:
#     return _hasher.hash(plain)


# def verify_password(hashed: str, plain: str) -> bool:
#     try:
#         return _hasher.verify(hashed, plain)
#     except (VerificationError, InvalidHashError):
#         return False


# def sign_access_token(user: User) -> str:
#     now = timezone.now()
#     return jwt.encode({'sub': user.id, 'role': user.role, 'iat': now,
#                        'exp': now + timedelta(minutes=settings.ACCESS_TOKEN_MINUTES)}, settings.JWT_ACCESS_SECRET, algorithm='HS256')


# def start_session(request, response, user: User, family_id: str | None = None) -> None:
#     """Creates a refresh-token row and sets both cookies (same names/paths/lifetimes as the Express version)."""
#     from .middleware import client_ip
#     refresh = secrets.token_urlsafe(48)
#     RefreshSession.objects.create(
#         user=user, family_id=family_id or str(uuid.uuid4()), token_hash=sha256(refresh),
#         expires_at=timezone.now() + timedelta(days=settings.REFRESH_TOKEN_DAYS),
#         user_agent=(request.META.get('HTTP_USER_AGENT') or '')[:200] or None, ip=client_ip(request),
#     )
#     # DEPLOY FIX 3: samesite='None' (with secure=True) only if frontend and API are on different sites; Lax on same origin
#     flags = {'httponly': True, 'secure': settings.IS_PROD, 'samesite': settings.COOKIE_SAMESITE}
#     response.set_cookie(ACCESS_COOKIE, sign_access_token(user), max_age=settings.ACCESS_TOKEN_MINUTES * 60, path='/', **flags)
#     response.set_cookie(REFRESH_COOKIE, refresh, max_age=settings.REFRESH_TOKEN_DAYS * 86400, path='/api/auth', **flags)


# def rotate_session(refresh: str) -> RefreshSession | None:
#     """A token that was already used revokes its whole family (theft detection)."""
#     row = RefreshSession.objects.filter(token_hash=sha256(refresh)).first()
#     if not row:
#         return None
#     now = timezone.now()
#     if row.revoked_at or row.expires_at < now:
#         RefreshSession.objects.filter(family_id=row.family_id, revoked_at__isnull=True).update(revoked_at=now)
#         return None
#     row.revoked_at = now
#     row.save(update_fields=['revoked_at'])
#     return row


# def owner_access_block(owner_id: str) -> str | None:
#     """A school owner may sign in only once an admin approved their registration."""
#     regs = list(SchoolRegistration.objects.filter(owner_id=owner_id).order_by('-created_at'))
#     if not regs or any(r.status == 'approved' for r in regs):
#         return None
#     latest = regs[0]
#     note = f' Reason: {latest.review_note}' if latest.review_note else ''
#     return {
#         'rejected': f'Your school registration was not approved.{note} Please contact support if you think this is a mistake.',
#         'suspended': f'Your school account has been suspended.{note} Please contact support.',
#         'info_requested': f'The admin needs more information about your registration.{note} Check your email, or contact support.',
#     }.get(latest.status, 'Your registration is pending admin approval. We will email you as soon as it is approved, then you can sign in here.')


# def revoke_all_sessions(user_id) -> None:
#     """Signs a user out everywhere (suspend / reject / delete)."""
#     RefreshSession.objects.filter(user_id=str(user_id), revoked_at__isnull=True).update(revoked_at=timezone.now())




















# """Access-token (gg_at cookie) handling. Same cookie names, secret and claims as backend/src/utils/auth.ts,
# so users who are already signed in stay signed in after the switch."""
# import hashlib
# import secrets
# import uuid
# from datetime import timedelta

# import jwt
# from argon2 import PasswordHasher
# from argon2.exceptions import InvalidHashError, VerificationError
# from django.conf import settings
# from django.utils import timezone

# from .errors import ApiError
# from .models import RefreshSession, SchoolRegistration, User

# ACCESS_COOKIE = 'gg_at'
# REFRESH_COOKIE = 'gg_rt'


# def verify_access_token(token: str) -> dict | None:
#     try:
#         p = jwt.decode(token, settings.JWT_ACCESS_SECRET, algorithms=['HS256'])
#     except jwt.PyJWTError:
#         return None
#     return p if isinstance(p.get('sub'), str) else None


# def sha256(s: str) -> str:
#     return hashlib.sha256(s.encode()).hexdigest()


# def load_user(request) -> User | None:
#     """Checks the database each time, so suspending an account works immediately (same as the Express version)."""
#     token = request.COOKIES.get(ACCESS_COOKIE)
#     payload = verify_access_token(token) if token else None
#     if not payload:
#         return None
#     return User.objects.filter(pk=payload['sub'], status='active').first()


# def clear_session_cookies(response) -> None:
#     # DEPLOY FIX 3: samesite below was 'Lax'; now settings.COOKIE_SAMESITE so deleting the cookie matches how it was set (see config/settings.py)
#     response.delete_cookie(ACCESS_COOKIE, path='/', samesite=settings.COOKIE_SAMESITE)
#     response.delete_cookie(REFRESH_COOKIE, path='/api/auth', samesite=settings.COOKIE_SAMESITE)


# def authenticate(request) -> User:
#     user = request.get_user()
#     if user is None:
#         raise ApiError(401, 'Please sign in')
#     return user


# def require_roles(request, *roles: str) -> User:
#     user = authenticate(request)
#     if user.role not in roles:
#         raise ApiError(403, 'You do not have access to this')
#     return user


# def require_admin(request) -> User:
#     return require_roles(request, 'admin')


# _hasher = PasswordHasher()  # argon2id; verifies hashes created by the Node `argon2` package (standard PHC strings)


# def hash_password(plain: str) -> str:
#     return _hasher.hash(plain)


# def verify_password(hashed: str, plain: str) -> bool:
#     try:
#         return _hasher.verify(hashed, plain)
#     except (VerificationError, InvalidHashError):
#         return False


# def sign_access_token(user: User) -> str:
#     now = timezone.now()
#     return jwt.encode({'sub': user.id, 'role': user.role, 'iat': now,
#                        'exp': now + timedelta(minutes=settings.ACCESS_TOKEN_MINUTES)}, settings.JWT_ACCESS_SECRET, algorithm='HS256')


# def start_session(request, response, user: User, family_id: str | None = None) -> None:
#     """Creates a refresh-token row and sets both cookies (same names/paths/lifetimes as the Express version)."""
#     from .middleware import client_ip
#     refresh = secrets.token_urlsafe(48)
#     RefreshSession.objects.create(
#         user=user, family_id=family_id or str(uuid.uuid4()), token_hash=sha256(refresh),
#         expires_at=timezone.now() + timedelta(days=settings.REFRESH_TOKEN_DAYS),
#         user_agent=(request.META.get('HTTP_USER_AGENT') or '')[:200] or None, ip=client_ip(request),
#     )
#     # DEPLOY FIX 3: samesite='None' (with secure=True) only if frontend and API are on different sites; Lax on same origin
#     flags = {'httponly': True, 'secure': settings.IS_PROD, 'samesite': settings.COOKIE_SAMESITE}
#     response.set_cookie(ACCESS_COOKIE, sign_access_token(user), max_age=settings.ACCESS_TOKEN_MINUTES * 60, path='/', **flags)
#     response.set_cookie(REFRESH_COOKIE, refresh, max_age=settings.REFRESH_TOKEN_DAYS * 86400, path='/api/auth', **flags)


# def rotate_session(refresh: str) -> RefreshSession | None:
#     """A token that was already used revokes its whole family (theft detection)."""
#     row = RefreshSession.objects.filter(token_hash=sha256(refresh)).first()
#     if not row:
#         return None
#     now = timezone.now()
#     if row.revoked_at or row.expires_at < now:
#         RefreshSession.objects.filter(family_id=row.family_id, revoked_at__isnull=True).update(revoked_at=now)
#         return None
#     row.revoked_at = now
#     row.save(update_fields=['revoked_at'])
#     return row


# def owner_access_block(owner_id: str) -> str | None:
#     """A school owner may sign in only once an admin approved their registration."""
#     regs = list(SchoolRegistration.objects.filter(owner_id=owner_id).order_by('-created_at'))
#     if not regs or any(r.status == 'approved' for r in regs):
#         return None
#     latest = regs[0]
#     note = f' Reason: {latest.review_note}' if latest.review_note else ''
#     return {
#         'rejected': f'Your school registration was not approved.{note} Please contact support if you think this is a mistake.',
#         'suspended': f'Your school account has been suspended.{note} Please contact support.',
#         'info_requested': f'The admin needs more information about your registration.{note} Check your email, or contact support.',
#     }.get(latest.status, 'Your registration is pending admin approval. We will email you as soon as it is approved, then you can sign in here.')


# def revoke_all_sessions(user_id) -> None:
#     """Signs a user out everywhere (suspend / reject / delete)."""
#     RefreshSession.objects.filter(user_id=str(user_id), revoked_at__isnull=True).update(revoked_at=timezone.now())




































"""Access-token (gg_at cookie) handling. Same cookie names, secret and claims as backend/src/utils/auth.ts,
so users who are already signed in stay signed in after the switch."""
import hashlib
import secrets
import uuid
from datetime import timedelta

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError
from django.conf import settings
from django.utils import timezone

from .errors import ApiError
from .models import RefreshSession, SchoolRegistration, User

ACCESS_COOKIE = 'gg_at'
REFRESH_COOKIE = 'gg_rt'


def verify_access_token(token: str) -> dict | None:
    try:
        p = jwt.decode(token, settings.JWT_ACCESS_SECRET, algorithms=['HS256'])
    except jwt.PyJWTError:
        return None
    return p if isinstance(p.get('sub'), str) else None


def sha256(s: str) -> str:
    return hashlib.sha256(s.encode()).hexdigest()


SA_COOKIE = 'gg_sa'          # super-admin session cookie (HttpOnly, sliding idle timeout)
SA_MAX_HOURS = 168           # 7-day max super-admin session lifetime
_sa_key = hashlib.sha256(b'gg-super-admin-session:' + settings.JWT_ACCESS_SECRET.encode()).digest()


def sa_idle_minutes() -> int:
    val = int(getattr(settings, 'ADMIN_IDLE_MINUTES', 480) or 480)
    return max(val, 240)


def sa_token(user_id: str, sid: str) -> str:
    now = timezone.now()
    return jwt.encode({'sub': user_id, 'sid': sid, 'aud': 'gg-sa', 'iat': now, 'exp': now + timedelta(minutes=sa_idle_minutes())}, _sa_key, algorithm='HS256')


def sa_set_cookie(response, token: str) -> None:
    response.set_cookie(SA_COOKIE, token, max_age=sa_idle_minutes() * 60, path='/', httponly=True, secure=settings.IS_PROD,
                        samesite=settings.SA_COOKIE_SAMESITE)


def sa_clear_cookie(response) -> None:
    response.delete_cookie(SA_COOKIE, path='/', samesite=settings.SA_COOKIE_SAMESITE)


def _load_sa(request, token: str) -> User | None:
    """Checks the super-admin cookie against the database on every request: session not revoked / expired, account still an active admin."""
    try:
        p = jwt.decode(token, _sa_key, algorithms=['HS256'], audience='gg-sa')
    except jwt.PyJWTError:
        return None
    now = timezone.now()
    row = RefreshSession.objects.filter(pk=p.get('sid'), user_id=p.get('sub'), revoked_at__isnull=True, expires_at__gt=now,
                                        family_id__startswith='sa:').first()
    if not row:
        return None
    user = User.objects.filter(pk=row.user_id, status='active', role='admin').first()
    if not user:
        return None
    request.sa_session = row
    request.sa_new_cookie = sa_token(user.id, row.id)  # sliding: every request pushes the inactivity timer forward
    if (now - row.updated_at).total_seconds() > 60:
        row.updated_at = now
        row.save(update_fields=['updated_at'])
    return user


def _load_normal_user(request) -> User | None:
    token = request.COOKIES.get(ACCESS_COOKIE)
    payload = verify_access_token(token) if token else None
    if not payload:
        return None
    user = User.objects.filter(pk=payload['sub'], status='active').first()
    return None if user and user.role == 'admin' else user


def load_user(request) -> User | None:
    """Checks the database each time, so suspending an account works immediately.
    Respects portal context so a Super Admin cookie (or expired SA cookie) never hijacks
    or blocks a logged-in Student/Parent/Owner session in the same browser."""
    path = (getattr(request, 'path', '') or '').lower()
    portal_hdr = (request.META.get('HTTP_X_PORTAL') or '').strip().lower()
    sa = request.COOKIES.get(SA_COOKIE)

    is_admin_route = (
        portal_hdr == 'super-admin'
        or path.startswith('/api/super-admin')
        or path.startswith('/super-admin')
        or path.startswith('/api/admin')
        or path.startswith('/admin')
    )
    if is_admin_route:
        if sa:
            sa_user = _load_sa(request, sa)
            if sa_user:
                return sa_user
        return _load_normal_user(request)

    # For Student/Parent, Owner, Reviews, and Public APIs: check normal user cookie FIRST
    normal_user = _load_normal_user(request)
    if normal_user:
        return normal_user
    # Fallback to Super Admin cookie ONLY if no student/owner session is active
    if sa:
        return _load_sa(request, sa)
    return None


def clear_session_cookies(response) -> None:
    # DEPLOY FIX 3: samesite below was 'Lax'; now settings.COOKIE_SAMESITE so deleting the cookie matches how it was set (see config/settings.py)
    response.delete_cookie(ACCESS_COOKIE, path='/', samesite=settings.COOKIE_SAMESITE)
    response.delete_cookie(REFRESH_COOKIE, path='/api/auth', samesite=settings.COOKIE_SAMESITE)


def authenticate(request) -> User:
    user = request.get_user()
    if user is None:
        raise ApiError(401, 'Please sign in')
    return user


def require_roles(request, *roles: str) -> User:
    user = authenticate(request)
    if user.role not in roles:
        raise ApiError(403, 'You do not have access to this')
    return user


def require_admin(request) -> User:
    return require_roles(request, 'admin')


_hasher = PasswordHasher()  # argon2id; verifies hashes created by the Node `argon2` package (standard PHC strings)


def hash_password(plain: str) -> str:
    return _hasher.hash(plain)


def verify_password(hashed: str, plain: str) -> bool:
    if not hashed or not plain:
        return False
    try:
        return _hasher.verify(hashed, plain)
    except (VerificationError, InvalidHashError):
        # Fallback for Django PBKDF2/bcrypt password hashes if created via Django admin/CLI
        if '$' in str(hashed) and not str(hashed).startswith('$argon2'):
            try:
                from django.contrib.auth.hashers import check_password as django_check_password
                return bool(django_check_password(plain, hashed))
            except Exception:
                return False
        return False


def sign_access_token(user: User) -> str:
    now = timezone.now()
    return jwt.encode({'sub': user.id, 'role': user.role, 'iat': now,
                       'exp': now + timedelta(minutes=settings.ACCESS_TOKEN_MINUTES)}, settings.JWT_ACCESS_SECRET, algorithm='HS256')


def start_session(request, response, user: User, family_id: str | None = None) -> None:
    """Creates a refresh-token row and sets both cookies (same names/paths/lifetimes as the Express version)."""
    from .middleware import client_ip
    refresh = secrets.token_urlsafe(48)
    RefreshSession.objects.create(
        user=user, family_id=family_id or str(uuid.uuid4()), token_hash=sha256(refresh),
        expires_at=timezone.now() + timedelta(days=settings.REFRESH_TOKEN_DAYS),
        user_agent=(request.META.get('HTTP_USER_AGENT') or '')[:200] or None, ip=client_ip(request),
    )
    # DEPLOY FIX 3: samesite='None' (with secure=True) only if frontend and API are on different sites; Lax on same origin
    flags = {'httponly': True, 'secure': settings.IS_PROD, 'samesite': settings.COOKIE_SAMESITE}
    response.set_cookie(ACCESS_COOKIE, sign_access_token(user), max_age=settings.ACCESS_TOKEN_MINUTES * 60, path='/', **flags)
    response.set_cookie(REFRESH_COOKIE, refresh, max_age=settings.REFRESH_TOKEN_DAYS * 86400, path='/api/auth', **flags)


def rotate_session(refresh: str) -> RefreshSession | None:
    """A token that was already used revokes its whole family (theft detection)."""
    row = RefreshSession.objects.filter(token_hash=sha256(refresh)).first()
    if not row:
        return None
    now = timezone.now()
    if row.revoked_at or row.expires_at < now:
        RefreshSession.objects.filter(family_id=row.family_id, revoked_at__isnull=True).update(revoked_at=now)
        return None
    row.revoked_at = now
    row.save(update_fields=['revoked_at'])
    return row


def owner_access_block(owner_id: str) -> str | None:
    """Block rejected or suspended owners at login; pending owners may sign in to fill profile (leads stay locked 403 until verified)."""
    owner = User.objects.filter(pk=owner_id).only('owner_status').first()
    if owner and owner.owner_status in ('rejected', 'suspended'):
        return f'Your school owner account has been {owner.owner_status}. Please contact support.'
    regs = list(SchoolRegistration.objects.filter(owner_id=owner_id).order_by('-created_at'))
    if not regs or any(r.status == 'approved' for r in regs):
        return None
    latest = regs[0]
    note = f' Reason: {latest.review_note}' if latest.review_note else ''
    return {
        'rejected': f'Your school registration was not approved.{note} Please contact support if you think this is a mistake.',
        'suspended': f'Your school account has been suspended.{note} Please contact support.',
    }.get(latest.status)


def resolve_effective_owner(user: User | None) -> User | None:
    """Resolve an invited Owner Team Member to the parent Owner account, or return user unchanged."""
    if not user or getattr(user, 'role', '') != 'school_owner':
        return user
    from .models import SiteSetting
    row = SiteSetting.objects.filter(key=f'team_owner_map:{user.pk}'[:60]).first()
    if row and row.value:
        try:
            import json
            meta = json.loads(row.value)
            parent_id = meta.get('ownerId')
            if meta.get('active', True) and parent_id:
                parent = User.objects.filter(pk=parent_id, status='active').first()
                if parent:
                    return parent
        except Exception:
            pass
    return user


def revoke_all_sessions(user_id) -> None:
    """Signs a user out everywhere (suspend / reject / delete)."""
    RefreshSession.objects.filter(user_id=str(user_id), revoked_at__isnull=True).update(revoked_at=timezone.now())









