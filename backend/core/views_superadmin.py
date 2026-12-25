"""Super-admin API  ->  /api/super-admin/*   (used by the Next.js panel at /super-admin).

Security model
* Only users with role == 'admin' can sign in here. Everyone else gets the same "Incorrect email or password" message.
* Sign-in needs the image captcha (can be switched off in My account), is limited per IP and per account, and locks after repeated failures.
* Optional one-time e-mail code (switch on in My account). Every new sign-in sends an alert e-mail.
* The session cookie (gg_sa) is HttpOnly + Secure + SameSite, slides on activity (inactivity sign-out) and is checked against the database on
  every request, so "sign out everywhere" and password changes take effect at once.
* All state-changing requests need the X-Requested-With header (CsrfHeaderMiddleware) AND an Origin that we trust.
* Every sign-in, failure and change is written to the audit log (table audit_logs, no migration needed).
"""
import logging
import re
import secrets
import json
import zoneinfo
from datetime import datetime, time, timedelta, timezone as dt_timezone
from functools import wraps

import jwt
from django.conf import settings
from django.db.models import Count, Q
from django.utils import timezone
from django.utils.dateparse import parse_datetime

from . import imagekit
from .auth import (_sa_key, hash_password, sa_clear_cookie, sa_idle_minutes, sa_set_cookie, sa_token, SA_MAX_HOURS, sha256, verify_password)
from .captcha import consume_captcha, issue_captcha
from .email_check import check_email_domain
from .errors import ApiError
from .mail import mail_configured, send_mail
from .middleware import client_ip
from .models import AuditLog, Enquiry, HomeSection, HomeSectionItem, Photo, RefreshSession, School, SchoolRegistration, SiteSetting, User
from .panel_services import audit
from .signup_codes import issue_signup_code, verify_signup_code
from .validators import json_body
from .views_panel import by_method, done, meta, paging

log = logging.getLogger('gurukul')

WINDOW_MIN = 15          # failures are counted over this window; a lock lasts until the window is clear again
ACCOUNT_MAX = 8          # wrong passwords for ONE account (any IP) before it is locked
IP_MAX = 20              # failed attempts from ONE IP (any account) before that IP is blocked
BAD = 'Incorrect email or password'
LOCKED = 'Too many failed attempts. Please wait 15 minutes and try again.'
SAFE = ('GET', 'HEAD', 'OPTIONS')

SETTING_DEFAULTS = {
    'max_schools_per_owner': ('5', 'Schools one owner may create'),
    'max_photos_per_school': ('30', 'Photos per school'),
    'view_ip_daily_limit': ('20', 'Max counted views per IP per school per day (1 to 1000)'),
    'maintenance_banner': ('', 'Text shown site-wide; empty = off'),
    'feature_reviews': ('on', 'Parent reviews: on / off'),
    'image_optimize': ('on', 'Shrink new photos to max 1600 px and save as WebP: on / off'),
}
SETTING_CHOICES = {'feature_reviews': ['on', 'off'], 'image_optimize': ['on', 'off']}
NUMERIC_SETTINGS = ('max_schools_per_owner', 'max_photos_per_school', 'view_ip_daily_limit')


# ------------------------------------------------------------------ small helpers
def _get(key: str, default: str = '') -> str:
    row = SiteSetting.objects.filter(pk=key).first()
    return row.value if row else default


def _put(key: str, value: str, note: str = '') -> None:
    SiteSetting.objects.update_or_create(key=key, defaults={'value': value, 'note': note})


def _captcha_on() -> bool:
    return _get('sa_captcha', 'on') != 'off'


def _code_on() -> bool:
    return _get('sa_email_code', 'off') == 'on'


def _signin_alert_on() -> bool:
    return _get('sa_signin_alert_email', 'off') == 'on'


def _origin_ok(request) -> bool:
    origin = request.META.get('HTTP_ORIGIN')
    if request.method in SAFE or not origin:
        return True
    allowed = set(settings.CORS_ORIGINS) | {o for o in [getattr(settings, 'FRONTEND_URL', '')] if o}
    from . import conf
    allowed.add(conf.FRONTEND_URL.rstrip('/'))
    allowed.add('https://gurukulgateway-bay.vercel.app')
    allowed.add('https://gurukulgateway-git-main-pradnya18.vercel.app')
    norm = origin.rstrip('/')
    if norm in {a.rstrip('/') for a in allowed} or origin.split('://', 1)[-1] == request.get_host():
        return True
    if (norm.startswith('https://gurukulgateway') or norm.startswith('https://gurukul-gateway')) and norm.endswith('.vercel.app'):
        return True
    return False


def _no_store(resp):
    resp['Cache-Control'] = 'no-store'
    return resp


def sa_public(fn):
    """Endpoint that works while signed out (login, captcha, config)."""
    @wraps(fn)
    def w(request, *a, **kw):
        if not _origin_ok(request):
            raise ApiError(403, 'Request blocked')
        return _no_store(fn(request, *a, **kw))
    return w


def sa_view(fn):
    """Endpoint for a signed-in administrator. The role is checked on the server for EVERY request."""
    @wraps(fn)
    def w(request, *a, **kw):
        if not _origin_ok(request):
            raise ApiError(403, 'Request blocked')
        user = request.get_user()
        if user is None or user.role != 'admin' or user.status != 'active':
            raise ApiError(401, 'Please sign in')
        request.me = user
        return _no_store(fn(request, *a, **kw))
    return w


