"""Dynamic Landing Pages CMS API (persisted in SiteSetting JSON so it works immediately without risky migrations).

Public:
  GET  /api/landing-pages/resolve?slug=<slug>      resolve a published custom landing page by URL slug

Super Admin:
  GET  /api/admin/landing-pages                    list all saved landing pages, shared FAQs & version snapshots
  POST /api/admin/landing-pages                    create or update a landing page (auto-snapshots previous version)
  DELETE /api/admin/landing-pages/<id>             delete a landing page
  POST /api/admin/landing-pages/faqs               save the shared FAQ library
  GET  /api/admin/landing-pages/schools-picker     search live schools with real published review counts
"""
import json
from datetime import datetime, timezone

from django.db.models import Count, Q

from .auth import require_roles
from .errors import ApiError
from .models import Review, School, SiteSetting
from .views import ok, published, route


def _parse_body(request):
    try:
        return json.loads((request.body or b'{}').decode('utf-8'))
    except Exception:
        raise ApiError(400, 'Invalid JSON body.')

PAGES_KEY = 'dynamic_landing_pages_v1'
FAQS_KEY = 'dynamic_landing_faqs_v1'
VERSIONS_KEY = 'dynamic_landing_versions_v1'
SHARED_BELOW_KEY = 'dynamic_landing_shared_below_v1'

BELOW_FIELDS = (
    'overviewText',
    'whyPopularText',
    'admissionProcessText',
    'howToChooseText',
    'methodologyText',
    'bottomText',
    'authorName',
    'authorRole',
    'authorBio',
)

VALID_SHARED_SCOPES = ('all', 'Boarding School', 'Day School', 'Play School')


def _now_iso():
    return datetime.now(timezone.utc).isoformat()


def _clean_slug(raw: str) -> str:
    return (raw or '').strip().lower().strip('/')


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


def _normalize_page(raw: dict) -> dict:
    url_path = _clean_slug(raw.get('urlPath') or raw.get('url_path') or '')
    if not url_path:
        raise ApiError(400, 'URL slug / path is required.')

    raw_ids = raw.get('selectedSchoolIds') or raw.get('selected_school_ids') or []
    school_ids = []
    for x in raw_ids:
        try:
            n = int(x)
            if n > 0 and n not in school_ids:
                school_ids.append(n)
        except (TypeError, ValueError):
            pass

    custom_faqs = []
    for item in (raw.get('customFaqs') or raw.get('custom_faqs') or []):
        if isinstance(item, dict):
            q = str(item.get('question') or item.get('q') or '').strip()
            a = str(item.get('answer') or item.get('a') or '').strip()
            if q and a:
                custom_faqs.append({'question': q, 'answer': a})

    live_href = '/' + url_path
    return {
        'id': str(raw.get('id') or f'lp-{int(datetime.now(timezone.utc).timestamp() * 1000)}'),
        'urlPath': url_path,
        'liveHref': live_href,
        'status': 'draft' if raw.get('status') == 'draft' else 'published',
        'city': str(raw.get('city') or '').strip(),
        'state': str(raw.get('state') or '').strip(),
        'type': str(raw.get('type') or '').strip(),
        'board': str(raw.get('board') or '').strip(),
        'gender': str(raw.get('gender') or '').strip(),
        'feeTo': str(raw.get('feeTo') or '').strip(),
        'international': bool(raw.get('international', False)),
        'lowFees': bool(raw.get('lowFees', False)),
        'defaultSort': str(raw.get('defaultSort') or '').strip(),
        'selectedSchoolIds': school_ids,
        'selectedBlogIds': [str(bid) for bid in (raw.get('selectedBlogIds') or raw.get('selected_blog_ids') or []) if str(bid).strip()],
        'schoolCount': int(raw.get('schoolCount') or 0),
        'feeMin': int(raw.get('feeMin') or 0),
        'feeMax': int(raw.get('feeMax') or 0),
        'avgFee': int(raw.get('avgFee') or 0),
        'avgRating': float(raw.get('avgRating') or 0),
        'reviewCount': int(raw.get('reviewCount') or 0),
        'rankingMode': str(raw.get('rankingMode') or 'weighted'),
        'ratingWeight': int(raw.get('ratingWeight') or 60),
        'feeWeight': int(raw.get('feeWeight') or 40),
        'metaTitle': str(raw.get('metaTitle') or '').strip(),
        'metaDescription': str(raw.get('metaDescription') or '').strip(),
        'canonicalUrl': str(raw.get('canonicalUrl') or '').strip(),
        'noIndex': bool(raw.get('noIndex', False)),
        'breadcrumbLabel': str(raw.get('breadcrumbLabel') or '').strip(),
        'h1': str(raw.get('h1') or '').strip(),
        'introText': str(raw.get('introText') or '').strip(),
        'overviewText': str(raw.get('overviewText') or '').strip(),
        'whyPopularText': str(raw.get('whyPopularText') or '').strip(),
        'admissionProcessText': str(raw.get('admissionProcessText') or '').strip(),
        'howToChooseText': str(raw.get('howToChooseText') or '').strip(),
        'methodologyText': str(raw.get('methodologyText') or '').strip(),
        'bottomText': str(raw.get('bottomText') or '').strip(),
        'authorName': str(raw.get('authorName') or '').strip(),
        'authorRole': str(raw.get('authorRole') or '').strip(),
        'authorBio': str(raw.get('authorBio') or '').strip(),
        'faqIds': [str(fid) for fid in (raw.get('faqIds') or []) if fid],
        'customFaqs': custom_faqs,
        'updatedAt': _now_iso()[:10],
    }


