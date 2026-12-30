import html as html_lib
import json
import re
from typing import Any, Dict, List, Optional

from .mail import get_mail_provider_status, send_mail_detailed
from .models import EmailSendLog, EmailTemplate

SAMPLE_VARIABLES: Dict[str, str] = {
    'student_name': 'Aarav Sharma',
    'owner_name': 'Dr. Meera Kulkarni',
    'college_name': 'Woodstock Boarding School, Mussoorie',
    'school_name': 'Woodstock Boarding School, Mussoorie',
    'counselor_name': 'Rohan Verma',
    'session_date': '15 Dec 2026',
    'session_time': '11:30 AM IST',
    'meeting_link': 'https://meet.gurukulgateway.com/counseling-demo',
    'profile_url': 'https://gurukulgateway.com/owner/dashboard',
    'dashboard_url': 'https://gurukulgateway.com/owner/dashboard',
    'verified_on': '08 Dec 2026',
    'otp': '482910',
    'reason': 'Please upload a valid CBSE affiliation certificate and updated annual fee chart.',
    'plan_name': 'Featured School Annual Plan',
    'amount': '₹9,999',
    'invoice_number': 'INV-GG-2026-0042',
}

BUILTIN_TEMPLATES = [
    {
        'key': 'college_verified',
        'name': 'School successfully verified',
        'category': 'Verification',
        'send_to': 'Owner',
        'status': 'active',
        'width': '600px',
        'locked': True,
        'subject': 'Congratulations! {{college_name}} is now verified on Gurukul Gateway',
        'body_html': (
            '<h2 style="margin:0 0 12px;color:#0f172a;">School Verified &amp; Live</h2>'
            '<p>Dear <strong>{{owner_name}}</strong>,</p>'
            '<p>Your school <strong>{{college_name}}</strong> has been verified on <strong>{{verified_on}}</strong> by the Gurukul Gateway verification team.</p>'
            '<p>You can now sign in to your Owner Portal to manage fees, campus photos, admissions dates, and parent enquiries.</p>'
            '<p style="margin:24px 0;"><a href="{{profile_url}}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:700;">Open Owner Portal</a></p>'
        ),
    },
    {
        'key': 'college_needs_changes',
        'name': 'School needs changes / Rejected',
        'category': 'Verification',
        'send_to': 'Owner',
        'status': 'active',
        'width': '600px',
        'locked': True,
        'subject': 'Action required: Updates needed for {{college_name}}',
        'body_html': (
            '<h2 style="margin:0 0 12px;color:#b91c1c;">Verification Update Required</h2>'
            '<p>Dear <strong>{{owner_name}}</strong>,</p>'
            '<p>Our review team checked your submission for <strong>{{college_name}}</strong> and requested the following updates:</p>'
            '<blockquote style="margin:14px 0;padding:12px 16px;background:#fef2f2;border-left:4px solid #dc2626;color:#7f1d1d;">{{reason}}</blockquote>'
            '<p style="margin:24px 0;"><a href="{{profile_url}}" style="display:inline-block;background:#dc2626;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:700;">Review &amp; Resubmit</a></p>'
        ),
    },
    {
        'key': 'counseling_booked',
        'name': 'Counseling session booked',
        'category': 'Booking',
        'send_to': 'Parent',
        'status': 'active',
        'width': '600px',
        'locked': True,
        'subject': 'Counseling confirmed for {{college_name}} on {{session_date}}',
        'body_html': (
            '<h2 style="margin:0 0 12px;color:#0f172a;">Your Counseling Session is Booked</h2>'
            '<p>Hi <strong>{{student_name}}</strong>,</p>'
            '<p>Thank you for requesting admission guidance for <strong>{{college_name}}</strong>. Our counselor <strong>{{counselor_name}}</strong> will connect with you.</p>'
            '<ul style="padding-left:18px;line-height:1.7;">'
            '<li><strong>Date:</strong> {{session_date}}</li>'
            '<li><strong>Time:</strong> {{session_time}}</li>'
            '<li><strong>Meeting Link:</strong> <a href="{{meeting_link}}">{{meeting_link}}</a></li>'
            '</ul>'
            '<p style="margin:24px 0;"><a href="{{profile_url}}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:700;">View School Profile</a></p>'
        ),
    },
    {
        'key': 'counseling_reminder',
        'name': 'Counseling reminder',
        'category': 'Booking',
        'send_to': 'Parent',
        'status': 'active',
        'width': '600px',
        'locked': True,
        'subject': 'Reminder: Counseling session for {{college_name}} at {{session_time}}',
        'body_html': (
            '<h2 style="margin:0 0 12px;color:#0f172a;">Upcoming Counseling Session Reminder</h2>'
            '<p>Hi <strong>{{student_name}}</strong>,</p>'
            '<p>Friendly reminder about your counseling session with <strong>{{counselor_name}}</strong> regarding <strong>{{college_name}}</strong>.</p>'
            '<p><strong>Schedule:</strong> {{session_date}} at {{session_time}}</p>'
            '<p style="margin:24px 0;"><a href="{{meeting_link}}" style="display:inline-block;background:#0f172a;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:700;">Join Session</a></p>'
        ),
    },
    {
        'key': 'homepage_counseling_success',
        'name': 'Homepage counselling request received',
        'category': 'Booking',
        'send_to': 'Parent',
        'status': 'active',
        'width': '600px',
        'locked': True,
        'subject': 'We received your free school counseling request — Gurukul Gateway',
        'body_html': (
            '<h2 style="margin:0 0 12px;color:#0f172a;">Thank You for Connecting with Gurukul Gateway</h2>'
            '<p>Hi <strong>{{student_name}}</strong>,</p>'
            '<p>Our admissions counselor <strong>{{counselor_name}}</strong> has received your request for <strong>{{college_name}}</strong> and will reach out shortly with verified fees and admission details.</p>'
            '<p style="margin:24px 0;"><a href="{{profile_url}}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:700;">Explore Verified Schools</a></p>'
        ),
    },
    {
        'key': 'otp',
        'name': 'One-Time Password (OTP) verification',
        'category': 'Verification',
        'send_to': 'Anyone',
        'status': 'active',
        'width': '480px',
        'locked': True,
        'subject': '{{otp}} is your Gurukul Gateway verification code',
        'body_html': (
            '<h2 style="margin:0 0 12px;color:#0f172a;">Verify Your Email Address</h2>'
            '<p>Use the one-time verification code below to verify your email on Gurukul Gateway:</p>'
            '<div style="margin:20px 0;padding:16px;text-align:center;background:#eef2ff;border:1px solid #c7d2fe;border-radius:10px;font-size:30px;font-weight:800;letter-spacing:8px;color:#4338ca;">{{otp}}</div>'
            '<p style="color:#64748b;font-size:13px;">This code expires in 10 minutes. If you did not request it, you can ignore this email.</p>'
        ),
    },
    {
        'key': 'owner_approved',
        'name': 'School Owner Account Approved',
        'category': 'Approval',
        'send_to': 'Owner',
        'status': 'active',
        'width': '600px',
        'locked': True,
        'subject': 'Your GurukulGateway School Owner Account is Approved!',
        'body_html': (
            '<h2 style="margin:0 0 12px;color:#15803d;">School Owner Account Approved</h2>'
            '<p>Hello <strong>{{owner_name}}</strong>,</p>'
            '<p>Great news! Your GurukulGateway School Owner account has been reviewed and approved by our team.</p>'
            '<p>You can now sign in to claim or add your schools, manage admissions, upload campus photos, and respond to parent enquiries.</p>'
            '<p style="margin:24px 0;"><a href="{{profile_url}}" style="display:inline-block;background:#16a34a;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:700;">Sign In to Owner Portal</a></p>'
        ),
    },
    {
        'key': 'owner_rejected',
        'name': 'School Owner Registration Rejected',
        'category': 'Rejection',
        'send_to': 'Owner',
        'status': 'active',
        'width': '600px',
        'locked': True,
        'subject': 'Update regarding your GurukulGateway Owner Registration',
        'body_html': (
            '<h2 style="margin:0 0 12px;color:#b91c1c;">Owner Registration Update</h2>'
            '<p>Hello <strong>{{owner_name}}</strong>,</p>'
            '<p>After reviewing your application, our administration team was unable to approve your owner registration at this time.</p>'
            '<blockquote style="margin:14px 0;padding:12px 16px;background:#fef2f2;border-left:4px solid #dc2626;color:#7f1d1d;">{{reason}}</blockquote>'
            '<p>If you believe this was an error or would like to provide updated credentials, please reply directly to this email.</p>'
        ),
    },
    {
        'key': 'owner_info_requested',
        'name': 'Owner Verification — More Info Needed',
        'category': 'Verification',
        'send_to': 'Owner',
        'status': 'active',
        'width': '600px',
        'locked': True,
        'subject': 'Action Required: Additional Information Needed for GurukulGateway Verification',
        'body_html': (
            '<h2 style="margin:0 0 12px;color:#b45309;">Additional Verification Information Required</h2>'
            '<p>Hello <strong>{{owner_name}}</strong>,</p>'
            '<p>Our verification team needs the following details before approving your account:</p>'
            '<blockquote style="margin:14px 0;padding:12px 16px;background:#fffbeb;border-left:4px solid #d97706;color:#78350f;">{{reason}}</blockquote>'
            '<p style="margin:24px 0;"><a href="{{profile_url}}" style="display:inline-block;background:#d97706;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:700;">Open Owner Dashboard</a></p>'
        ),
    },
    {
        'key': 'school_live',
        'name': 'School Approved & Live on GurukulGateway',
        'category': 'Approval',
        'send_to': 'Owner',
        'status': 'active',
        'width': '600px',
        'locked': True,
        'subject': 'Congratulations! {{school_name}} is now LIVE on GurukulGateway',
        'body_html': (
            '<h2 style="margin:0 0 12px;color:#15803d;">Your School is Now Publicly Live!</h2>'
            '<p>We are thrilled to let you know that <strong>{{school_name}}</strong> has been approved and is now live on GurukulGateway.</p>'
            '<p>Parents and students across India can now discover your school, explore facilities, and submit direct admission enquiries.</p>'
            '<p style="margin:24px 0;"><a href="{{profile_url}}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:700;">View Live Profile</a></p>'
        ),
    },
    {
        'key': 'photo_rejected',
        'name': 'Campus Photo Rejected in Moderation',
        'category': 'Rejection',
        'send_to': 'Owner',
        'status': 'active',
        'width': '600px',
        'locked': True,
        'subject': 'Campus Photo Review Update for {{school_name}}',
        'body_html': (
            '<h2 style="margin:0 0 12px;color:#b91c1c;">Campus Photo Review Update</h2>'
            '<p>A photo submitted for <strong>{{school_name}}</strong> could not be approved during moderation.</p>'
            '<blockquote style="margin:14px 0;padding:12px 16px;background:#fef2f2;border-left:4px solid #dc2626;color:#7f1d1d;">{{reason}}</blockquote>'
            '<p style="margin:24px 0;"><a href="{{profile_url}}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:700;">Re-upload Campus Photos</a></p>'
        ),
    },
    {
        'key': 'school_edits_approved',
        'name': 'School Profile Edits Approved',
        'category': 'Approval',
        'send_to': 'Owner',
        'status': 'active',
        'width': '600px',
        'locked': True,
        'subject': 'Your Updates for {{school_name}} Have Been Approved & Published',
        'body_html': (
            '<h2 style="margin:0 0 12px;color:#15803d;">Profile Updates Published</h2>'
            '<p>Great news! The profile updates you submitted for <strong>{{school_name}}</strong> have been reviewed and approved.</p>'
            '<p style="margin:24px 0;"><a href="{{profile_url}}" style="display:inline-block;background:#16a34a;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:700;">View Updated Profile</a></p>'
        ),
    },
    {
        'key': 'school_edits_rejected',
        'name': 'School Profile Edits Rejected',
        'category': 'Rejection',
        'send_to': 'Owner',
        'status': 'active',
        'width': '600px',
        'locked': True,
        'subject': 'Review Update on Proposed Changes for {{school_name}}',
        'body_html': (
            '<h2 style="margin:0 0 12px;color:#b91c1c;">Proposed Profile Edits Not Approved</h2>'
            '<p>Our administration team reviewed the recent profile edits submitted for <strong>{{school_name}}</strong> and was unable to approve them at this time.</p>'
            '<blockquote style="margin:14px 0;padding:12px 16px;background:#fef2f2;border-left:4px solid #dc2626;color:#7f1d1d;">{{reason}}</blockquote>'
            '<p style="margin:24px 0;"><a href="{{profile_url}}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:700;">Review in Owner Dashboard</a></p>'
        ),
    },
    {
        'key': 'enquiry_confirmation',
        'name': 'Parent / Student Enquiry Confirmation',
        'category': 'Booking',
        'send_to': 'Parent',
        'status': 'active',
        'width': '600px',
        'locked': True,
        'subject': 'Enquiry received for {{school_name}} — Gurukul Gateway',
        'body_html': (
            '<h2 style="margin:0 0 12px;color:#0f172a;">Your School Enquiry Is Submitted</h2>'
            '<p>Hi <strong>{{student_name}}</strong>,</p>'
            '<p>We received your admission enquiry for <strong>{{school_name}}</strong> ({{class_applying}}). The school admissions desk will reach out with verified fee &amp; seat availability details.</p>'
            '<p style="margin:24px 0;"><a href="{{profile_url}}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:700;">Track Enquiry in Parent Portal</a></p>'
        ),
    },
    {
        'key': 'owner_new_lead',
        'name': 'New Parent Enquiry Alert to School Owner',
        'category': 'Booking',
        'send_to': 'Owner',
        'status': 'active',
        'width': '600px',
        'locked': True,
        'subject': 'New Admission Enquiry for {{school_name}} — Gurukul Gateway',
        'body_html': (
            '<h2 style="margin:0 0 12px;color:#0f172a;">New Student Enquiry Received</h2>'
            '<p>Dear <strong>{{owner_name}}</strong>,</p>'
            '<p>A parent/student submitted an enquiry for <strong>{{school_name}}</strong>:</p>'
            '<ul style="padding-left:18px;line-height:1.7;">'
            '<li><strong>Student / Parent:</strong> {{student_name}}</li>'
            '<li><strong>Class Seeking:</strong> {{class_applying}}</li>'
            '<li><strong>Phone:</strong> {{student_phone}}</li>'
            '<li><strong>Email:</strong> {{student_email}}</li>'
            '</ul>'
            '<p style="margin:24px 0;"><a href="{{profile_url}}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:700;">Open Owner Leads Inbox</a></p>'
        ),
    },
    {
        'key': 'enquiry_status_update',
        'name': 'Enquiry Status Update to Parent',
        'category': 'Booking',
        'send_to': 'Parent',
        'status': 'active',
        'width': '600px',
        'locked': True,
        'subject': 'Update on your enquiry with {{school_name}}: {{status}}',
        'body_html': (
            '<h2 style="margin:0 0 12px;color:#0f172a;">Enquiry Status Updated</h2>'
            '<p>Hi <strong>{{student_name}}</strong>,</p>'
            '<p><strong>{{school_name}}</strong> updated your enquiry status to <strong>{{status}}</strong>.</p>'
            '<blockquote style="margin:14px 0;padding:12px 16px;background:#eef2ff;border-left:4px solid #4f46e5;color:#1e293b;">{{response_note}}</blockquote>'
            '<p style="margin:24px 0;"><a href="{{profile_url}}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:700;">View Update in Portal</a></p>'
        ),
    },
    {
        'key': 'welcome_registration',
        'name': 'Welcome Verified Account Registration',
        'category': 'Verification',
        'send_to': 'Parent',
        'status': 'active',
        'width': '600px',
        'locked': True,
        'subject': 'Welcome to Gurukul Gateway — Verified Account Ready',
        'body_html': (
            '<h2 style="margin:0 0 12px;color:#0f172a;">Welcome to Gurukul Gateway</h2>'
            '<p>Hello <strong>{{student_name}}</strong>,</p>'
            '<p>Your verified <strong>{{role}}</strong> account is now active. Compare verified boarding, day, and play schools across India and track every enquiry from your dashboard.</p>'
            '<p style="margin:24px 0;"><a href="{{profile_url}}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:700;">Open My Portal</a></p>'
        ),
    },
]