def _mail(to: str, subject: str, text: str) -> None:
    try:
        send_mail(to, subject, text)
    except Exception:  # an alert that cannot be sent must never block the admin
        log.warning('super-admin e-mail to %s failed', to, exc_info=True)


def _ua(request) -> str:
    return (request.META.get('HTTP_USER_AGENT') or '')[:200]


def _me_json(u: User) -> dict:
    perms = list(getattr(u, 'permissions', None) or [])
    return {'id': u.id, 'firstName': u.first_name, 'lastName': u.last_name, 'email': u.email, 'role': u.role,
            'permissions': perms,
            'staffRoleLabel': getattr(u, 'staff_role_label', '') or ('Super Admin' if not perms else 'Staff'),
            'isSuperRoot': len(perms) == 0,
            'lastLoginAt': u.last_login_at.isoformat() if u.last_login_at else None, 'idleMinutes': sa_idle_minutes()}


def strong_password_problem(pw: str, email: str) -> str | None:
    if len(pw) < 12:
        return 'Use at least 12 characters.'
    if not (re.search(r'[a-z]', pw) and re.search(r'[A-Z]', pw) and re.search(r'\d', pw) and re.search(r'[^A-Za-z0-9]', pw)):
        return 'Use upper-case, lower-case, a number and a symbol.'
    local = email.split('@')[0].lower()
    if len(local) >= 4 and local in pw.lower():
        return 'The password must not contain your e-mail name.'
    if len(set(pw)) < 6:
        return 'The password is too repetitive.'
    return None


# ------------------------------------------------------------------ failure counting (stored in audit_logs, survives restarts / many workers)
def _key(email: str) -> str:
    return email[:60]  # audit_logs.target_id is varchar(60)


def _since(email: str):
    since = timezone.now() - timedelta(minutes=WINDOW_MIN)
    ok = AuditLog.objects.filter(action='sa.login.ok', target_id=_key(email)).order_by('-created_at').first()
    return max(since, ok.created_at) if ok else since


def _locked(email: str, ip: str) -> bool:
    acct = AuditLog.objects.filter(action='sa.login.fail', target_id=_key(email), created_at__gte=_since(email)).count()
    by_ip = AuditLog.objects.filter(action__in=['sa.login.fail', 'sa.login.captcha'], ip=ip,
                                    created_at__gte=timezone.now() - timedelta(minutes=WINDOW_MIN)).count()
    return acct >= ACCOUNT_MAX or by_ip >= IP_MAX


def _fail(request, email: str, reason: str, captcha_only: bool = False) -> None:
    audit(None, 'sa.login.captcha' if captcha_only else 'sa.login.fail', 'SuperAdminLogin', _key(email),
          {'reason': reason, 'ua': _ua(request)}, request)
    if captcha_only:
        return
    n = AuditLog.objects.filter(action='sa.login.fail', target_id=_key(email), created_at__gte=_since(email)).count()
    if n == ACCOUNT_MAX:
        audit(None, 'sa.login.locked', 'SuperAdminLogin', _key(email), {'ip': client_ip(request)}, request)
        u = User.objects.filter(email=email, role='admin', status='active').first()
        if u:
            _mail(u.email, 'GurukulGateway: super-admin sign-in locked',
                  f'There were {n} failed sign-in attempts on your super-admin account. It is locked for {WINDOW_MIN} minutes.\n'
                  f'Last attempt from IP {client_ip(request)}. If this was not you, change your password after you sign in.')


_dummy_hash: str | None = None


def _dummy_verify(pw: str) -> None:
    """Same work for unknown e-mails so response time does not reveal which e-mails are admins."""
    global _dummy_hash
    if _dummy_hash is None:
        _dummy_hash = hash_password('not-a-real-password-0Aa!')
    verify_password(_dummy_hash, pw)


def _finish_login(request, user: User):
    now = timezone.now()
    previous = user.last_login_at
    row = RefreshSession.objects.create(
        user=user, family_id=f'sa:{sha256(user.id + str(now.timestamp()))[:24]}', token_hash=sha256(secrets.token_urlsafe(32)),
        expires_at=now + timedelta(hours=SA_MAX_HOURS), user_agent=_ua(request) or None, ip=client_ip(request))
    user.last_login_at = now
    user.save(update_fields=['last_login_at'])
    data = _me_json(user)
    data['previousLoginAt'] = previous.isoformat() if previous else None
    resp = done(data)
    sa_set_cookie(resp, sa_token(user.id, row.id))
    request.sa_new_cookie = None
    audit(user, 'sa.login.ok', 'SuperAdminLogin', _key(user.email), {'ua': _ua(request), 'session': row.id}, request)
    try:
        from .notify import notify
        notify(user.id, 'security.sa_login', 'New Super Admin Sign-In', f'Signed in from IP {client_ip(request)}.', '/super-admin/security')
    except Exception:
        pass
    if _signin_alert_on():
        _mail(user.email, 'GurukulGateway: new super-admin sign-in',
              f'Your super-admin account was just signed in.\nTime: {now:%d %b %Y %H:%M} UTC\nIP: {client_ip(request)}\nDevice: {_ua(request) or "unknown"}\n\n'
              'If this was not you, sign in now, change your password and use "Sign out everywhere" in My account.')
    return resp


def _challenge(user: User) -> str:
    exp = timezone.now() + timedelta(minutes=10)
    return jwt.encode({'sub': user.id, 'email': user.email, 'aud': 'gg-sa-2fa', 'exp': exp}, _sa_key, algorithm='HS256')