def _normalize_shared_entry(raw: dict) -> dict:
    out = {}
    for fld in BELOW_FIELDS:
        out[fld] = str(raw.get(fld) or '').strip()
    out['updatedAt'] = _now_iso()[:10]
    return out


def _load_shared_below() -> dict:
    raw = _load_json(SHARED_BELOW_KEY, {})
    return raw if isinstance(raw, dict) else {}


def _merge_below_content(page: dict, school_type: str = '') -> dict:
    """Merge Single Page below content over Category Shared and Global ('all') Shared below content."""
    shared = _load_shared_below()
    cat_key = (page.get('type') or school_type or '').strip()
    cat_shared = shared.get(cat_key) if cat_key and isinstance(shared.get(cat_key), dict) else {}
    all_shared = shared.get('all') if isinstance(shared.get('all'), dict) else {}
    merged = dict(page)
    sources = {}
    for fld in BELOW_FIELDS:
        single_val = str(page.get(fld) or '').strip()
        cat_val = str(cat_shared.get(fld) or '').strip()
        all_val = str(all_shared.get(fld) or '').strip()
        if single_val:
            merged[fld] = single_val
            sources[fld] = 'single'
        elif cat_val:
            merged[fld] = cat_val
            sources[fld] = f'shared:{cat_key}'
        elif all_val:
            merged[fld] = all_val
            sources[fld] = 'shared:all'
        else:
            merged[fld] = ''
            sources[fld] = 'default'
    merged['belowSources'] = sources
    return merged


def shared_below_public(request):
    """Public: GET /api/landing-pages/shared-below — shared below-listing content by scope."""
    return route(request, {'GET': _shared_below_public})


def _shared_below_public(request):
    resp = ok(_load_shared_below())
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


def admin_shared_below(request):
    """Super Admin: GET/POST /api/admin/landing-pages/shared-below"""
    return route(request, {'GET': _admin_get_shared_below, 'POST': _admin_save_shared_below})


def _admin_get_shared_below(request):
    require_roles(request, 'super_admin', 'admin')
    resp = ok(_load_shared_below())
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


