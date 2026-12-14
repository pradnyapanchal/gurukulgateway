"""Unique daily view tracking for GurukulGateway schools.

Rules enforced:
1. Every visitor gets a persistent 1-year httpOnly cookie named "vid".
2. At most 1 counted view per (school, vid, calendar_day).
3. At most N counted views per (school, hashed_ip, calendar_day), where N defaults to 20
   and is live-configurable (1..1000) by Super Admin via SiteSetting without restarting.
4. IP addresses are never stored in plaintext — always HMAC-SHA256 hashed with server secret.
5. Row-level locking (select_for_update) + DB UniqueConstraint prevent race-condition bypasses.
6. Proxy-aware real IP extraction works behind Vercel, Cloudflare, Nginx, and Render.
7. Known crawler bots and self-previews by Super Admins or the school's owner are ignored.
"""
from __future__ import annotations

import datetime
import hashlib
import hmac
import ipaddress
import os
import random
import re
import secrets
from typing import Any

from django.conf import settings
from django.db import IntegrityError, OperationalError, ProgrammingError, transaction
from django.db.models import F, Value
from django.db.models.functions import Coalesce
from django.utils import timezone

VID_COOKIE_NAME = 'vid'
VID_COOKIE_MAX_AGE = 365 * 24 * 60 * 60  # 1 year
VIEW_IP_LIMIT_SETTING_KEY = 'view_ip_daily_limit'
VIEW_IP_LIMIT_NOTE = 'Max counted views per IP per school per day (1 to 1000)'
DEFAULT_VIEW_IP_DAILY_LIMIT = 20
MIN_VIEW_IP_DAILY_LIMIT = 1
MAX_VIEW_IP_DAILY_LIMIT = 1000
LOG_RETENTION_DAYS = 30

_VID_RE = re.compile(r'^[A-Za-z0-9_-]{12,64}$')
_BOT_UA_RE = re.compile(
    r'googlebot|bingbot|baiduspider|yandexbot|duckduckbot|slurp|ahrefsbot|'
    r'semrushbot|mj12bot|dotbot|petalbot|bytespider|gptbot|claudebot|oai-searchbot|'
    r'facebookexternalhit|twitterbot|linkedinbot|whatsapp|telegrambot|discordbot|'
    r'applebot|headlesschrome|phantomjs|selenium|puppeteer|playwright|scrapy|lighthouse',
    re.IGNORECASE,
)


def _clean_ip_candidate(raw: str) -> str:
    val = (raw or '').strip()
    if not val:
        return ''
    # Strip IPv6 brackets and optional :port on IPv4
    if val.startswith('['):
        end = val.find(']')
        if end > 1:
            val = val[1:end]
    elif val.count(':') == 1 and '.' in val:
        val = val.split(':', 1)[0]
    try:
        return str(ipaddress.ip_address(val))
    except ValueError:
        return ''


def extract_client_ip(request: Any) -> str:
    """Extract the real visitor IP even behind reverse proxies (Cloudflare, Vercel, Render, Nginx)."""
    meta = getattr(request, 'META', {}) or {}
    for header in ('HTTP_CF_CONNECTING_IP', 'HTTP_TRUE_CLIENT_IP'):
        ip = _clean_ip_candidate(meta.get(header, ''))
        if ip:
            return ip

    xff = meta.get('HTTP_X_FORWARDED_FOR', '')
    if xff:
        for part in xff.split(','):
            ip = _clean_ip_candidate(part)
            if ip:
                return ip

    for header in ('HTTP_X_REAL_IP', 'REMOTE_ADDR'):
        ip = _clean_ip_candidate(meta.get(header, ''))
        if ip:
            return ip

    return '0.0.0.0'


def hash_ip(ip_address: str, secret_key: str | None = None) -> str:
    """Compute a non-reversible HMAC-SHA256 hex digest of the visitor IP."""
    key = (
        secret_key
        or os.getenv('VIEW_IP_HASH_SECRET')
        or getattr(settings, 'SECRET_KEY', 'fallback-view-secret')
    )
    return hmac.new(
        key.encode('utf-8'),
        f'gg:view-ip:{ip_address}'.encode('utf-8'),
        hashlib.sha256,
    ).hexdigest()


