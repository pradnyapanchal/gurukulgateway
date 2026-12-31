"""Gateway-agnostic unified checkout, verification, status, webhook & manual UPI approval views for GurukulGateway."""
import json
import uuid
from datetime import timedelta
from django.db import transaction
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt

from .auth import require_admin
from .billing_service import generate_next_invoice_number, get_plan_setting, set_plan_setting
from .errors import ApiError
from .gateway_adapters import create_provider_checkout, normalize_provider, verify_provider_payment
from .models import (
    Notification,
    PaymentGatewayConfig,
    School,
    SchoolInvoiceRecord,
    SchoolPaymentRecord,
    SchoolPlan,
    SchoolSubscription,
    SchoolSubscriptionHistory,
    User,
)
from .validators import json_body


def _public_gw_info(gw: PaymentGatewayConfig) -> dict:
    p = normalize_provider(gw.gateway)
    safe_pub_key = gw.key_id if p in ('razorpay', 'stripe', 'payu') else ''
    return {
        'id': gw.id,
        'provider': p,
        'display_name': gw.display_name,
        'is_default': bool(gw.is_default),
        'is_sandbox': bool(gw.is_sandbox),
        'public_key': safe_pub_key,
        'upi_id': gw.upi_id if p == 'upi' else '',
        'beneficiary_name': gw.beneficiary_name or gw.display_name,
        'supported_methods': gw.supported_methods or ['UPI', 'Cards', 'NetBanking'],
    }


def _sync_school_featured(school: School | None, featured: bool):
    if not school:
        return
    try:
        from .views import _sync_featured_flag
        _sync_featured_flag(school, featured)
    except Exception:
        pass