def _read_challenge(token) -> User:
    try:
        p = jwt.decode(str(token), _sa_key, algorithms=['HS256'], audience='gg-sa-2fa')
    except jwt.PyJWTError:
        raise ApiError(400, 'This sign-in step has expired. Please start again.')
    u = User.objects.filter(pk=p.get('sub'), role='admin', status='active').first()
    if not u:
        raise ApiError(400, 'This sign-in step has expired. Please start again.')
    return u


def _send_code(user: User, request) -> None:
    from .mail import send_mail_detailed
    code = issue_signup_code('email', f'sa-login:{user.email}', client_ip(request))
    res = send_mail_detailed(
        user.email,
        'Your GurukulGateway super-admin sign-in code',
        f'Your sign-in code is {code}. It works for 10 minutes. If you did not try to sign in, change your password.',
    )
    if not res.get('sent'):
        raise ApiError(503, res.get('error') or 'Could not send super-admin sign-in verification email.')


# ------------------------------------------------------------------ public: config, captcha, login
@sa_public
def sa_config(request):
    return done({'captchaRequired': _captcha_on(), 'emailCodeEnabled': _code_on()})


@sa_public
def sa_captcha(request):
    return done(issue_captcha())


@sa_public
def sa_login(request):
    def post(r):
        b = json_body(r)
        email = str(b.get('email') or '').strip().lower()[:254]
        pw = str(b.get('password') or '')[:200]
        ip = client_ip(r)
        if not email or not pw:
            raise ApiError(400, 'Enter your e-mail and password')
        if _locked(email, ip):
            raise ApiError(429, LOCKED)
        if _captcha_on() and not consume_captcha(b.get('captchaId'), b.get('captchaAnswer')):
            _fail(r, email, 'captcha', captcha_only=True)
            raise ApiError(400, 'The image code was wrong. Please try the new one.')
        user = User.objects.filter(email__iexact=email).first()
        good = bool(user and user.password_hash and verify_password(user.password_hash, pw))
        if not user or not user.password_hash:
            _dummy_verify(pw)
        if not good or user.role != 'admin' or user.status != 'active':
            _fail(r, email, 'password')
            raise ApiError(401, BAD)  # unknown e-mail / wrong password / not an admin: one identical answer
        if _code_on():
            if settings.IS_PROD and not mail_configured():
                raise ApiError(503, 'E-mail codes are switched on but e-mail delivery is not set up on the server.')
            try:
                _send_code(user, r)
            except ApiError:
                raise
            except Exception:
                log.exception('super-admin code e-mail failed')
                raise ApiError(503, 'Could not send the sign-in code. Please try again.')
            return done({'needsCode': True, 'challenge': _challenge(user), 'emailHint': re.sub(r'(?<=.).(?=[^@]*@)', '*', user.email)})
        return _finish_login(r, user)
    return by_method(request, POST=post)


@sa_public
def sa_login_verify(request):
    def post(r):
        b = json_body(r)
        user = _read_challenge(b.get('challenge'))
        ip = client_ip(r)
        if _locked(user.email, ip):
            raise ApiError(429, LOCKED)
        try:
            verify_signup_code('email', f'sa-login:{user.email}', str(b.get('code') or '').strip()[:10])
        except ApiError:
            _fail(r, user.email, 'code')
            raise
        return _finish_login(r, user)
    return by_method(request, POST=post)


@sa_public
def sa_login_resend(request):
    def post(r):
        user = _read_challenge(json_body(r).get('challenge'))
        _send_code(user, r)
        return done({'sent': True})
    return by_method(request, POST=post)


# ------------------------------------------------------------------ session
@sa_view
def sa_me(request):
    return done(_me_json(request.me))


@sa_view
def sa_logout(request):
    def post(r):
        s = getattr(r, 'sa_session', None)
        if s:
            RefreshSession.objects.filter(pk=s.pk).update(revoked_at=timezone.now())
        audit(r.me, 'sa.logout', 'User', r.me.id, None, r)
        resp = done()
        sa_clear_cookie(resp)
        r.sa_new_cookie = None
        return resp
    return by_method(request, POST=post)


def _sessions(user: User):
    return RefreshSession.objects.filter(user_id=user.id, family_id__startswith='sa:', revoked_at__isnull=True,
                                         expires_at__gt=timezone.now()).order_by('-updated_at')


@sa_view
def sa_sessions(request):
    cur = getattr(request, 'sa_session', None)
    rows = [{'id': s.id, 'ip': s.ip, 'userAgent': s.user_agent, 'createdAt': s.created_at.isoformat(),
             'lastSeenAt': s.updated_at.isoformat(), 'current': bool(cur and cur.id == s.id)} for s in _sessions(request.me)]
    return done(rows)


@sa_view
def sa_sessions_revoke_all(request):
    def post(r):
        n = _sessions(r.me).update(revoked_at=timezone.now())
        audit(r.me, 'sa.sessions.revoke_all', 'User', r.me.id, {'count': n}, r)
        resp = done({'revoked': n})
        sa_clear_cookie(resp)
        r.sa_new_cookie = None
        return resp
    return by_method(request, POST=post)


@sa_view
def sa_session_one(request, id):
    def delete(r):
        s = _sessions(r.me).filter(pk=id).first()
        if not s:
            raise ApiError(404, 'Session not found')
        RefreshSession.objects.filter(pk=s.pk).update(revoked_at=timezone.now())
        audit(r.me, 'sa.session.revoke', 'User', r.me.id, {'session': s.pk}, r)
        cur = getattr(r, 'sa_session', None)
        resp = done()
        if cur and cur.pk == s.pk:
            sa_clear_cookie(resp)
            r.sa_new_cookie = None
        return resp
    return by_method(request, DELETE=delete)