def is_bot_request(request: Any) -> bool:
    meta = getattr(request, 'META', {}) or {}
    ua = (meta.get('HTTP_USER_AGENT') or '').strip()
    if not ua:
        return False
    return bool(_BOT_UA_RE.search(ua))


def resolve_vid(request: Any) -> tuple[str, bool]:
    """Return (vid, is_new). Accepts valid existing cookie or trusted first-party proxy header."""
    cookies = getattr(request, 'COOKIES', {}) or {}
    raw_cookie = (cookies.get(VID_COOKIE_NAME) or '').strip()
    if _VID_RE.match(raw_cookie):
        return raw_cookie, False

    meta = getattr(request, 'META', {}) or {}
    raw_hdr = (meta.get('HTTP_X_VISITOR_ID') or '').strip()
    if _VID_RE.match(raw_hdr):
        return raw_hdr, False

    return secrets.token_urlsafe(24), True


def parse_ip_limit(raw_value: Any) -> int:
    """Strictly validate an integer in [1, 1000]. Raises ValueError if invalid."""
    if isinstance(raw_value, bool):
        raise ValueError('Daily IP limit must be a whole number between 1 and 1000.')
    s = str(raw_value).strip()
    if not s.isdigit():
        raise ValueError('Daily IP limit must be a whole number between 1 and 1000.')
    n = int(s)
    if n < MIN_VIEW_IP_DAILY_LIMIT or n > MAX_VIEW_IP_DAILY_LIMIT:
        raise ValueError(f'Daily IP limit must be between {MIN_VIEW_IP_DAILY_LIMIT} and {MAX_VIEW_IP_DAILY_LIMIT}.')
    return n


def get_view_ip_daily_limit_config() -> dict[str, Any]:
    """Read live IP daily limit and last-updated timestamp directly from SiteSetting."""
    from .models import SiteSetting

    try:
        row = SiteSetting.objects.filter(pk=VIEW_IP_LIMIT_SETTING_KEY).first()
    except (ProgrammingError, OperationalError):
        row = None
    limit = DEFAULT_VIEW_IP_DAILY_LIMIT
    updated_at = None
    if row is not None:
        try:
            limit = parse_ip_limit(row.value)
        except ValueError:
            limit = DEFAULT_VIEW_IP_DAILY_LIMIT
        if row.updated_at:
            updated_at = row.updated_at.isoformat()
    return {
        'limit': limit,
        'defaultLimit': DEFAULT_VIEW_IP_DAILY_LIMIT,
        'minLimit': MIN_VIEW_IP_DAILY_LIMIT,
        'maxLimit': MAX_VIEW_IP_DAILY_LIMIT,
        'updatedAt': updated_at,
    }


def set_view_ip_daily_limit(raw_value: Any) -> dict[str, Any]:
    """Validate and persist the live daily IP limit into SiteSetting."""
    from .models import SiteSetting

    limit = parse_ip_limit(raw_value)
    row, _ = SiteSetting.objects.update_or_create(
        key=VIEW_IP_LIMIT_SETTING_KEY,
        defaults={
            'value': str(limit),
            'note': VIEW_IP_LIMIT_NOTE,
        },
    )
    row.refresh_from_db()
    return {
        'limit': limit,
        'defaultLimit': DEFAULT_VIEW_IP_DAILY_LIMIT,
        'minLimit': MIN_VIEW_IP_DAILY_LIMIT,
        'maxLimit': MAX_VIEW_IP_DAILY_LIMIT,
        'updatedAt': row.updated_at.isoformat() if row.updated_at else timezone.now().isoformat(),
    }


def _is_staff_or_school_owner(request: Any, school: Any) -> bool:
    get_user = getattr(request, 'get_user', None)
    user = get_user() if callable(get_user) else getattr(request, 'user', None)
    if not user or not getattr(user, 'id', None):
        return False
    role = str(getattr(user, 'role', '') or '').lower()
    if role in ('super_admin', 'admin', 'staff') or bool(getattr(user, 'is_superuser', False)):
        return True
    if school.owner_id and int(school.owner_id) == int(user.id):
        return True
    return False