@transaction.atomic
def _finalize_paid_payment(pay: SchoolPaymentRecord, external_txn_id: str, actor: User | None = None) -> tuple[SchoolInvoiceRecord, SchoolSubscription | None]:
    if pay.status == 'success':
        inv = SchoolInvoiceRecord.objects.filter(payment=pay).first()
        if not inv:
            inv_num = generate_next_invoice_number()
            inv = SchoolInvoiceRecord.objects.create(
                school=pay.school,
                payment=pay,
                invoice_number=inv_num,
                billing_name=pay.school.name if pay.school else (pay.payer_name or 'Direct Payer'),
                billing_address=(pay.school.address or f'{pay.school.city}, {pay.school.state}') if pay.school else 'Online Payment',
                billing_email=pay.payer_email or (pay.school.email if pay.school else ''),
                contact_person=pay.payer_name or 'Payer',
                plan_name=pay.plan.name if pay.plan else (pay.purpose or 'Online Payment'),
                subtotal=pay.amount,
                tax_rate=0.0,
                tax_amount=0,
                total_amount=pay.amount,
                status='paid',
                issued_at=timezone.now(),
            )
        return inv, pay.subscription

    now = timezone.now()
    sub = pay.subscription
    term = (pay.metadata or {}).get('term') or 'yearly'
    days = 365 if term == 'yearly' else 30
    end_dt = now + timedelta(days=days)

    if pay.purpose == 'subscription' and pay.school and pay.plan:
        SchoolSubscription.objects.filter(school=pay.school, status__in=('active', 'trial', 'expiring_soon')).update(status='cancelled')
        sub = SchoolSubscription.objects.create(
            school=pay.school,
            plan=pay.plan,
            status='active',
            start_date=now,
            end_date=end_dt,
            created_by=actor or pay.school.owner,
            notes=f'Online verified ({pay.gateway_provider or pay.method}): {external_txn_id}',
        )
        _sync_school_featured(pay.school, True)
        SchoolSubscriptionHistory.objects.create(
            school=pay.school,
            subscription=sub,
            new_plan_name=pay.plan.name,
            new_end=end_dt,
            reason=f'Payment verified ({pay.gateway_provider or pay.method}): {external_txn_id}',
            action='activate_plan',
            changed_by=actor or pay.school.owner,
        )

    pay.subscription = sub
    pay.status = 'success'
    if external_txn_id and external_txn_id != pay.reference and not SchoolPaymentRecord.objects.filter(reference=external_txn_id).exclude(id=pay.id).exists():
        pay.reference = external_txn_id
    pay.paid_at = now
    pay.save(update_fields=['subscription', 'status', 'reference', 'paid_at'])

    inv = SchoolInvoiceRecord.objects.filter(payment=pay).first()
    if not inv:
        inv_num = generate_next_invoice_number()
        tax_rate = float((pay.metadata or {}).get('tax_rate') or 0)
        total_amt = int(pay.amount or 0)
        subtotal_amt = int(round(total_amt / (1 + (tax_rate / 100.0)))) if total_amt > 0 and tax_rate > 0 else total_amt
        tax_amt = max(0, total_amt - subtotal_amt)
        inv = SchoolInvoiceRecord.objects.create(
            school=pay.school,
            payment=pay,
            invoice_number=inv_num,
            billing_name=pay.school.name if pay.school else (pay.payer_name or 'Direct Online Payer'),
            billing_address=(pay.school.address or f'{pay.school.city}, {pay.school.state}') if pay.school else 'Online Payment',
            gstin='',
            billing_email=pay.payer_email or (pay.school.email if pay.school else '') or (pay.school.owner.email if pay.school and pay.school.owner else ''),
            contact_person=pay.payer_name or (pay.school.owner.first_name if pay.school and pay.school.owner else 'Customer'),
            plan_name=pay.plan.name if pay.plan else ((pay.metadata or {}).get('description') or 'Online Payment'),
            period=f"{now.strftime('%d %b %Y')} to {end_dt.strftime('%d %b %Y')}" if pay.purpose == 'subscription' else now.strftime('%d %b %Y'),
            subtotal=subtotal_amt,
            tax_rate=tax_rate,
            tax_amount=tax_amt,
            total_amount=total_amt,
            tax_split={
                'cgst': round(tax_rate / 2.0, 1),
                'sgst': round(tax_rate / 2.0, 1),
                'cgst_amount': tax_amt // 2,
                'sgst_amount': tax_amt // 2,
            } if tax_amt > 0 else {},
            status='paid',
            issued_at=now,
        )

    recipient_email = pay.payer_email or (pay.school.owner.email if pay.school and pay.school.owner else '')
    if recipient_email:
        try:
            from .mail import send_mail
            send_mail(
                to=recipient_email,
                subject=f'Payment Receipt {inv.invoice_number} — GurukulGateway',
                html=(
                    f'<p>Hello {pay.payer_name or "Customer"},</p>'
                    f'<p>Your payment of <strong>INR {pay.amount}</strong> via <strong>{(pay.gateway_provider or pay.method).upper()}</strong> is verified.</p>'
                    f'<p>Invoice: <strong>{inv.invoice_number}</strong> | Reference: <code>{pay.reference}</code></p>'
                ),
            )
        except Exception:
            pass
    return inv, sub


def _require_panel_billing_user(request):
    u = request.get_user() if callable(getattr(request, 'get_user', None)) else getattr(request, 'me', None)
    if not u:
        raise ApiError(401, 'Please sign in as an Institution Owner or Super Admin to access billing.')
    if getattr(u, 'role', '') not in ('school_owner', 'owner', 'admin'):
        raise ApiError(403, 'Online transactions are restricted to Institution Owners and Super Admins.')
    return u


def _safe_return_origin(request, raw_origin: str) -> str:
    from urllib.parse import urlparse
    fallback = request.build_absolute_uri('/').rstrip('/')
    cand = str(raw_origin or '').strip().rstrip('/')
    if not cand:
        return fallback
    try:
        parsed = urlparse(cand)
        host = (parsed.hostname or '').lower()
        req_host = (urlparse(fallback).hostname or '').lower()
        if parsed.scheme in ('http', 'https') and (
            host == req_host
            or host in ('localhost', '127.0.0.1', '191.215.52.117', 'gurukulgateway.com')
            or host.endswith('.gurukulgateway.com')
        ):
            return cand
    except Exception:
        pass
    return fallback