# ------------------------------------------------------------------ my account
def _need_password(user: User, pw) -> None:
    if not isinstance(pw, str) or not user.password_hash or not verify_password(user.password_hash, pw):
        audit(user, 'sa.account.bad_password', 'User', user.id, None, None)
        raise ApiError(403, 'Your current password is not correct')


@sa_view
def sa_account_settings(request):
    def get(r):
        return done({
            'captchaRequired': _captcha_on(),
            'emailCodeEnabled': _code_on(),
            'signInAlertEmailEnabled': _signin_alert_on(),
            'mailConfigured': mail_configured() or not settings.IS_PROD
        })

    def put(r):
        b = json_body(r)
        _need_password(r.me, b.get('currentPassword'))
        changes = {}
        if isinstance(b.get('captchaRequired'), bool):
            _put('sa_captcha', 'on' if b['captchaRequired'] else 'off', 'Super-admin sign-in image code')
            changes['captchaRequired'] = b['captchaRequired']
        if isinstance(b.get('emailCodeEnabled'), bool):
            if b['emailCodeEnabled'] and settings.IS_PROD and not mail_configured():
                raise ApiError(400, 'Set up e-mail delivery on the server first, otherwise nobody could sign in.')
            _put('sa_email_code', 'on' if b['emailCodeEnabled'] else 'off', 'Super-admin sign-in e-mail code')
            changes['emailCodeEnabled'] = b['emailCodeEnabled']
        if isinstance(b.get('signInAlertEmailEnabled'), bool):
            _put('sa_signin_alert_email', 'on' if b['signInAlertEmailEnabled'] else 'off', 'Super-admin sign-in email alert')
            changes['signInAlertEmailEnabled'] = b['signInAlertEmailEnabled']
        audit(r.me, 'sa.settings.update', 'SiteSetting', 'sa', changes, r)
        return get(r)
    return by_method(request, GET=get, PUT=put)

@sa_view
def sa_preferences(request):
    """Permanent theme and appearance preferences per super admin user."""
    def get(r):
        pref_raw = _get(f'user_pref_{r.me.id}', '')
        if pref_raw:
            try:
                data = json.loads(pref_raw)
            except Exception:
                data = {'theme': 'executive-light', 'accent': 'blue'}
        else:
            data = {
                'theme': _get('sa_theme', 'executive-light'),
                'accent': _get('sa_accent', 'blue'),
            }
        return done(data)

    def put(r):
        b = json_body(r)
        theme = str(b.get('theme') or 'executive-light').strip()
        accent = str(b.get('accent') or 'blue').strip()
        pref = {'theme': theme, 'accent': accent}
        _put(f'user_pref_{r.me.id}', json.dumps(pref), 'Super admin appearance preference')
        _put('sa_theme', theme)
        _put('sa_accent', accent)
        audit(r.me, 'sa.preferences.update', 'User', r.me.id, pref, r)
        return done(pref)

    return by_method(request, GET=get, PUT=put)



@sa_view
def sa_change_password(request):
    def post(r):
        b = json_body(r)
        u = r.me
        if _captcha_on() and not consume_captcha(b.get('captchaId'), b.get('captchaAnswer')):
            raise ApiError(400, 'The image code was wrong. Please try the new one.')
        _need_password(u, b.get('currentPassword'))
        new = str(b.get('newPassword') or '')
        problem = strong_password_problem(new, u.email)
        if problem:
            raise ApiError(400, problem)
        if verify_password(u.password_hash, new):
            raise ApiError(400, 'The new password must be different from the current one.')
        u.password_hash = hash_password(new)
        u.save(update_fields=['password_hash'])
        cur = getattr(r, 'sa_session', None)
        others = RefreshSession.objects.filter(user_id=u.id, revoked_at__isnull=True)
        if cur:
            others = others.exclude(pk=cur.pk)
        n = others.update(revoked_at=timezone.now())  # signs out every other browser (admin and normal sessions)
        audit(u, 'sa.password.change', 'User', u.id, {'signedOutOthers': n}, r)
        _mail(u.email, 'GurukulGateway: your super-admin password was changed',
              f'The password of your super-admin account was changed from IP {client_ip(r)}. All other sessions were signed out.')
        return done({'signedOutOthers': n})
    return by_method(request, POST=post)


@sa_view
def sa_email_request(request):
    def post(r):
        from .mail import send_mail_detailed
        b = json_body(r)
        _need_password(r.me, b.get('currentPassword'))
        new = str(b.get('newEmail') or '').strip().lower()[:254]
        if not re.fullmatch(r'[^@\s]+@[^@\s]+\.[^@\s]+', new):
            raise ApiError(400, 'Enter a valid e-mail address')
        if new == (r.me.email or '').strip().lower():
            raise ApiError(400, 'That is already your e-mail')
        if User.objects.filter(email__iexact=new).exists():
            raise ApiError(409, 'This e-mail is already used by another account')
        usable, why = check_email_domain(new)
        if not usable:
            raise ApiError(400, why)
        code = issue_signup_code('email', f'sa-change:{new}', client_ip(r))
        res = send_mail_detailed(
            new,
            'Confirm your new GurukulGateway super-admin e-mail',
            f'Your confirmation code is {code}. It works for 10 minutes. Never share this code with anyone.',
        )
        if not res.get('sent'):
            raise ApiError(503, res.get('error') or 'Could not send confirmation code email to the new address. Check SMTP/email settings.')
        audit(r.me, 'sa.email.request', 'User', r.me.id, {'to': new}, r)
        return done({'sent': True, 'message': f'We sent a 6-digit verification code to {new}.'})
    return by_method(request, POST=post)