def attach_vid_cookie(response: Any, request: Any, vid: str) -> None:
    """Attach a 1-year httpOnly vid cookie to the HTTP response."""
    is_secure = bool(
        getattr(request, 'is_secure', lambda: False)()
        or getattr(settings, 'IS_PROD', False)
        or (getattr(request, 'META', {}).get('HTTP_X_FORWARDED_PROTO', '') == 'https')
    )
    response.set_cookie(
        VID_COOKIE_NAME,
        vid,
        max_age=VID_COOKIE_MAX_AGE,
        httponly=True,
        secure=is_secure,
        samesite='None' if is_secure else 'Lax',
        path='/',
    )


def _opportunistic_cleanup(today: datetime.date) -> None:
    """Keep school_daily_views compact by purging rows older than LOG_RETENTION_DAYS."""
    if random.randint(1, 50) != 1:
        return
    from .models import SchoolDailyView

    cutoff = today - datetime.timedelta(days=LOG_RETENTION_DAYS)
    SchoolDailyView.objects.filter(view_date__lt=cutoff).delete()


def record_school_view(request: Any, school: Any) -> dict[str, Any]:
    """Apply vid + daily hashed-IP cap rules atomically and increment School.views if eligible."""
    from .models import School, SchoolDailyView

    vid, vid_is_new = resolve_vid(request)
    cfg = get_view_ip_daily_limit_config()
    ip_limit = int(cfg['limit'])

    if is_bot_request(request):
        return {
            'counted': False,
            'reason': 'bot',
            'actual_views': int(school.views or 0),
            'vid': vid,
            'vid_is_new': vid_is_new,
            'ip_limit': ip_limit,
        }

    if _is_staff_or_school_owner(request, school):
        return {
            'counted': False,
            'reason': 'staff_or_owner',
            'actual_views': int(school.views or 0),
            'vid': vid,
            'vid_is_new': vid_is_new,
            'ip_limit': ip_limit,
        }

    client_ip = extract_client_ip(request)
    ip_hash = hash_ip(client_ip)
    today = timezone.localdate()

    counted = False
    reason = 'counted'

    try:
        with transaction.atomic():
            # Lock the target school row so concurrent requests cannot race past the IP cap or vid check.
            locked = School.objects.select_for_update().get(pk=school.pk)

            ip_views_today = SchoolDailyView.objects.filter(
                school_id=locked.pk,
                view_date=today,
                ip_hash=ip_hash,
            ).count()
            if ip_views_today >= ip_limit:
                reason = 'ip_limit_reached'
                actual_views = int(locked.views or 0)
            elif SchoolDailyView.objects.filter(
                school_id=locked.pk,
                view_date=today,
                vid=vid,
            ).exists():
                reason = 'already_viewed_today'
                actual_views = int(locked.views or 0)
            else:
                try:
                    with transaction.atomic():
                        SchoolDailyView.objects.create(
                            school_id=locked.pk,
                            vid=vid,
                            ip_hash=ip_hash,
                            view_date=today,
                        )
                    School.objects.filter(pk=locked.pk).update(
                        views=Coalesce(F('views'), Value(0)) + 1
                    )
                    locked.refresh_from_db(fields=['views'])
                    actual_views = int(locked.views or 0)
                    counted = True
                except IntegrityError:
                    reason = 'already_viewed_today'
                    actual_views = int(locked.views or 0)

    except (ProgrammingError, OperationalError):
        reason = 'migration_pending'
        actual_views = int(school.views or 0)
        counted = False

    if counted:
        try:
            _opportunistic_cleanup(today)
        except Exception:
            pass

    return {
        'counted': counted,
        'reason': reason,
        'actual_views': actual_views,
        'vid': vid,
        'vid_is_new': vid_is_new,
        'ip_limit': ip_limit,
    }
