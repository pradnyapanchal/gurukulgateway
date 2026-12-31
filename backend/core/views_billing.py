"""
API views for Plans, Subscriptions, Payments, Invoices, Refunds, and Billing.
Supports Super Admin panel and School Owner panel.
"""

import json
from datetime import datetime, timedelta
from django.http import JsonResponse, HttpResponse
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt
from core.models import (
    School,
    User,
    AuditLog,
    Lead,
    SchoolPlan,
    SchoolSubscription,
    SchoolSubscriptionHistory,
    SchoolPaymentRecord,
    SchoolInvoiceRecord,
    SchoolRefundRecord,
    SchoolPlanSetting,
)
from core.billing_service import (
    init_default_plans_and_settings,
    get_school_plan,
    get_plan_setting,
    set_plan_setting,
    generate_next_invoice_number,
)


def _require_admin(request):
    u = getattr(request, 'me', None)
    if not u or u.role != 'admin':
        return JsonResponse({'error': 'Super admin access required'}, status=403)
    return None


def _require_owner(request):
    u = getattr(request, 'me', None)
    if not u or u.role not in ('school_owner', 'admin'):
        return JsonResponse({'error': 'School owner access required'}, status=403)
    return None


def _json_body(request):
    try:
        return json.loads(request.body.decode('utf-8'))
    except Exception:
        return {}


# =============================================================================
# 1. Super Admin: Plans CRUD
# =============================================================================

@csrf_exempt
def sa_plans(request):
    err = _require_admin(request)
    if err:
        return err

    init_default_plans_and_settings()

    if request.method == 'GET':
        plans = list(SchoolPlan.objects.all().order_by('sort_order', 'price'))
        data = []
        for p in plans:
            # Count schools currently using this plan
            schools_count = SchoolSubscription.objects.filter(
                plan=p, status__in=['active', 'trial', 'expiring_soon']
            ).count()
            data.append({
                'id': p.id,
                'code': p.code,
                'name': p.name,
                'price': p.price,
                'currency': p.currency,
                'durationDays': p.duration_days,
                'description': p.description,
                'features': p.features,
                'limits': p.limits,
                'visibleFields': p.visible_fields,
                'active': p.active,
                'sortOrder': p.sort_order,
                'schoolsCount': schools_count,
            })
        return JsonResponse({'success': True, 'data': data})

    elif request.method == 'POST':
        body = _json_body(request)
        code = str(body.get('code') or body.get('key') or '').strip().lower()
        name = str(body.get('name', '')).strip()

        if not code or not name:
            return JsonResponse({'error': 'Plan code and name are required'}, status=400)

        existing = SchoolPlan.objects.filter(code=code).first()
        if existing:
            existing.name = name
            existing.price = int(body.get('price', existing.price))
            existing.duration_days = int(body.get('durationDays', existing.duration_days))
            existing.description = str(body.get('description') or body.get('tagline') or existing.description)
            if 'features' in body and isinstance(body['features'], dict):
                existing.features = body['features']
            if 'limits' in body and isinstance(body['limits'], dict):
                existing.limits = body['limits']
            existing.save()
            return JsonResponse({'success': True, 'data': {'id': existing.id, 'code': existing.code, 'name': existing.name}})

        plan = SchoolPlan.objects.create(
            code=code,
            name=name,
            price=int(body.get('price', 0)),
            currency=str(body.get('currency', 'INR')),
            duration_days=int(body.get('durationDays', 365)),
            description=str(body.get('description') or body.get('tagline') or ''),
            features=body.get('features', {}),
            limits=body.get('limits', {}),
            visible_fields=body.get('visibleFields', ['student_name', 'parent_name', 'country', 'city', 'boarding_type']),
            active=bool(body.get('active', True)),
            sort_order=int(body.get('sortOrder', 0)),
        )

        AuditLog.objects.create(
            actor=request.me,
            action='plan_created',
            target_type='school_plan',
            target_id=plan.id,
            meta={'code': plan.code, 'name': plan.name, 'price': plan.price},
        )

        return JsonResponse({'success': True, 'data': {'id': plan.id, 'code': plan.code, 'name': plan.name}})

    return JsonResponse({'error': 'Method not allowed'}, status=405)


@csrf_exempt
def public_plans(request):
    """Returns active customized plans for public and school owner portals."""
    init_default_plans_and_settings()
    plans = list(SchoolPlan.objects.filter(active=True).order_by('sort_order', 'price'))
    data = []
    for p in plans:
        yearly_price = int(p.price or 0)
        if p.duration_days and 0 < int(p.duration_days) <= 45:
            monthly_price = yearly_price
            yearly_price = yearly_price * 10
        else:
            monthly_price = max(0, int(round(yearly_price / 10))) if yearly_price >= 1000 else yearly_price
        data.append({
            'id': p.id,
            'key': p.code,
            'code': p.code,
            'name': p.name,
            'price': p.price,
            'priceMonthly': monthly_price,
            'priceYearly': yearly_price,
            'price_monthly': monthly_price,
            'price_yearly': yearly_price,
            'currency': p.currency,
            'durationDays': p.duration_days,
            'description': p.description,
            'features': p.features,
            'limits': p.limits,
            'active': p.active,
        })
    return JsonResponse({'success': True, 'data': data})


@csrf_exempt
def sa_plan_detail(request, id_or_code: str):
    err = _require_admin(request)
    if err:
        return err

    init_default_plans_and_settings()
    plan = SchoolPlan.objects.filter(id=id_or_code).first() or SchoolPlan.objects.filter(code=id_or_code).first()
    if not plan:
        return JsonResponse({'error': 'Plan not found'}, status=404)

    if request.method == 'GET':
        schools_count = SchoolSubscription.objects.filter(
            plan=plan, status__in=['active', 'trial', 'expiring_soon']
        ).count()
        return JsonResponse({
            'success': True,
            'data': {
                'id': plan.id,
                'code': plan.code,
                'name': plan.name,
                'price': plan.price,
                'currency': plan.currency,
                'durationDays': plan.duration_days,
                'description': plan.description,
                'features': plan.features,
                'limits': plan.limits,
                'visibleFields': plan.visible_fields,
                'active': plan.active,
                'sortOrder': plan.sort_order,
                'schoolsCount': schools_count,
            },
        })

    elif request.method in ('PUT', 'PATCH'):
        body = _json_body(request)
        if 'name' in body and body['name']:
            plan.name = str(body['name']).strip()
        if 'price' in body and plan.code != 'free':
            plan.price = int(body['price'])
        if 'durationDays' in body:
            plan.duration_days = int(body['durationDays'])
        if 'description' in body:
            plan.description = str(body['description'])
        if 'features' in body and isinstance(body['features'], dict):
            plan.features = body['features']
        if 'limits' in body and isinstance(body['limits'], dict):
            plan.limits = body['limits']
        if 'visibleFields' in body and isinstance(body['visibleFields'], list):
            plan.visible_fields = body['visibleFields']
        if 'active' in body and plan.code != 'free':
            plan.active = bool(body['active'])
        if 'sortOrder' in body:
            plan.sort_order = int(body['sortOrder'])

        plan.save()

        affected_schools = SchoolSubscription.objects.filter(
            plan=plan, status__in=['active', 'trial', 'expiring_soon']
        ).count()

        AuditLog.objects.create(
            actor=request.me,
            action='plan_updated',
            target_type='school_plan',
            target_id=plan.id,
            meta={'code': plan.code, 'name': plan.name, 'affected_schools': affected_schools},
        )

        return JsonResponse({
            'success': True,
            'message': f'Plan updated successfully. Affects {affected_schools} active schools.',
            'affectedSchools': affected_schools,
        })

    elif request.method == 'DELETE':
        if plan.code == 'free':
            return JsonResponse({'error': 'The Free plan cannot be deleted or disabled'}, status=400)

        in_use = SchoolSubscription.objects.filter(
            plan=plan, status__in=['active', 'trial', 'expiring_soon']
        ).count()
        if in_use > 0:
            # Cannot hard delete in-use plan; mark inactive
            plan.active = False
            plan.save(update_fields=['active'])
            return JsonResponse({
                'success': True,
                'message': f'Plan marked inactive (it is in use by {in_use} schools and cannot be deleted).',
            })

        plan.delete()
        AuditLog.objects.create(
            actor=request.me,
            action='plan_deleted',
            target_type='school_plan',
            target_id=id_or_code,
            meta={'code': plan.code},
        )
        return JsonResponse({'success': True, 'message': 'Plan deleted'})

    return JsonResponse({'error': 'Method not allowed'}, status=405)