@sa_view
def sa_email_confirm(request):
    def post(r):
        b = json_body(r)
        new = str(b.get('newEmail') or '').strip().lower()[:254]
        verify_signup_code('email', f'sa-change:{new}', str(b.get('code') or '').strip()[:10])
        if User.objects.filter(email__iexact=new).exclude(pk=r.me.pk).exists():
            raise ApiError(409, 'This e-mail is already used by another account')
        old = r.me.email
        r.me.email = new
        r.me.email_verified = True
        r.me.save(update_fields=['email', 'email_verified'])
        audit(r.me, 'sa.email.change', 'User', r.me.id, {'from': old, 'to': new}, r)
        _mail(old, 'GurukulGateway: your super-admin e-mail was changed', f'The e-mail of your super-admin account was changed to {new}.')
        return done(_me_json(r.me))
    return by_method(request, POST=post)


# ------------------------------------------------------------------ security screen + audit log
def _audit_row(a: AuditLog) -> dict:
    try:
        who = a.actor
    except Exception:
        who = None

    try:
        created_str = a.created_at.isoformat() if (a.created_at and hasattr(a.created_at, 'isoformat')) else str(a.created_at or '')
    except Exception:
        created_str = ''

    actor_info = None
    if who:
        first = who.first_name or ''
        last = who.last_name or ''
        full_name = f'{first} {last}'.strip() or getattr(who, 'email', '') or 'Admin'
        actor_info = {'id': str(who.id), 'email': who.email or '', 'name': full_name}

    meta_val = a.meta
    if isinstance(meta_val, str):
        try:
            meta_val = json.loads(meta_val)
        except Exception:
            pass

    return {
        'id': str(a.id),
        'action': a.action or '',
        'targetType': a.target_type or '',
        'targetId': str(a.target_id or ''),
        'meta': meta_val,
        'ip': a.ip,
        'createdAt': created_str,
        'actor': actor_info,
    }


@sa_view
def sa_security(request):
    now = timezone.now()
    day = now - timedelta(hours=24)
    recent = AuditLog.objects.filter(action__in=['sa.login.ok', 'sa.login.fail', 'sa.login.captcha', 'sa.login.locked', 'sa.password.change',
                                                 'sa.email.change', 'sa.sessions.revoke_all', 'sa.settings.update']).select_related('actor').order_by('-created_at')[:60]
    fails = AuditLog.objects.filter(action='sa.login.fail', created_at__gte=day)
    locked = AuditLog.objects.filter(action='sa.login.locked', created_at__gte=now - timedelta(minutes=WINDOW_MIN)).values_list('target_id', flat=True).distinct()
    return done({'recent': [_audit_row(a) for a in recent], 'failedLast24h': fails.count(), 'lockedNow': list(locked),
                 'idleMinutes': sa_idle_minutes(), 'limits': {'perAccount': ACCOUNT_MAX, 'perIp': IP_MAX, 'windowMinutes': WINDOW_MIN},
                 'captchaRequired': _captcha_on(), 'emailCodeEnabled': _code_on(), 'signInAlertEmailEnabled': _signin_alert_on(), 'activeSessions': _sessions(request.me).count()})


@sa_view
def sa_audit(request):
    try:
        page, limit = paging(request, 30, 100)
        qs = AuditLog.objects.select_related('actor').order_by('-created_at')
        if request.GET.get('date'):
            try:
                d = datetime.strptime(request.GET['date'], '%Y-%m-%d').date()
                tz_kolkata = zoneinfo.ZoneInfo('Asia/Kolkata')
                s_utc = datetime.combine(d, time.min, tzinfo=tz_kolkata).astimezone(dt_timezone.utc)
                e_utc = datetime.combine(d, time.max, tzinfo=tz_kolkata).astimezone(dt_timezone.utc)
                qs = qs.filter(created_at__range=(s_utc, e_utc))
            except Exception:
                pass
        if request.GET.get('action'):
            qs = qs.filter(action__startswith=request.GET['action'])
        if request.GET.get('targetType'):
            qs = qs.filter(target_type=request.GET['targetType'])
        if request.GET.get('q'):
            q = request.GET['q']
            qs = qs.filter(Q(target_id__icontains=q) | Q(action__icontains=q) | Q(actor__email__icontains=q) | Q(ip__icontains=q))
        total = qs.count()
        rows = [_audit_row(a) for a in qs[(page - 1) * limit: page * limit]]
        return done(rows, meta=meta(total, page, limit))
    except Exception as e:
        log.exception('sa_audit query error: %s', e)
        return done([], meta=meta(0, 1, 30))