def get_email_controls() -> Dict[str, Any]:
    from .models import SiteSetting
    row = SiteSetting.objects.filter(key='email_controls_v1').first()
    try:
        raw = json.loads(row.value) if (row and row.value) else {}
        if not isinstance(raw, dict):
            raw = {}
    except Exception:
        raw = {}
    return {
        'global_enabled': bool(raw.get('global_enabled', True)),
        'super_admin_emails': [str(x).strip() for x in (raw.get('super_admin_emails') or []) if str(x).strip()],
        'templates': dict(raw.get('templates') or {}) if isinstance(raw.get('templates'), dict) else {},
    }


def save_email_controls(data: Dict[str, Any]) -> Dict[str, Any]:
    from .models import SiteSetting
    cur = get_email_controls()
    if 'global_enabled' in data:
        cur['global_enabled'] = bool(data['global_enabled'])
    if 'super_admin_emails' in data:
        val = data['super_admin_emails']
        if isinstance(val, str):
            val = [x.strip() for x in val.split(',') if x.strip()]
        if isinstance(val, list):
            cur['super_admin_emails'] = [str(x).strip() for x in val if '@' in str(x)]
    if isinstance(data.get('templates'), dict):
        next_t = dict(cur['templates'])
        for k, v in data['templates'].items():
            if not isinstance(v, dict):
                continue
            prev_t = dict(next_t.get(str(k)) or {})
            if 'enabled' in v:
                prev_t['enabled'] = bool(v['enabled'])
            if 'send_to' in v:
                prev_t['send_to'] = str(v['send_to']).strip()[:48]
            if 'cc_super_admin' in v:
                prev_t['cc_super_admin'] = bool(v['cc_super_admin'])
            next_t[str(k)] = prev_t
        cur['templates'] = next_t
    SiteSetting.objects.update_or_create(
        key='email_controls_v1',
        defaults={'value': json.dumps(cur), 'note': 'Email system master controls & recipient routing'},
    )
    return cur


