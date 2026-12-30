"""Model -> JSON exactly like Mongoose toJSON did: camelCase keys, no _id/__v, unset (null) fields omitted."""
import math
from datetime import datetime, timezone as dt_tz
import re

from . import conf


def camel(snake: str) -> str:
    head, *rest = snake.split('_')
    return head + ''.join(p.capitalize() for p in rest)


def iso(dt: datetime) -> str:
    """JavaScript Date.toJSON() format: 2026-10-20T03:48:00.000Z"""
    return dt.astimezone(dt_tz.utc).strftime('%Y-%m-%dT%H:%M:%S.') + f'{dt.microsecond // 1000:03d}Z'


_MEDIA_URL = re.compile(r'^https?://[^/\s]+(/api/media/[A-Za-z0-9_./-]+)')
_LEGACY_GG_HOST = re.compile(r'^https?://(?:www\.)?gurukulgateway\.com(/api/media/[A-Za-z0-9_./-]+)', re.I)
_MSO_BLOCK = re.compile(r'<!--\s*\[if[^>]*\]>[\s\S]*?<!\[endif\]-->', re.I)
_XML_BLOCK = re.compile(r'<xml>[\s\S]*?</xml>', re.I)
_HTML_COMMENT = re.compile(r'<!--[\s\S]*?-->')
_MSO_TAG = re.compile(r'\[if\s+gte\s+mso[^\]]*\][\s\S]*?(?=<div|<p|\n\n|$)', re.I)
_HTML_TAG = re.compile(r'<[^>]+>')
_FRAG_MARK = re.compile(r'<!--\s*(?:StartFragment|EndFragment)\s*-->|\b(?:StartFragment|EndFragment)\b', re.I)


def _sanitize_prose(text: str) -> str:
    if not text or not isinstance(text, str):
        return text or ''
    if (
        '[if ' not in text
        and '<xml' not in text
        and '<!--' not in text
        and '<style' not in text.lower()
        and 'StartFragment' not in text
        and 'EndFragment' not in text
    ):
        return text
    s = _MSO_BLOCK.sub(' ', text)
    s = _XML_BLOCK.sub(' ', s)
    s = _FRAG_MARK.sub(' ', s)
    s = _MSO_TAG.sub(' ', s)
    s = _HTML_COMMENT.sub(' ', s)
    s = _HTML_TAG.sub(' ', s)
    return ' '.join(s.split()).strip()


def _media(v):
    """Uploaded photos are saved with the address that was current at upload time.
    Always rewrite legacy gurukulgateway.com or localhost /api/media/<id> to same-origin relative /api/media/<id>
    unless a distinct PUBLIC_API_URL is configured."""
    if isinstance(v, str):
        lg = _LEGACY_GG_HOST.match(v.strip())
        if lg:
            return lg.group(1)
        m = _MEDIA_URL.match(v)
        if not m:
            return v
        pub = (conf.PUBLIC_API_URL or '').strip().rstrip('/')
        if not pub or 'localhost' in pub or '127.0.0.1' in pub or 'gurukulgateway.com' in pub:
            return m.group(1)
        return pub + m.group(1)
    if isinstance(v, list):
        return [_media(x) for x in v]
    return v


def _clean(v):
    if isinstance(v, datetime):
        return iso(v)
    if isinstance(v, float):
        if math.isnan(v) or math.isinf(v):
            return None
        return int(v) if v.is_integer() else v
    return v


def serialize(obj, fields: list[str], drop_empty_dict: tuple[str, ...] = ()) -> dict:
    out = {}
    for f in fields:
        v = getattr(obj, f)
        if v is None or (f in drop_empty_dict and not v):
            continue
        if f in ('description', 'about') and isinstance(v, str):
            v = _sanitize_prose(v)
        elif f == 'classes' and isinstance(v, str) and v.strip().lower() in ('01-dec', '1-dec', 'dec-01'):
            v = '1 - 12'
        out[camel(f)] = _clean(_media(v))
    return out