# ------------------------------------------------------------------ overview + counts by state / city
@sa_view
def sa_overview(request):
    S = School.objects
    by_status = {r['status']: r['n'] for r in S.values('status').annotate(n=Count('id'))}
    live = by_status.get('approved', 0) + by_status.get('published', 0)
    waiting = by_status.get('pending', 0) + by_status.get('info_requested', 0)
    total = S.count()
    live_q = Count('id', filter=Q(status__in=['approved', 'published']))
    states = [{'state': r['state'] or '(none)', 'total': r['total'], 'live': r['live']}
              for r in S.values('state').annotate(total=Count('id'), live=live_q).order_by('-total')]
    cities = [{'state': r['state'] or '', 'city': r['city'] or '(none)', 'total': r['total'], 'live': r['live']}
              for r in S.values('state', 'city').annotate(total=Count('id'), live=live_q).order_by('-total')[:300]]
    by_type = {r['type']: r['n'] for r in S.values('type').annotate(n=Count('id'))}
    total_cities = S.exclude(city__isnull=True).exclude(city='').values('city').distinct().count()
    total_states = S.exclude(state__isnull=True).exclude(state='').values('state').distinct().count()
    from .models import Lead, Admission, SchoolSubscription
    now = timezone.now()
    active_paid_subs = SchoolSubscription.objects.filter(
        status__in=('active', 'trial'),
    ).exclude(plan__code='free').filter(Q(end_date__isnull=True) | Q(end_date__gt=now)).count()
    resp = done({'counts': {
        'total': total,
        'live': live,
        'waiting': waiting,
        'hidden': total - live - waiting,
        'archived': by_status.get('archived', 0),
        'totalCities': total_cities,
        'totalStates': total_states,
        'boarding': by_type.get('Boarding School', 0),
        'day': by_type.get('Day School', 0),
        'play': by_type.get('Play School', 0),
        'totalLeads': Lead.objects.filter(is_merged=False).count(),
        'totalAdmissions': Admission.objects.count(),
        'activePaidSubscriptions': active_paid_subs,
    },
    'generatedAt': now.isoformat(),
    'byStatus': by_status, 'byType': by_type, 'byState': states, 'byCity': cities})
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


# ------------------------------------------------------------------ school archive / restore (nothing is ever lost)
def _school(id) -> School:
    s = School.objects.filter(pk=int(id)).first() if str(id).isdigit() else None
    if not s:
        raise ApiError(404, 'School not found')
    return s


@sa_view
def sa_school_archive(request, id):
    def post(r):
        s = _school(id)
        if s.status != 'archived':
            prev = s.status
            s.status = 'archived'
            s.save()
            audit(r.me, 'school.archive', 'School', s.pk, {'previous': prev, 'name': s.name}, r)
        return done({'id': s.pk, 'status': s.status})
    return by_method(request, POST=post)


@sa_view
def sa_school_restore(request, id):
    def post(r):
        s = _school(id)
        if s.status == 'archived':
            last = AuditLog.objects.filter(action='school.archive', target_type='School', target_id=str(s.pk)).order_by('-created_at').first()
            prev = (last.meta or {}).get('previous') if last else None
            s.status = prev if prev and prev != 'archived' else 'draft'
            s.save()
            audit(r.me, 'school.restore', 'School', s.pk, {'status': s.status, 'name': s.name}, r)
        return done({'id': s.pk, 'status': s.status})
    return by_method(request, POST=post)


# ------------------------------------------------------------------ site settings
@sa_view
def sa_settings(request):
    def rows():
        return [{'key': k, 'note': n, 'value': _get(k, d), 'choices': SETTING_CHOICES.get(k)} for k, (d, n) in SETTING_DEFAULTS.items()]

    def get(r):
        return done({'settings': rows(), 'storage': imagekit.storage_name()})

    def put(r):
        b = json_body(r).get('values') or {}
        changed = {}
        for key, (_, note) in SETTING_DEFAULTS.items():
            if key not in b:
                continue
            val = str(b[key]).strip()
            if key in SETTING_CHOICES and val not in SETTING_CHOICES[key]:
                raise ApiError(400, f'{key}: choose one of {", ".join(SETTING_CHOICES[key])}')
            if key in NUMERIC_SETTINGS and not (val.isdigit() and 1 <= int(val) <= 1000):
                raise ApiError(400, f'{key}: enter a number from 1 to 1000')
            if key == 'maintenance_banner' and len(val) > 300:
                raise ApiError(400, 'The banner can have at most 300 characters')
            _put(key, val, note)
            changed[key] = val
        audit(r.me, 'settings.update', 'SiteSetting', 'all', changed, r)
        return get(r)
    return by_method(request, GET=get, PUT=put)


@sa_view
def sa_view_settings(request):
    """GET/PUT /api/super-admin/view-settings — live daily IP view limit (1..1000) with last updated time."""
    from .models import SchoolDailyView
    from .view_tracking import get_view_ip_daily_limit_config, set_view_ip_daily_limit

    def get(r):
        cfg = get_view_ip_daily_limit_config()
        today = timezone.localdate()
        cfg['todayUniqueViews'] = SchoolDailyView.objects.filter(view_date=today).count()
        return done(cfg)

    def put(r):
        body = json_body(r)
        raw_limit = body.get('limit') if 'limit' in body else body.get('view_ip_daily_limit')
        if raw_limit is None or str(raw_limit).strip() == '':
            raise ApiError(400, 'Please enter a daily IP limit between 1 and 1000.')
        try:
            cfg = set_view_ip_daily_limit(raw_limit)
        except ValueError as exc:
            raise ApiError(400, str(exc))
        audit(r.me, 'view_settings.update', 'SiteSetting', 'view_ip_daily_limit', {'limit': cfg['limit']}, r)
        today = timezone.localdate()
        cfg['todayUniqueViews'] = SchoolDailyView.objects.filter(view_date=today).count()
        return done(cfg)

    return by_method(request, GET=get, PUT=put, PATCH=put)


