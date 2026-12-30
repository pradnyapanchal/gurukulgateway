"""
Core billing, plans, subscriptions, payments and invoices service for Gurukul Gateway.
Provides single-source plan resolution, masking enforcement, manual payment recording,
and invoice generation.
"""

from datetime import datetime, timedelta, timezone as py_tz
from django.utils import timezone
from core.models import (
    School,
    User,
    AuditLog,
    SchoolPlan,
    SchoolSubscription,
    SchoolSubscriptionHistory,
    SchoolPaymentRecord,
    SchoolInvoiceRecord,
    SchoolRefundRecord,
    SchoolPlanSetting,
)

DEFAULT_PLANS = [
    {
        'code': 'free',
        'name': 'Free Starter',
        'price': 0,
        'currency': 'INR',
        'duration_days': 0,
        'description': 'Standard directory listing with essential student interest data.',
        'features': {
            'see_contacts': False,
            'reply_tools': False,
            'csv_export': False,
            'team_members': 1,
            'full_reports': False,
            'merge_duplicates': False,
        },
        'limits': {
            'team_seats': 1,
            'leads_per_month': 10,
            'export_row_cap': 0,
        },
        'visible_fields': ['student_name', 'parent_name', 'country', 'city', 'boarding_type'],
        'active': True,
        'sort_order': 0,
    },
    {
        'code': 'paid',
        'name': 'Paid Growth',
        'price': 4999,
        'currency': 'INR',
        'duration_days': 365,
        'description': 'Full contact unmasking, counselor calling tools, WhatsApp and email templates.',
        'features': {
            'see_contacts': True,
            'reply_tools': True,
            'csv_export': True,
            'team_members': 5,
            'full_reports': True,
            'merge_duplicates': True,
        },
        'limits': {
            'team_seats': 5,
            'leads_per_month': 50,
            'export_row_cap': 1000,
        },
        'visible_fields': ['all'],
        'active': True,
        'sort_order': 1,
    },
    {
        'code': 'enterprise',
        'name': 'Paid Enterprise',
        'price': 14999,
        'currency': 'INR',
        'duration_days': 365,
        'description': 'Unlimited lead unlocking, multi-staff routing, priority placements, and full analytics.',
        'features': {
            'see_contacts': True,
            'reply_tools': True,
            'csv_export': True,
            'team_members': 20,
            'full_reports': True,
            'merge_duplicates': True,
        },
        'limits': {
            'team_seats': 20,
            'leads_per_month': -1,  # unlimited
            'export_row_cap': 10000,
        },
        'visible_fields': ['all'],
        'active': True,
        'sort_order': 2,
    },
]

DEFAULT_SETTINGS = {
    'default_plan': 'free',
    'grace_period_days': 7,
    'expiry_reminder_days': [7, 3, 1],
    'trial_length_days': 14,
    'tax_rate_percent': 18.0,
    'company_legal_name': 'Gurukul Gateway Edutech Private Limited',
    'company_gstin': '27AABCG1234F1Z5',
    'company_address': 'Level 4, Gateway Towers, Shivaji Nagar, Pune, Maharashtra 411005',
    'invoice_prefix': 'GKG/2026/',
    'next_invoice_number': 1001,
    'upgrade_banner_text': 'You have new parent leads waiting. Upgrade to a Paid plan to instantly unmask phone numbers and email addresses.',
}


def init_default_plans_and_settings():
    """Ensure core plans and global settings exist in the database."""
    for p_def in DEFAULT_PLANS:
        plan, created = SchoolPlan.objects.get_or_create(
            code=p_def['code'],
            defaults=p_def,
        )
        if not created and not plan.name:
            plan.name = p_def['name']
            plan.save()

    for k, v in DEFAULT_SETTINGS.items():
        SchoolPlanSetting.objects.get_or_create(
            key=k,
            defaults={'value': {'val': v}},
        )


def get_plan_setting(key: str, default=None):
    init_default_plans_and_settings()
    cfg = SchoolPlanSetting.objects.filter(key=key).first()
    if cfg and isinstance(cfg.value, dict) and 'val' in cfg.value:
        return cfg.value['val']
    return DEFAULT_SETTINGS.get(key, default)


