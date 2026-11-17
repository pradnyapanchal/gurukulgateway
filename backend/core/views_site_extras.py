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


# ----------------------------------------------------------------------------- WHY-US MEDIA (VIDEOS, STORIES, PRESS)
SITE_MEDIA_KEY = 'site_why_us_media_v1'


def public_site_media(request):
    return route(request, {'GET': _public_site_media})


def _public_site_media(request):
    data = _load_json(SITE_MEDIA_KEY, {'videos': None, 'stories': None, 'press': None, 'settings': None})
    resp = ok(data)
    resp['Cache-Control'] = 'public, max-age=30'
    return resp


def admin_site_media(request):
    return route(request, {'GET': _public_site_media, 'POST': _admin_save_site_media})


def _admin_save_site_media(request):
    require_roles(request, 'super_admin', 'admin')
    body = _parse_body(request)
    cur = _load_json(SITE_MEDIA_KEY, {'videos': None, 'stories': None, 'press': None, 'settings': None})
    for field in ('videos', 'stories', 'press'):
        if isinstance(body.get(field), list):
            cur[field] = body[field]
    if isinstance(body.get('settings'), dict):
        cur['settings'] = body['settings']
    _save_json(SITE_MEDIA_KEY, cur, 'Why-Us Videos, Parent Stories & Press Coverage')
    return ok(cur)


# ----------------------------------------------------------------------------- CAREERS & RECIPIENT EMAIL
SITE_CAREERS_KEY = 'site_careers_v1'
CAREER_APPS_KEY = 'site_career_applications_v1'

DEFAULT_CAREERS_OPENINGS = [
    {
        'id': 'career-1',
        'title': 'Senior School Admissions Counselor',
        'dept': 'Advisory & Counselling',
        'loc': 'Pune / Bangalore / Remote',
        'type': 'Full-time',
        'desc': 'Conduct 1-on-1 parent guidance calls, evaluate curriculum compatibility, explain boarding logistics, and facilitate verified campus visits.',
        'active': True,
    },
    {
        'id': 'career-2',
        'title': 'Institutional Data & Verification Analyst',
        'dept': 'Quality & Accreditation',
        'loc': 'Pune HQ',
        'type': 'Full-time',
        'desc': 'Audit school affiliation certificates, inspect campus photography and fee disclosures, and maintain verified institutional benchmarks.',
        'active': True,
    },
    {
        'id': 'career-3',
        'title': 'Full-Stack Software Engineer (Next.js & Django)',
        'dept': 'Engineering',
        'loc': 'Pune / Remote',
        'type': 'Full-time',
        'desc': 'Build high-performance, mobile-first search experiences, lead management workflows, and real-time school directory systems.',
        'active': True,
    },
    {
        'id': 'career-4',
        'title': 'Education Desk Content Specialist',
        'dept': 'Editorial',
        'loc': 'Remote',
        'type': 'Full-time',
        'desc': 'Author in-depth guides on board curricula, hostel life, admission timelines, and parenting strategies across Indian education.',
        'active': True,
    },
]


def _get_careers_config():
    cur = _load_json(SITE_CAREERS_KEY, {})
    openings = cur.get('openings') if isinstance(cur.get('openings'), list) else DEFAULT_CAREERS_OPENINGS
    recipient = str(cur.get('recipientEmail') or 'support@gurukulgateway.com').strip() or 'support@gurukulgateway.com'
    return {'openings': openings, 'recipientEmail': recipient}


def public_site_careers(request):
    return route(request, {'GET': _public_site_careers})


def _public_site_careers(request):
    cfg = _get_careers_config()
    active_only = [o for o in cfg['openings'] if o.get('active', True)]
    resp = ok({'openings': active_only, 'recipientEmail': cfg['recipientEmail']})
    resp['Cache-Control'] = 'public, max-age=30'
    return resp


def admin_site_careers(request):
    return route(request, {'GET': _admin_get_careers, 'POST': _admin_save_careers})


def _admin_get_careers(request):
    require_roles(request, 'super_admin', 'admin')
    cfg = _get_careers_config()
    apps = _load_json(CAREER_APPS_KEY, [])
    return ok({'openings': cfg['openings'], 'recipientEmail': cfg['recipientEmail'], 'applications': apps})


def _admin_save_careers(request):
    require_roles(request, 'super_admin', 'admin')
    body = _parse_body(request)
    cur = _get_careers_config()
    if isinstance(body.get('openings'), list):
        cur['openings'] = body['openings']
    if isinstance(body.get('recipientEmail'), str) and body['recipientEmail'].strip():
        cur['recipientEmail'] = body['recipientEmail'].strip()[:160]
    _save_json(SITE_CAREERS_KEY, cur, 'Careers openings & recipient email')
    return ok(cur)


def public_careers_apply(request):
    return route(request, {'POST': _public_careers_apply})


def _public_careers_apply(request):
    from datetime import datetime, timezone
    from .mail import send_mail

    body = _parse_body(request)
    name = str(body.get('name') or '').strip()
    email = str(body.get('email') or '').strip()
    phone = str(body.get('phone') or '').strip()
    role = str(body.get('role') or 'General Application').strip()
    experience = str(body.get('experience') or '').strip()
    portfolio = str(body.get('portfolioUrl') or '').strip()
    message = str(body.get('message') or '').strip()

    if not name or not email:
        raise ApiError(400, 'Name and email are required.')

    cfg = _get_careers_config()
    recipient = cfg['recipientEmail']

    entry = {
        'id': f"app-{int(datetime.now(timezone.utc).timestamp() * 1000)}",
        'name': name[:120],
        'email': email[:160],
        'phone': phone[:40],
        'role': role[:140],
        'experience': experience[:80],
        'portfolioUrl': portfolio[:300],
        'message': message[:2000],
        'recipientEmail': recipient,
        'submittedAt': datetime.now(timezone.utc).isoformat(),
    }

    apps = _load_json(CAREER_APPS_KEY, [])
    apps = [entry, *apps][:200]
    _save_json(CAREER_APPS_KEY, apps, 'Career applications')

    try:
        mail_body = (
            f"New Career Application on GurukulGateway\n\n"
            f"Role: {entry['role']}\n"
            f"Applicant: {entry['name']}\n"
            f"Email: {entry['email']}\n"
            f"Phone: {entry['phone'] or '-'}\n"
            f"Experience: {entry['experience'] or '-'}\n"
            f"Portfolio / Resume URL: {entry['portfolioUrl'] or '-'}\n\n"
            f"Cover Note:\n{entry['message'] or '-'}\n"
        )
        send_mail(
            to=recipient,
            subject=f"Career Application: {entry['role']} — {entry['name']}",
            text=mail_body,
            reply_to=entry['email'],
        )
    except Exception:
        pass

    return ok({'submitted': True, 'recipientEmail': recipient})