SCHOOL_FIELDS = [
    'id', 'slug', 'name', 'initials', 'city', 'state', 'area', 'type', 'boards', 'classes', 'class_levels', 'gender',
    'session', 'description', 'hostel', 'rating', 'reviews', 'fee_min', 'fee_max', 'fee_label', 'status', 'institution_id',
    'verification', 'logo', 'pin_recommended', 'branch_name', 'is_main_campus', 'review_note', 'submitted_at', 'verified',
    'owner_id', 'admissions_open', 'international', 'partner', 'categories', 'facilities', 'image', 'source_url', 'views',
    'parent_rating', 'address', 'lat', 'lng', 'founded', 'highlights', 'gallery', 'videos', 'alumni', 'results',
    'student_teacher_ratio', 'campus_size', 'boarding_type', 'medium', 'academic_session', 'languages', 'application_fee',
    'email', 'website', 'phone', 'awards', 'rating_parameters', 'created_at', 'updated_at',
    'locality', 'district', 'pincode', 'social', 'affiliation_no', 'school_timing', 'student_count', 'teacher_count', 'about',
    'has_pending_changes', 'pending_changes', 'pending_submitted_at', 'pending_review_note',
]
REVIEW_FIELDS = ['id', 'school_id', 'author', 'role', 'rating', 'title', 'text', 'ratings', 'verified', 'helpful',
                 'reviewed_on', 'source', 'status', 'created_at', 'updated_at']
FACILITY_FIELDS = ['id', 'school_id', 'group', 'name', 'description', 'available', 'icon', 'sort_order', 'created_at', 'updated_at']
PHOTO_FIELDS = ['id', 'school_id', 'url', 'caption', 'category', 'owner_id', 'role', 'status', 'review_note', 'reviewed_at', 'sha256', 'reject_reason_code', 'reviewed_by_id', 'file_id', 'is_cover', 'sort_order', 'original_url', 'original_file_id', 'is_watermarked', 'watermark_settings', 'created_at', 'updated_at']
USER_FIELDS = ['id', 'first_name', 'last_name', 'email', 'phone', 'class_applying', 'role', 'status', 'owner_status', 'designation', 'designation_other', 'institution_name', 'affiliation_ref', 'email_verified',
               'phone_verified', 'last_login_at', 'created_at', 'updated_at']  # password_hash is never listed


import threading as _threading
_req_display_local = _threading.local()


def clear_request_display_cache():
    """Clear per-request display-count and genuine-review memoization so every HTTP request reads live PostgreSQL state across all workers."""
    for attr in ('featured_ids', 'display_overrides', 'genuine_review_stats'):
        if hasattr(_req_display_local, attr):
            delattr(_req_display_local, attr)


def _get_genuine_review_stats():
    """Return {school_id: {'count': int, 'avg': float}} from genuine published Review records only (memoized per HTTP request)."""
    cached = getattr(_req_display_local, 'genuine_review_stats', None)
    if cached is not None:
        return cached
    stats = {}
    try:
        from django.db.models import Avg, Count
        from .models import Review
        rows = (
            Review.objects.filter(status='published')
            .values('school_id')
            .annotate(c=Count('id'), avg=Avg('rating'))
        )
        for row in rows:
            cnt = int(row['c'] or 0)
            avg_val = round(float(row['avg'] or 0.0), 1) if cnt > 0 else 0.0
            stats[int(row['school_id'])] = {'count': cnt, 'avg': avg_val}
    except Exception:
        stats = {}
    _req_display_local.genuine_review_stats = stats
    return stats


def _get_featured_school_id_set():
    cached = getattr(_req_display_local, 'featured_ids', None)
    if cached is not None:
        return cached
    ids = set()
    try:
        import json
        from .models import SiteSetting
        row = SiteSetting.objects.filter(key='featured_school_ids').first()
        raw = json.loads(row.value) if row and row.value else []
        if isinstance(raw, list):
            ids = {int(x) for x in raw if str(x).isdigit()}
    except Exception:
        ids = set()
    _req_display_local.featured_ids = ids
    return ids


def _is_school_featured(obj) -> bool:
    if obj is None:
        return False
    if bool(getattr(obj, 'partner', False)) or bool(getattr(obj, 'pin_recommended', False)):
        return True
    try:
        return int(getattr(obj, 'id', 0)) in _get_featured_school_id_set()
    except Exception:
        return False