def set_plan_setting(key: str, value):
    init_default_plans_and_settings()
    cfg, _ = SchoolPlanSetting.objects.get_or_create(key=key)
    cfg.value = {'val': value}
    cfg.save()



import re as _re

_EMAIL_RE = _re.compile(r'[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}')
_PHONE_RE = _re.compile(r'(?<!\d)(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4,5}(?!\d)')


def mask_phone(phone: str | None) -> str:
    """Return masked placeholder like XXXXXX1234 without exposing full number."""
    raw = str(phone or '').strip()
    digits = _re.sub(r'\D', '', raw)
    if not digits:
        return 'XXXXXXXXXX'
    if len(digits) >= 6:
        return f'XXXXXX{digits[-4:]}'
    return 'XXXXXXXXXX'


def mask_email(email: str | None) -> str:
    """Return masked placeholder like p******@gmail.com without exposing full email."""
    raw = str(email or '').strip()
    if not raw or '@' not in raw:
        return 'u******@***.com'
    local, domain = raw.split('@', 1)
    first = local[0].lower() if local else 'u'
    domain = domain.strip().lower() or 'email.com'
    return f'{first}******@{domain}'


def scrub_pii_text(text: str | None) -> str:
    """Preserve counselling/form details while masking any embedded email or phone."""
    raw = str(text or '')
    if not raw:
        return ''
    cleaned = _EMAIL_RE.sub(lambda m: mask_email(m.group(0)), raw)
    def _mask_match(m):
        digits = _re.sub(r'\D', '', m.group(0))
        if len(digits) >= 7:
            return mask_phone(digits)
        return m.group(0)
    cleaned = _PHONE_RE.sub(_mask_match, cleaned)
    return cleaned


def school_has_full_lead_access(school) -> bool:
    """Strict dynamic DB check: True only when school has an active, unexpired paid plan."""
    if not school:
        return False
    info = get_school_plan(school)
    return bool(info.get('is_paid', False))


def is_school_owner_free(owner, school=None) -> bool:
    """Backward-compatible helper: True unless the target school (or any owned school) has an active paid plan."""
    if school is not None:
        return not school_has_full_lead_access(school)
    if not owner:
        return True
    owned = list(School.objects.filter(owner=owner)[:10])
    if not owned:
        return True
    return not any(school_has_full_lead_access(s) for s in owned)