def active_gateways_public(request):
    """GET /api/payments/active-gateways — active gateway options & checkout mode for Owner / Super Admin billing."""
    if request.method != 'GET':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    _require_panel_billing_user(request)
    mode = str(get_plan_setting('checkout_mode', 'multi') or 'multi').lower()
    if mode not in ('single', 'multi'):
        mode = 'multi'
    tax_rate = float(get_plan_setting('tax_rate_percent', 18.0))
    qs = list(PaymentGatewayConfig.objects.filter(owner__isnull=True, is_active=True).order_by('-is_default', '-id'))
    if not qs:
        # Fallback if admin created gateway rows without platform_default=None before upgrade
        qs = list(PaymentGatewayConfig.objects.filter(is_active=True).order_by('-is_default', '-id'))
    if mode == 'single' and qs:
        qs = [qs[0]]
    return JsonResponse({
        'success': True,
        'data': {
            'checkout_mode': mode,
            'tax_rate_percent': tax_rate,
            'gateways': [_public_gw_info(g) for g in qs],
        },
    })


@csrf_exempt
def create_unified_checkout(request):
    """POST /api/payments/create-checkout — creates real payment order/session (Owner & Super Admin only)."""
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    u = _require_panel_billing_user(request)
    d = json_body(request)
    purpose = str(d.get('purpose') or 'subscription').strip().lower()
    if purpose not in ('subscription', 'custom_pay'):
        purpose = 'subscription' if u.role != 'admin' else 'custom_pay'
    if purpose != 'subscription' and u.role != 'admin':
        return JsonResponse({'error': 'School Owners may only initiate subscription billing transactions.'}, status=403)
    school = None
    plan = None
    term = 'monthly' if str(d.get('term') or '').lower() == 'monthly' else 'yearly'
    base_inr = 0.0
    purpose_label = 'GurukulGateway Payment'

    if purpose == 'subscription':
        if not u or u.role not in ('school_owner', 'admin'):
            return JsonResponse({'error': 'School owner sign-in required for subscriptions.'}, status=403)
        plan_code = str(d.get('planCode') or d.get('plan_code') or 'basic').strip().lower()
        plan = SchoolPlan.objects.filter(code__iexact=plan_code, active=True).first()
        if not plan:
            return JsonResponse({'error': 'Subscription plan unavailable.'}, status=400)
        school_id = d.get('schoolId') or d.get('school_id')
        school = (School.objects.filter(pk=school_id).first() if school_id else None) or School.objects.filter(owner=u).order_by('id').first()
        if not school:
            return JsonResponse({'error': 'Please link or create a school profile first.'}, status=400)
        if plan_code == 'free' or int(plan.price or 0) <= 0:
            SchoolSubscription.objects.filter(school=school, status__in=('active', 'trial', 'expiring_soon')).update(status='cancelled')
            SchoolSubscription.objects.create(school=school, plan=plan, status='active', start_date=timezone.now(), created_by=u, notes='Switched to Free tier via checkout')
            _sync_school_featured(school, False)
            return JsonResponse({'success': True, 'data': {'free_plan': True, 'planCode': plan.code}})
        monthly = max(0, int(round((plan.price or 0) / 10))) if int(plan.price or 0) >= 1000 else int(plan.price or 0)
        base_inr = float(plan.price if term == 'yearly' else monthly)
        coupon_code = str(d.get('coupon_code') or d.get('couponCode') or '').strip().upper()
        if coupon_code:
            from .views_billing import apply_coupon_discount
            base_inr, _ = apply_coupon_discount(base_inr, coupon_code)
        purpose_label = f'{plan.name} ({term})'
    else:
        try:
            base_inr = float(d.get('amount_inr') or d.get('amount') or 0)
        except (TypeError, ValueError):
            base_inr = 0.0
        if base_inr < 1 or base_inr > 5000000:
            return JsonResponse({'error': 'Enter a valid payment amount between ₹1 and ₹50,00,000.'}, status=400)
        purpose_label = str(d.get('description') or d.get('purposeTitle') or 'GurukulGateway Online Payment').strip()[:120]

    payer_name = str(d.get('payer_name') or (f'{u.first_name} {u.last_name}'.strip() if u else '') or '').strip()[:150]
    payer_email = str(d.get('payer_email') or (u.email if u else '') or '').strip()[:150]
    payer_phone = str(d.get('payer_phone') or '').strip()[:30]
    if purpose != 'subscription' and (not payer_name or not payer_email):
        return JsonResponse({'error': 'Payer name and email address are required.'}, status=400)

    include_gst = bool(d.get('include_gst', True))
    tax_rate = float(get_plan_setting('tax_rate_percent', 18.0)) if include_gst else 0.0
    final_amount = max(1, int(round(base_inr * (1.0 + tax_rate / 100.0))))

    req_provider = normalize_provider(d.get('gateway') or d.get('provider') or '')
    gw_id = d.get('gateway_id')
    gw_qs = PaymentGatewayConfig.objects.filter(is_active=True)
    gw = None
    if gw_id:
        gw = gw_qs.filter(id=gw_id).first()
    if not gw and req_provider:
        gw = gw_qs.filter(gateway=req_provider).order_by('-is_default', '-id').first()
    if not gw:
        gw = gw_qs.order_by('-is_default', '-id').first()
    if not gw:
        return JsonResponse({'error': 'No active payment gateway configured by Super Admin yet.'}, status=400)

    order_ref = f'GG{uuid.uuid4().hex[:12].upper()}'
    origin = request.build_absolute_uri('/').rstrip('/')
    frontend_origin = _safe_return_origin(request, d.get('return_origin') or '')
    return_path = str(d.get('return_path') or '/owner/billing').strip()
    if not return_path.startswith('/'):
        return_path = '/owner/billing'
    sep = '&' if '?' in return_path else '?'
    return_url = f'{frontend_origin}{return_path}{sep}gg_ref={order_ref}&provider={gw.gateway}'
    webhook_url = f'{origin}/api/payments/webhook/{gw.gateway}'

    checkout_data, err_msg = create_provider_checkout(
        gw,
        order_ref=order_ref,
        amount_inr=final_amount,
        payer_name=payer_name,
        payer_email=payer_email,
        payer_phone=payer_phone,
        purpose=purpose_label,
        return_url=return_url,
        webhook_url=webhook_url,
        brand_name='GurukulGateway',
    )
    if not checkout_data:
        return JsonResponse({'error': err_msg or 'Could not initialize gateway checkout.'}, status=502)

    pay = SchoolPaymentRecord.objects.create(
        school=school,
        plan=plan,
        amount=final_amount,
        currency='INR',
        method=gw.gateway,
        gateway_provider=gw.gateway,
        gateway_order_id=str(checkout_data.get('gateway_order_id') or order_ref),
        reference=order_ref,
        purpose=purpose,
        payer_name=payer_name,
        payer_email=payer_email,
        payer_phone=payer_phone,
        is_sandbox=bool(gw.is_sandbox),
        metadata={'gateway_id': gw.id, 'term': term, 'tax_rate': tax_rate, 'description': purpose_label},
        status='pending',
        recorded_by=u,
        notes=f'Initialized {gw.gateway} checkout ({purpose})',
    )
    return JsonResponse({
        'success': True,
        'data': {
            **checkout_data,
            'payment_id': pay.id,
            'order_ref': order_ref,
            'amount_inr': final_amount,
            'is_sandbox': bool(gw.is_sandbox),
            'gateway_display_name': gw.display_name,
        },
    }, status=201)