# =============================================================================
# 2. Super Admin: Subscriptions Management & Detail
# =============================================================================

@csrf_exempt
def sa_subscriptions(request):
    err = _require_admin(request)
    if err:
        return err

    init_default_plans_and_settings()

    q = request.GET.get('q', '').strip()
    plan_filter = request.GET.get('plan', '').strip().lower()
    status_filter = request.GET.get('status', '').strip().lower()
    expiring_filter = request.GET.get('expiring', '').strip()  # '7' or '30'
    min_masked = int(request.GET.get('minMasked', 0) or 0)

    schools_qs = School.objects.all().order_by('name')
    if q:
        schools_qs = schools_qs.filter(name__icontains=q) | schools_qs.filter(city__icontains=q) | schools_qs.filter(email__icontains=q)

    now = timezone.now()
    all_schools = list(schools_qs[:300])

    items = []
    paid_count = 0
    free_count = 0
    expiring_30_count = 0
    total_rev_month = 0

    # Calculate month revenue
    month_ago = now - timedelta(days=30)
    month_payments = SchoolPaymentRecord.objects.filter(status='success', paid_at__gte=month_ago)
    for p in month_payments:
        total_rev_month += p.amount

    from core.billing_service import get_school_lead_entitlement
    over_limit_count = 0
    for s in all_schools:
        ent = get_school_lead_entitlement(s)
        is_paid = ent['is_paid']
        if is_paid:
            paid_count += 1
        else:
            free_count += 1

        days_left = ent.get('days_left')
        if days_left is not None and 0 <= days_left <= 30:
            expiring_30_count += 1

        total_leads = ent['leadsReceived']
        leads_unlocked = ent['leadsUnlocked']
        lead_limit = ent['leadLimit']
        leads_remaining = ent['leadsRemaining']
        over_limit = bool(ent['overLimit'])
        limit_reached = bool(ent['limitReached'])
        if over_limit:
            over_limit_count += 1
        masked_leads = max(0, total_leads - leads_unlocked) if not ent['isUnlimited'] else (0 if is_paid else total_leads)

        # Last payment
        last_pay = SchoolPaymentRecord.objects.filter(school=s, status='success').order_by('-paid_at').first()

        item = {
            'schoolId': s.id,
            'schoolName': s.name,
            'location': f"{s.city}, {s.state}",
            'ownerEmail': s.email or (s.owner.email if s.owner else 'Not registered'),
            'ownerPhone': s.phone or '',
            'plan': ent['name'],
            'planCode': ent['code'],
            'isPaid': is_paid,
            'status': ent['status'],
            'startedAt': ent.get('start_date'),
            'expiresAt': ent.get('end_date'),
            'daysLeft': days_left,
            'autoRenew': ent.get('auto_renew', False),
            'leadsReceived': total_leads,
            'leadsUsed': leads_unlocked,
            'leadsUnlocked': leads_unlocked,
            'leadLimit': lead_limit,
            'leadsRemaining': leads_remaining,
            'isUnlimited': bool(ent['isUnlimited']),
            'limitReached': limit_reached,
            'overLimit': over_limit,
            'maskedLeads': masked_leads,
            'lastPayment': {
                'amount': last_pay.amount,
                'date': last_pay.paid_at.isoformat(),
                'method': last_pay.method,
            } if last_pay else None,
        }

        # Apply in-memory filters
        if plan_filter and ent['code'] != plan_filter:
            continue
        if status_filter and ent['status'] != status_filter:
            continue
        if expiring_filter == '7' and (days_left is None or days_left > 7 or days_left < 0):
            continue
        if expiring_filter == '30' and (days_left is None or days_left > 30 or days_left < 0):
            continue
        if min_masked > 0 and masked_leads < min_masked:
            continue

        items.append(item)

    # Top sales list: free schools with highest masked leads
    free_items = [it for it in items if not it['isPaid']]
    sales_list = sorted(free_items, key=lambda x: x['maskedLeads'], reverse=True)[:5]

    failed_payments_count = SchoolPaymentRecord.objects.filter(status='failed').count()

    return JsonResponse({
        'success': True,
        'summary': {
            'paidSchoolsCount': paid_count,
            'freeSchoolsCount': free_count,
            'revenueThisMonth': total_rev_month,
            'expiringIn30Days': expiring_30_count,
            'failedPaymentsCount': failed_payments_count,
            'overLimitCount': over_limit_count,
            'salesList': sales_list,
        },
        'data': items,
    })


@csrf_exempt
def sa_subscription_detail(request, school_id: int):
    err = _require_admin(request)
    if err:
        return err

    school = School.objects.filter(id=school_id).first()
    if not school:
        return JsonResponse({'error': 'School not found'}, status=404)

    plan_info = get_school_plan(school)
    sub = SchoolSubscription.objects.filter(school=school).order_by('-created_at').first()

    # Timeline history
    history = list(SchoolSubscriptionHistory.objects.filter(school=school).order_by('-created_at'))
    history_data = [
        {
            'id': h.id,
            'action': h.action,
            'oldPlan': h.old_plan_name,
            'newPlan': h.new_plan_name,
            'oldEnd': h.old_end.isoformat() if h.old_end else None,
            'newEnd': h.new_end.isoformat() if h.new_end else None,
            'reason': h.reason,
            'changedBy': h.changed_by.email if h.changed_by else 'Super Admin',
            'createdAt': h.created_at.isoformat(),
        }
        for h in history
    ]

    # Payments
    payments = list(SchoolPaymentRecord.objects.filter(school=school).order_by('-paid_at'))
    payments_data = [
        {
            'id': p.id,
            'amount': p.amount,
            'currency': p.currency,
            'method': p.method,
            'reference': p.reference,
            'status': p.status,
            'paidAt': p.paid_at.isoformat(),
            'notes': p.notes,
        }
        for p in payments
    ]

    # Invoices
    invoices = list(SchoolInvoiceRecord.objects.filter(school=school).order_by('-issued_at'))
    invoices_data = [
        {
            'id': inv.id,
            'invoiceNumber': inv.invoice_number,
            'planName': inv.plan_name,
            'amount': inv.total_amount,
            'status': inv.status,
            'issuedAt': inv.issued_at.isoformat(),
        }
        for inv in invoices
    ]

    return JsonResponse({
        'success': True,
        'data': {
            'school': {
                'id': school.id,
                'name': school.name,
                'city': school.city,
                'state': school.state,
                'email': school.email or (school.owner.email if school.owner else ''),
                'phone': school.phone or '',
            },
            'plan': plan_info,
            'adminNotes': sub.notes if sub else '',
            'history': history_data,
            'payments': payments_data,
            'invoices': invoices_data,
        },
    })


