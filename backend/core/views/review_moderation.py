# core/views/review_moderation.py – List pending reviews and bulk actions

from django.http import JsonResponse
from django.views import View
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_exempt
import json

from .models import Review, School
from auditlog.models import AuditLog

@method_decorator(csrf_exempt, name='dispatch')
class PendingReviewList(View):
    """GET returns all reviews where status='pending'."""
    def get(self, request):
        pending = Review.objects.filter(status='pending')
        data = [
            {
                'id': r.id,
                'school_id': r.school_id,
                'title': r.title,
                'rating': r.rating,
                'text': r.text,
                'city': r.school.city if r.school else None,
                'board': r.school.board if r.school else None,
                'type': r.school.type if r.school else None,
            }
            for r in pending
        ]
        return JsonResponse(data, safe=False)

    def post(self, request):
        """Bulk approve/hide. Expected payload:
        {"ids": [1,2,3], "action": "approve"|"hide"}
        """
        payload = json.loads(request.body)
        ids = payload.get('ids', [])
        action = payload.get('action')
        if action not in ('approve', 'hide'):
            return JsonResponse({'error': 'invalid action'}, status=400)
        qs = Review.objects.filter(id__in=ids, status='pending')
        new_status = 'published' if action == 'approve' else 'hidden'
        updated = qs.update(status=new_status)
        # Log each change
        for rev in qs:
            AuditLog.objects.create(action='update', model='Review', object_id=rev.id, user=request.user)
        return JsonResponse({'updated': updated, 'new_status': new_status})