@csrf_exempt
def verify_unified_payment(request):
    """POST /api/payments/verify — cryptographic & server-side verification (Owner / Super Admin only)."""
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    u_actor = _require_panel_billing_user(request)
    d = json_body(request)
    ref = str(d.get('order_ref') or d.get('gg_ref') or d.get('txnid') or '').strip()
    gw_order = str(d.get('gateway_order_id') or d.get('razorpay_order_id') or d.get('payment_request_id') or d.get('cf_order_id') or d.get('stripe_session_id') or '').strip()

    pay = SchoolPaymentRecord.objects.select_related('school', 'plan', 'subscription').filter(reference=ref).first() if ref else None
    if not pay and gw_order:
        pay = SchoolPaymentRecord.objects.select_related('school', 'plan', 'subscription').filter(gateway_order_id=gw_order).order_by('-id').first()
    if not pay:
        return JsonResponse({'error': 'Payment record not found.'}, status=404)
    if u_actor.role != 'admin' and (not pay.school or pay.school.owner_id != u_actor.id) and pay.recorded_by_id != u_actor.id:
        return JsonResponse({'error': 'Permission denied for this payment record.'}, status=403)

    if pay.status == 'success':
        inv = SchoolInvoiceRecord.objects.filter(payment=pay).first()
        return JsonResponse({
            'success': True,
            'data': {
                'verified': True,
                'status': 'paid',
                'transaction_id': pay.reference,
                'invoice_number': inv.invoice_number if inv else '',
                'amount_inr': pay.amount,
            },
        })

    gw_id = (pay.metadata or {}).get('gateway_id')
    gw = PaymentGatewayConfig.objects.filter(id=gw_id).first() if gw_id else None
    if not gw:
        gw = PaymentGatewayConfig.objects.filter(gateway=pay.gateway_provider or pay.method, is_active=True).order_by('-is_default', '-id').first()
    if not gw:
        return JsonResponse({'error': 'Gateway configuration not found.'}, status=400)

    verify_payload = {**dict(d), 'gateway_order_id': gw_order or pay.gateway_order_id}
    verified, st_label, ext_id, err_msg = verify_provider_payment(gw, verify_payload)

    if gw.gateway == 'upi' and st_label == 'pending':
        pay.utr_number = ext_id
        pay.status = 'pending'
        pay.save(update_fields=['utr_number', 'status'])
        for adm in User.objects.filter(role='admin')[:5]:
            Notification.objects.create(
                user=adm,
                type='payment.upi_pending',
                title='Pending UPI Payment Verification',
                body=f'{pay.payer_name or "Payer"} submitted UTR {ext_id} for ₹{pay.amount}.',
                link='/super-admin/payments',
            )
        return JsonResponse({
            'success': True,
            'data': {
                'verified': False,
                'status': 'pending',
                'utr_number': ext_id,
                'order_ref': pay.reference,
                'message': 'UPI UTR submitted. Payment will be activated after Super Admin verification.',
            },
        })

    if not verified:
        pay.status = 'failed'
        pay.save(update_fields=['status'])
        return JsonResponse({'error': err_msg or 'Payment verification failed.'}, status=400)

    u_actor = request.get_user() if callable(getattr(request, 'get_user', None)) else getattr(request, 'me', None)
    inv, sub = _finalize_paid_payment(pay, ext_id, actor=u_actor)
    return JsonResponse({
        'success': True,
        'data': {
            'verified': True,
            'status': 'paid',
            'transaction_id': pay.reference,
            'invoice_number': inv.invoice_number,
            'subscription_id': sub.id if sub else None,
            'amount_inr': pay.amount,
            'payer_name': pay.payer_name,
            'purpose': pay.purpose,
        },
    })