@csrf_exempt
def sa_subscription_change_plan(request, school_id: int):
    err = _require_admin(request)
    if err:
        return err

    school = School.objects.filter(id=school_id).first()
    if not school:
        return JsonResponse({'error': 'School not found'}, status=404)

    body = _json_body(request)
    new_code = str(body.get('planCode', '')).strip().lower()
    reason = str(body.get('reason', '')).strip()

    if not reason:
        return JsonResponse({'error': 'A reason is required for plan changes'}, status=400)

    target_plan = SchoolPlan.objects.filter(code=new_code).first()
    if not target_plan:
        return JsonResponse({'error': f'Plan "{new_code}" does not exist'}, status=404)

    sub = SchoolSubscription.objects.filter(school=school).order_by('-created_at').first()
    old_plan_name = sub.plan.name if sub else 'Free'
    old_end = sub.end_date if sub else None

    now = timezone.now()
    duration_days = int(body.get('durationDays') or target_plan.duration_days or 365)
    new_end = now + timedelta(days=duration_days) if target_plan.code != 'free' else None

    custom_max_leads = body.get('customMaxLeads')
    if sub:
        sub.plan = target_plan
        sub.status = 'active'
        sub.start_date = now
        sub.end_date = new_end
        if custom_max_leads not in (None, ''):
            sub.custom_max_leads = int(custom_max_leads)
        sub.save()
    else:
        sub = SchoolSubscription.objects.create(
            school=school,
            plan=target_plan,
            status='active',
            start_date=now,
            end_date=new_end,
            custom_max_leads=int(custom_max_leads) if custom_max_leads not in (None, '') else None,
            created_by=request.me,
        )

    # Log history
    SchoolSubscriptionHistory.objects.create(
        school=school,
        subscription=sub,
        old_plan_name=old_plan_name,
        new_plan_name=target_plan.name,
        old_end=old_end,
        new_end=new_end,
        reason=reason,
        action='change_plan',
        changed_by=request.me,
    )

    AuditLog.objects.create(
        actor=request.me,
        action='subscription_changed',
        target_type='school_subscription',
        target_id=sub.id,
        meta={'school': school.name, 'oldPlan': old_plan_name, 'newPlan': target_plan.name, 'reason': reason},
    )

    return JsonResponse({
        'success': True,
        'message': f'Plan for {school.name} updated to {target_plan.name} immediately.',
        'plan': get_school_plan(school),
    })


@csrf_exempt
def sa_subscription_extend(request, school_id: int):
    err = _require_admin(request)
    if err:
        return err

    school = School.objects.filter(id=school_id).first()
    if not school:
        return JsonResponse({'error': 'School not found'}, status=404)

    body = _json_body(request)
    days = int(body.get('days', 30))
    reason = str(body.get('reason', '')).strip()

    if not reason:
        return JsonResponse({'error': 'A reason is required for extensions'}, status=400)

    sub = SchoolSubscription.objects.filter(school=school).order_by('-created_at').first()
    if not sub:
        return JsonResponse({'error': 'School has no active subscription to extend'}, status=400)

    old_end = sub.end_date or timezone.now()
    new_end = old_end + timedelta(days=days)
    sub.end_date = new_end
    if sub.status == 'expired' and new_end > timezone.now():
        sub.status = 'active'
    sub.save()

    SchoolSubscriptionHistory.objects.create(
        school=school,
        subscription=sub,
        old_plan_name=sub.plan.name,
        new_plan_name=sub.plan.name,
        old_end=old_end,
        new_end=new_end,
        reason=f"Extended by {days} days: {reason}",
        action='extend',
        changed_by=request.me,
    )

    AuditLog.objects.create(
        actor=request.me,
        action='subscription_extended',
        target_type='school_subscription',
        target_id=sub.id,
        meta={'school': school.name, 'days': days, 'reason': reason},
    )

    return JsonResponse({'success': True, 'message': f'Subscription extended by {days} days.'})


@csrf_exempt
def sa_subscription_trial(request, school_id: int):
    err = _require_admin(request)
    if err:
        return err

    school = School.objects.filter(id=school_id).first()
    if not school:
        return JsonResponse({'error': 'School not found'}, status=404)

    body = _json_body(request)
    days = int(body.get('days') or get_plan_setting('trial_length_days', 14))
    plan_code = str(body.get('planCode', 'paid')).strip().lower()

    target_plan = SchoolPlan.objects.filter(code=plan_code).first() or SchoolPlan.objects.filter(code='paid').first()
    if not target_plan:
        return JsonResponse({'error': 'Paid plan not found'}, status=404)

    sub = SchoolSubscription.objects.filter(school=school).order_by('-created_at').first()
    now = timezone.now()
    new_end = now + timedelta(days=days)

    if sub:
        old_plan_name = sub.plan.name
        old_end = sub.end_date
        sub.plan = target_plan
        sub.status = 'trial'
        sub.is_trial = True
        sub.start_date = now
        sub.end_date = new_end
        sub.save()
    else:
        old_plan_name = 'Free'
        old_end = None
        sub = SchoolSubscription.objects.create(
            school=school,
            plan=target_plan,
            status='trial',
            is_trial=True,
            start_date=now,
            end_date=new_end,
            created_by=request.me,
        )

    SchoolSubscriptionHistory.objects.create(
        school=school,
        subscription=sub,
        old_plan_name=old_plan_name,
        new_plan_name=f"{target_plan.name} (Trial)",
        old_end=old_end,
        new_end=new_end,
        reason=f"Granted {days} days free trial",
        action='trial',
        changed_by=request.me,
    )

    return JsonResponse({'success': True, 'message': f'{days}-day trial activated for {school.name}.'})


@csrf_exempt
def sa_subscription_cancel(request, school_id: int):
    err = _require_admin(request)
    if err:
        return err

    school = School.objects.filter(id=school_id).first()
    if not school:
        return JsonResponse({'error': 'School not found'}, status=404)

    body = _json_body(request)
    cancel_now = bool(body.get('cancelNow', True))
    reason = str(body.get('reason', 'Cancelled by super admin')).strip()

    sub = SchoolSubscription.objects.filter(school=school).order_by('-created_at').first()
    if not sub:
        return JsonResponse({'error': 'No subscription found'}, status=404)

    free_plan = SchoolPlan.objects.filter(code='free').first()
    old_plan_name = sub.plan.name
    old_end = sub.end_date

    if cancel_now:
        sub.plan = free_plan
        sub.status = 'active'
        sub.end_date = None
        sub.save()
        msg = f"Subscription cancelled immediately. Reverted {school.name} to Free Starter."
    else:
        sub.auto_renew = False
        sub.save()
        msg = f"Auto-renew cancelled for {school.name}. Will revert to Free at period end."

    SchoolSubscriptionHistory.objects.create(
        school=school,
        subscription=sub,
        old_plan_name=old_plan_name,
        new_plan_name=sub.plan.name,
        old_end=old_end,
        new_end=sub.end_date,
        reason=reason,
        action='cancel',
        changed_by=request.me,
    )

    return JsonResponse({'success': True, 'message': msg})


# =============================================================================
# 3. Super Admin: Payments, Manual Recording & Refunds
# =============================================================================