def _admin_save_shared_below(request):
    user = require_roles(request, 'super_admin', 'admin')
    body = _parse_body(request)
    if not isinstance(body, dict):
        raise ApiError(400, 'Invalid JSON body.')
    current = _load_shared_below()
    prev_snapshot = json.loads(json.dumps(current))
    scope_label = 'all'
    if isinstance(body.get('scopes'), dict):
        for scope_key, entry in body['scopes'].items():
            if scope_key in VALID_SHARED_SCOPES and isinstance(entry, dict):
                current[scope_key] = _normalize_shared_entry(entry)
        scope_label = ', '.join(body['scopes'].keys())
    else:
        scope_key = str(body.get('scope') or 'all').strip() or 'all'
        if scope_key not in VALID_SHARED_SCOPES:
            raise ApiError(400, f'Invalid scope "{scope_key}". Expected one of: {", ".join(VALID_SHARED_SCOPES)}')
        current[scope_key] = _normalize_shared_entry(body)
        scope_label = scope_key
    _save_json(SHARED_BELOW_KEY, current, 'Shared landing page below-listing content')
    try:
        from .views_superadmin_extra import _record_change_history
        _record_change_history(
            user=user,
            entity_type='landing_shared_below',
            entity_id=scope_label,
            action='update',
            summary=f'Updated Shared Below Content ({scope_label})',
            before=prev_snapshot,
            after=current,
        )
    except Exception:
        pass
    resp = ok({'sharedBelow': current})
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


def resolve_landing_page(request):
    """Public: GET /api/landing-pages/resolve?slug=<slug> (or ?url=<url>)"""
    return route(request, {'GET': _resolve_landing_page})


def _resolve_landing_page(request):
    raw_slug = request.GET.get('slug') or request.GET.get('url') or ''
    slug = _clean_slug(raw_slug)
    school_type = str(request.GET.get('type') or '').strip()
    include_shared = str(request.GET.get('includeShared') or '').lower() in ('1', 'true', 'yes')
    if not slug:
        resp = ok(None)
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp
    pages = _load_json(PAGES_KEY, [])
    found = None
    for p in pages:
        p_slug = _clean_slug(p.get('urlPath') or '')
        p_href = _clean_slug(p.get('liveHref') or '')
        if (p_slug == slug or p_href == slug) and p.get('status', 'published') == 'published':
            found = dict(p)
            break
    if not found:
        if include_shared:
            merged_shared = _merge_below_content({'urlPath': slug, 'type': school_type}, school_type)
            has_any = any(bool(merged_shared.get(f)) for f in BELOW_FIELDS)
            resp = ok(merged_shared if has_any else None)
            resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
            return resp
        resp = ok(None)
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp
    found = _merge_below_content(found, school_type)
    shared_faqs = _load_json(FAQS_KEY, [])
    shared_by_id = {str(f.get('id')): f for f in shared_faqs if isinstance(f, dict)}
    resolved_faqs = []
    for cf in (found.get('customFaqs') or []):
        if cf.get('question') and cf.get('answer'):
            resolved_faqs.append({'question': cf['question'], 'answer': cf['answer']})
    for fid in (found.get('faqIds') or []):
        sf = shared_by_id.get(str(fid))
        if sf and sf.get('question') and sf.get('answer'):
            resolved_faqs.append({'question': sf['question'], 'answer': sf['answer']})
    found['resolvedFaqs'] = resolved_faqs
    resp = ok(found)
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


def admin_landing_pages(request):
    return route(request, {'GET': _admin_list_pages, 'POST': _admin_upsert_page})


def _admin_list_pages(request):
    require_roles(request, 'super_admin', 'admin')
    pages = _load_json(PAGES_KEY, [])
    faqs = _load_json(FAQS_KEY, [])
    versions = _load_json(VERSIONS_KEY, [])
    shared_below = _load_shared_below()
    resp = ok({'pages': pages, 'faqs': faqs, 'versions': versions, 'sharedBelow': shared_below})
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


