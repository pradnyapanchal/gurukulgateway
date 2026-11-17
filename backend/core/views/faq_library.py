# core/views/faq_library.py – CRUD for shared FAQs

from django.http import JsonResponse, HttpResponseBadRequest
from django.views import View
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_exempt
import json

from .models import Faq, LandingPage
from auditlog.models import AuditLog

@method_decorator(csrf_exempt, name='dispatch')
class FaqList(View):
    def get(self, request):
        faqs = Faq.objects.filter(landing_page__isnull=True).values('id', 'question', 'answer', 'order')
        return JsonResponse(list(faqs), safe=False)

    def post(self, request):
        data = json.loads(request.body)
        faq = Faq.objects.create(
            question=data.get('question', ''),
            answer=data.get('answer', ''),
            order=data.get('order', 0),
        )
        AuditLog.objects.create(action='create', model='Faq', object_id=faq.id, user=request.user)
        return JsonResponse({'id': faq.id, 'created': True})

@method_decorator(csrf_exempt, name='dispatch')
class FaqDetail(View):
    def get(self, request, pk):
        try:
            faq = Faq.objects.get(pk=pk, landing_page__isnull=True)
        except Faq.DoesNotExist:
            return JsonResponse({'error': 'not found'}, status=404)
        return JsonResponse({
            'id': faq.id,
            'question': faq.question,
            'answer': faq.answer,
            'order': faq.order,
        })

    def put(self, request, pk):
        try:
            faq = Faq.objects.get(pk=pk, landing_page__isnull=True)
        except Faq.DoesNotExist:
            return JsonResponse({'error': 'not found'}, status=404)
        data = json.loads(request.body)
        faq.question = data.get('question', faq.question)
        faq.answer = data.get('answer', faq.answer)
        faq.order = data.get('order', faq.order)
        faq.save()
        AuditLog.objects.create(action='update', model='Faq', object_id=faq.id, user=request.user)
        return JsonResponse({'updated': True})

    def delete(self, request, pk):
        try:
            faq = Faq.objects.get(pk=pk, landing_page__isnull=True)
        except Faq.DoesNotExist:
            return JsonResponse({'error': 'not found'}, status=404)
        faq.delete()
        AuditLog.objects.create(action='delete', model='Faq', object_id=pk, user=request.user)
        return JsonResponse({'deleted': True})