@csrf_exempt
def sa_payments(request):
    err = _require_admin(request)
    if err:
        return err

    init_default_plans_and_settings()

    if request.method == 'GET':
        qs = SchoolPaymentRecord.objects.all().order_by('-paid_at')
        q = request.GET.get('q', '').strip()
        status_filter = request.GET.get('status', '').strip().lower()
        method_filter = request.GET.get('method', '').strip().lower()

        if q:
            qs = qs.filter(school__name__icontains=q) | qs.filter(reference__icontains=q)
        if status_filter:
            qs = qs.filter(status=status_filter)
        if method_filter:
            qs = qs.filter(method=method_filter)

        # Export to CSV if format=csv
        if request.GET.get('format') == 'csv':
            response = HttpResponse(content_type='text/csv')
            response['Content-Disposition'] = 'attachment; filename="gurukul_payments.csv"'
            response.write('Date,School,Amount,Method,Reference,Status,RecordedBy,Notes\n')
            for p in qs[:500]:
                actor_email = p.recorded_by.email if p.recorded_by else 'Admin'
                sname = p.school.name if p.school else (p.payer_name or 'Direct Online Payer')
                response.write(f'"{p.paid_at.strftime("%Y-%m-%d %H:%M")}","{sname}",{p.amount},"{p.method}","{p.reference}","{p.status}","{actor_email}","{p.notes}"\n')
            return response

        payments = list(qs[:150])
        data = [
            {
                'id': p.id,
                'schoolId': p.school.id if p.school else 0,
                'schoolName': p.school.name if p.school else (p.payer_name or 'Direct Online Payer'),
                'payerName': p.payer_name or (p.school.name if p.school else ''),
                'payerEmail': p.payer_email or '',
                'amount': p.amount,
                'currency': p.currency,
                'method': p.gateway_provider or p.method,
                'utrNumber': p.utr_number or '',
                'isSandbox': bool(p.is_sandbox),
                'purpose': p.purpose or 'subscription',
                'reference': p.reference,
                'proofFile': p.proof_file,
                'status': p.status,
                'paidAt': p.paid_at.isoformat(),
                'recordedBy': p.recorded_by.email if p.recorded_by else 'Online',
                'notes': p.notes,
            }
            for p in payments
        ]
        return JsonResponse({'success': True, 'data': data})

    elif request.method == 'POST':
        body = _json_body(request)
        school_id = int(body.get('schoolId') or 0)
        amount = int(body.get('amount') or 0)
        plan_code = str(body.get('planCode', 'paid')).strip().lower()
        method = str(body.get('method', 'bank_transfer')).strip().lower()
        reference = str(body.get('reference', '')).strip()
        proof_file = str(body.get('proofFile', '')).strip()
        notes = str(body.get('notes', '')).strip()

        school = School.objects.filter(id=school_id).first()
        if not school:
            return JsonResponse({'error': 'School not found'}, status=404)

        if not reference:
            return JsonResponse({'error': 'Transaction / UTR reference number is required'}, status=400)

        # Idempotency guard: reference must be unique
        if SchoolPaymentRecord.objects.filter(reference=reference).exists():
            return JsonResponse({'error': f'Payment with reference "{reference}" has already been recorded!'}, status=400)

        plan = SchoolPlan.objects.filter(code=plan_code).first() or SchoolPlan.objects.filter(code='paid').first()

        now = timezone.now()
        sub = SchoolSubscription.objects.filter(school=school).order_by('-created_at').first()
        duration_days = plan.duration_days or 365
        new_end = now + timedelta(days=duration_days)

        if sub:
            old_plan_name = sub.plan.name
            old_end = sub.end_date
            sub.plan = plan
            sub.status = 'active'
            sub.is_trial = False
            sub.start_date = now
            sub.end_date = new_end
            sub.save()
        else:
            old_plan_name = 'Free'
            old_end = None
            sub = SchoolSubscription.objects.create(
                school=school,
                plan=plan,
                status='active',
                start_date=now,
                end_date=new_end,
                created_by=request.me,
            )

        # 1. Create Payment
        payment = SchoolPaymentRecord.objects.create(
            school=school,
            subscription=sub,
            plan=plan,
            amount=amount,
            currency='INR',
            method=method,
            reference=reference,
            proof_file=proof_file,
            status='success',
            paid_at=now,
            recorded_by=request.me,
            notes=notes,
        )

        # 2. Auto-generate Sequential Invoice
        tax_rate = float(get_plan_setting('tax_rate_percent', 18.0))
        # Treat amount as gross total or compute standard tax
        subtotal = int(round(amount / (1 + (tax_rate / 100.0))))
        tax_amount = amount - subtotal
        inv_no = generate_next_invoice_number()

        billing_name = school.name
        billing_address = school.address or f"{school.city}, {school.state}"
        billing_email = school.email or (school.owner.email if school.owner else '')

        SchoolInvoiceRecord.objects.create(
            invoice_number=inv_no,
            payment=payment,
            school=school,
            billing_name=billing_name,
            billing_address=billing_address,
            gstin='',
            billing_email=billing_email,
            contact_person=school.owner.first_name if school.owner else 'Admissions Desk',
            plan_name=plan.name,
            period=f"{now.strftime('%d %b %Y')} to {new_end.strftime('%d %b %Y')}",
            subtotal=subtotal,
            tax_rate=tax_rate,
            tax_amount=tax_amount,
            total_amount=amount,
            tax_split={
                'cgst': round(tax_rate / 2.0, 1),
                'sgst': round(tax_rate / 2.0, 1),
                'cgst_amount': tax_amount // 2,
                'sgst_amount': tax_amount // 2,
            },
            status='paid',
            issued_at=now,
        )

        # 3. Log History & Audit
        SchoolSubscriptionHistory.objects.create(
            school=school,
            subscription=sub,
            old_plan_name=old_plan_name,
            new_plan_name=plan.name,
            old_end=old_end,
            new_end=new_end,
            reason=f"Manual payment recorded: Ref #{reference}, ₹{amount} ({method})",
            action='manual_payment',
            changed_by=request.me,
        )

        AuditLog.objects.create(
            actor=request.me,
            action='payment_recorded',
            target_type='school_payment',
            target_id=payment.id,
            meta={'school': school.name, 'amount': amount, 'reference': reference, 'invoice': inv_no},
        )

        return JsonResponse({
            'success': True,
            'message': f'Payment recorded successfully! Subscription activated and Invoice #{inv_no} issued.',
            'data': {'paymentId': payment.id, 'invoiceNumber': inv_no},
        })

    return JsonResponse({'error': 'Method not allowed'}, status=405)


@csrf_exempt
def sa_payment_refund(request, id: str):
    err = _require_admin(request)
    if err:
        return err

    payment = SchoolPaymentRecord.objects.filter(id=id).first()
    if not payment:
        return JsonResponse({'error': 'Payment not found'}, status=404)

    body = _json_body(request)
    amount = int(body.get('amount') or payment.amount)
    reason = str(body.get('reason', '')).strip()

    if not reason:
        return JsonResponse({'error': 'Reason is required for processing a refund'}, status=400)

    payment.status = 'refunded'
    payment.save(update_fields=['status'])

    # Create refund record
    ref = SchoolRefundRecord.objects.create(
        payment=payment,
        amount=amount,
        reason=reason,
        status='processed',
        processed_by=request.me,
    )

    # Mark corresponding invoice credited if exists
    inv = SchoolInvoiceRecord.objects.filter(payment=payment).first()
    if inv:
        inv.status = 'credited'
        inv.save(update_fields=['status'])

    AuditLog.objects.create(
        actor=request.me,
        action='payment_refunded',
        target_type='school_payment',
        target_id=payment.id,
        meta={'amount': amount, 'reason': reason, 'school': payment.school.name},
    )

    return JsonResponse({'success': True, 'message': f'Refund of ₹{amount} processed for {payment.school.name}.'})


# =============================================================================
# 4. Super Admin: Invoices Management & Printable View
# =============================================================================