def get_school_plan(school_or_id) -> dict:
    """
    Returns the single-source-of-truth plan state for a school.
    Automatically handles expiration and grace period checks.
    """
    init_default_plans_and_settings()
    school_id = school_or_id.id if isinstance(school_or_id, School) else school_or_id
    school = school_or_id if isinstance(school_or_id, School) else School.objects.filter(id=school_id).first()

    if not school:
        free_p = SchoolPlan.objects.filter(code='free').first()
        return {
            'code': 'free',
            'name': free_p.name if free_p else 'Free Starter',
            'is_paid': False,
            'features': free_p.features if free_p else {},
            'visible_fields': free_p.visible_fields if free_p else ['student_name', 'parent_name', 'country', 'city', 'boarding_type'],
            'limits': free_p.limits if free_p else {},
            'status': 'active',
            'days_left': None,
        }

    sub = SchoolSubscription.objects.filter(school=school).order_by('-created_at').first()
    now = timezone.now()
    grace_days = int(get_plan_setting('grace_period_days', 7))

    if not sub:
        # Auto-create initial Free subscription for schools without one
        free_p = SchoolPlan.objects.filter(code='free').first()
        if free_p:
            sub = SchoolSubscription.objects.create(
                school=school,
                plan=free_p,
                status='active',
                start_date=now,
                end_date=None,
            )

    if sub:
        # Strict real-time expiration enforcement: expired plans immediately lose paid contact access
        if sub.end_date and now >= sub.end_date and sub.status in ('active', 'trial', 'expiring_soon'):
            sub.status = 'expired'
            sub.save(update_fields=['status'])

        plan = sub.plan
        plan_is_paid_tier = (plan.code != 'free') and (
            int(getattr(plan, 'price', 0) or 0) > 0
            or bool((plan.features or {}).get('see_contacts', False))
        )
        not_expired = (sub.end_date is None) or (sub.end_date > now)
        is_paid = plan_is_paid_tier and (sub.status in ('active', 'trial')) and not_expired
        days_left = (sub.end_date - now).days if sub.end_date and sub.end_date > now else (0 if sub.end_date else None)

        return {
            'subscription_id': sub.id,
            'code': plan.code if is_paid else 'free',
            'plan_id': plan.id,
            'name': plan.name if is_paid else 'Free Starter',
            'is_paid': is_paid,
            'features': plan.features if is_paid else (SchoolPlan.objects.filter(code='free').first().features if SchoolPlan.objects.filter(code='free').exists() else {}),
            'visible_fields': plan.visible_fields if is_paid else ['student_name', 'parent_name', 'country', 'city', 'boarding_type'],
            'limits': plan.limits if is_paid else (SchoolPlan.objects.filter(code='free').first().limits if SchoolPlan.objects.filter(code='free').exists() else {}),
            'status': sub.status,
            'start_date': sub.start_date.isoformat() if sub.start_date else None,
            'end_date': sub.end_date.isoformat() if sub.end_date else None,
            'days_left': days_left,
            'is_trial': sub.is_trial,
            'auto_renew': sub.auto_renew,
        }

    free_p = SchoolPlan.objects.filter(code='free').first()
    return {
        'code': 'free',
        'name': free_p.name if free_p else 'Free Starter',
        'is_paid': False,
        'features': free_p.features if free_p else {},
        'visible_fields': free_p.visible_fields if free_p else ['student_name', 'parent_name', 'country', 'city', 'boarding_type'],
        'limits': free_p.limits if free_p else {},
        'status': 'active',
        'days_left': None,
    }


def normalize_lead_key(email: str | None = None, phone: str | None = None, lead_id: str | None = None) -> str:
    """Stable unique key so duplicate enquiries from the same student/parent never double-count."""
    em = str(email or '').strip().lower()
    if em and '@' in em:
        return f'email:{em}'
    digits = _re.sub(r'\D', '', str(phone or ''))
    if len(digits) >= 7:
        return f'phone:{digits[-10:]}'
    return f'lead:{lead_id or "unknown"}'


def send_dedup_school_alert(school, subscription, alert_key: str, title: str, body: str, email_subject: str, email_html: str):
    """Send a bell + email alert once per (school, subscription, alert_key)."""
    if not school:
        return False
    try:
        from core.models import Notification, PlanAlertLog
        _, created = PlanAlertLog.objects.get_or_create(
            school=school,
            subscription=subscription,
            alert_key=alert_key,
        )
        if not created:
            return False
        owner_u = getattr(school, 'owner', None)
        if owner_u:
            Notification.objects.create(
                user=owner_u,
                type='billing',
                title=title,
                body=body,
                link='/owner/billing',
            )
            if owner_u.email:
                from core.mail import send_mail
                send_mail(to=owner_u.email, subject=email_subject, text=body, html=email_html)
        return True
    except Exception:
        return False


def check_school_usage_alerts(school, subscription, used: int, limit: int):
    if not school or not limit or limit <= 0:
        return
    if used >= limit:
        send_dedup_school_alert(
            school, subscription, 'usage_100',
            'Lead Limit Reached (100%)',
            f'You have used {used} of {limit} leads on your plan. New leads will stay masked until you upgrade.',
            f'Action Required: Lead Limit Reached ({used}/{limit}) — GurukulGateway',
            f'<p>Hello,</p><p>Your school <strong>{school.name}</strong> has used <strong>{used} of {limit}</strong> leads. New leads are saved with masked contacts until you upgrade.</p>',
        )
    elif used * 100 >= limit * 80:
        send_dedup_school_alert(
            school, subscription, 'usage_80',
            '80% of Lead Allowance Used',
            f'You have used {used} of {limit} leads (80%). Upgrade soon to avoid masked leads.',
            f'Heads Up: 80% of Lead Allowance Used ({used}/{limit}) — GurukulGateway',
            f'<p>Hello,</p><p>Your school <strong>{school.name}</strong> has used <strong>{used} of {limit}</strong> leads (80% of quota).</p>',
        )


