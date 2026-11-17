# core/views/seo_health.py – API endpoint that returns the same warnings as the management command

import json
from django.http import JsonResponse
from django.views import View
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_exempt
from django.db.models import Count, Min, Max
from core.models import LandingPage, ScopeStats

@method_decorator(csrf_exempt, name='dispatch')
class SeoHealthView(View):
    def get(self, request):
        warnings = []
        # Missing title / description
        for lp in LandingPage.objects.all():
            if not lp.meta_title:
                warnings.append({"id": lp.id, "type": "missing_title"})
            if not lp.meta_description:
                warnings.append({"id": lp.id, "type": "missing_description"})
        # Duplicate titles
        dup_titles = (
            LandingPage.objects.values('meta_title')
            .annotate(cnt=Count('id'))
            .filter(cnt__gt=1)
        )
        for d in dup_titles:
            pages = LandingPage.objects.filter(meta_title=d['meta_title'])
            for p in pages:
                warnings.append({"id": p.id, "type": "duplicate_title", "title": d['meta_title']})
        # Thin pages (less than 5 schools) – use related ScopeStats if present
        for lp in LandingPage.objects.all():
            try:
                stats = ScopeStats.objects.get(landing_page=lp)
                if stats.school_count < 5:
                    warnings.append({"id": lp.id, "type": "thin_page", "count": stats.school_count})
            except ScopeStats.DoesNotExist:
                pass
        # Accidental no_index
        for lp in LandingPage.objects.filter(no_index=True):
            warnings.append({"id": lp.id, "type": "no_index"})
        return JsonResponse(warnings, safe=False)
