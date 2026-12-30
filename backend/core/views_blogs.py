"""Super Admin Blog System API (Chunks 107-113 + Full CRUD + IST/UTC Date Editor + Bulk Scheduling + Revisions + Trash + Image Library).

Public (read-only — ONLY live posts where status in ('published', 'scheduled') and goLiveAt <= now_utc):
  GET  /api/blogs                               list live posts (filter by category, tag, q, landingUrl, city, state, type, board, ids)
  GET  /api/blogs/<slug>                        single live post (or draft/scheduled with valid ?preview=<token>), auto slug redirect

Super Admin only (require_roles('super_admin', 'admin')):
  GET  /api/admin/blogs                         list all posts (all statuses), taxonomies, images, revisions, redirects, audit, counts
  POST /api/admin/blogs                         create or update post (concurrency check, slug redirect, revision, audit, warnings)
  POST /api/admin/blogs/<id>/duplicate          duplicate a post as draft
  POST /api/admin/blogs/<id>/dates              quick date/time editor (go-live & display date)
  POST /api/admin/blogs/<id>/trash              move post to trash
  POST /api/admin/blogs/<id>/restore            restore post from trash
  DELETE /api/admin/blogs/<id>                  delete post forever
  POST /api/admin/blogs/bulk                    bulk schedule/shift dates, category, status, trash, restore, delete, duplicate, link landing URL
  POST /api/admin/blogs/undo-bulk               undo last bulk action
  POST /api/admin/blogs/import                  import posts from JSON list
  POST /api/admin/blogs/revisions/<rid>/restore restore a revision snapshot
  DELETE /api/admin/blogs/revisions/purge       purge old revisions
  POST /api/admin/blogs/taxonomies              CRUD for categories, tags, authors & trashPurgeDays
  POST /api/admin/blogs/images                  upload or replace image (same ID updates all posts; WebP resize if Pillow present)
  DELETE /api/admin/blogs/images/<img_id>       delete image (checks dependencies unless force=1)
  POST /api/admin/blogs/run-scheduler           sweep newly-live posts, log delays, notify bell, auto-purge expired trash
"""
import base64
import io
import json
import os
import re
import secrets
import uuid
from datetime import datetime, timedelta, timezone

from django.conf import settings
from django.db.models import Q

from .auth import require_roles
from .errors import ApiError
from .models import AuditLog, Notification, School, SiteSetting
from .views import ok, published, route

POSTS_KEY = 'blog_posts_v1'
TAXONOMIES_KEY = 'blog_taxonomies_v1'
REVISIONS_KEY = 'blog_revisions_v1'
REDIRECTS_KEY = 'blog_redirects_v1'
IMAGES_KEY = 'blog_images_v1'
BULK_UNDO_KEY = 'blog_last_bulk_undo_v1'
AUDIT_KEY = 'blog_audit_v1'

IST = timezone(timedelta(hours=5, minutes=30))

DEFAULT_TAXONOMIES = {
    'categories': [
        {'id': 'cat-boarding', 'name': 'Boarding Schools', 'slug': 'boarding-schools'},
        {'id': 'cat-admissions', 'name': 'Admissions & Dates', 'slug': 'admissions-and-dates'},
        {'id': 'cat-fees', 'name': 'Fees & Budgeting', 'slug': 'fees-and-budgeting'},
        {'id': 'cat-curriculum', 'name': 'Curriculum Comparisons', 'slug': 'curriculum-comparisons'},
        {'id': 'cat-parenting', 'name': 'Parenting & Hostel Life', 'slug': 'parenting-and-hostel-life'},
        {'id': 'cat-uncat', 'name': 'Uncategorised', 'slug': 'uncategorised'},
    ],
    'tags': ['boarding', 'cbse', 'icse', 'ib', 'low fees', 'admissions 2027-28', 'girls boarding', 'dehradun', 'pune', 'mumbai'],
    'authors': [
        {'id': 'auth-gg', 'name': 'GurukulGateway Team', 'role': 'Editorial & Admissions Desk', 'bio': 'Verified K-12 education researchers and boarding school admissions counsellors.'},
        {'id': 'auth-counsel', 'name': 'GurukulGateway Counselling Desk', 'role': 'Senior Admissions Advisors', 'bio': 'Guiding families across India on school selection, fee planning, and campus visits.'},
    ],
    'trashPurgeDays': 30,
}

DEFAULT_SEED_POSTS = [
    {
        'id': 'blog-seed-1',
        'title': 'How to Choose the Right Boarding School in India for Class 6',
        'slug': 'how-to-choose-the-right-boarding-school-for-class-6',
        'excerpt': 'A step-by-step guide for parents comparing academics, hostel safety, annual fees, and daily routines before enrolling in Class 6.',
        'body': (
            '<h2>Why Class 6 Is the Ideal Entry Point for Boarding School</h2>\n'
            '<p>Choosing a boarding school is one of the biggest decisions a family makes. Start by listing what matters most: academics, location, transparent annual fees, pastoral care, and daily routine.</p>\n'
            '<h2>5 Factors Every Parent Should Verify</h2>\n'
            '<ul><li><strong>Board Affiliation:</strong> Compare CBSE, ICSE/CISCE, IB, and Cambridge IGCSE alignment with your child\'s goals.</li>'
            '<li><strong>Total Annual Fee Breakdown:</strong> Check tuition, hostel lodging, mess meals, laundry, and activity charges upfront.</li>'
            '<li><strong>Pastoral Care &amp; Safety:</strong> Ask about warden ratios, CCTV coverage, medical infirmary, and weekly parent calls.</li>'
            '<li><strong>Student-Teacher Ratio:</strong> Smaller class sizes ensure individual mentorship.</li>'
            '<li><strong>Campus Visit:</strong> Tour dormitories, dining halls, and sports grounds before confirming admission.</li></ul>\n'
            '<blockquote>Tip: Shortlist 3 to 5 schools across your preferred budget and schedule campus visits at least 6 months before the new session.</blockquote>'
        ),
        'faqs': [
            {'question': 'What is the best age to send a child to boarding school in India?', 'answer': 'Most families choose Class 5 or Class 6 (ages 10–11) when students are mature enough to enjoy structured independence.'},
            {'question': 'How early should we apply for 2027-28 boarding school admissions?', 'answer': 'Registrations typically open between September and January for the April/July session.'},
        ],
        'coverImage': {'url': '/blog/admissions-2027.jpg', 'alt': 'Students on a boarding school campus', 'imageId': ''},
        'socialImage': {'url': '/blog/admissions-2027.jpg', 'alt': 'Boarding school guide'},
        'categoryId': 'cat-boarding',
        'categoryName': 'Boarding Schools',
        'tags': ['boarding', 'admissions 2027-28', 'class 6'],
        'authorName': 'GurukulGateway Team',
        'linkedSchoolIds': [],
        'linkedCities': ['Dehradun', 'Pune', 'Bengaluru'],
        'linkedLandingUrls': ['boarding-schools-in-india-with-low-fees', 'schools-in/india/boarding', 'schools-in/uttarakhand/dehradun/boarding'],
        'seo': {
            'metaTitle': 'How to Choose the Right Boarding School in India for Class 6 (2027-28)',
            'metaDescription': 'Compare academics, hostel safety, annual fees, and campus life with our complete parent guide to choosing a Class 6 boarding school in India.',
            'canonicalUrl': '',
            'noIndex': False,
        },
        'status': 'published',
        'goLiveAt': '2026-11-10T04:30:00+00:00',
        'displayDate': None,
        'createdAt': '2026-11-10T04:30:00+00:00',
        'updatedAt': '2026-11-15T06:00:00+00:00',
        'trashedAt': None,
        'version': 1,
        'previewToken': 'prev-seed-1',
        'wordCount': 165,
        'readingMinutes': 2,
    },
    {
        'id': 'blog-seed-2',
        'title': 'Affordable Boarding Schools in India Under ₹3 Lakh: Complete Fee Guide (2027-28)',
        'slug': 'affordable-boarding-schools-in-india-under-3-lakh-fee-guide',
        'excerpt': 'Understand what is included in low-fee boarding school packages—tuition, hostel, meals, and hidden costs to check before applying.',
        'body': (
            '<h2>What Does a Low-Fee Boarding School Package Cover?</h2>\n'
            '<p>Quality residential education does not require a ₹15 lakh annual budget. Across India, trusted educational trusts and CBSE residential campuses offer full boarding under ₹3 lakh per year.</p>\n'
            '<h2>Typical Annual Fee Breakdown</h2>\n'
            '<table><thead><tr><th>Fee Head</th><th>Typical Range (₹/Year)</th></tr></thead>'
            '<tbody><tr><td>Tuition &amp; Academics</td><td>₹65,000 – ₹1,20,000</td></tr>'
            '<tr><td>Hostel &amp; Nutritious Meals</td><td>₹75,000 – ₹1,40,000</td></tr>'
            '<tr><td>Sports, Labs &amp; Activities</td><td>₹15,000 – ₹35,000</td></tr></tbody></table>\n'
            '<p>Always ask schools about one-time admission fees, refundable caution deposits, and scholarship options for meritorious students.</p>'
        ),
        'faqs': [
            {'question': 'Are meals included in boarding school fees under ₹3 lakh?', 'answer': 'Yes, most residential packages include three nutritious meals plus evening snacks, hostel lodging, and regular tuition.'},
            {'question': 'Which states have the best low-fee boarding schools?', 'answer': 'Uttarakhand, Maharashtra, Rajasthan, Haryana, Karnataka, and Tamil Nadu have strong clusters of affordable CBSE residential schools.'},
        ],
        'coverImage': {'url': '/blog/fee-structure.jpg', 'alt': 'Boarding school fee structure and budget planning', 'imageId': ''},
        'socialImage': {'url': '/blog/fee-structure.jpg', 'alt': 'Low fee boarding schools guide'},
        'categoryId': 'cat-fees',
        'categoryName': 'Fees & Budgeting',
        'tags': ['low fees', 'boarding', 'cbse'],
        'authorName': 'GurukulGateway Team',
        'linkedSchoolIds': [],
        'linkedCities': ['Dehradun', 'Jaipur', 'Pune'],
        'linkedLandingUrls': ['boarding-schools-in-india-with-low-fees', 'boarding-schools-in-india-under-3-lakh', 'schools-in/india/boarding'],
        'seo': {
            'metaTitle': 'Affordable Boarding Schools in India Under ₹3 Lakh: Fee Guide 2027-28',
            'metaDescription': 'Detailed breakdown of low-fee boarding schools in India under ₹3 lakh per year—tuition, hostel, meals, scholarships, and admission tips.',
            'canonicalUrl': '',
            'noIndex': False,
        },
        'status': 'published',
        'goLiveAt': '2026-11-12T04:30:00+00:00',
        'displayDate': None,
        'createdAt': '2026-11-12T04:30:00+00:00',
        'updatedAt': '2026-11-16T05:30:00+00:00',
        'trashedAt': None,
        'version': 1,
        'previewToken': 'prev-seed-2',
        'wordCount': 142,
        'readingMinutes': 2,
    },
]