def _admin_upsert_page(request):
    user = require_roles(request, 'super_admin', 'admin')
    body = _parse_body(request)
    if not isinstance(body, dict):
        raise ApiError(400, 'Invalid JSON body.')

    # Support bulk import/upsert of a list of pages
    if isinstance(body.get('pages'), list):
        existing = _load_json(PAGES_KEY, [])
        by_slug = {_clean_slug(p.get('urlPath') or ''): p for p in existing}
        for item in body['pages']:
            norm = _normalize_page(item)
            by_slug[norm['urlPath']] = norm
        merged = list(by_slug.values())
        _save_json(PAGES_KEY, merged, 'Dynamic SEO landing pages')
        return ok({'pages': merged})

    norm = _normalize_page(body)
    pages = _load_json(PAGES_KEY, [])
    versions = _load_json(VERSIONS_KEY, [])

    prev = None
    updated_list = []
    replaced = False
    for p in pages:
        if p.get('id') == norm['id'] or _clean_slug(p.get('urlPath') or '') == norm['urlPath']:
            prev = p
            norm['id'] = p.get('id') or norm['id']
            updated_list.append(norm)
            replaced = True
        else:
            updated_list.append(p)
    if not replaced:
        updated_list.insert(0, norm)

    if prev:
        versions.insert(0, {
            'versionId': f'ver-{int(datetime.now(timezone.utc).timestamp() * 1000)}',
            'pageId': norm['id'],
            'urlPath': norm['urlPath'],
            'savedAt': _now_iso(),
            'author': getattr(user, 'email', '') or 'Super Admin',
            'note': str(body.get('versionNote') or f'Updated /{norm["urlPath"]}'),
            'snapshot': prev,
        })
        versions = versions[:80]
        _save_json(VERSIONS_KEY, versions, 'Landing page version snapshots')

    _save_json(PAGES_KEY, updated_list, 'Dynamic SEO landing pages')
    return ok({'page': norm, 'pages': updated_list, 'versions': versions})


def admin_landing_page_detail(request, page_id):
    return route(request, {'DELETE': lambda req: _admin_delete_page(req, page_id)})


def _admin_delete_page(request, page_id):
    require_roles(request, 'super_admin', 'admin')
    pages = _load_json(PAGES_KEY, [])
    next_pages = [p for p in pages if str(p.get('id')) != str(page_id)]
    _save_json(PAGES_KEY, next_pages, 'Dynamic SEO landing pages')
    return ok({'deleted': page_id, 'pages': next_pages})


def admin_landing_faqs(request):
    return route(request, {'POST': _admin_save_faqs})


def _admin_save_faqs(request):
    require_roles(request, 'super_admin', 'admin')
    body = _parse_body(request)
    faqs = body.get('faqs') if isinstance(body, dict) else None
    if not isinstance(faqs, list):
        raise ApiError(400, 'Expected { faqs: [...] }')
    _save_json(FAQS_KEY, faqs, 'Shared landing page FAQ library')
    return ok({'faqs': faqs})


def admin_schools_picker(request):
    """GET /api/admin/landing-pages/schools-picker?q=...&ids=1,2,3 — search schools with real published review counts."""
    return route(request, {'GET': _admin_schools_picker})


def _admin_schools_picker(request):
    require_roles(request, 'super_admin', 'admin')
    q = (request.GET.get('q') or '').strip()
    ids_raw = (request.GET.get('ids') or '').strip()
    qs = published()
    if ids_raw:
        ids = [int(x) for x in ids_raw.split(',') if x.strip().isdigit()]
        if ids:
            qs = qs.filter(id__in=ids)
    elif q:
        qs = qs.filter(
            Q(name__icontains=q) | Q(city__icontains=q) | Q(state__icontains=q) | Q(slug__icontains=q)
        )

    rows = list(qs.order_by('-rating', '-reviews', 'name')[:30])
    school_ids = [s.id for s in rows]
    rev_counts = dict(
        Review.objects.filter(school_id__in=school_ids, status='published')
        .values('school_id')
        .annotate(c=Count('id'))
        .values_list('school_id', 'c')
    )

    items = [
        {
            'id': s.id,
            'slug': s.slug,
            'name': s.name,
            'city': s.city or '',
            'state': s.state or '',
            'type': s.type or '',
            'gender': s.gender or '',
            'boards': list(s.boards or []),
            'feeLabel': s.fee_label or '',
            'feeMin': int(s.fee_min or 0),
            'rating': float(s.rating or 0),
            'publishedReviews': int(rev_counts.get(s.id, 0)),
        }
        for s in rows
    ]
    return ok(items)