@csrf_exempt
def sa_invoices(request):
    err = _require_admin(request)
    if err:
        return err

    init_default_plans_and_settings()
    qs = SchoolInvoiceRecord.objects.all().order_by('-issued_at')
    q = request.GET.get('q', '').strip()
    if q:
        qs = qs.filter(invoice_number__icontains=q) | qs.filter(billing_name__icontains=q) | qs.filter(school__name__icontains=q)

    invoices = list(qs[:150])
    data = [
        {
            'id': inv.id,
            'invoiceNumber': inv.invoice_number,
            'schoolId': inv.school.id,
            'schoolName': inv.school.name,
            'billingName': inv.billing_name,
            'billingAddress': inv.billing_address,
            'gstin': inv.gstin,
            'billingEmail': inv.billing_email,
            'planName': inv.plan_name,
            'period': inv.period,
            'subtotal': inv.subtotal,
            'taxRate': inv.tax_rate,
            'taxAmount': inv.tax_amount,
            'totalAmount': inv.total_amount,
            'taxSplit': inv.tax_split,
            'status': inv.status,
            'issuedAt': inv.issued_at.isoformat(),
            'paymentReference': inv.payment.reference if inv.payment else 'MANUAL',
        }
        for inv in invoices
    ]
    return JsonResponse({'success': True, 'data': data})


@csrf_exempt
def sa_invoice_detail(request, id: str):
    err = _require_admin(request)
    if err:
        return err

    inv = SchoolInvoiceRecord.objects.filter(id=id).first() or SchoolInvoiceRecord.objects.filter(invoice_number=id).first()
    if not inv:
        return JsonResponse({'error': 'Invoice not found'}, status=404)

    company_name = get_plan_setting('company_legal_name', 'Gurukul Gateway Edutech Private Limited')
    company_gstin = get_plan_setting('company_gstin', '27AABCG1234F1Z5')
    company_address = get_plan_setting('company_address', 'Level 4, Gateway Towers, Shivaji Nagar, Pune, Maharashtra 411005')

    return JsonResponse({
        'success': True,
        'data': {
            'id': inv.id,
            'invoiceNumber': inv.invoice_number,
            'company': {
                'name': company_name,
                'gstin': company_gstin,
                'address': company_address,
            },
            'customer': {
                'name': inv.billing_name,
                'schoolName': inv.school.name,
                'address': inv.billing_address,
                'gstin': inv.gstin,
                'email': inv.billing_email,
                'contactPerson': inv.contact_person,
            },
            'planName': inv.plan_name,
            'period': inv.period,
            'subtotal': inv.subtotal,
            'taxRate': inv.tax_rate,
            'taxAmount': inv.tax_amount,
            'totalAmount': inv.total_amount,
            'taxSplit': inv.tax_split,
            'status': inv.status,
            'issuedAt': inv.issued_at.isoformat(),
            'payment': {
                'reference': inv.payment.reference if inv.payment else 'MANUAL',
                'method': inv.payment.method if inv.payment else 'Bank Transfer',
                'date': inv.payment.paid_at.isoformat() if inv.payment else inv.issued_at.isoformat(),
            },
        },
    })


# =============================================================================
# 5. Super Admin: Plan Settings (Global Rules)
# =============================================================================

@csrf_exempt
def sa_plan_settings(request):
    err = _require_admin(request)
    if err:
        return err

    init_default_plans_and_settings()

    if request.method == 'GET':
        settings_dict = {
            'defaultPlan': get_plan_setting('default_plan', 'free'),
            'gracePeriodDays': int(get_plan_setting('grace_period_days', 7)),
            'expiryReminderDays': get_plan_setting('expiry_reminder_days', [7, 3, 1]),
            'trialLengthDays': int(get_plan_setting('trial_length_days', 14)),
            'taxRatePercent': float(get_plan_setting('tax_rate_percent', 18.0)),
            'companyLegalName': str(get_plan_setting('company_legal_name', 'Gurukul Gateway Edutech Private Limited')),
            'companyGstin': str(get_plan_setting('company_gstin', '27AABCG1234F1Z5')),
            'companyAddress': str(get_plan_setting('company_address', 'Level 4, Gateway Towers, Shivaji Nagar, Pune, Maharashtra 411005')),
            'invoicePrefix': str(get_plan_setting('invoice_prefix', 'GKG/2026/')),
            'nextInvoiceNumber': int(get_plan_setting('next_invoice_number', 1001)),
            'upgradeBannerText': str(get_plan_setting('upgrade_banner_text', '')),
        }
        return JsonResponse({'success': True, 'data': settings_dict})

    elif request.method in ('PUT', 'POST'):
        body = _json_body(request)
        if 'defaultPlan' in body:
            set_plan_setting('default_plan', body['defaultPlan'])
        if 'gracePeriodDays' in body:
            set_plan_setting('grace_period_days', int(body['gracePeriodDays']))
        if 'expiryReminderDays' in body:
            set_plan_setting('expiry_reminder_days', body['expiryReminderDays'])
        if 'trialLengthDays' in body:
            set_plan_setting('trial_length_days', int(body['trialLengthDays']))
        if 'taxRatePercent' in body:
            set_plan_setting('tax_rate_percent', float(body['taxRatePercent']))
        if 'companyLegalName' in body:
            set_plan_setting('company_legal_name', str(body['companyLegalName']))
        if 'companyGstin' in body:
            set_plan_setting('company_gstin', str(body['companyGstin']))
        if 'companyAddress' in body:
            set_plan_setting('company_address', str(body['companyAddress']))
        if 'invoicePrefix' in body:
            set_plan_setting('invoice_prefix', str(body['invoicePrefix']))
        if 'upgradeBannerText' in body:
            set_plan_setting('upgrade_banner_text', str(body['upgradeBannerText']))

        AuditLog.objects.create(
            actor=request.me,
            action='plan_settings_updated',
            target_type='school_plan_settings',
            target_id='global',
            meta={'updated': list(body.keys())},
        )
        return JsonResponse({'success': True, 'message': 'Plan and billing settings updated successfully.'})

    return JsonResponse({'error': 'Method not allowed'}, status=405)


# =============================================================================
# 6. School Owner Panel: Billing, Invoices & Payments
# =============================================================================

@csrf_exempt
def owner_billing(request):
    err = _require_owner(request)
    if err:
        return err

    init_default_plans_and_settings()
    u = request.me
    target_id = request.GET.get('schoolId')
    if target_id and str(target_id).isdigit():
        school = School.objects.filter(pk=int(target_id), owner=u).first()
        if not school and u.role == 'admin':
            school = School.objects.filter(pk=int(target_id)).first()
    else:
        school = School.objects.filter(owner=u).first()
    if not school and u.role == 'admin':
        school = School.objects.first()

    if not school:
        return JsonResponse({'error': 'No school found for owner'}, status=404)

    if request.method == 'GET':
        from core.billing_service import get_school_lead_entitlement
        ent = get_school_lead_entitlement(school)
        ent_public = {k: v for k, v in ent.items() if k != 'unlockedKeys'}
        leads_month = Lead.objects.filter(school=school, is_merged=False, created_at__gte=timezone.now() - timedelta(days=30)).count()

        limits = ent.get('limits', {})
        team_seats = limits.get('team_seats', 1)

        # Retrieve billing profile from school verification / mongo_extra or defaults
        b_info = (school.mongo_extra or {}).get('billing_profile', {})
        billing_profile = {
            'legalName': b_info.get('legalName') or school.name,
            'billingAddress': b_info.get('billingAddress') or school.address or f"{school.city}, {school.state}",
            'gstin': b_info.get('gstin') or '',
            'billingEmail': b_info.get('billingEmail') or school.email or u.email,
            'contactPerson': b_info.get('contactPerson') or f"{u.first_name} {u.last_name}".strip(),
        }

        resp = JsonResponse({
            'success': True,
            'data': {
                'school': {
                    'id': school.id,
                    'name': school.name,
                    'city': school.city,
                },
                'plan': ent_public,
                'entitlement': ent_public,
                'usage': {
                    'leadsThisMonth': leads_month,
                    'leadsTotal': ent['leadsReceived'],
                    'leadsReceived': ent['leadsReceived'],
                    'leadsUnlocked': ent['leadsUnlocked'],
                    'leadsUsed': ent['leadsUnlocked'],
                    'leadsRemaining': ent['leadsRemaining'],
                    'leadsMasked': max(0, ent['leadsReceived'] - ent['leadsUnlocked']) if not ent['isUnlimited'] else (0 if ent['isPaid'] else ent['leadsReceived']),
                    'leadLimit': ent['leadLimit'],
                    'isUnlimited': ent['isUnlimited'],
                    'limitReached': ent['limitReached'],
                    'overLimit': ent['overLimit'],
                    'teamSeatsUsed': 1,
                    'teamSeatsLimit': team_seats,
                },
                'billingProfile': billing_profile,
            },
        })
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp

    elif request.method in ('PUT', 'POST'):
        body = _json_body(request)
        if not school.mongo_extra:
            school.mongo_extra = {}
        school.mongo_extra['billing_profile'] = {
            'legalName': str(body.get('legalName', school.name)).strip(),
            'billingAddress': str(body.get('billingAddress', '')).strip(),
            'gstin': str(body.get('gstin', '')).strip().upper(),
            'billingEmail': str(body.get('billingEmail', u.email)).strip(),
            'contactPerson': str(body.get('contactPerson', '')).strip(),
        }
        school.save(update_fields=['mongo_extra'])
        return JsonResponse({'success': True, 'message': 'Billing profile updated successfully.'})

    return JsonResponse({'error': 'Method not allowed'}, status=405)