def _now_utc():
    return datetime.now(timezone.utc)


def _now_iso():
    return _now_utc().isoformat()


def _parse_iso(val):
    if not val:
        return None
    try:
        s = str(val).strip().replace('Z', '+00:00')
        dt = datetime.fromisoformat(s)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=IST)
        return dt.astimezone(timezone.utc)
    except Exception:
        return None


def _to_utc_iso(val):
    dt = _parse_iso(val)
    return dt.isoformat() if dt else None


def _slugify(text: str) -> str:
    s = re.sub(r'[^a-z0-9]+', '-', (text or '').lower().strip()).strip('-')
    return s or f'post-{int(_now_utc().timestamp())}'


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


def _get_posts():
    posts = _load_json(POSTS_KEY, None)
    if posts is None:
        _save_json(POSTS_KEY, DEFAULT_SEED_POSTS, 'Super Admin blog posts')
        return list(DEFAULT_SEED_POSTS)
    return posts


def _get_taxonomies():
    tax = _load_json(TAXONOMIES_KEY, None)
    if tax is None:
        _save_json(TAXONOMIES_KEY, DEFAULT_TAXONOMIES, 'Blog categories, tags, authors & settings')
        return dict(DEFAULT_TAXONOMIES)
    return tax


def _word_stats(html_text: str):
    plain = re.sub(r'<[^>]+>', ' ', html_text or '')
    words = [w for w in re.split(r'\s+', plain.strip()) if w]
    wc = len(words)
    mins = max(1, round(wc / 200)) if wc else 1
    return wc, mins


def _is_live(post: dict, now=None) -> bool:
    """Core reliability rule: visibility NEVER depends on a background timer!"""
    if post.get('status') not in ('published', 'scheduled'):
        return False
    go_live = _parse_iso(post.get('goLiveAt'))
    if not go_live:
        return post.get('status') == 'published'
    now_dt = now or _now_utc()
    return go_live <= now_dt


def _effective_status(post: dict, now=None) -> str:
    st = post.get('status') or 'draft'
    if st == 'scheduled' and _is_live(post, now):
        return 'published'
    return st


def _log_blog_audit(user, action: str, target: str, detail: dict):
    entry = {
        'id': f'ba-{int(_now_utc().timestamp() * 1000)}',
        'at': _now_iso(),
        'actor': getattr(user, 'email', '') or 'Super Admin',
        'action': action,
        'target': target,
        'detail': detail,
    }
    logs = _load_json(AUDIT_KEY, [])
    logs.insert(0, entry)
    _save_json(AUDIT_KEY, logs[:300], 'Blog system audit log')
    try:
        AuditLog.objects.create(
            actor=user if getattr(user, 'pk', None) else None,
            actor_email=getattr(user, 'email', '') or 'super-admin',
            action=f'blog.{action}',
            entity='blog_post',
            entity_id=str(target)[:60],
            diff=detail,
        )
    except Exception:
        pass


def _record_revision(post: dict, user, note: str = ''):
    revs = _load_json(REVISIONS_KEY, [])
    revs.insert(0, {
        'id': f'rev-{int(_now_utc().timestamp() * 1000)}',
        'postId': post['id'],
        'slug': post['slug'],
        'title': post['title'],
        'savedAt': _now_iso(),
        'actor': getattr(user, 'email', '') or 'Super Admin',
        'note': note or f'Saved v{post.get("version", 1)}',
        'snapshot': post,
    })
    _save_json(REVISIONS_KEY, revs[:250], 'Blog post revisions')


def _compute_warnings(post: dict, all_posts: list) -> list:
    warnings = []
    now = _now_utc()
    go_live = _parse_iso(post.get('goLiveAt'))
    if post.get('status') == 'scheduled' and go_live and go_live < now:
        warnings.append('Scheduled time is in the past — post will go live immediately.')
    if not (post.get('coverImage') or {}).get('url'):
        warnings.append('Missing cover image.')
    elif not (post.get('coverImage') or {}).get('alt'):
        warnings.append('Cover image is missing required alt text.')
    if not (post.get('seo') or {}).get('metaDescription'):
        warnings.append('Missing SEO meta description.')
    if go_live and post.get('status') in ('scheduled', 'published'):
        minute_key = go_live.strftime('%Y-%m-%dT%H:%M')
        clash = [
            p['title'] for p in all_posts
            if p['id'] != post['id']
            and p.get('status') in ('scheduled', 'published')
            and _parse_iso(p.get('goLiveAt'))
            and _parse_iso(p.get('goLiveAt')).strftime('%Y-%m-%dT%H:%M') == minute_key
        ]
        if clash:
            warnings.append(f'Same-minute schedule clash with: {", ".join(clash[:2])}.')
    return warnings


