"""Lightweight DB-backed site configuration endpoints (persisted via SiteSetting):

1. Home Page FAQs & About Beside FAQ:
   GET  /api/site/faqs
   POST /api/admin/site/faqs

2. Dynamic Review Categories (used on Profile Review Form & SEO Landing Page Reviews):
   GET  /api/site/review-categories
   POST /api/admin/site/review-categories

3. Custom 6 "Parents also applied to" & 6 "Similar schools" per School Profile:
   GET  /api/schools/<id>/related-picks
   POST /api/admin/schools/<id>/related-picks
"""
import json

from .auth import require_roles
from .errors import ApiError
from .models import School, SiteSetting
from .serializers import school_json
from .views import ok, published, route

SITE_FAQS_KEY = 'site_home_faqs_v1'
REVIEW_CATS_KEY = 'site_review_categories_v1'
RELATED_PICKS_KEY = 'school_related_picks_v1'

DEFAULT_REVIEW_CATEGORIES = [
    {'key': 'infrastructure', 'label': 'Infrastructure', 'description': 'Classrooms, labs, campus buildings & grounds'},
    {'key': 'academics', 'label': 'Academics', 'description': 'Curriculum quality, board results & study support'},
    {'key': 'hostel_food', 'label': 'Hostel & Food', 'description': 'Dormitories, hygiene, meals & pastoral care'},
    {'key': 'safety', 'label': 'Safety & Security', 'description': 'Gate security, CCTV, wardens & medical care'},
    {'key': 'faculty', 'label': 'Faculty & Teaching', 'description': 'Teacher responsiveness & student-teacher ratio'},
    {'key': 'value', 'label': 'Value for Money', 'description': 'Fee transparency & overall ROI'},
    {'key': 'sports', 'label': 'Sports & Activities', 'description': 'Athletics, arts, clubs & holistic exposure'},
]


def _parse_body(request):
    try:
        return json.loads((request.body or b'{}').decode('utf-8'))
    except Exception:
        raise ApiError(400, 'Invalid JSON body.')


def _load_json(key: str, default):
    row = SiteSetting.objects.filter(pk=key).first()
    if not row or not row.value:
        return default
    try:
        data = json.loads(row.value)
        return data if isinstance(data, type(default)) else default
    except Exception:
        return default


def _save_json(key: str, data, note: str = ''):
    SiteSetting.objects.update_or_create(
        key=key,
        defaults={'value': json.dumps(data, ensure_ascii=False), 'note': note[:200]},
    )


# ----------------------------------------------------------------------------- HOME FAQS & ABOUT
def public_site_faqs(request):
    return route(request, {'GET': _public_site_faqs})


def _public_site_faqs(request):
    data = _load_json(SITE_FAQS_KEY, {'faqs': [], 'about': None})
    resp = ok(data)
    resp['Cache-Control'] = 'public, max-age=30'
    return resp


def admin_site_faqs(request):
    return route(request, {'GET': _public_site_faqs, 'POST': _admin_save_site_faqs})


def _admin_save_site_faqs(request):
    require_roles(request, 'super_admin', 'admin')
    body = _parse_body(request)
    cur = _load_json(SITE_FAQS_KEY, {'faqs': [], 'about': None})
    if isinstance(body.get('faqs'), list):
        cur['faqs'] = body['faqs']
    if isinstance(body.get('about'), dict):
        cur['about'] = body['about']
    _save_json(SITE_FAQS_KEY, cur, 'Homepage FAQs & About section')
    return ok(cur)


# ----------------------------------------------------------------------------- REVIEW CATEGORIES
def public_review_categories(request):
    return route(request, {'GET': _public_review_categories})


def _public_review_categories(request):
    cats = _load_json(REVIEW_CATS_KEY, None)
    if cats is None:
        cats = DEFAULT_REVIEW_CATEGORIES
    resp = ok(cats)
    resp['Cache-Control'] = 'public, max-age=60'
    return resp


def admin_review_categories(request):
    return route(request, {'GET': _public_review_categories, 'POST': _admin_save_review_categories})


def _admin_save_review_categories(request):
    require_roles(request, 'super_admin', 'admin')
    body = _parse_body(request)
    items = body.get('categories') if isinstance(body, dict) else None
    if not isinstance(items, list):
        raise ApiError(400, 'Expected { categories: [...] }')
    cleaned = []
    for item in items:
        if isinstance(item, dict) and str(item.get('label') or '').strip():
            label = str(item['label']).strip()
            key = str(item.get('key') or label.lower().replace(' ', '_')).strip()
            cleaned.append({
                'key': key[:40],
                'label': label[:60],
                'description': str(item.get('description') or '').strip()[:140],
            })
    _save_json(REVIEW_CATS_KEY, cleaned, 'Configurable review categories')
    return ok(cleaned)


# ----------------------------------------------------------------------------- CUSTOM 6 RELATED SCHOOLS PER PROFILE
def public_school_related_picks(request, school_id):
    return route(request, {'GET': lambda req: _get_related_picks(req, school_id)})


def _get_related_picks(request, school_id):
    sid = str(school_id).strip()
    all_map = _load_json(RELATED_PICKS_KEY, {})
    entry = all_map.get(sid) or {}
    also_ids = [int(x) for x in (entry.get('alsoAppliedIds') or []) if str(x).isdigit()][:6]
    sim_ids = [int(x) for x in (entry.get('similarIds') or []) if str(x).isdigit()][:6]

    wanted = list(dict.fromkeys(also_ids + sim_ids))
    by_id = {}
    if wanted:
        for s in published().filter(id__in=wanted):
            by_id[s.id] = school_json(s)

    also = [by_id[i] for i in also_ids if i in by_id]
    similar = [by_id[i] for i in sim_ids if i in by_id]
    resp = ok({
        'schoolId': sid,
        'alsoAppliedIds': also_ids,
        'similarIds': sim_ids,
        'alsoApplied': also,
        'similar': similar,
    })
    resp['Cache-Control'] = 'public, max-age=30'
    return resp


def admin_school_related_picks(request, school_id):
    return route(
        request,
        {
            'GET': lambda req: _get_related_picks(req, school_id),
            'POST': lambda req: _save_related_picks(req, school_id),
        },
    )


def _save_related_picks(request, school_id):
    require_roles(request, 'super_admin', 'admin')
    body = _parse_body(request)
    sid = str(school_id).strip()
    also_ids = []
    for x in (body.get('alsoAppliedIds') or [])[:6]:
        if str(x).isdigit() and int(x) not in also_ids and str(x) != sid:
            also_ids.append(int(x))
    sim_ids = []
    for x in (body.get('similarIds') or [])[:6]:
        if str(x).isdigit() and int(x) not in sim_ids and str(x) != sid:
            sim_ids.append(int(x))

    all_map = _load_json(RELATED_PICKS_KEY, {})
    all_map[sid] = {'alsoAppliedIds': also_ids, 'similarIds': sim_ids}
    _save_json(RELATED_PICKS_KEY, all_map, 'Custom Parents Also Applied & Similar Schools per profile')
    return ok({'schoolId': sid, 'alsoAppliedIds': also_ids, 'similarIds': sim_ids})