def _sync_school_featured(school, featured: bool):
    from .models import SiteSetting
    School.objects.filter(pk=school.pk).update(pin_recommended=featured, partner=featured)
    row = SiteSetting.objects.filter(key='featured_school_ids').first()
    try:
        cur = json.loads(row.value) if row and row.value else []
    except Exception:
        cur = []
    cur_set = {int(x) for x in cur if str(x).isdigit()}
    if featured:
        cur_set.add(school.id)
    else:
        cur_set.discard(school.id)
    SiteSetting.objects.update_or_create(
        key='featured_school_ids',
        defaults={'value': json.dumps(sorted(cur_set)), 'note': 'Featured school IDs'},
    )


@csrf_exempt
def owner_billing_activate(request):
    """POST /api/owner/billing/activate — activates a plan only after verified payment (or Super Admin override)."""
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    err = _require_owner(request)
    if err:
        return err
    init_default_plans_and_settings()
    body = _json_body(request)
    u = request.me
    target_id = body.get('schoolId') or request.GET.get('schoolId')
    if target_id and str(target_id).isdigit():
        school = School.objects.filter(pk=int(target_id), owner=u).first() or (School.objects.filter(pk=int(target_id)).first() if u.role == 'admin' else None)
    else:
        school = School.objects.filter(owner=u).first() or (School.objects.first() if u.role == 'admin' else None)
    if not school:
        return JsonResponse({'error': 'No school found for owner'}, status=404)

    plan_code = str(body.get('planCode') or 'paid').strip().lower()
    term = str(body.get('term') or 'yearly').strip().lower()
    code_aliases = {'pro': 'paid', 'growth': 'paid', 'starter': 'paid', 'premium': 'enterprise'}
    lookup_code = code_aliases.get(plan_code, plan_code)
    plan = (
        SchoolPlan.objects.filter(code__iexact=plan_code).first()
        or SchoolPlan.objects.filter(code__iexact=lookup_code).first()
    )
    if not plan:
        return JsonResponse({'error': 'Selected subscription plan was not found.'}, status=404)

    is_paid = (plan.code != 'free') and (int(plan.price or 0) > 0 or bool((plan.features or {}).get('see_contacts')))

    # Security fix: paid plans CANNOT be activated directly via unverified frontend POST.
    # Require a verified SchoolPaymentRecord (status='success') OR Super Admin privileges.
    payment_ref = str(body.get('paymentReference') or body.get('transactionId') or body.get('razorpay_payment_id') or '').strip()
    if is_paid and u.role != 'admin':
        if not payment_ref:
            return JsonResponse({
                'error': 'Payment verification is required before activating a paid subscription plan. Complete checkout or contact Super Admin to verify your payment.',
                'paymentRequired': True,
            }, status=402)
        verified_pay = SchoolPaymentRecord.objects.filter(
            school=school, reference=payment_ref, status='success'
        ).first()
        if not verified_pay:
            return JsonResponse({
                'error': 'No verified successful payment found for the provided payment reference.',
                'paymentRequired': True,
            }, status=402)

    now = timezone.now()
    days = 365 if term == 'yearly' else (int(plan.duration_days or 30) if term != 'monthly' else 30)
    end_dt = (now + timedelta(days=days)) if is_paid else None

    # Deactivate prior active subscriptions so the newly activated plan is the single active source of truth
    SchoolSubscription.objects.filter(school=school, status__in=('active', 'trial', 'expiring_soon')).update(status='cancelled')
    sub = SchoolSubscription.objects.create(
        school=school,
        plan=plan,
        status='active',
        start_date=now,
        end_date=end_dt,
        created_by=u,
        notes=f'Activated via {"admin" if u.role == "admin" else "verified payment " + payment_ref} ({term})',
    )
    SchoolSubscriptionHistory.objects.create(
        school=school,
        subscription=sub,
        new_plan_name=plan.name,
        new_end=end_dt,
        reason=f'Plan activation ({term})' + (f' ref:{payment_ref}' if payment_ref else ''),
        action='activate_plan',
        changed_by=u,
    )
    _sync_school_featured(school, is_paid)
    from core.billing_service import get_school_lead_entitlement
    ent = get_school_lead_entitlement(school)
    ent_public = {k: v for k, v in ent.items() if k != 'unlockedKeys'}
    resp = JsonResponse({
        'success': True,
        'planCode': plan.code,
        'planName': plan.name,
        'planTier': 'paid' if ent_public.get('is_paid') else 'free',
        'isPaid': bool(ent_public.get('is_paid')),
        'expiresAt': end_dt.isoformat() if end_dt else None,
        'isFeatured': is_paid,
        'entitlement': ent_public,
        'message': f'Plan activated! {school.name} is now on {plan.name}.' if is_paid else f'{school.name} is now on the Free tier.',
    })
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


@csrf_exempt
def owner_billing_deactivate(request):
    """POST /api/owner/billing/deactivate — deactivates owner's paid subscription back to Free and removes auto-featured."""
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    err = _require_owner(request)
    if err:
        return err
    init_default_plans_and_settings()
    body = _json_body(request)
    u = request.me
    target_id = body.get('schoolId') or request.GET.get('schoolId')
    if target_id and str(target_id).isdigit():
        school = School.objects.filter(pk=int(target_id), owner=u).first() or (School.objects.filter(pk=int(target_id)).first() if u.role == 'admin' else None)
    else:
        school = School.objects.filter(owner=u).first() or (School.objects.first() if u.role == 'admin' else None)
    if not school:
        return JsonResponse({'error': 'No school found for owner'}, status=404)

    SchoolSubscription.objects.filter(
        school=school,
        status__in=('active', 'trial', 'expiring_soon'),
    ).update(status='cancelled')
    _sync_school_featured(school, False)
    resp = JsonResponse({
        'success': True,
        'status': 'cancelled',
        'planTier': 'free',
        'isPaid': False,
        'isFeatured': False,
        'message': f'Subscription deactivated for {school.name}. Your account is now on the Free plan and student contacts are masked.',
    })
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