def payment_status_public(request):
    """GET /api/payments/status?ref=... — receipt status lookup (Owner / Super Admin only)."""
    u = _require_panel_billing_user(request)
    ref = str(request.GET.get('ref') or request.GET.get('order_ref') or '').strip()
    if not ref:
        return JsonResponse({'error': 'Reference is required.'}, status=400)
    pay = SchoolPaymentRecord.objects.select_related('school', 'plan').filter(reference=ref).first() or SchoolPaymentRecord.objects.select_related('school', 'plan').filter(gateway_order_id=ref).first()
    if not pay:
        return JsonResponse({'error': 'Payment record not found.'}, status=404)
    if u.role != 'admin' and (not pay.school or pay.school.owner_id != u.id) and pay.recorded_by_id != u.id:
        return JsonResponse({'error': 'Permission denied.'}, status=403)
    inv = SchoolInvoiceRecord.objects.filter(payment=pay).first()
    return JsonResponse({
        'success': True,
        'data': {
            'status': 'paid' if pay.status == 'success' else pay.status,
            'order_ref': pay.reference,
            'gateway': pay.gateway_provider or pay.method,
            'amount_inr': pay.amount,
            'purpose': pay.plan.name if pay.plan else ((pay.metadata or {}).get('description') or pay.purpose),
            'payer_name': pay.payer_name,
            'utr_number': pay.utr_number,
            'invoice_number': inv.invoice_number if inv else '',
            'is_sandbox': pay.is_sandbox,
        },
    })