def _resolve_super_admin_emails(controls: Dict[str, Any]) -> List[str]:
    configured = [e for e in (controls.get('super_admin_emails') or []) if '@' in e]
    if configured:
        return configured
    try:
        from .models import User
        return list(
            User.objects.filter(role='super_admin')
            .exclude(email='')
            .values_list('email', flat=True)[:5]
        )
    except Exception:
        return []


def html_to_plain_text(html_content: str) -> str:
    txt = re.sub(r'<(?:br|BR)\s*/?>', '\n', html_content or '')
    txt = re.sub(r'</(?:p|div|h[1-6]|li|tr)>', '\n\n', txt)
    txt = re.sub(r'<[^>]+>', '', txt)
    txt = html_lib.unescape(txt)
    txt = re.sub(r'\n{3,}', '\n\n', txt)
    return txt.strip()


def render_template_vars(raw: str, context: Optional[Dict[str, Any]] = None, is_test: bool = False) -> str:
    ctx: Dict[str, Any] = dict(SAMPLE_VARIABLES) if is_test else {}
    if context:
        ctx.update({k: ('' if v is None else str(v)) for k, v in context.items()})

    def _repl(match):
        raw_k = match.group(1).strip()
        norm_k = re.sub(r'\s+', '', raw_k)
        return str(ctx.get(raw_k, ctx.get(norm_k, '')))

    return re.sub(r'\{\{\s*([a-zA-Z0-9_ ]+?)\s*\}\}', _repl, raw or '')


