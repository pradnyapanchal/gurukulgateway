"""Public SEO endpoints used by the Next.js site.
   GET /api/schools/<slug-or-id>/seo   resolved title / description / canonical / robots / image, or {redirect} for an old slug
   GET /api/seo/sitemap                slugs + last modified of every indexable published school"""
from .conf import FRONTEND_URL
from .errors import ApiError
from .models import SlugRedirect
from .seo import public_meta
from .serializers import iso
from .views import by_id_or_slug, ok, published, route


def school_seo(request, key):
    def get(r, key):
        school = by_id_or_slug(published().select_related('seo'), key).first()
        if school:
            resp = ok(public_meta(school))
        else:
            old = SlugRedirect.objects.filter(old_slug=key).select_related('school').first()
            target = by_id_or_slug(published(), str(old.school_id)).first() if old else None
            if not target:
                raise ApiError(404, 'School not found')
            resp = ok({'redirect': f'/schools/{target.slug}'})
        # resp['Cache-Control'] = 'public, max-age=30'
        resp['Cache-Control'] = 'no-store'
        return resp
    return route(request, {'GET': get}, key)


def seo_sitemap(request):
    def get(r):
        import json
        from django.utils import timezone as dj_tz
        from .models import SiteSetting
        rows = published().exclude(seo__noindex=True).order_by('id').values_list('slug', 'updated_at')[:50000]

        blogs_out = []
        now_iso = dj_tz.now().isoformat()
        b_row = SiteSetting.objects.filter(key='blog_posts_v1').first()
        if b_row and b_row.value:
            try:
                posts = json.loads(b_row.value)
                if isinstance(posts, list):
                    for p in posts:
                        if not isinstance(p, dict) or p.get('isTrashed'):
                            continue
                        st = str(p.get('status') or '').lower()
                        go_live = str(p.get('goLiveAt') or '')
                        if st == 'published' or (st == 'scheduled' and go_live and go_live <= now_iso):
                            slug = str(p.get('slug') or '').strip()
                            if slug and not (p.get('seo') or {}).get('noIndex'):
                                blogs_out.append({'slug': slug, 'updatedAt': p.get('updatedAt') or p.get('goLiveAt') or ''})
            except Exception:
                pass

        landing_out = []
        lp_row = SiteSetting.objects.filter(key='landing_pages_v1').first()
        if lp_row and lp_row.value:
            try:
                lps = json.loads(lp_row.value)
                lp_list = lps.values() if isinstance(lps, dict) else (lps if isinstance(lps, list) else [])
                for lp in lp_list:
                    if not isinstance(lp, dict):
                        continue
                    seo_cfg = lp.get('seoConfig') or {}
                    if seo_cfg.get('includeInSitemap', True) and not seo_cfg.get('noIndex'):
                        slug = str(lp.get('slug') or lp.get('url') or '').strip('/')
                        if slug:
                            landing_out.append({'slug': slug, 'updatedAt': lp.get('updatedAt') or ''})
            except Exception:
                pass

        top_out = []
        tp_row = SiteSetting.objects.filter(key='top_schools_lists_v1').first()
        if tp_row and tp_row.value:
            try:
                tps = json.loads(tp_row.value)
                if isinstance(tps, list):
                    for t in tps:
                        if isinstance(t, dict) and t.get('slug') and t.get('isActive', True):
                            top_out.append({'slug': str(t['slug']).strip('/'), 'updatedAt': t.get('updatedAt') or ''})
            except Exception:
                pass

        resp = ok({
            'site': FRONTEND_URL.rstrip('/'),
            'schools': [{'slug': s, 'updatedAt': iso(u)} for s, u in rows],
            'blogs': blogs_out,
            'landingPages': landing_out,
            'topLists': top_out,
        })
        resp['Cache-Control'] = 'public, max-age=300'
        return resp
    return route(request, {'GET': get})