def _get_display_count_overrides():
    cached = getattr(_req_display_local, 'display_overrides', None)
    if cached is not None:
        return cached
    try:
        import json
        from .models import SiteSetting
        row = SiteSetting.objects.filter(key='school_display_counts').first()
        data = json.loads(row.value) if row and row.value else {}
        if not isinstance(data, dict):
            data = {}
    except Exception:
        data = {}
    _req_display_local.display_overrides = data
    return data


def _apply_display_counts(d, obj):
    actual_views = int(d.get('views') or 0)
    rev_stat = _get_genuine_review_stats().get(int(obj.id), {'count': 0, 'avg': 0.0})
    actual_reviews = int(rev_stat['count'])
    genuine_rating = float(rev_stat['avg']) if actual_reviews > 0 else 0.0
    is_feat = _is_school_featured(obj)
    # Ratings MUST always come strictly from genuine published review records — never static/seeded defaults or manual counts
    d['rating'] = genuine_rating
    d['parentRating'] = genuine_rating
    d['actualRating'] = genuine_rating
    d['actualViews'] = actual_views
    d['actualReviews'] = actual_reviews
    d['views'] = actual_views
    d['reviews'] = actual_reviews
    d['isFeatured'] = is_feat
    d['viewsMode'] = 'dynamic'
    d['reviewsMode'] = 'dynamic'
    ov = _get_display_count_overrides().get(str(obj.id))
    if isinstance(ov, dict):
        views_mode = ov.get('views_mode', 'manual' if ov.get('views') is not None else 'dynamic')
        reviews_mode = ov.get('reviews_mode', 'manual' if ov.get('reviews') is not None else 'dynamic')
        if views_mode == 'manual' and ov.get('views') is not None:
            d['views'] = int(ov['views'])
            d['viewsMode'] = 'manual'
        if reviews_mode == 'manual' and ov.get('reviews') is not None:
            d['reviews'] = int(ov['reviews'])
            d['reviewsMode'] = 'manual'
    return d


def school_json(o):
    return _apply_display_counts(serialize(o, SCHOOL_FIELDS), o)

# Light version for list pages (home, browse): only what a card needs. No about/description/gallery/alumni/results/
# address/email/phone/owner/review_note..., so each school is ~10x smaller and private fields are never sent.
LIGHT_SCHOOL_FIELDS = [
    'id', 'slug', 'name', 'initials', 'city', 'state', 'area', 'type', 'boarding_type', 'boards', 'classes', 'gender', 'hostel',
    'rating', 'reviews', 'fee_min', 'fee_max', 'fee_label', 'pin_recommended', 'admissions_open', 'international',
    'partner', 'categories', 'image', 'logo', 'views', 'parent_rating', 'highlights',
]


def school_light_json(o):
    d = serialize(o, LIGHT_SCHOOL_FIELDS)
    if d.get('highlights'):
        d['highlights'] = d['highlights'][:1]  # cards show only the first highlight
    return _apply_display_counts(d, o)


BROWSE_SCHOOL_FIELDS = [
    'id', 'slug', 'name', 'initials', 'city', 'state', 'area', 'locality', 'pincode', 'type', 'boarding_type',
    'boards', 'classes', 'gender', 'session', 'hostel', 'rating', 'reviews', 'fee_min', 'fee_max', 'fee_label',
    'pin_recommended', 'admissions_open', 'international', 'partner', 'verified', 'owner_id',
    'categories', 'image', 'logo', 'views', 'parent_rating', 'description', 'about',
]


def school_browse_json(o):
    """Slim serializer for /api/schools/browse cards — omits heavy gallery/results/alumni/pending_changes."""
    d = serialize(o, BROWSE_SCHOOL_FIELDS)
    for k in ('description', 'about'):
        if isinstance(d.get(k), str) and len(d[k]) > 360:
            d[k] = d[k][:357].rstrip() + '...'
    return _apply_display_counts(d, o)