def wrap_email_layout(inner_html: str, width: str = '600px') -> str:
    max_w = width if width in ('100%', '720px', '600px', '480px') else '600px'
    return (
        f'<div style="background:#f1f5f9;padding:24px 12px;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1e293b;">'
        f'<div style="max-width:{max_w};margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">'
        f'<div style="background:#4f46e5;padding:18px 24px;color:#ffffff;font-weight:800;font-size:18px;letter-spacing:-0.01em;">Gurukul Gateway</div>'
        f'<div style="padding:24px;line-height:1.65;font-size:14px;">{inner_html}</div>'
        f'<div style="background:#f8fafc;padding:14px 24px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;text-align:center;">'
        f'© Gurukul Gateway · Verified Boarding, Day &amp; Play Schools Directory</div>'
        f'</div></div>'
    )


def ensure_builtin_templates() -> None:
    for tpl in BUILTIN_TEMPLATES:
        EmailTemplate.objects.get_or_create(
            key=tpl['key'],
            defaults={
                'name': tpl['name'],
                'category': tpl['category'],
                'send_to': tpl['send_to'],
                'status': tpl['status'],
                'width': tpl['width'],
                'locked': tpl['locked'],
                'subject': tpl['subject'],
                'body_html': tpl['body_html'],
                'body_text': html_to_plain_text(tpl['body_html']),
                'version': 1,
                'versions': [],
                'allowed_roles': ['super_admin', 'admin', 'counselor'],
            },
        )


