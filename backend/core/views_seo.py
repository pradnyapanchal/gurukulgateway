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
        rows = published().exclude(seo__noindex=True).order_by('id').values_list('slug', 'updated_at')[:50000]
        resp = ok({'site': FRONTEND_URL.rstrip('/'), 'schools': [{'slug': s, 'updatedAt': iso(u)} for s, u in rows]})
        resp['Cache-Control'] = 'public, max-age=300'
        return resp
    return route(request, {'GET': get})