# ------------------------------------------------------------------ home sections
def _section_json(sec: HomeSection, names: dict) -> dict:
    return {'id': sec.id, 'key': sec.key, 'title': sec.title, 'isActive': sec.is_active, 'sortOrder': sec.sort_order,
            'startAt': sec.start_at.isoformat() if sec.start_at else None, 'endAt': sec.end_at.isoformat() if sec.end_at else None,
            'live': sec.is_live(), 'items': [{'schoolId': i.school_id, **names.get(i.school_id, {'name': f'School {i.school_id}', 'city': ''})} for i in sec.items.all()]}


def _all_sections():
    secs = list(HomeSection.objects.prefetch_related('items').order_by('sort_order', 'key'))
    ids = {i.school_id for s in secs for i in s.items.all()}
    names = {s.id: {'name': s.name, 'city': s.city} for s in School.objects.filter(id__in=ids).only('id', 'name', 'city')}
    return secs, names


def _apply_section(sec: HomeSection, b: dict) -> None:
    if 'key' in b:
        key = str(b['key']).strip().lower()
        if not re.fullmatch(r'[a-z0-9][a-z0-9-]{1,58}', key):
            raise ApiError(400, 'Key: use lower-case letters, numbers and dashes (2-60 characters)')
        if HomeSection.objects.filter(key=key).exclude(pk=sec.pk).exists():
            raise ApiError(409, 'A section with this key already exists')
        sec.key = key
    if 'title' in b:
        t = str(b['title']).strip()
        if not t or len(t) > 120:
            raise ApiError(400, 'Title is required (120 characters at most)')
        sec.title = t
    if 'isActive' in b:
        sec.is_active = bool(b['isActive'])
    if 'sortOrder' in b:
        try:
            sec.sort_order = int(b['sortOrder'])
        except (TypeError, ValueError):
            raise ApiError(400, 'Sort order must be a number')
    for field, attr in (('startAt', 'start_at'), ('endAt', 'end_at')):
        if field in b:
            v = b[field]
            dt = parse_datetime(v) if isinstance(v, str) and v else None
            if v and not dt:
                raise ApiError(400, f'{field}: invalid date')
            if dt and timezone.is_naive(dt):
                dt = timezone.make_aware(dt)
            setattr(sec, attr, dt)


@sa_view
def sa_home_sections(request):
    def get(r):
        secs, names = _all_sections()
        return done([_section_json(s, names) for s in secs])

    def post(r):
        b = json_body(r)
        if not b.get('key') or not b.get('title'):
            raise ApiError(400, 'Key and title are required')
        sec = HomeSection()
        _apply_section(sec, b)
        sec.save()
        audit(r.me, 'home_section.create', 'HomeSection', sec.pk, {'key': sec.key}, r)
        secs, names = _all_sections()
        return done(_section_json(next(s for s in secs if s.pk == sec.pk), names), status=201)
    return by_method(request, GET=get, POST=post)


@sa_view
def sa_home_section(request, id):
    sec = HomeSection.objects.filter(pk=int(id)).first() if str(id).isdigit() else None
    if not sec:
        raise ApiError(404, 'Section not found')

    def put(r):
        _apply_section(sec, json_body(r))
        sec.save()
        audit(r.me, 'home_section.update', 'HomeSection', sec.pk, {'key': sec.key}, r)
        secs, names = _all_sections()
        return done(_section_json(next(s for s in secs if s.pk == sec.pk), names))

    def delete(r):
        audit(r.me, 'home_section.delete', 'HomeSection', sec.pk, {'key': sec.key}, r)
        sec.delete()
        return done()
    return by_method(request, PUT=put, PATCH=put, DELETE=delete)


@sa_view
def sa_home_section_items(request, id):
    sec = HomeSection.objects.filter(pk=int(id)).first() if str(id).isdigit() else None
    if not sec:
        raise ApiError(404, 'Section not found')

    def put(r):
        raw = json_body(r).get('schoolIds')
        if not isinstance(raw, list) or len(raw) > 100:
            raise ApiError(400, 'Send a list of at most 100 school ids')
        ids, seen = [], set()
        for x in raw:
            if isinstance(x, int) and not isinstance(x, bool) and x not in seen:
                ids.append(x)
                seen.add(x)
        valid = set(School.objects.filter(id__in=ids).values_list('id', flat=True))
        sec.items.all().delete()
        HomeSectionItem.objects.bulk_create([HomeSectionItem(section=sec, school_id=sid, sort_order=i) for i, sid in enumerate(x for x in ids if x in valid)])
        audit(r.me, 'home_section.items', 'HomeSection', sec.pk, {'count': len(valid)}, r)
        secs, names = _all_sections()
        return done(_section_json(next(s for s in secs if s.pk == sec.pk), names))
    return by_method(request, PUT=put)


# ------------------------------------------------------------------ import from file (JSON / CSV / Excel / ZIP / photos)
@sa_view
def sa_import(request):
    def post(r):
        from .views_admin_import import run_import
        rows, skipped = run_import(r)
        return done(rows, skipped=skipped)
    return by_method(request, POST=post)