def is_template_enabled(tpl: Optional[EmailTemplate], controls: Optional[Dict[str, Any]] = None) -> bool:
    if not tpl:
        return True
    if tpl.status in ('archived', 'draft', 'disabled'):
        return False
    ctrls = controls if controls is not None else get_email_controls()
    t_ctrl = (ctrls.get('templates') or {}).get(tpl.key)
    if isinstance(t_ctrl, dict) and 'enabled' in t_ctrl:
        return bool(t_ctrl['enabled'])
    return True


def _infer_channel_from_key(key: str) -> str:
    k = (key or '').strip().lower()
    if not k:
        return ''
    if any(tok in k for tok in ('otp', 'forgot_password', 'password_reset', 'email_change', 'verify_email')):
        return 'otp_auth'
    if k.startswith(('owner_', 'claim_', 'school_live')) or 'owner_' in k:
        return 'owners'
    if 'boarding' in k:
        return 'boarding'
    return ''


def send_templated_email(
    key: str,
    to_email: str,
    context: Optional[Dict[str, Any]] = None,
    sent_by=None,
    is_test: bool = False,
    override_subject: Optional[str] = None,
    override_body_html: Optional[str] = None,
    override_width: Optional[str] = None,
    reply_to: str = '',
    channel: str = '',
) -> Dict[str, Any]:
    ensure_builtin_templates()
    controls = get_email_controls()
    tpl = EmailTemplate.objects.filter(key=key).first()
    t_ctrl = (controls.get('templates') or {}).get(key) if isinstance(controls.get('templates'), dict) else {}
    t_ctrl = t_ctrl if isinstance(t_ctrl, dict) else {}

    to_email = (to_email or '').strip()
    if not to_email and (t_ctrl.get('send_to') == 'Super Admin' or (tpl and tpl.send_to == 'Super Admin')):
        admins = _resolve_super_admin_emails(controls)
        if admins:
            to_email = admins[0]

    if not to_email:
        return {'sent': False, 'mode': 'skipped', 'error': 'Missing recipient email'}

    if not tpl and not override_body_html:
        return {'sent': False, 'mode': 'missing_template', 'error': f'Template {key} not found'}

    if not controls.get('global_enabled', True) and not is_test:
        EmailSendLog.objects.create(
            template_key=tpl.key if tpl else key,
            template_name=tpl.name if tpl else key,
            to_email=to_email,
            subject=(tpl.subject if tpl else key)[:255],
            status='disabled_global',
            provider='none',
            error='All outgoing emails are paused by Super Admin global switch.',
            is_test=False,
            context_preview={k: ('******' if k == 'otp' else str(v)[:160]) for k, v in (context or {}).items()},
            sent_by=sent_by,
        )
        return {'sent': False, 'mode': 'disabled_global', 'error': 'All outgoing emails are paused by Super Admin.'}

    if tpl and not is_template_enabled(tpl, controls) and not is_test:
        EmailSendLog.objects.create(
            template_key=tpl.key,
            template_name=tpl.name,
            to_email=to_email,
            subject=tpl.subject[:255],
            status='skipped_disabled',
            provider='none',
            error=f'Email template "{tpl.name}" is disabled or not active (status={tpl.status}).',
            is_test=False,
            context_preview={k: ('******' if k == 'otp' else str(v)[:160]) for k, v in (context or {}).items()},
            sent_by=sent_by,
        )
        return {'sent': False, 'mode': 'skipped_disabled', 'error': f'Template "{tpl.name}" is disabled.'}

    raw_subject = override_subject if override_subject is not None else (tpl.subject if tpl else '')
    raw_html = override_body_html if override_body_html is not None else (tpl.body_html if tpl else '')
    width = override_width or (tpl.width if tpl else '600px')

    rendered_subject = render_template_vars(raw_subject, context, is_test=is_test)
    rendered_inner = render_template_vars(raw_html, context, is_test=is_test)
    full_html = wrap_email_layout(rendered_inner, width=width)
    plain = html_to_plain_text(rendered_inner)

    effective_channel = (channel or '').strip().lower() or _infer_channel_from_key(key)
    send_kwargs: Dict[str, Any] = {
        'to': to_email,
        'subject': rendered_subject,
        'text': plain,
        'reply_to': reply_to or None,
        'html': full_html,
    }
    if effective_channel:
        send_kwargs['channel'] = effective_channel
    res = send_mail_detailed(**send_kwargs)
    status_val = 'sent' if res.get('sent') else (res.get('mode') or 'failed')
    err = str(res.get('error') or '')
    prov = str(res.get('provider') or 'none')
    ctx_log = {k: ('******' if k == 'otp' else str(v)[:160]) for k, v in (context or {}).items()}
    if effective_channel:
        ctx_log['_channel'] = effective_channel
    if res.get('sender_email'):
        ctx_log['_sender_email'] = str(res.get('sender_email'))[:120]

    EmailSendLog.objects.create(
        template_key=tpl.key if tpl else key,
        template_name=tpl.name if tpl else key,
        to_email=to_email,
        subject=rendered_subject[:255],
        status=status_val,
        provider=prov,
        error=err,
        is_test=is_test,
        context_preview=ctx_log,
        sent_by=sent_by,
    )

    if not is_test and bool(t_ctrl.get('cc_super_admin')):
        for admin_email in _resolve_super_admin_emails(controls):
            if admin_email.lower() == to_email.lower():
                continue
            cc_kwargs: Dict[str, Any] = {
                'to': admin_email,
                'subject': f'[Admin Copy] {rendered_subject}',
                'text': plain,
                'html': full_html,
            }
            if effective_channel:
                cc_kwargs['channel'] = effective_channel
            cc_res = send_mail_detailed(**cc_kwargs)
            EmailSendLog.objects.create(
                template_key=tpl.key if tpl else key,
                template_name=f'{tpl.name if tpl else key} (Admin Copy)',
                to_email=admin_email,
                subject=f'[Admin Copy] {rendered_subject}'[:255],
                status='sent' if cc_res.get('sent') else (cc_res.get('mode') or 'failed'),
                provider=str(cc_res.get('provider') or 'none'),
                error=str(cc_res.get('error') or ''),
                is_test=False,
                context_preview=ctx_log,
                sent_by=sent_by,
            )

    return {'sent': status_val == 'sent', 'mode': status_val, 'provider': prov, 'error': err}