@csrf_exempt
def owner_invoices(request):
    err = _require_owner(request)
    if err:
        return err

    u = request.me
    target_id = request.GET.get('schoolId')
    if target_id and str(target_id).isdigit():
        school = School.objects.filter(pk=int(target_id), owner=u).first()
        if not school and u.role == 'admin':
            school = School.objects.filter(pk=int(target_id)).first()
    else:
        school = School.objects.filter(owner=u).first()
    if not school and u.role == 'admin':
        school = School.objects.first()
    if not school:
        return JsonResponse({'success': True, 'data': []})

    invoices = list(SchoolInvoiceRecord.objects.filter(school=school).order_by('-issued_at'))
    data = [
        {
            'id': inv.id,
            'invoiceNumber': inv.invoice_number,
            'plan': inv.plan_name,
            'period': inv.period,
            'amount': inv.total_amount,
            'status': inv.status,
            'date': inv.issued_at.strftime('%d %b %Y'),
            'reference': inv.payment.reference if inv.payment else 'PAID',
        }
        for inv in invoices
    ]
    return JsonResponse({'success': True, 'data': data})


@csrf_exempt
def owner_payments(request):
    err = _require_owner(request)
    if err:
        return err

    u = request.me
    target_id = request.GET.get('schoolId')
    if target_id and str(target_id).isdigit():
        school = School.objects.filter(pk=int(target_id), owner=u).first()
        if not school and u.role == 'admin':
            school = School.objects.filter(pk=int(target_id)).first()
    else:
        school = School.objects.filter(owner=u).first()
    if not school and u.role == 'admin':
        school = School.objects.first()
    if not school:
        return JsonResponse({'success': True, 'data': []})

    payments = list(SchoolPaymentRecord.objects.filter(school=school).order_by('-paid_at'))
    data = [
        {
            'id': p.id,
            'amount': p.amount,
            'plan': p.plan.name if p.plan else 'Paid Plan',
            'method': p.method,
            'reference': p.reference,
            'status': p.status,
            'reason': p.notes if p.status == 'rejected' else '',
            'notes': p.notes,
            'date': p.paid_at.strftime('%d %b %Y'),
        }
        for p in payments
    ]
    return JsonResponse({'success': True, 'data': data})