@sa_view
def sa_daily_stats(request):
    """Return date-wise statistics, charts data, and activity breakdown for a specific calendar date in Asia/Kolkata."""
    tz_kolkata = zoneinfo.ZoneInfo('Asia/Kolkata')
    now_ist = timezone.now().astimezone(tz_kolkata)
    date_param = request.GET.get('date')
    if date_param:
        try:
            sel_date = datetime.strptime(date_param, '%Y-%m-%d').date()
        except ValueError:
            sel_date = now_ist.date()
    else:
        sel_date = now_ist.date()

    # Boundaries in IST mapped to UTC
    start_utc = datetime.combine(sel_date, time.min, tzinfo=tz_kolkata).astimezone(dt_timezone.utc)
    end_utc = datetime.combine(sel_date, time.max, tzinfo=tz_kolkata).astimezone(dt_timezone.utc)

    # 1. Date-wise User Registrations
    users_qs = User.objects.filter(created_at__range=(start_utc, end_utc))
    total_users_day = users_qs.count()
    parents_day = users_qs.filter(role='parent').count()
    owners_day = users_qs.filter(role='school_owner').count()
    admins_day = users_qs.filter(role='admin').count()

    # 2. Date-wise Schools & Registrations
    new_schools_day = School.objects.filter(created_at__range=(start_utc, end_utc)).count()
    new_regs_day = SchoolRegistration.objects.filter(created_at__range=(start_utc, end_utc)).count()
    approved_regs_day = SchoolRegistration.objects.filter(reviewed_at__range=(start_utc, end_utc), status='approved').count()
    rejected_regs_day = SchoolRegistration.objects.filter(reviewed_at__range=(start_utc, end_utc), status='rejected').count()
    pending_regs_day = SchoolRegistration.objects.filter(created_at__range=(start_utc, end_utc), status='pending').count()

    # 3. Enquiries & Photos
    enquiries_day = Enquiry.objects.filter(created_at__range=(start_utc, end_utc)).count()
    photos_approved_day = Photo.objects.filter(reviewed_at__range=(start_utc, end_utc), status='approved').count()

    # 4. Audit Log Activities for the Date
    audit_day_qs = AuditLog.objects.filter(created_at__range=(start_utc, end_utc))
    total_audit_day = audit_day_qs.count()
    logins_day = audit_day_qs.filter(action='sa.login.ok').count()
    creates_day = audit_day_qs.filter(Q(action__icontains='create') | Q(action__endswith='.add')).count()
    updates_day = audit_day_qs.filter(Q(action__icontains='update') | Q(action__icontains='change') | Q(action__icontains='review')).count()
    deletes_day = audit_day_qs.filter(Q(action__icontains='delete') | Q(action__icontains='archive') | Q(action__icontains='revoke')).count()
    other_actions_day = max(0, total_audit_day - creates_day - updates_day - deletes_day)

    # 5. Hourly Activity Distribution (0-23 in IST)
    hourly_distribution = [0] * 24
    for log_item in audit_day_qs.only('created_at'):
        log_ist = log_item.created_at.astimezone(tz_kolkata)
        hourly_distribution[log_ist.hour] += 1

    # 6. 7-Day Trend leading up to the selected date
    trend_days = []
    trend_users = []
    trend_regs = []
    trend_enquiries = []
    for i in range(6, -1, -1):
        d_i = sel_date - timedelta(days=i)
        s_i = datetime.combine(d_i, time.min, tzinfo=tz_kolkata).astimezone(dt_timezone.utc)
        e_i = datetime.combine(d_i, time.max, tzinfo=tz_kolkata).astimezone(dt_timezone.utc)
        trend_days.append(d_i.strftime('%d %b'))
        trend_users.append(User.objects.filter(created_at__range=(s_i, e_i)).count())
        trend_regs.append(SchoolRegistration.objects.filter(created_at__range=(s_i, e_i)).count())
        trend_enquiries.append(Enquiry.objects.filter(created_at__range=(s_i, e_i)).count())

    # 7. Day activities for dashboard log
    day_activities = [_audit_row(a) for a in audit_day_qs.select_related('actor').order_by('-created_at')[:25]]

    return done({
        'selectedDate': sel_date.strftime('%Y-%m-%d'),
        'isToday': sel_date == now_ist.date(),
        'metrics': {
            'totalUsers': total_users_day,
            'parents': parents_day,
            'schoolOwners': owners_day,
            'admins': admins_day,
            'newSchools': new_schools_day,
            'newRegistrations': new_regs_day,
            'approvedRegistrations': approved_regs_day,
            'rejectedRegistrations': rejected_regs_day,
            'pendingRegistrations': pending_regs_day,
            'approvedPhotos': photos_approved_day,
            'enquiries': enquiries_day,
            'logins': logins_day,
            'auditEvents': total_audit_day,
            'recordsCreated': creates_day,
            'recordsUpdated': updates_day,
            'recordsDeleted': deletes_day,
            'otherActions': other_actions_day,
        },
        'roleBreakdown': [
            {'role': 'Parents', 'count': parents_day, 'color': '#2563eb'},
            {'role': 'School Owners', 'count': owners_day, 'color': '#059669'},
            {'role': 'Admins', 'count': admins_day, 'color': '#7c3aed'},
        ],
        'decisionBreakdown': [
            {'label': 'Approved', 'count': approved_regs_day, 'color': '#059669'},
            {'label': 'Pending', 'count': pending_regs_day, 'color': '#d97706'},
            {'label': 'Rejected', 'count': rejected_regs_day, 'color': '#dc2626'},
        ],
        'hourlyDistribution': hourly_distribution,
        'trend': {
            'days': trend_days,
            'users': trend_users,
            'registrations': trend_regs,
            'enquiries': trend_enquiries,
        },
        'activities': day_activities,
    })