@csrf_exempt
def gateway_webhook(request, provider: str):
    """POST /api/payments/webhook/<provider> — verified server-to-server callback."""
    prov = normalize_provider(provider)
    d = json_body(request) if request.content_type and 'json' in request.content_type.lower() else request.POST.dict()
    gw_order = str(
        d.get('payment_request_id')
        or d.get('txnid')
        or (d.get('data', {}) or {}).get('order', {}).get('order_id')
        or (d.get('payload', {}) or {}).get('payment', {}).get('entity', {}).get('order_id')
        or ''
    ).strip()
    if not gw_order:
        return JsonResponse({'received': True})
    pay = SchoolPaymentRecord.objects.select_related('school', 'plan', 'subscription').filter(gateway_order_id=gw_order).order_by('-id').first()
    if not pay:
        pay = SchoolPaymentRecord.objects.select_related('school', 'plan', 'subscription').filter(reference=gw_order).order_by('-id').first()
    if not pay:
        return JsonResponse({'received': True})

    gw_id = (pay.metadata or {}).get('gateway_id')
    gw = PaymentGatewayConfig.objects.filter(id=gw_id).first() or PaymentGatewayConfig.objects.filter(gateway=prov, is_active=True).order_by('-is_default', '-id').first()
    if not gw:
        return JsonResponse({'error': 'Gateway missing'}, status=400)

    if prov == 'instamojo':
        from .gateway_adapters import verify_instamojo_mac
        if not verify_instamojo_mac(d, gw.salt or ''):
            return JsonResponse({'error': 'Invalid MAC'}, status=400)
        if str(d.get('status') or '').lower() in ('credit', 'completed', 'paid'):
            _finalize_paid_payment(pay, str(d.get('payment_id') or gw_order))
    elif prov == 'payu':
        verified, _, ext_id, _ = verify_provider_payment(gw, d)
        if not verified:
            return JsonResponse({'error': 'Invalid PayU hash'}, status=400)
        _finalize_paid_payment(pay, ext_id)
    elif prov == 'razorpay':
        import hashlib, hmac
        sig = request.META.get('HTTP_X_RAZORPAY_SIGNATURE', '')
        sec = gw.webhook_secret or gw.key_secret
        if not sig or not sec:
            return JsonResponse({'error': 'Missing Razorpay signature or webhook secret'}, status=400)
        exp = hmac.new(sec.encode(), request.body, hashlib.sha256).hexdigest()
        if not hmac.compare_digest(exp, sig):
            return JsonResponse({'error': 'Invalid Razorpay signature'}, status=400)
        if d.get('event') == 'payment.captured':
            pid = ((d.get('payload') or {}).get('payment') or {}).get('entity', {}).get('id', gw_order)
            _finalize_paid_payment(pay, str(pid))
    else:
        verified, _, ext_id, _ = verify_provider_payment(gw, {'gateway_order_id': gw_order, 'cf_order_id': gw_order, 'stripe_session_id': gw_order})
        if verified:
            _finalize_paid_payment(pay, ext_id)
    return JsonResponse({'received': True})


def sa_approve_manual_upi(request, id: str):
    """POST /api/super-admin/payments/<id>/approve-upi — SA verifies pending UPI UTR."""
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    u = require_admin(request)
    pay = SchoolPaymentRecord.objects.select_related('school', 'plan', 'subscription').filter(id=id).first()
    if not pay:
        return JsonResponse({'error': 'Payment not found.'}, status=404)
    d = json_body(request)
    decision = str(d.get('decision') or 'approve').strip().lower()
    if decision == 'reject':
        pay.status = 'failed'
        pay.save(update_fields=['status'])
        return JsonResponse({'success': True, 'data': {'status': 'failed'}})
    inv, sub = _finalize_paid_payment(pay, pay.utr_number or pay.reference, actor=u)
    return JsonResponse({
        'success': True,
        'data': {
            'status': 'success',
            'invoice_number': inv.invoice_number,
            'subscription_id': sub.id if sub else None,
        },
    })