POST_TYPES = ('blog', 'news', 'announcement', 'admission_update')


def _public_post_json(post: dict) -> dict:
    shown = post.get('displayDate') or post.get('goLiveAt') or post.get('createdAt')
    post_type = post.get('postType') if post.get('postType') in POST_TYPES else 'blog'
    return {
        'id': post['id'],
        'postType': post_type,
        'title': post['title'],
        'slug': post['slug'],
        'excerpt': post.get('excerpt') or '',
        'body': post.get('body') or '',
        'faqs': post.get('faqs') or [],
        'coverImage': post.get('coverImage') or {'url': '', 'alt': ''},
        'socialImage': post.get('socialImage') or post.get('coverImage') or {'url': '', 'alt': ''},
        'categoryId': post.get('categoryId') or '',
        'categoryName': post.get('categoryName') or 'General',
        'tags': post.get('tags') or [],
        'authorName': post.get('authorName') or 'GurukulGateway Team',
        'linkedSchoolIds': post.get('linkedSchoolIds') or [],
        'linkedCities': post.get('linkedCities') or [],
        'linkedLandingUrls': post.get('linkedLandingUrls') or [],
        'seo': post.get('seo') or {},
        'publishedAt': shown,
        'goLiveAt': post.get('goLiveAt'),
        'updatedAt': post.get('updatedAt') or shown,
        'wordCount': post.get('wordCount') or 0,
        'readingMinutes': post.get('readingMinutes') or 1,
    }


# ----------------------------------------------------------------------------- PUBLIC READ-ONLY ENDPOINTS
def public_blogs_list(request):
    return route(request, {'GET': _public_blogs_list})