def check_school_expiry_alerts(school, subscription):
    if not school or not subscription or not subscription.end_date:
        return
    delta = subscription.end_date - timezone.now()
    days_left = delta.total_seconds() / 86400.0
    if 0 < days_left <= 1.0:
        send_dedup_school_alert(
            school, subscription, 'expiry_1d',
            'Plan Expires Tomorrow (1 Day Left)',
            f'Your {subscription.plan.name} plan expires within 24 hours. Renew now to keep leads unlocked.',
            f'Urgent: Your {subscription.plan.name} Plan Expires in 1 Day — GurukulGateway',
            f'<p>Hello,</p><p>Your <strong>{subscription.plan.name}</strong> plan for <strong>{school.name}</strong> expires in less than 1 day.</p>',
        )
    elif 1.0 < days_left <= 7.0:
        send_dedup_school_alert(
            school, subscription, 'expiry_7d',
            'Plan Expiring in 7 Days',
            f'Your {subscription.plan.name} plan expires on {subscription.end_date.strftime("%d %b %Y")}.',
            f'Reminder: Your {subscription.plan.name} Plan Expires in {int(days_left) + 1} Days — GurukulGateway',
            f'<p>Hello,</p><p>Your <strong>{subscription.plan.name}</strong> plan for <strong>{school.name}</strong> expires on {subscription.end_date.strftime("%d %b %Y")}.</p>',
        )


def get_school_lead_entitlement(school_or_id) -> dict:
    """
    Single-source lead entitlement calculation for a school's active subscription.
    - Respects exact configured `leads_per_month` / `lead_limit` on SchoolPlan.limits (-1 = unlimited) or SchoolSubscription.custom_max_leads.
    - Counts unique leads accessed in SchoolLeadAccess for the current subscription period.
    - Flags `limit_reached` and `over_limit`.
    """
    from core.models import Lead, SchoolLeadAccess

    plan_info = get_school_plan(school_or_id)
    school_id = school_or_id.id if isinstance(school_or_id, School) else school_or_id
    school = school_or_id if isinstance(school_or_id, School) else School.objects.filter(id=school_id).first()

    sub_id = plan_info.get('subscription_id')
    sub_obj = SchoolSubscription.objects.select_related('plan').filter(pk=sub_id).first() if sub_id else None
    if school and sub_obj:
        check_school_expiry_alerts(school, sub_obj)

    limits = plan_info.get('limits') or {}
    raw_limit = sub_obj.custom_max_leads if (sub_obj and sub_obj.custom_max_leads is not None) else limits.get('leads_per_month', limits.get('max_leads', 10))
    try:
        parsed_limit = int(raw_limit)
    except (TypeError, ValueError):
        parsed_limit = 10

    # -1 explicitly means Unlimited; 0 or positive means capped
    is_unlimited = parsed_limit < 0
    lead_limit = None if is_unlimited else max(0, parsed_limit)

    sub_id = plan_info.get('subscription_id')
    is_paid = bool(plan_info.get('is_paid', False))

    leads_received = 0
    leads_unlocked = 0
    unlocked_keys: set[str] = set()
    if school:
        lead_qs = Lead.objects.filter(school=school, is_merged=False, deleted_at__isnull=True)
        if plan_info.get('start_date'):
            leads_received = lead_qs.count()
        else:
            leads_received = lead_qs.count()
        if sub_id:
            unlocked_keys = set(
                SchoolLeadAccess.objects.filter(school=school, subscription_id=sub_id)
                .values_list('unique_lead_key', flat=True)
            )
            leads_unlocked = len(unlocked_keys)

    if is_unlimited:
        leads_remaining = None
        limit_reached = False
        over_limit = False
    else:
        leads_remaining = max(0, lead_limit - leads_unlocked)
        limit_reached = leads_unlocked >= lead_limit
        over_limit = leads_unlocked > lead_limit

    return {
        **plan_info,
        'planCode': plan_info.get('code', 'free'),
        'planName': plan_info.get('name', 'Free Starter'),
        'isPaid': is_paid,
        'isUnlimited': is_unlimited,
        'leadLimit': lead_limit,
        'leadsReceived': leads_received,
        'leadsUnlocked': leads_unlocked,
        'leadsUsed': leads_unlocked,
        'leadsRemaining': leads_remaining,
        'limitReached': limit_reached,
        'overLimit': over_limit,
        'startDate': plan_info.get('start_date'),
        'endDate': plan_info.get('end_date'),
        'unlockedKeys': unlocked_keys,
    }