@csrf_exempt
def owner_razorpay_create_order(request):
    """POST /api/owner/razorpay/create-order — creates a real Razorpay order for the selected SchoolPlan."""
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    err = _require_owner(request)
    if err:
        return err
    init_default_plans_and_settings()
    body = _json_body(request)
    u = request.me
    target_id = body.get('schoolId') or request.GET.get('schoolId')
    if target_id and str(target_id).isdigit():
        school = School.objects.filter(pk=int(target_id), owner=u).first() or (School.objects.filter(pk=int(target_id)).first() if u.role == 'admin' else None)
    else:
        school = School.objects.filter(owner=u).first() or (School.objects.first() if u.role == 'admin' else None)
    if not school:
        return JsonResponse({'error': 'No school found for owner'}, status=404)

    plan_code = str(body.get('planCode') or 'paid').strip().lower()
    term = str(body.get('term') or 'yearly').strip().lower()
    code_aliases = {'pro': 'paid', 'growth': 'paid', 'starter': 'paid', 'premium': 'enterprise'}
    lookup_code = code_aliases.get(plan_code, plan_code)
    plan = (
        SchoolPlan.objects.filter(code__iexact=plan_code).first()
        or SchoolPlan.objects.filter(code__iexact=lookup_code).first()
    )
    if not plan:
        return JsonResponse({'error': 'Selected subscription plan was not found.'}, status=404)

    base_amount = int(plan.price or 0)
    if term == 'monthly' and base_amount > 0:
        base_amount = max(1, round(base_amount / 12))
    if base_amount <= 0:
        return JsonResponse({'freePlan': True, 'planCode': plan.code})

    from core.models import PaymentGatewayConfig
    import os, json, base64, urllib.request, urllib.error, time

    gw = (
        PaymentGatewayConfig.objects.filter(gateway='razorpay', is_active=True, owner=u).order_by('-is_default', '-id').first()
        or PaymentGatewayConfig.objects.filter(gateway='razorpay', is_active=True, owner__isnull=True).order_by('-is_default', '-id').first()
    )
    key_id = (gw.key_id if gw else '') or os.environ.get('RAZORPAY_KEY_ID', '').strip()
    key_secret = (gw.key_secret if gw else '') or os.environ.get('RAZORPAY_KEY_SECRET', '').strip()
    if not key_id or not key_secret:
        return JsonResponse({
            'error': 'Razorpay keys are not configured. Set RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET in .env or Super Admin Payment Gateways.',
        }, status=400)

    total_inr = int(round(base_amount * 1.18))
    amount_paise = total_inr * 100
    receipt = f'gg_sub_{school.id}_{plan.id}_{int(time.time())}'[:40]
    auth_b64 = base64.b64encode(f'{key_id}:{key_secret}'.encode()).decode()
    req_body = json.dumps({'amount': amount_paise, 'currency': 'INR', 'receipt': receipt}).encode()
    req = urllib.request.Request(
        'https://api.razorpay.com/v1/orders',
        data=req_body,
        headers={'Authorization': f'Basic {auth_b64}', 'Content-Type': 'application/json'},
        method='POST',
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            order_data = json.loads(resp.read().decode())
    except urllib.error.HTTPError as he:
        return JsonResponse({'error': f'Razorpay order creation failed: {he.read().decode(errors="ignore")}'}, status=502)
    except Exception as exc:
        return JsonResponse({'error': f'Razorpay connection error: {str(exc)}'}, status=502)

    order_id = order_data.get('id')
    SchoolPaymentRecord.objects.create(
        school=school,
        plan=plan,
        amount=total_inr,
        method='razorpay',
        reference=order_id,
        status='pending',
        notes=f'Razorpay order created ({term})',
    )
    return JsonResponse({
        'success': True,
        'order_id': order_id,
        'amount': amount_paise,
        'currency': 'INR',
        'key_id': key_id,
        'planCode': plan.code,
        'planName': plan.name,
        'prefill': {'name': u.name or school.name, 'email': u.email or '', 'contact': u.phone or ''},
    })


@csrf_exempt
def owner_razorpay_verify(request):
    """POST /api/owner/razorpay/verify — verifies HMAC-SHA256 Razorpay signature and activates subscription."""
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    err = _require_owner(request)
    if err:
        return err
    body = _json_body(request)
    u = request.me
    order_id = str(body.get('razorpay_order_id') or '').strip()
    payment_id = str(body.get('razorpay_payment_id') or '').strip()
    signature = str(body.get('razorpay_signature') or '').strip()
    plan_code = str(body.get('planCode') or 'paid').strip().lower()
    term = str(body.get('term') or 'yearly').strip().lower()
    if not order_id or not payment_id or not signature:
        return JsonResponse({'error': 'Missing Razorpay verification parameters.'}, status=400)

    target_id = body.get('schoolId') or request.GET.get('schoolId')
    if target_id and str(target_id).isdigit():
        school = School.objects.filter(pk=int(target_id), owner=u).first() or (School.objects.filter(pk=int(target_id)).first() if u.role == 'admin' else None)
    else:
        school = School.objects.filter(owner=u).first() or (School.objects.first() if u.role == 'admin' else None)
    if not school:
        return JsonResponse({'error': 'No school found for owner'}, status=404)

    from core.models import PaymentGatewayConfig
    import os, hmac, hashlib

    gw = (
        PaymentGatewayConfig.objects.filter(gateway='razorpay', is_active=True, owner=u).order_by('-is_default', '-id').first()
        or PaymentGatewayConfig.objects.filter(gateway='razorpay', is_active=True, owner__isnull=True).order_by('-is_default', '-id').first()
    )
    key_secret = (gw.key_secret if gw else '') or os.environ.get('RAZORPAY_KEY_SECRET', '').strip()
    if not key_secret:
        return JsonResponse({'error': 'Razorpay key secret is not configured.'}, status=400)

    expected = hmac.new(key_secret.encode(), f'{order_id}|{payment_id}'.encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, signature):
        SchoolPaymentRecord.objects.filter(school=school, reference=order_id).update(status='failed')
        try:
            from core.models import Notification
            owner_u = getattr(school, 'owner', None) or getattr(request, 'me', None)
            if owner_u:
                Notification.objects.create(
                    user=owner_u,
                    type='billing',
                    title='Payment Failed',
                    body=f'Razorpay payment verification failed for order {order_id}. Your plan was not modified.',
                    link='/owner/billing',
                )
                if owner_u.email:
                    from core.mail import send_mail
                    send_mail(
                        to=owner_u.email,
                        subject='Payment Failed — GurukulGateway',
                        text=f'Your payment verification for order {order_id} failed. No plan changes were made.',
                        html=f'<p>Hello,</p><p>Your payment verification for order <strong>{order_id}</strong> failed. No plan changes were made.</p>',
                    )
        except Exception:
            pass
        return JsonResponse({'error': 'Razorpay payment signature verification failed.'}, status=400)

    pay = SchoolPaymentRecord.objects.filter(school=school, reference=order_id).order_by('-id').first()
    plan = (pay.plan if pay else None) or SchoolPlan.objects.filter(code__iexact=plan_code).first()
    if not plan:
        return JsonResponse({'error': 'Subscription plan not found.'}, status=404)

    now = timezone.now()
    days = 365 if term == 'yearly' else 30
    end_dt = now + timedelta(days=days)
    SchoolSubscription.objects.filter(school=school, status__in=('active', 'trial', 'expiring_soon')).update(status='cancelled')
    sub = SchoolSubscription.objects.create(
        school=school,
        plan=plan,
        status='active',
        start_date=now,
        end_date=end_dt,
        created_by=u,
        notes=f'Razorpay verified payment {payment_id} ({term})',
    )
    if pay:
        pay.subscription = sub
        pay.reference = payment_id
        pay.status = 'success'
        pay.save(update_fields=['subscription', 'reference', 'status'])
    else:
        pay = SchoolPaymentRecord.objects.create(
            school=school,
            subscription=sub,
            plan=plan,
            amount=int(plan.price or 0),
            method='razorpay',
            reference=payment_id,
            status='success',
            notes=f'Razorpay verified ({term})',
        )
    inv_num = generate_next_invoice_number()
    tax_rate = float(get_plan_setting('tax_rate_percent', 18.0))
    total_amt = int(pay.amount or 0)
    subtotal_amt = int(round(total_amt / (1 + (tax_rate / 100.0)))) if total_amt > 0 else 0
    tax_amt = max(0, total_amt - subtotal_amt)
    SchoolInvoiceRecord.objects.create(
        school=school,
        payment=pay,
        invoice_number=inv_num,
        billing_name=school.name,
        billing_address=school.address or f'{school.city}, {school.state}',
        gstin='',
        billing_email=school.email or (school.owner.email if school.owner else ''),
        contact_person=school.owner.first_name if school.owner else 'Admissions Desk',
        plan_name=plan.name,
        period=f"{now.strftime('%d %b %Y')} to {end_dt.strftime('%d %b %Y')}",
        subtotal=subtotal_amt,
        tax_rate=tax_rate,
        tax_amount=tax_amt,
        total_amount=total_amt,
        tax_split={
            'cgst': round(tax_rate / 2.0, 1),
            'sgst': round(tax_rate / 2.0, 1),
            'cgst_amount': tax_amt // 2,
            'sgst_amount': tax_amt // 2,
        },
        status='paid',
        issued_at=now,
    )
    SchoolSubscriptionHistory.objects.create(
        school=school,
        subscription=sub,
        new_plan_name=plan.name,
        new_end=end_dt,
        reason=f'Razorpay payment {payment_id} ({term})',
        action='activate_plan',
        changed_by=u,
    )
    _sync_school_featured(school, True)
    from core.billing_service import get_school_lead_entitlement
    ent = get_school_lead_entitlement(school)
    ent_public = {k: v for k, v in ent.items() if k != 'unlockedKeys'}
    return JsonResponse({
        'success': True,
        'planCode': plan.code,
        'planName': plan.name,
        'invoiceNumber': inv_num,
        'paymentId': payment_id,
        'entitlement': ent_public,
        'message': f'Razorpay payment verified! {school.name} is now on {plan.name}.',
    })


def _load_coupons() -> list[dict]:
    from core.models import SiteSetting
    row = SiteSetting.objects.filter(key='billing_coupons').first()
    if not row or not row.value:
        return []
    try:
        data = json.loads(row.value)
        return data if isinstance(data, list) else []
    except Exception:
        return []


def _save_coupons(items: list[dict]) -> None:
    from core.models import SiteSetting
    SiteSetting.objects.update_or_create(
        key='billing_coupons',
        defaults={'value': json.dumps(items), 'note': 'Promo & discount coupons'},
    )


def apply_coupon_discount(base_amount: float, coupon_code: str) -> tuple[float, dict | None]:
    code = str(coupon_code or '').strip().upper()
    if not code or base_amount <= 0:
        return base_amount, None
    for cp in _load_coupons():
        if str(cp.get('code') or '').upper() == code and cp.get('active', True):
            max_u = int(cp.get('maxUses') or 0)
            used_u = int(cp.get('usedCount') or 0)
            if max_u > 0 and used_u >= max_u:
                return base_amount, None
            pct = float(cp.get('discountPercent') or 0)
            flat = float(cp.get('discountAmount') or 0)
            discount = (base_amount * pct / 100.0) if pct > 0 else flat
            return max(1.0, float(base_amount) - discount), cp
    return base_amount, None


@csrf_exempt
def sa_coupons(request):
    err = _require_admin(request)
    if err:
        return err
    if request.method == 'GET':
        return JsonResponse({'success': True, 'data': _load_coupons()})
    if request.method == 'POST':
        body = _json_body(request)
        code = str(body.get('code') or '').strip().upper()
        if not code:
            return JsonResponse({'error': 'Coupon code is required'}, status=400)
        items = [c for c in _load_coupons() if str(c.get('code') or '').upper() != code]
        entry = {
            'code': code,
            'discountPercent': int(body.get('discountPercent') or 0),
            'discountAmount': int(body.get('discountAmount') or 0),
            'maxUses': int(body.get('maxUses') or 100),
            'usedCount': int(body.get('usedCount') or 0),
            'active': bool(body.get('active', True)),
            'createdAt': timezone.now().isoformat(),
        }
        items.insert(0, entry)
        _save_coupons(items)
        return JsonResponse({'success': True, 'data': entry})
    if request.method == 'DELETE':
        code = str(request.GET.get('code') or _json_body(request).get('code') or '').strip().upper()
        items = [c for c in _load_coupons() if str(c.get('code') or '').upper() != code]
        _save_coupons(items)
        return JsonResponse({'success': True})
    return JsonResponse({'error': 'Method not allowed'}, status=405)


@csrf_exempt
def owner_validate_coupon(request):
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    err = _require_owner(request)
    if err:
        return err
    body = _json_body(request)
    code = str(body.get('code') or '').strip().upper()
    base_amt = float(body.get('amount') or body.get('amountInr') or 0)
    if not code:
        return JsonResponse({'valid': False, 'error': 'Coupon code is required.'}, status=400)
    new_amt, cp = apply_coupon_discount(max(1.0, base_amt), code)
    if not cp:
        return JsonResponse({'valid': False, 'error': 'Invalid, inactive, or exhausted coupon code.'}, status=404)
    return JsonResponse({
        'valid': True,
        'code': cp['code'],
        'discountPercent': cp.get('discountPercent', 0),
        'discountAmount': cp.get('discountAmount', 0),
        'finalAmount': int(round(new_amt)) if base_amt > 0 else 0,
    })