def _public_blogs_list(request):
    p = request.GET
    now = _now_utc()
    all_posts = _get_posts()
    live = [post for post in all_posts if _is_live(post, now)]

    # Explicit IDs filter (used when Super Admin pins specific blogs on a Landing Page URL)
    ids_raw = (p.get('ids') or '').strip()
    if ids_raw:
        want_ids = [x.strip() for x in ids_raw.split(',') if x.strip()]
        by_id = {post['id']: post for post in live}
        matched = [by_id[i] for i in want_ids if i in by_id]
        resp = ok([_public_post_json(x) for x in matched], meta={'total': len(matched), 'page': 1, 'limit': len(matched) or 10, 'pages': 1})
        resp['Cache-Control'] = 'public, max-age=30'
        return resp

    category = (p.get('category') or '').strip().lower()
    post_type = (p.get('postType') or p.get('type') or '').strip().lower()
    tag = (p.get('tag') or '').strip().lower()
    q = (p.get('q') or '').strip().lower()
    landing_url = (p.get('landingUrl') or '').strip().lower().strip('/')
    city = (p.get('city') or '').strip().lower()
    state = (p.get('state') or '').strip().lower()
    school_type = (p.get('type') or '').strip().lower()
    board = (p.get('board') or '').strip().lower()
    low_fees = p.get('lowFees') in ('1', 'true')

    # Sort live posts newest shown-date first
    live.sort(key=lambda x: _parse_iso(x.get('displayDate') or x.get('goLiveAt')) or datetime.min.replace(tzinfo=timezone.utc), reverse=True)
    if post_type in POST_TYPES:
        live = [x for x in live if (x.get('postType') or 'blog') == post_type]

    # Landing page relevance matching (exact linkedLandingUrls first, then matching city/type/board/lowFees/tags)
    if landing_url or city or state or school_type or board or low_fees:
        scored = []
        for post in live:
            score = 0
            linked_urls = [u.strip().lower().strip('/') for u in (post.get('linkedLandingUrls') or [])]
            if landing_url and landing_url in linked_urls:
                score += 100
            blob = ' '.join([
                post.get('title') or '',
                post.get('excerpt') or '',
                post.get('categoryName') or '',
                ' '.join(post.get('tags') or []),
                ' '.join(post.get('linkedCities') or []),
            ]).lower()
            if city and city in blob:
                score += 30
            if state and state in blob:
                score += 20
            if school_type and ('boarding' in school_type and 'boarding' in blob or 'day' in school_type and 'day' in blob):
                score += 15
            if board and board in blob:
                score += 20
            if low_fees and any(k in blob for k in ('low fee', 'affordable', 'budget', 'under ₹3', 'fee')):
                score += 35
            if score > 0:
                scored.append((score, post))
        scored.sort(key=lambda pair: pair[0], reverse=True)
        filtered = [pair[1] for pair in scored] if scored else live[:6]
    else:
        filtered = live
        if category and category != 'all':
            filtered = [x for x in filtered if category in (x.get('categoryName') or '').lower() or category == (x.get('categoryId') or '').lower()]
        if tag:
            filtered = [x for x in filtered if any(tag == t.lower() for t in (x.get('tags') or []))]
        if q:
            filtered = [
                x for x in filtered
                if q in (x.get('title') or '').lower()
                or q in (x.get('excerpt') or '').lower()
                or q in (x.get('body') or '').lower()
                or any(q in t.lower() for t in (x.get('tags') or []))
            ]

    page = max(1, int(p.get('page') or 1)) if str(p.get('page') or '1').isdigit() else 1
    limit = min(50, max(1, int(p.get('limit') or 12))) if str(p.get('limit') or '12').isdigit() else 12
    total = len(filtered)
    start = (page - 1) * limit
    items = filtered[start:start + limit]
    pages_cnt = max(1, (total + limit - 1) // limit)

    tax = _get_taxonomies()
    resp = ok(
        [_public_post_json(x) for x in items],
        meta={'total': total, 'page': page, 'limit': limit, 'pages': pages_cnt},
        categories=tax.get('categories', []),
    )
    resp['Cache-Control'] = 'public, max-age=30'
    return resp


def public_blog_detail(request, slug):
    return route(request, {'GET': lambda req: _public_blog_detail(req, slug)})


def _public_blog_detail(request, slug):
    clean = (slug or '').strip().lower()
    preview_token = (request.GET.get('preview') or '').strip()
    now = _now_utc()
    all_posts = _get_posts()

    # Check slug redirects first so renamed posts keep SEO equity
    redirects = _load_json(REDIRECTS_KEY, {})
    if clean in redirects and redirects[clean] != clean:
        return ok({'redirectTo': redirects[clean]})

    post = next((p for p in all_posts if (p.get('slug') or '').lower() == clean), None)
    if not post:
        raise ApiError(404, 'Blog post not found.')

    is_preview = bool(preview_token and post.get('previewToken') and preview_token == post.get('previewToken'))
    if not is_preview and not _is_live(post, now):
        raise ApiError(404, 'Blog post not found.')

    live_others = [p for p in all_posts if p['id'] != post['id'] and _is_live(p, now)]
    post_tags = set(t.lower() for t in (post.get('tags') or []))
    live_others.sort(
        key=lambda p: (
            1 if p.get('categoryId') == post.get('categoryId') else 0,
            len(post_tags.intersection(t.lower() for t in (p.get('tags') or []))),
        ),
        reverse=True,
    )
    related_posts = [_public_post_json(p) for p in live_others[:3]]

    # Related schools (explicit linkedSchoolIds first, else matching linkedCities)
    linked_ids = [int(x) for x in (post.get('linkedSchoolIds') or []) if str(x).isdigit()]
    linked_cities = [c for c in (post.get('linkedCities') or []) if c]
    school_qs = published()
    if linked_ids:
        school_qs = school_qs.filter(id__in=linked_ids)
    elif linked_cities:
        q_city = Q()
        for c in linked_cities:
            q_city |= Q(city__iexact=c)
        school_qs = school_qs.filter(q_city)
    else:
        school_qs = school_qs.filter(type='Boarding School')

    related_schools = [
        {
            'id': s.id,
            'slug': s.slug,
            'name': s.name,
            'city': s.city or '',
            'state': s.state or '',
            'type': s.type or '',
            'boards': list(s.boards or []),
            'feeLabel': s.fee_label or '',
            'image': s.image or '',
            'logo': s.logo or '',
        }
        for s in school_qs.order_by('-rating', '-reviews', 'id')[:4]
    ]

    data = _public_post_json(post)
    data['isPreview'] = is_preview
    data['relatedPosts'] = related_posts
    data['relatedSchools'] = related_schools

    resp = ok(data)
    resp['Cache-Control'] = 'no-store' if is_preview else 'public, max-age=30'
    return resp


# ----------------------------------------------------------------------------- SUPER ADMIN ENDPOINTS
def admin_blogs(request):
    return route(request, {'GET': _admin_blogs_list, 'POST': _admin_blog_upsert})


def _admin_blogs_list(request):
    require_roles(request, 'super_admin', 'admin')
    now = _now_utc()
    posts = _get_posts()

    # Auto-promote scheduled posts whose goLiveAt has passed (keeps UI status synced)
    changed = False
    for post in posts:
        if post.get('status') == 'scheduled' and _is_live(post, now):
            post['status'] = 'published'
            changed = True
    if changed:
        _save_json(POSTS_KEY, posts, 'Super Admin blog posts')

    tax = _get_taxonomies()
    images = _load_json(IMAGES_KEY, [])
    revisions = _load_json(REVISIONS_KEY, [])
    redirects = _load_json(REDIRECTS_KEY, {})
    audits = _load_json(AUDIT_KEY, [])
    has_undo = bool(_load_json(BULK_UNDO_KEY, None))

    counts = {'all': 0, 'draft': 0, 'scheduled': 0, 'published': 0, 'archived': 0, 'trashed': 0}
    type_counts = {'all': 0, 'blog': 0, 'news': 0, 'announcement': 0, 'admission_update': 0}
    enriched = []
    for post in posts:
        st = _effective_status(post, now)
        pt = post.get('postType') if post.get('postType') in POST_TYPES else 'blog'
        if st != 'trashed':
            counts['all'] += 1
            type_counts['all'] += 1
            type_counts[pt] = type_counts.get(pt, 0) + 1
        counts[st] = counts.get(st, 0) + 1
        item = dict(post)
        item['postType'] = pt
        item['effectiveStatus'] = st
        item['warnings'] = _compute_warnings(post, posts)
        enriched.append(item)

    return ok({
        'posts': enriched,
        'counts': counts,
        'typeCounts': type_counts,
        'taxonomies': tax,
        'images': images,
        'revisions': revisions[:100],
        'redirects': redirects,
        'auditLogs': audits[:100],
        'canUndoBulk': has_undo,
    })


def _admin_blog_upsert(request):
    user = require_roles(request, 'super_admin', 'admin')
    body = _parse_body(request)
    if not isinstance(body, dict):
        raise ApiError(400, 'Expected JSON object.')

    posts = _get_posts()
    tax = _get_taxonomies()
    now_iso = _now_iso()

    post_id = str(body.get('id') or '').strip()
    existing_idx = next((i for i, p in enumerate(posts) if p['id'] == post_id), None) if post_id else None
    existing = posts[existing_idx] if existing_idx is not None else None

    # Optimistic concurrency guard (two admin tabs editing same post)
    expected_v = body.get('expectedVersion')
    force_save = bool(body.get('forceOverwrite', False))
    if existing and expected_v is not None and not force_save:
        if int(expected_v) != int(existing.get('version', 1)):
            raise ApiError(
                409,
                'This post changed since you opened it (possibly in another tab). Reload or force save to overwrite.',
                {'currentVersion': [str(existing.get('version', 1))]},
            )

    title = str(body.get('title') or '').strip()
    if not title:
        raise ApiError(400, 'Post title is required.')

    raw_slug = str(body.get('slug') or '').strip()
    slug = _slugify(raw_slug or title)
    # Ensure unique slug across other posts
    taken = {p['slug'] for p in posts if not existing or p['id'] != existing['id']}
    base_slug = slug
    suffix = 2
    while slug in taken:
        slug = f'{base_slug}-{suffix}'
        suffix += 1

    # Save slug redirect if slug changed on an existing post
    redirects = _load_json(REDIRECTS_KEY, {})
    if existing and existing.get('slug') and existing['slug'] != slug:
        redirects[existing['slug']] = slug
        redirects.pop(slug, None)
        _save_json(REDIRECTS_KEY, redirects, 'Blog slug redirects')

    status = str(body.get('status') or (existing.get('status') if existing else 'draft')).strip()
    if status not in ('draft', 'scheduled', 'published', 'archived', 'trashed'):
        status = 'draft'

    go_live_iso = _to_utc_iso(body.get('goLiveAt'))
    if status == 'published' and not go_live_iso:
        go_live_iso = (existing.get('goLiveAt') if existing else None) or now_iso
    elif status == 'scheduled' and not go_live_iso:
        go_live_iso = now_iso

    display_iso = _to_utc_iso(body.get('displayDate')) if body.get('displayDate') else None

    body_html = str(body.get('body') or '')
    wc, mins = _word_stats(body_html)

    cat_id = str(body.get('categoryId') or 'cat-boarding')
    cat_obj = next((c for c in tax.get('categories', []) if c['id'] == cat_id), None)
    cat_name = str(body.get('categoryName') or (cat_obj['name'] if cat_obj else 'Uncategorised'))

    tags = [str(t).strip() for t in (body.get('tags') or []) if str(t).strip()]
    linked_schools = []
    for sid in (body.get('linkedSchoolIds') or []):
        try:
            n = int(sid)
            if n > 0 and n not in linked_schools:
                linked_schools.append(n)
        except (TypeError, ValueError):
            pass
    linked_cities = [str(c).strip() for c in (body.get('linkedCities') or []) if str(c).strip()]
    linked_urls = [str(u).strip().lower().strip('/') for u in (body.get('linkedLandingUrls') or []) if str(u).strip()]

    faqs = []
    for f in (body.get('faqs') or []):
        if isinstance(f, dict) and str(f.get('question') or '').strip():
            faqs.append({'question': str(f['question']).strip(), 'answer': str(f.get('answer') or '').strip()})

    cover_in = body.get('coverImage') or {}
    social_in = body.get('socialImage') or {}
    seo_in = body.get('seo') or {}

    post_type = str(body.get('postType') or (existing.get('postType') if existing else 'blog')).strip().lower()
    if post_type not in POST_TYPES:
        post_type = 'blog'

    saved = {
        'id': existing['id'] if existing else f'blog-{int(_now_utc().timestamp() * 1000)}',
        'postType': post_type,
        'title': title,
        'slug': slug,
        'excerpt': str(body.get('excerpt') or '').strip(),
        'body': body_html,
        'faqs': faqs,
        'coverImage': {
            'url': str(cover_in.get('url') or '').strip(),
            'alt': str(cover_in.get('alt') or '').strip(),
            'imageId': str(cover_in.get('imageId') or '').strip(),
        },
        'socialImage': {
            'url': str(social_in.get('url') or '').strip(),
            'alt': str(social_in.get('alt') or '').strip(),
        },
        'categoryId': cat_id,
        'categoryName': cat_name,
        'tags': tags,
        'authorName': str(body.get('authorName') or 'GurukulGateway Team').strip(),
        'linkedSchoolIds': linked_schools,
        'linkedCities': linked_cities,
        'linkedLandingUrls': linked_urls,
        'seo': {
            'metaTitle': str(seo_in.get('metaTitle') or '').strip(),
            'metaDescription': str(seo_in.get('metaDescription') or '').strip(),
            'canonicalUrl': str(seo_in.get('canonicalUrl') or '').strip(),
            'noIndex': bool(seo_in.get('noIndex', False)),
        },
        'status': status,
        'goLiveAt': go_live_iso,
        'displayDate': display_iso,
        'createdAt': existing.get('createdAt', now_iso) if existing else now_iso,
        'updatedAt': now_iso,
        'trashedAt': now_iso if status == 'trashed' else None,
        'version': int(existing.get('version', 0)) + 1 if existing else 1,
        'previewToken': existing.get('previewToken') if existing else f'prev-{secrets.token_hex(8)}',
        'wordCount': wc,
        'readingMinutes': mins,
    }

    if existing_idx is not None:
        posts[existing_idx] = saved
    else:
        posts.insert(0, saved)

    _save_json(POSTS_KEY, posts, 'Super Admin blog posts')
    _record_revision(saved, user, note=str(body.get('revisionNote') or ('Created post' if not existing else f'Updated ({status})')))
    _log_blog_audit(
        user,
        'update' if existing else 'create',
        saved['id'],
        {
            'title': saved['title'],
            'slug': saved['slug'],
            'status': saved['status'],
            'goLiveAt': saved['goLiveAt'],
            'displayDate': saved['displayDate'],
            'reason': str(body.get('reason') or ''),
        },
    )

    warnings = _compute_warnings(saved, posts)
    return ok({'post': saved, 'warnings': warnings})


def admin_blog_detail(request, post_id):
    return route(request, {'DELETE': lambda req: _admin_blog_delete_forever(req, post_id)})


def _admin_blog_delete_forever(request, post_id):
    user = require_roles(request, 'super_admin', 'admin')
    posts = _get_posts()
    target = next((p for p in posts if p['id'] == post_id), None)
    if not target:
        raise ApiError(404, 'Post not found.')
    posts = [p for p in posts if p['id'] != post_id]
    _save_json(POSTS_KEY, posts, 'Super Admin blog posts')
    _log_blog_audit(user, 'delete_forever', post_id, {'title': target.get('title')})
    return ok({'deleted': post_id})


def admin_blog_action(request, post_id, action):
    return route(request, {'POST': lambda req: _admin_blog_action(req, post_id, action)})


def _admin_blog_action(request, post_id, action):
    user = require_roles(request, 'super_admin', 'admin')
    posts = _get_posts()
    idx = next((i for i, p in enumerate(posts) if p['id'] == post_id), None)
    if idx is None:
        raise ApiError(404, 'Post not found.')
    post = dict(posts[idx])
    now_iso = _now_iso()

    if action == 'duplicate':
        copy = json.loads(json.dumps(post))
        copy['id'] = f'blog-{int(_now_utc().timestamp() * 1000)}'
        copy['title'] = f"{post['title']} (Copy)"
        copy['slug'] = _slugify(f"{post['slug']}-copy-{int(_now_utc().timestamp()) % 1000}")
        copy['status'] = 'draft'
        copy['goLiveAt'] = None
        copy['displayDate'] = None
        copy['createdAt'] = now_iso
        copy['updatedAt'] = now_iso
        copy['trashedAt'] = None
        copy['version'] = 1
        copy['previewToken'] = f'prev-{secrets.token_hex(8)}'
        posts.insert(0, copy)
        _save_json(POSTS_KEY, posts, 'Super Admin blog posts')
        _log_blog_audit(user, 'duplicate', copy['id'], {'fromId': post_id, 'title': copy['title']})
        return ok({'post': copy})

    if action == 'trash':
        post['prevStatus'] = post.get('status', 'draft')
        post['status'] = 'trashed'
        post['trashedAt'] = now_iso
        post['updatedAt'] = now_iso
        posts[idx] = post
        _save_json(POSTS_KEY, posts, 'Super Admin blog posts')
        _log_blog_audit(user, 'trash', post_id, {'title': post['title']})
        return ok({'post': post})

    if action == 'restore':
        post['status'] = post.get('prevStatus') if post.get('prevStatus') in ('draft', 'scheduled', 'published', 'archived') else 'draft'
        post['trashedAt'] = None
        post['updatedAt'] = now_iso
        posts[idx] = post
        _save_json(POSTS_KEY, posts, 'Super Admin blog posts')
        _log_blog_audit(user, 'restore', post_id, {'title': post['title'], 'status': post['status']})
        return ok({'post': post})

    if action == 'dates':
        body = _parse_body(request)
        old_go = post.get('goLiveAt')
        old_disp = post.get('displayDate')
        new_go = _to_utc_iso(body.get('goLiveAt')) if 'goLiveAt' in body else old_go
        clear_disp = bool(body.get('clearDisplayDate', False))
        new_disp = None if clear_disp else (_to_utc_iso(body.get('displayDate')) if body.get('displayDate') else (old_disp if 'displayDate' not in body else None))
        mode = str(body.get('publishedFutureMode') or '')  # 'keep_live_shown_only' | 'reschedule_offline'
        publish_immediately = bool(body.get('publishImmediately', False))
        reason = str(body.get('reason') or '').strip()

        now = _now_utc()
        new_go_dt = _parse_iso(new_go)

        if post.get('status') == 'published' and new_go_dt and new_go_dt > now:
            if mode == 'keep_live_shown_only':
                post['displayDate'] = new_disp or new_go
            else:
                post['goLiveAt'] = new_go
                post['displayDate'] = new_disp
                post['status'] = 'scheduled'
        elif post.get('status') == 'draft' and new_go_dt:
            post['goLiveAt'] = new_go
            post['displayDate'] = new_disp
            post['status'] = 'published' if (publish_immediately or new_go_dt <= now) else 'scheduled'
        else:
            post['goLiveAt'] = new_go
            post['displayDate'] = new_disp
            if post.get('status') == 'scheduled' and new_go_dt and new_go_dt <= now:
                post['status'] = 'published'

        post['updatedAt'] = now_iso
        post['version'] = int(post.get('version', 1)) + 1
        posts[idx] = post
        _save_json(POSTS_KEY, posts, 'Super Admin blog posts')
        _record_revision(post, user, note=f'Date change{": " + reason if reason else ""}')
        _log_blog_audit(
            user,
            'edit_dates',
            post_id,
            {'title': post['title'], 'oldGoLive': old_go, 'newGoLive': post['goLiveAt'], 'oldDisplay': old_disp, 'newDisplay': post['displayDate'], 'reason': reason},
        )
        return ok({'post': post, 'warnings': _compute_warnings(post, posts)})

    raise ApiError(400, f'Unknown blog action: {action}')


def admin_blogs_bulk(request):
    return route(request, {'POST': _admin_blogs_bulk})


def _admin_blogs_bulk(request):
    user = require_roles(request, 'super_admin', 'admin')
    body = _parse_body(request)
    action = str(body.get('action') or '').strip()
    ids = [str(x) for x in (body.get('ids') or []) if x]
    if not ids:
        raise ApiError(400, 'Select at least one post.')

    posts = _get_posts()
    # Save Undo snapshot before mutating!
    _save_json(BULK_UNDO_KEY, {'at': _now_iso(), 'action': action, 'posts': posts}, 'Undo snapshot for last bulk blog action')

    now_iso = _now_iso()
    now = _now_utc()
    id_set = set(ids)
    updated_count = 0

    if action == 'dates':
        mode = str(body.get('mode') or 'spread_out')  # 'set_exact' | 'move_by' | 'spread_out'
        target_posts = [p for p in posts if p['id'] in id_set]
        if mode == 'set_exact':
            exact_iso = _to_utc_iso(body.get('exactAt'))
            if not exact_iso:
                raise ApiError(400, 'Exact date/time is required.')
            exact_dt = _parse_iso(exact_iso)
            for p in target_posts:
                p['goLiveAt'] = exact_iso
                if p.get('status') in ('draft', 'scheduled'):
                    p['status'] = 'published' if exact_dt <= now else 'scheduled'
                p['updatedAt'] = now_iso
                updated_count += 1
        elif mode == 'move_by':
            amount = int(body.get('amount') or 0)
            unit = str(body.get('unit') or 'days')  # 'days' | 'hours'
            delta = timedelta(days=amount) if unit == 'days' else timedelta(hours=amount)
            for p in target_posts:
                base_dt = _parse_iso(p.get('goLiveAt')) or now
                next_dt = base_dt + delta
                p['goLiveAt'] = next_dt.isoformat()
                if p.get('status') in ('draft', 'scheduled'):
                    p['status'] = 'published' if next_dt <= now else 'scheduled'
                p['updatedAt'] = now_iso
                updated_count += 1
        elif mode == 'spread_out':
            start_iso = _to_utc_iso(body.get('startAt'))
            if not start_iso:
                raise ApiError(400, 'Start date/time is required.')
            start_dt = _parse_iso(start_iso)
            per_day = max(1, int(body.get('perDay') or 1))
            every_n_days = max(1, int(body.get('everyNDays') or 1))
            for i, p in enumerate(target_posts):
                day_offset = (i // per_day) * every_n_days
                hour_offset = (i % per_day) * 4
                slot_dt = start_dt + timedelta(days=day_offset, hours=hour_offset)
                p['goLiveAt'] = slot_dt.isoformat()
                p['status'] = 'published' if slot_dt <= now else 'scheduled'
                p['updatedAt'] = now_iso
                updated_count += 1

    elif action == 'category':
        tax = _get_taxonomies()
        cat_id = str(body.get('categoryId') or 'cat-uncat')
        cat = next((c for c in tax.get('categories', []) if c['id'] == cat_id), None)
        cat_name = cat['name'] if cat else 'Uncategorised'
        for p in posts:
            if p['id'] in id_set:
                p['categoryId'] = cat_id
                p['categoryName'] = cat_name
                p['updatedAt'] = now_iso
                updated_count += 1

    elif action == 'status':
        next_status = str(body.get('status') or 'draft')
        for p in posts:
            if p['id'] in id_set:
                p['status'] = next_status
                if next_status == 'published' and not p.get('goLiveAt'):
                    p['goLiveAt'] = now_iso
                p['trashedAt'] = now_iso if next_status == 'trashed' else None
                p['updatedAt'] = now_iso
                updated_count += 1

    elif action == 'trash':
        for p in posts:
            if p['id'] in id_set:
                p['prevStatus'] = p.get('status', 'draft')
                p['status'] = 'trashed'
                p['trashedAt'] = now_iso
                p['updatedAt'] = now_iso
                updated_count += 1

    elif action == 'restore':
        for p in posts:
            if p['id'] in id_set:
                p['status'] = p.get('prevStatus') if p.get('prevStatus') in ('draft', 'scheduled', 'published', 'archived') else 'draft'
                p['trashedAt'] = None
                p['updatedAt'] = now_iso
                updated_count += 1

    elif action == 'delete_forever':
        before = len(posts)
        posts = [p for p in posts if p['id'] not in id_set]
        updated_count = before - len(posts)

    elif action == 'duplicate':
        new_copies = []
        for idx_i, p in enumerate(posts):
            if p['id'] in id_set:
                c = json.loads(json.dumps(p))
                c['id'] = f'blog-{int(_now_utc().timestamp() * 1000)}-{idx_i}'
                c['title'] = f"{p['title']} (Copy)"
                c['slug'] = _slugify(f"{p['slug']}-copy-{idx_i + 1}-{int(_now_utc().timestamp()) % 1000}")
                c['status'] = 'draft'
                c['goLiveAt'] = None
                c['displayDate'] = None
                c['createdAt'] = now_iso
                c['updatedAt'] = now_iso
                c['version'] = 1
                c['previewToken'] = f'prev-{secrets.token_hex(8)}'
                new_copies.append(c)
                updated_count += 1
        posts = new_copies + posts

    elif action == 'post_type':
        pt = str(body.get('postType') or 'blog').strip().lower()
        if pt not in POST_TYPES:
            raise ApiError(400, 'Invalid postType.')
        for p in posts:
            if p['id'] in id_set:
                p['postType'] = pt
                p['updatedAt'] = now_iso
                updated_count += 1

    elif action == 'link_landing_url':
        url_slug = str(body.get('landingUrl') or '').strip().lower().strip('/')
        if not url_slug:
            raise ApiError(400, 'Landing page URL slug is required.')
        for p in posts:
            if p['id'] in id_set:
                cur = list(p.get('linkedLandingUrls') or [])
                if url_slug not in cur:
                    cur.append(url_slug)
                p['linkedLandingUrls'] = cur
                p['updatedAt'] = now_iso
                updated_count += 1

    else:
        raise ApiError(400, f'Unsupported bulk action: {action}')

    _save_json(POSTS_KEY, posts, 'Super Admin blog posts')
    _log_blog_audit(user, f'bulk_{action}', ','.join(ids[:10]), {'count': updated_count, 'action': action})
    return ok({'updated': updated_count, 'canUndoBulk': True})


def admin_blogs_undo_bulk(request):
    return route(request, {'POST': _admin_blogs_undo_bulk})


def _admin_blogs_undo_bulk(request):
    user = require_roles(request, 'super_admin', 'admin')
    snap = _load_json(BULK_UNDO_KEY, None)
    if not snap or not isinstance(snap.get('posts'), list):
        raise ApiError(400, 'No bulk action available to undo.')
    _save_json(POSTS_KEY, snap['posts'], 'Super Admin blog posts')
    SiteSetting.objects.filter(pk=BULK_UNDO_KEY).delete()
    _log_blog_audit(user, 'undo_bulk', 'bulk', {'undidAction': snap.get('action')})
    return ok({'restored': len(snap['posts'])})


def admin_blogs_import(request):
    return route(request, {'POST': _admin_blogs_import})


def _admin_blogs_import(request):
    user = require_roles(request, 'super_admin', 'admin')
    body = _parse_body(request)
    items = body.get('posts') if isinstance(body, dict) else None
    if not isinstance(items, list) or not items:
        raise ApiError(400, 'Expected { posts: [...] } with at least one post.')

    posts = _get_posts()
    taken = {p['slug'] for p in posts}
    now_iso = _now_iso()
    created = 0
    for idx_i, raw in enumerate(items[:100]):
        if not isinstance(raw, dict):
            continue
        title = str(raw.get('title') or '').strip()
        if not title:
            continue
        slug = _slugify(str(raw.get('slug') or title))
        base = slug
        n = 2
        while slug in taken:
            slug = f'{base}-{n}'
            n += 1
        taken.add(slug)
        body_html = str(raw.get('body') or raw.get('content') or '')
        wc, mins = _word_stats(body_html)
        posts.insert(0, {
            'id': f'blog-imp-{int(_now_utc().timestamp() * 1000)}-{idx_i}',
            'title': title,
            'slug': slug,
            'excerpt': str(raw.get('excerpt') or raw.get('summary') or '').strip(),
            'body': body_html,
            'faqs': raw.get('faqs') or [],
            'coverImage': {'url': str(raw.get('coverImageUrl') or ''), 'alt': str(raw.get('coverImageAlt') or title), 'imageId': ''},
            'socialImage': {'url': str(raw.get('coverImageUrl') or ''), 'alt': title},
            'categoryId': 'cat-boarding',
            'categoryName': str(raw.get('category') or 'Boarding Schools'),
            'tags': raw.get('tags') if isinstance(raw.get('tags'), list) else [],
            'authorName': str(raw.get('author') or 'GurukulGateway Team'),
            'linkedSchoolIds': [],
            'linkedCities': [],
            'linkedLandingUrls': raw.get('linkedLandingUrls') if isinstance(raw.get('linkedLandingUrls'), list) else [],
            'seo': {
                'metaTitle': str(raw.get('metaTitle') or title),
                'metaDescription': str(raw.get('metaDescription') or raw.get('excerpt') or ''),
                'canonicalUrl': '',
                'noIndex': False,
            },
            'status': 'draft',
            'goLiveAt': None,
            'displayDate': None,
            'createdAt': now_iso,
            'updatedAt': now_iso,
            'trashedAt': None,
            'version': 1,
            'previewToken': f'prev-{secrets.token_hex(8)}',
            'wordCount': wc,
            'readingMinutes': mins,
        })
        created += 1

    _save_json(POSTS_KEY, posts, 'Super Admin blog posts')
    _log_blog_audit(user, 'import', 'batch', {'importedCount': created})
    return ok({'imported': created})


def admin_blog_revision_restore(request, rev_id):
    return route(request, {'POST': lambda req: _admin_blog_revision_restore(req, rev_id)})


def _admin_blog_revision_restore(request, rev_id):
    user = require_roles(request, 'super_admin', 'admin')
    revs = _load_json(REVISIONS_KEY, [])
    rev = next((r for r in revs if r['id'] == rev_id), None)
    if not rev or not rev.get('snapshot'):
        raise ApiError(404, 'Revision not found.')

    posts = _get_posts()
    snap = dict(rev['snapshot'])
    snap['updatedAt'] = _now_iso()
    snap['version'] = int(snap.get('version', 1)) + 1

    idx = next((i for i, p in enumerate(posts) if p['id'] == snap['id']), None)
    if idx is not None:
        posts[idx] = snap
    else:
        posts.insert(0, snap)

    _save_json(POSTS_KEY, posts, 'Super Admin blog posts')
    _record_revision(snap, user, note=f'Restored from revision {rev_id}')
    _log_blog_audit(user, 'restore_revision', snap['id'], {'revisionId': rev_id, 'title': snap.get('title')})
    return ok({'post': snap})


def admin_blog_revisions_purge(request):
    return route(request, {'DELETE': _admin_blog_revisions_purge})


def _admin_blog_revisions_purge(request):
    user = require_roles(request, 'super_admin', 'admin')
    keep = int(request.GET.get('keep') or 20)
    revs = _load_json(REVISIONS_KEY, [])
    kept = revs[:max(0, keep)]
    _save_json(REVISIONS_KEY, kept, 'Blog post revisions')
    _log_blog_audit(user, 'purge_revisions', 'revisions', {'removed': len(revs) - len(kept)})
    return ok({'remaining': len(kept)})


def admin_blog_taxonomies(request):
    return route(request, {'POST': _admin_blog_taxonomies})


def _admin_blog_taxonomies(request):
    user = require_roles(request, 'super_admin', 'admin')
    body = _parse_body(request)
    tax = _get_taxonomies()
    posts = _get_posts()
    op = str(body.get('op') or 'save')

    if op == 'delete_category':
        cat_id = str(body.get('categoryId') or '')
        reassign_to = str(body.get('reassignTo') or 'cat-uncat')
        if cat_id == 'cat-uncat':
            raise ApiError(400, 'Cannot delete Uncategorised.')
        target_cat = next((c for c in tax.get('categories', []) if c['id'] == reassign_to), None)
        target_name = target_cat['name'] if target_cat else 'Uncategorised'
        moved = 0
        for p in posts:
            if p.get('categoryId') == cat_id:
                p['categoryId'] = reassign_to
                p['categoryName'] = target_name
                moved += 1
        tax['categories'] = [c for c in tax.get('categories', []) if c['id'] != cat_id]
        _save_json(POSTS_KEY, posts, 'Super Admin blog posts')
        _save_json(TAXONOMIES_KEY, tax, 'Blog taxonomies')
        _log_blog_audit(user, 'delete_category', cat_id, {'reassignedTo': reassign_to, 'movedPosts': moved})
        return ok({'taxonomies': tax, 'movedPosts': moved})

    if op == 'rename_category':
        cat_id = str(body.get('categoryId') or '')
        new_name = str(body.get('name') or '').strip()
        if not new_name:
            raise ApiError(400, 'Category name required.')
        for c in tax.get('categories', []):
            if c['id'] == cat_id:
                c['name'] = new_name
                c['slug'] = _slugify(new_name)
        for p in posts:
            if p.get('categoryId') == cat_id:
                p['categoryName'] = new_name
        _save_json(POSTS_KEY, posts, 'Super Admin blog posts')
        _save_json(TAXONOMIES_KEY, tax, 'Blog taxonomies')
        _log_blog_audit(user, 'rename_category', cat_id, {'newName': new_name})
        return ok({'taxonomies': tax})

    if op == 'save':
        if isinstance(body.get('categories'), list):
            tax['categories'] = body['categories']
        if isinstance(body.get('tags'), list):
            tax['tags'] = [str(t).strip() for t in body['tags'] if str(t).strip()]
        if isinstance(body.get('authors'), list):
            tax['authors'] = body['authors']
        if body.get('trashPurgeDays') is not None:
            tax['trashPurgeDays'] = max(1, min(365, int(body['trashPurgeDays'])))
        _save_json(TAXONOMIES_KEY, tax, 'Blog taxonomies')
        _log_blog_audit(user, 'update_taxonomies', 'taxonomies', {'trashPurgeDays': tax.get('trashPurgeDays')})
        return ok({'taxonomies': tax})

    raise ApiError(400, f'Unknown taxonomy op: {op}')


def admin_blog_images(request):
    return route(request, {'GET': _admin_blog_images_list, 'POST': _admin_blog_image_upload})


def _admin_blog_images_list(request):
    require_roles(request, 'super_admin', 'admin')
    return ok(_load_json(IMAGES_KEY, []))


def _store_blog_upload(file_bytes: bytes, filename: str) -> tuple[str, int, int, int]:
    """Auto-resize uploaded image (JPEG, PNG, WebP, GIF, SVG); return (url, w, h, size)."""
    if len(file_bytes) > 15 * 1024 * 1024:
        raise ApiError(400, 'Image too large (max 15 MB).')
    ext = os.path.splitext(filename or 'image.jpg')[1].lower()
    allowed_exts = ('.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg', '.avif', '.bmp')
    if ext not in allowed_exts:
        ext = '.jpg'

    out_bytes = file_bytes
    out_ext = ext
    w, h = 1200, 800
    try:
        from PIL import Image
        im = Image.open(io.BytesIO(file_bytes))
        if im.mode not in ('RGB', 'RGBA'):
            im = im.convert('RGB')
        im.thumbnail((1600, 1600))
        w, h = im.size
        buf = io.BytesIO()
        save_fmt = 'PNG' if ext == '.png' else 'JPEG' if ext in ('.jpg', '.jpeg') else 'WEBP'
        im.save(buf, format=save_fmt, quality=88)
        out_bytes = buf.getvalue()
    except Exception:
        pass

    # 1. Upload to Cloudinary if configured
    cloud_url = os.environ.get('CLOUDINARY_URL') or ''
    if cloud_url:
        try:
            import cloudinary.uploader
            up = cloudinary.uploader.upload(
                io.BytesIO(out_bytes),
                folder='gurukulgateway/blogs',
                resource_type='image',
            )
            if up and up.get('secure_url'):
                return up['secure_url'], int(up.get('width') or w), int(up.get('height') or h), len(out_bytes)
        except Exception:
            pass

    # 2. Save optimized image under MEDIA_ROOT/blogs/ and return relative /media/blogs/... URL
    try:
        from pathlib import Path
        blogs_dir = Path(settings.MEDIA_ROOT) / 'blogs'
        blogs_dir.mkdir(parents=True, exist_ok=True)
        dest_ext = '.webp' if ext not in ('.png', '.jpg', '.jpeg') else ext
        fname = f'{uuid.uuid4().hex[:14]}{dest_ext}'
        (blogs_dir / fname).write_bytes(out_bytes)
        return f'/media/blogs/{fname}', w, h, len(out_bytes)
    except Exception:
        pass

    # 3. Fallback data URL only if filesystem storage is unavailable
    mime_type = 'image/png' if out_ext == '.png' else 'image/jpeg' if out_ext in ('.jpg', '.jpeg') else f'image/{out_ext.lstrip(".")}'
    data_url = f"data:{mime_type};base64,{base64.b64encode(out_bytes).decode('ascii')}"
    return data_url, w, h, len(out_bytes)


def _admin_blog_image_upload(request):
    user = require_roles(request, 'super_admin', 'admin')
    images = _load_json(IMAGES_KEY, [])
    posts = _get_posts()

    # Supports multipart file upload OR JSON { url, alt, caption, replaceId, dataUrl, filename }
    if request.FILES.get('file'):
        fobj = request.FILES['file']
        url, w, h, sz = _store_blog_upload(fobj.read(), fobj.name)
        alt = str(request.POST.get('alt') or '').strip()
        caption = str(request.POST.get('caption') or '').strip()
        replace_id = str(request.POST.get('replaceId') or '').strip()
        fname = fobj.name
    else:
        body = _parse_body(request)
        alt = str(body.get('alt') or '').strip()
        caption = str(body.get('caption') or '').strip()
        replace_id = str(body.get('replaceId') or '').strip()
        fname = str(body.get('filename') or 'image.webp')
        data_url = str(body.get('dataUrl') or '').strip()
        if data_url.startswith('data:image/') and ';base64,' in data_url:
            raw_b64 = data_url.split(';base64,', 1)[1]
            url, w, h, sz = _store_blog_upload(base64.b64decode(raw_b64), fname)
        else:
            url = str(body.get('url') or '').strip()
            w, h, sz = 0, 0, 0
            if not url:
                raise ApiError(400, 'Provide an image file or image URL.')

    now_iso = _now_iso()
    if replace_id:
        idx = next((i for i, img in enumerate(images) if img['id'] == replace_id), None)
        if idx is None:
            raise ApiError(404, 'Image ID not found for replacement.')
        old_url = images[idx]['url']
        images[idx] = {
            **images[idx],
            'url': url,
            'alt': alt or images[idx].get('alt', ''),
            'caption': caption if caption != '' else images[idx].get('caption', ''),
            'width': w or images[idx].get('width', 0),
            'height': h or images[idx].get('height', 0),
            'sizeBytes': sz or images[idx].get('sizeBytes', 0),
            'updatedAt': now_iso,
        }
        # Swap URL across every post that references this image ID or old URL!
        updated_posts = 0
        for p in posts:
            touched = False
            if (p.get('coverImage') or {}).get('imageId') == replace_id or (p.get('coverImage') or {}).get('url') == old_url:
                p['coverImage']['url'] = url
                if alt:
                    p['coverImage']['alt'] = alt
                touched = True
            if old_url and old_url in (p.get('body') or ''):
                p['body'] = p['body'].replace(old_url, url)
                touched = True
            if touched:
                p['updatedAt'] = now_iso
                updated_posts += 1
        _save_json(IMAGES_KEY, images, 'Blog image library')
        _save_json(POSTS_KEY, posts, 'Super Admin blog posts')
        _log_blog_audit(user, 'replace_image', replace_id, {'oldUrl': old_url, 'newUrl': url, 'updatedPosts': updated_posts})
        return ok({'image': images[idx], 'updatedPosts': updated_posts})

    record = {
        'id': f'img-{uuid.uuid4().hex[:10]}',
        'url': url,
        'alt': alt,
        'caption': caption,
        'filename': fname,
        'width': w,
        'height': h,
        'sizeBytes': sz,
        'uploadedAt': now_iso,
    }
    images.insert(0, record)
    _save_json(IMAGES_KEY, images, 'Blog image library')
    _log_blog_audit(user, 'upload_image', record['id'], {'url': url})
    return ok({'image': record})


def admin_blog_image_detail(request, img_id):
    return route(request, {'DELETE': lambda req: _admin_blog_image_delete(req, img_id)})


def _admin_blog_image_delete(request, img_id):
    user = require_roles(request, 'super_admin', 'admin')
    images = _load_json(IMAGES_KEY, [])
    img = next((x for x in images if x['id'] == img_id), None)
    if not img:
        raise ApiError(404, 'Image not found.')

    posts = _get_posts()
    used_in = [
        p['title'] for p in posts
        if (p.get('coverImage') or {}).get('imageId') == img_id
        or (img['url'] and (p.get('coverImage') or {}).get('url') == img['url'])
        or (img['url'] and img['url'] in (p.get('body') or ''))
    ]
    force = request.GET.get('force') in ('1', 'true')
    if used_in and not force:
        return ok({'blocked': True, 'usedInCount': len(used_in), 'usedInTitles': used_in[:5]})

    images = [x for x in images if x['id'] != img_id]
    _save_json(IMAGES_KEY, images, 'Blog image library')
    _log_blog_audit(user, 'delete_image', img_id, {'url': img['url'], 'force': force})
    return ok({'deleted': img_id})


def run_blog_scheduler_sweep(actor=None) -> dict:
    """Sweeps newly-live scheduled posts, records any delay, notifies Super Admin bell, and auto-purges expired trash."""
    now = _now_utc()
    posts = _get_posts()
    tax = _get_taxonomies()
    purge_days = int(tax.get('trashPurgeDays') or 30)

    newly_published = []
    purged = 0
    kept_posts = []

    for p in posts:
        if p.get('status') == 'trashed':
            t_dt = _parse_iso(p.get('trashedAt'))
            if t_dt and (now - t_dt) > timedelta(days=purge_days):
                purged += 1
                continue
        if p.get('status') == 'scheduled' and _is_live(p, now):
            go_dt = _parse_iso(p.get('goLiveAt'))
            delay_min = int((now - go_dt).total_seconds() // 60) if go_dt else 0
            p['status'] = 'published'
            p['publishedSweepAt'] = now.isoformat()
            newly_published.append({'id': p['id'], 'title': p['title'], 'delayMinutes': max(0, delay_min)})
        kept_posts.append(p)

    if newly_published or purged:
        _save_json(POSTS_KEY, kept_posts, 'Super Admin blog posts')
        _log_blog_audit(
            actor,
            'scheduler_sweep',
            'cron',
            {'publishedCount': len(newly_published), 'published': newly_published, 'purgedTrash': purged},
        )
        if newly_published:
            try:
                Notification.objects.create(
                    audience='admin',
                    kind='blog_published',
                    title=f'{len(newly_published)} blog post{"s" if len(newly_published) != 1 else ""} published automatically',
                    body=', '.join(x['title'] for x in newly_published[:4]),
                    href='/super-admin/news-desk',
                )
            except Exception:
                pass

    return {'publishedCount': len(newly_published), 'published': newly_published, 'purgedTrash': purged, 'checkedAt': now.isoformat()}


def admin_blogs_run_scheduler(request):
    return route(request, {'POST': _admin_blogs_run_scheduler})


def _admin_blogs_run_scheduler(request):
    user = require_roles(request, 'super_admin', 'admin')
    res = run_blog_scheduler_sweep(actor=user)
    return ok(res)