def unlock_lead_for_school(school: School, lead, actor=None) -> tuple[bool, dict, str]:
    """
    Atomically unlocks a single student lead against the school's subscription lead allowance.
    Uses SELECT FOR UPDATE on the subscription row to prevent concurrent race conditions,
    and deduplicates by normalized email/phone so duplicate enquiries never consume extra credits.
    Returns (unlocked: bool, entitlement: dict, message: str).
    """
    from django.db import transaction as db_tx
    from core.models import SchoolLeadAccess

    if not school or not lead:
        return False, get_school_lead_entitlement(school), 'School or lead not found.'

    lead_key = normalize_lead_key(getattr(lead, 'email', None), getattr(lead, 'phone', None), getattr(lead, 'id', None))

    with db_tx.atomic():
        plan_info = get_school_plan(school)
        sub_id = plan_info.get('subscription_id')
        sub = SchoolSubscription.objects.select_for_update().filter(pk=sub_id).first() if sub_id else None
        if not sub:
            return False, get_school_lead_entitlement(school), 'No active subscription found for this school.'

        # Already unlocked in this subscription period -> idempotent, never double-count
        if SchoolLeadAccess.objects.filter(subscription=sub, unique_lead_key=lead_key).exists():
            ent = get_school_lead_entitlement(school)
            return True, ent, 'Lead contact details are already unlocked.'

        is_paid = bool(plan_info.get('is_paid', False))
        can_see = bool((plan_info.get('features') or {}).get('see_contacts', False)) or is_paid
        if not is_paid and not can_see:
            ent = get_school_lead_entitlement(school)
            return False, ent, 'Contact details are locked on the Free Plan. Upgrade your plan to unlock student leads.'

        limits = plan_info.get('limits') or {}
        raw_limit = sub.custom_max_leads if sub.custom_max_leads is not None else limits.get('leads_per_month', limits.get('max_leads', 10))
        try:
            parsed_limit = int(raw_limit)
        except (TypeError, ValueError):
            parsed_limit = 10

        current_used = SchoolLeadAccess.objects.filter(subscription=sub).count()
        if parsed_limit >= 0 and current_used >= parsed_limit:
            check_school_usage_alerts(school, sub, current_used, parsed_limit)
            ent = get_school_lead_entitlement(school)
            return False, ent, f'You have reached your plan limit of {parsed_limit} leads ({current_used}/{parsed_limit} used). Upgrade your plan to unlock more leads.'

        SchoolLeadAccess.objects.create(
            school=school,
            subscription=sub,
            lead=lead,
            unique_lead_key=lead_key,
            accessed_by=actor,
        )
        if parsed_limit >= 0:
            check_school_usage_alerts(school, sub, current_used + 1, parsed_limit)

    ent = get_school_lead_entitlement(school)
    return True, ent, 'Lead contact details unlocked successfully.'


def generate_next_invoice_number() -> str:
    """Generates sequential, gapless invoice number e.g. GKG/2026/0001"""
    prefix = str(get_plan_setting('invoice_prefix', 'GKG/2026/'))
    next_num = int(get_plan_setting('next_invoice_number', 1001))
    inv_str = f"{prefix}{next_num:04d}"
    set_plan_setting('next_invoice_number', next_num + 1)
    return inv_str