def review_json(o): return serialize(o, REVIEW_FIELDS, drop_empty_dict=('ratings',))
def facility_json(o): return serialize(o, FACILITY_FIELDS)
def photo_json(o): return serialize(o, PHOTO_FIELDS)
def user_json(o): return serialize(o, USER_FIELDS)


def _plus_id(d, obj):
    d['_id'] = obj.id
    return d


REGISTRATION_FIELDS = ['id', 'school_name', 'school_type', 'school_type_other', 'school_email', 'school_phone', 'website', 'owner_name', 'owner_email', 'owner_phone', 'designation', 'designation_other', 'institution_name', 'affiliation_ref', 'verification_documents', 'verification_notes', 'is_claim', 'claimed_school_id',
                       'email_verified', 'phone_verified', 'consent_at', 'signup_ip', 'owner_id', 'state', 'district', 'city', 'locality', 'address', 'pincode', 'status',
                       'verified', 'review_note', 'reviewed_by_id', 'reviewed_at', 'school_id', 'created_at', 'updated_at']
INSTITUTION_FIELDS = ['id', 'owner_id', 'name', 'trust_name', 'website', 'description', 'founded_year', 'created_at', 'updated_at']
NOTIFICATION_FIELDS = ['id', 'user_id', 'type', 'title', 'body', 'link', 'dedup_key', 'meta', 'read_at', 'created_at']
AUDIT_FIELDS = ['id', 'actor_id', 'action', 'target_type', 'target_id', 'meta', 'ip', 'created_at']
ENQUIRY_FIELDS = ['id', 'school_id', 'parent_name', 'email', 'phone', 'class_applying', 'message', 'status', 'created_at', 'updated_at']


def registration_json(o): return _plus_id(serialize(o, REGISTRATION_FIELDS), o)
def institution_json(o): return _plus_id(serialize(o, INSTITUTION_FIELDS), o)
def notification_json(o): return _plus_id(serialize(o, NOTIFICATION_FIELDS), o)
def audit_json(o): return _plus_id(serialize(o, AUDIT_FIELDS), o)
def enquiry_json(o): return serialize(o, ENQUIRY_FIELDS)


def user_full_json(o):
    """User as the admin/owner screens read it (`_id` next to `id`)."""
    return _plus_id(user_json(o), o)


def school_row_json(o):
    keys = ['id', 'slug', 'name', 'city', 'state', 'type', 'status', 'verified', 'partner', 'pin_recommended', 'admissions_open', 'image', 'logo',
            'fee_min', 'fee_max', 'branch_name', 'owner_id', 'created_at']
    return serialize(o, keys)


def school_profile_json(o):
    """school_json + the rows typed into the admin 'Add school' form (class fees, results, videos, resources).
    Only used for the single-school endpoints, so list pages stay as fast as before."""
    d = school_json(o)
    fees = list(o.class_fees.all())
    if fees:
        d['classFees'] = [{'session': f.session, 'cls': f.class_name, 'applyBy': f.apply_by, 'open': f.admissions_open,
                           'annualFee': f.annual_fee, 'monthlyFee': f.monthly_fee, 'minAge': f.min_age, 'ageAsOn': f.age_as_on,
                           'oneTimeFee': f.one_time_fee, 'firstYearTotal': f.first_year_total} for f in fees]
    res = list(o.resources.all())
    if res:
        d['resources'] = [{'title': r.title, 'description': r.description, 'url': r.url} for r in res]
    rows = list(o.result_rows.all())
    if rows:
        d['results'] = [{'year': r.year, 'board': r.board, 'level': r.level, 'passPercent': r.pass_percent,
                         'distinction': r.distinction, 'topScore': r.top_score or '-'} for r in rows]
    vids = list(o.video_rows.all())
    if vids:
        d['videos'] = [{'title': v.title, **({'youtubeId': v.youtube_id} if v.youtube_id else {})} for v in vids]
    try:
        from .billing_service import get_school_plan
        plan_info = get_school_plan(o)
        d['hasSubscription'] = bool(plan_info.get('is_paid', False))
        d['subscriptionPlan'] = plan_info.get('code', 'free')
    except Exception:
        d['hasSubscription'] = False
        d['subscriptionPlan'] = 'free'
    return d