from django.http import JsonResponse, Http404
from django.views.decorators.cache import cache_page
from django.utils.decorators import method_decorator
from django.views import View
from .models import LandingPage, School, Review, Faq, ScopeStats
import json

@method_decorator(cache_page(60 * 5), name='dispatch')  # 5 minute cache
class LandingPageView(View):
    """Return JSON data for a landing page.
    URL: /api/landing/<path:url_path>/
    """

    def get(self, request, url_path: str):
        try:
            page = LandingPage.objects.get(url_path=url_path, status="published")
        except LandingPage.DoesNotExist:
            raise Http404("Landing page not found")

        # Apply simple filters – this is a placeholder; real implementation should parse page.filters
        filter_criteria = page.filters or {}
        schools_qs = School.objects.all()
        if "type" in filter_criteria:
            schools_qs = schools_qs.filter(type=filter_criteria["type"])  # noqa: E501
        if "state" in filter_criteria:
            schools_qs = schools_qs.filter(state=filter_criteria["state"])  # noqa: E501
        if "city" in filter_criteria:
            schools_qs = schools_qs.filter(city=filter_criteria["city"])  # noqa: E501
        if "board" in filter_criteria:
            schools_qs = schools_qs.filter(boards__contains=[filter_criteria["board"]))
        if "fee_max" in filter_criteria:
            schools_qs = schools_qs.filter(fee_max__lte=filter_criteria["fee_max"])  # noqa: E501
        # Add more filter handling as needed.

        # Pagination / limit – return first 20 schools for now.
        schools = list(schools_qs[:20].values(
            "id", "name", "city", "state", "type", "fee_min", "fee_max", "rating"
        ))

        # FAQs – page‑specific first, then shared matching filters.
        faqs = list(Faq.objects.filter(active=True).filter(
            models.Q(page=page) |
            models.Q(target_filters__isnull=False, target_filters__contains=page.filters)
        ).order_by("order").values("question", "answer"))

        # Reviews – collect from matching schools.
        reviews = list(Review.objects.filter(school_id__in=[s["id"] for s in schools]).values(
            "id", "school_id", "rating", "title", "text", "topic_tags"
        ))

        # Scope stats – pre‑computed, fallback to manual aggregation.
        try:
            stats = ScopeStats.objects.get(landing_page=page)
            stats_data = {
                "school_count": stats.school_count,
                "fee_min": stats.fee_min,
                "fee_max": stats.fee_max,
                "average_rating": stats.average_rating,
                "review_count": stats.review_count,
            }
        except ScopeStats.DoesNotExist:
            stats_data = {}

        response = {
            "url_path": page.url_path,
            "meta_title": page.meta_title,
            "meta_description": page.meta_description,
            "canonical_url": page.canonical_url,
            "no_index": page.no_index,
            "h1": page.h1,
            "intro_text": page.intro_text,
            "bottom_text": page.bottom_text,
            "schools": schools,
            "faqs": faqs,
            "reviews": reviews,
            "stats": stats_data,
        }
        return JsonResponse(response, safe=False)
