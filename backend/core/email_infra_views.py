"""Live DNS SPF/DKIM/DMARC check, Direct SMTP Reply, POP3 Header Viewer & PostgreSQL DB Cleanup."""
from __future__ import annotations

import email
import html as html_lib
import json
import poplib
import re
import subprocess
from datetime import timedelta
from email.header import decode_header
from typing import Any, Dict, List

from django.db import transaction
from django.utils import timezone

from .email_templates_service import wrap_email_layout
from .errors import ApiError
from .mail import (
    _resolve_mail_cfg,
    get_mail_channels,
    get_mail_provider_status,
    public_mail_channels_list,
    save_mail_channels,
    send_mail_detailed,
)
from .models import (
    AuditLog,
    BroadcastCampaign,
    BroadcastRecipient,
    Captcha,
    EmailSendLog,
    PlanAlertLog,
    RefreshSession,
    SignupVerification,
    SiteSetting,
)
from .panel_services import audit
from .views_panel import json_body
from .views_superadmin import sa_view
from .views_superadmin_extra import _ok


def _decode_mime_header(raw: str) -> str:
    if not raw:
        return ''
    parts = []
    for val, enc in decode_header(raw):
        if isinstance(val, bytes):
            try:
                parts.append(val.decode(enc or 'utf-8', errors='replace'))
            except Exception:
                parts.append(val.decode('utf-8', errors='replace'))
        else:
            parts.append(str(val))
    return ''.join(parts).strip()


def _query_dns(rrtype: str, qname: str) -> List[str]:
    clean_name = re.sub(r'[^a-zA-Z0-9._-]', '', (qname or '').strip())
    if not clean_name:
        return []
    try:
        import dns.resolver  # type: ignore

        ans = dns.resolver.resolve(clean_name, rrtype, lifetime=3.5)
        return [str(r).strip().strip('"') for r in ans]
    except Exception:
        pass

    records: List[str] = []
    try:
        proc = subprocess.run(['nslookup', f'-type={rrtype}', clean_name], capture_output=True, text=True, timeout=4)
        out = (proc.stdout or '') + '\n' + (proc.stderr or '')
        for line in out.splitlines():
            s = line.strip()
            if rrtype == 'MX' and ('mail exchanger' in s.lower() or 'mx preference' in s.lower()):
                records.append(s)
            elif rrtype == 'TXT' and ('text =' in s.lower() or 'v=spf1' in s.lower() or 'v=dmarc1' in s.lower() or 'v=dkim1' in s.lower()):
                records.append(s)
            elif rrtype == 'CNAME' and 'canonical name' in s.lower():
                records.append(s)
    except Exception:
        pass
    if not records:
        try:
            proc = subprocess.run(['dig', '+short', rrtype, clean_name], capture_output=True, text=True, timeout=4)
            for line in (proc.stdout or '').splitlines():
                s = line.strip().strip('"')
                if s:
                    records.append(s)
        except Exception:
            pass
    return records


def get_cleanup_policy() -> Dict[str, Any]:
    row = SiteSetting.objects.filter(pk='email_cleanup_policy_v1').first()
    raw: Dict[str, Any] = {}
    if row and row.value:
        try:
            parsed = json.loads(row.value)
            if isinstance(parsed, dict):
                raw = parsed
        except Exception:
            raw = {}
    return {
        'auto_cleanup_enabled': bool(raw.get('auto_cleanup_enabled', True)),
        'log_retention_days': max(1, min(365, int(raw.get('log_retention_days') or 30))),
        'campaign_retention_days': max(7, min(365, int(raw.get('campaign_retention_days') or 90))),
        'audit_retention_days': max(7, min(730, int(raw.get('audit_retention_days') or 90))),
        'last_cleanup_at': raw.get('last_cleanup_at') or '',
        'last_freed': raw.get('last_freed') if isinstance(raw.get('last_freed'), dict) else {},
    }


def save_cleanup_policy(data: Dict[str, Any]) -> Dict[str, Any]:
    cur = get_cleanup_policy()
    if 'auto_cleanup_enabled' in data:
        cur['auto_cleanup_enabled'] = bool(data['auto_cleanup_enabled'])
    for k, lo, hi in [
        ('log_retention_days', 1, 365),
        ('campaign_retention_days', 7, 365),
        ('audit_retention_days', 7, 730),
    ]:
        if k in data:
            try:
                cur[k] = max(lo, min(hi, int(data[k])))
            except (TypeError, ValueError):
                pass
    SiteSetting.objects.update_or_create(
        key='email_cleanup_policy_v1',
        defaults={'value': json.dumps(cur), 'note': 'Automated DB cleanup policy for email & audit logs'},
    )
    return cur


def get_db_storage_stats(policy: Dict[str, Any] | None = None) -> Dict[str, Any]:
    pol = policy or get_cleanup_policy()
    now = timezone.now()
    log_cut = now - timedelta(days=pol['log_retention_days'])
    camp_cut = now - timedelta(days=pol['campaign_retention_days'])
    audit_cut = now - timedelta(days=pol['audit_retention_days'])
    auth_cut = now - timedelta(days=7)
    alert_cut = now - timedelta(days=90)
    return {
        'counts': {
            'email_send_logs': EmailSendLog.objects.count(),
            'broadcast_recipients': BroadcastRecipient.objects.count(),
            'broadcast_campaigns': BroadcastCampaign.objects.count(),
            'audit_logs': AuditLog.objects.count(),
            'signup_verifications': SignupVerification.objects.count(),
            'captchas': Captcha.objects.count(),
            'expired_sessions': RefreshSession.objects.filter(expires_at__lt=now).count(),
            'plan_alert_logs': PlanAlertLog.objects.count(),
        },
        'stale': {
            'email_send_logs': EmailSendLog.objects.filter(created_at__lt=log_cut).count(),
            'broadcast_recipients': BroadcastRecipient.objects.filter(
                campaign__status__in=('completed', 'cancelled', 'failed'),
                created_at__lt=log_cut,
            ).count(),
            'broadcast_campaigns': BroadcastCampaign.objects.filter(
                status__in=('completed', 'cancelled', 'failed'),
                created_at__lt=camp_cut,
            ).count(),
            'audit_logs': AuditLog.objects.filter(created_at__lt=audit_cut).count(),
            'signup_verifications': SignupVerification.objects.filter(created_at__lt=auth_cut).count(),
            'captchas': Captcha.objects.filter(expires_at__lt=now).count(),
            'expired_sessions': RefreshSession.objects.filter(expires_at__lt=now).count(),
            'plan_alert_logs': PlanAlertLog.objects.filter(created_at__lt=alert_cut).count(),
        },
    }


def run_email_db_cleanup(days_override: int | None = None) -> Dict[str, Any]:
    pol = get_cleanup_policy()
    if days_override is not None:
        pol['log_retention_days'] = max(1, int(days_override))
    now = timezone.now()
    log_cut = now - timedelta(days=pol['log_retention_days'])
    camp_cut = now - timedelta(days=pol['campaign_retention_days'])
    audit_cut = now - timedelta(days=pol['audit_retention_days'])
    auth_cut = now - timedelta(days=7)
    alert_cut = now - timedelta(days=90)

    with transaction.atomic():
        d_logs, _ = EmailSendLog.objects.filter(created_at__lt=log_cut).delete()
        d_recs, _ = BroadcastRecipient.objects.filter(
            campaign__status__in=('completed', 'cancelled', 'failed'),
            created_at__lt=log_cut,
        ).delete()
        d_camps, _ = BroadcastCampaign.objects.filter(
            status__in=('completed', 'cancelled', 'failed'),
            created_at__lt=camp_cut,
        ).delete()
        d_audit, _ = AuditLog.objects.filter(created_at__lt=audit_cut).delete()
        d_ver, _ = SignupVerification.objects.filter(created_at__lt=auth_cut).delete()
        d_cap, _ = Captcha.objects.filter(expires_at__lt=now).delete()
        d_sess, _ = RefreshSession.objects.filter(expires_at__lt=now).delete()
        d_alerts, _ = PlanAlertLog.objects.filter(created_at__lt=alert_cut).delete()

    freed = {
        'email_send_logs': int(d_logs),
        'broadcast_recipients': int(d_recs),
        'broadcast_campaigns': int(d_camps),
        'audit_logs': int(d_audit),
        'signup_verifications': int(d_ver),
        'captchas': int(d_cap),
        'expired_sessions': int(d_sess),
        'plan_alert_logs': int(d_alerts),
        'total_deleted': int(d_logs + d_recs + d_camps + d_audit + d_ver + d_cap + d_sess + d_alerts),
    }
    pol['last_cleanup_at'] = now.isoformat()
    pol['last_freed'] = freed
    SiteSetting.objects.update_or_create(
        key='email_cleanup_policy_v1',
        defaults={'value': json.dumps(pol), 'note': 'Automated DB cleanup policy for email & audit logs'},
    )
    return freed


@sa_view
def sa_email_dns_check(request):
    cfg = _resolve_mail_cfg()
    default_domain = 'gurukulgateway.com'
    if '@' in cfg['sender_email']:
        dom = cfg['sender_email'].split('@')[-1].strip().lower()
        if dom and dom not in ('gmail.com', 'googlemail.com'):
            default_domain = dom
    domain = re.sub(r'[^a-zA-Z0-9.-]', '', (request.GET.get('domain') or default_domain).lower()) or default_domain

    mx_records = _query_dns('MX', domain)
    txt_records = _query_dns('TXT', domain)
    dmarc_records = _query_dns('TXT', f'_dmarc.{domain}')
    spf_records = [r for r in txt_records if 'v=spf1' in r.lower()]

    dkim_found = []
    for sel in ('google', 'mail', 'default', 'dkim', 's1', 's2'):
        fqdn = f'{sel}._domainkey.{domain}'
        res_txt = _query_dns('TXT', fqdn)
        res_cn = _query_dns('CNAME', fqdn)
        if res_txt or res_cn:
            dkim_found.append({'selector': sel, 'records': res_txt or res_cn})

    return _ok({
        'domain': domain,
        'provider_status': get_mail_provider_status(),
        'checks': {
            'mx': {'ok': len(mx_records) > 0, 'records': mx_records},
            'spf': {'ok': len(spf_records) > 0, 'records': spf_records},
            'dmarc': {'ok': len(dmarc_records) > 0, 'records': dmarc_records},
            'dkim': {'ok': len(dkim_found) > 0, 'selectors': dkim_found},
        },
        'zero_cost_blueprint': {
            'incoming': f'Registrar Free Email Forwarding (₹0): forward info@{domain} -> your primary @gmail.com (zero Hostinger link, zero VPS storage).',
            'outgoing_website': f'Dedicated Free Gmail SMTP (smtp.gmail.com:587 + 16-char Google App Password + pop.gmail.com:995, ₹0). Offloads website OTPs/leads/campaigns from your personal Gmail inbox.',
            'outgoing_gmail_reply': f'Gmail -> Settings -> Accounts and Import -> Send mail as info@{domain} (via smtp.gmail.com:587 + App Password) -> Set "Reply from the same address the message was sent to".',
            'dns_records': [
                {'type': 'MX', 'host': '@', 'value': 'Domain registrar Email Forwarding MX (e.g. eforward1..5.registrar-servers.com)', 'note': 'Forwards incoming info@ free without Hostinger'},
                {'type': 'TXT', 'host': '@', 'value': 'v=spf1 include:_spf.google.com include:spf.efwd.registrar-servers.com ~all', 'note': 'Authorizes Gmail SMTP + Registrar Forwarding'},
                {'type': 'TXT', 'host': '_dmarc', 'value': f'v=DMARC1; p=none; rua=mailto:info@{domain}; adkim=r; aspf=r', 'note': 'Monitor deliverability with p=none'},
            ],
        },
    })


@sa_view
def sa_email_direct_send(request):
    if request.method != 'POST':
        raise ApiError(405, 'Method not allowed')


@sa_view
def sa_email_channels(request):
    if request.method == 'GET':
        return _ok({
            'channels': public_mail_channels_list(),
            'global_provider': get_mail_provider_status(),
        })
    if request.method in ('POST', 'PUT', 'PATCH'):
        data = json_body(request)
        data = data if isinstance(data, dict) else {}
        save_mail_channels(data)
        audit(
            request.me,
            'update_email_channels',
            'SiteSetting',
            'mail_channels_v1',
            {'keys': [c['key'] for c in get_mail_channels()]},
            request,
        )
        return _ok({
            'ok': True,
            'channels': public_mail_channels_list(),
            'global_provider': get_mail_provider_status(),
        })
    raise ApiError(405, 'Method not allowed')


@sa_view
def sa_email_channel_test(request):
    if request.method != 'POST':
        raise ApiError(405, 'Method not allowed')
    data = json_body(request) or {}
    channel = str(data.get('channel') or '').strip().lower()
    to_email = str(data.get('to_email') or '').strip()
    if not to_email or '@' not in to_email:
        raise ApiError(400, 'Valid recipient email is required.')
    cfg = _resolve_mail_cfg(channel=channel)
    subj = f"[{cfg.get('channel_label') or 'Gurukul Gateway'}] Mailbox Channel Test"
    html_body = wrap_email_layout(
        f"<h3 style='margin:0 0 10px;'>Channel Test: {html_lib.escape(cfg.get('channel_label') or 'Global')}</h3>"
        f"<p><strong>From:</strong> {html_lib.escape(cfg['sender_name'])} &lt;{html_lib.escape(cfg['sender_email'])}&gt;</p>"
        f"<p><strong>SMTP Host:</strong> {html_lib.escape(cfg['smtp_host'] or 'not set')}:{cfg['smtp_port']}</p>"
        f"<p><strong>Counsellor Desk Inboxes:</strong> {html_lib.escape(', '.join(cfg.get('counsellor_emails') or []) or 'Global Super Admin only')}</p>",
        width='600px',
    )
    send_kwargs: Dict[str, Any] = {
        'to': to_email,
        'subject': subj,
        'text': f"Channel test from {cfg['sender_email']} via {cfg['smtp_host']}",
        'reply_to': cfg.get('reply_to_email') or None,
        'html': html_body,
    }
    if channel:
        send_kwargs['channel'] = channel
    res = send_mail_detailed(**send_kwargs)
    EmailSendLog.objects.create(
        template_key=f'channel_test:{channel}' if channel else 'channel_test',
        template_name=f"Channel Test ({cfg.get('channel_label') or 'Global'})",
        to_email=to_email,
        subject=subj[:255],
        status='sent' if res.get('sent') else (res.get('mode') or 'failed'),
        provider=str(res.get('provider') or 'none'),
        error=str(res.get('error') or '')[:500],
        is_test=True,
        context_preview={'channel': channel or 'global', 'sender_email': cfg['sender_email']},
        sent_by=getattr(request, 'me', None),
    )
    return _ok({'ok': bool(res.get('sent')), 'result': res, 'sender_email': cfg['sender_email'], 'channel': channel or 'global'})
    b = json_body(request) or {}
    to_email = str(b.get('to_email') or '').strip()
    subject = str(b.get('subject') or '').strip()
    message = str(b.get('message') or '').strip()
    reply_to = str(b.get('reply_to') or '').strip()
    channel = str(b.get('channel') or '').strip().lower()
    if not to_email or '@' not in to_email:
        raise ApiError(400, 'Valid recipient email is required.')
    if not subject or not message:
        raise ApiError(400, 'Subject and message are required.')

    escaped = html_lib.escape(message).replace('\n\n', '</p><p style="margin:0 0 12px;line-height:1.6;">').replace('\n', '<br/>')
    inner_html = f'<div style="color:#0f172a;font-size:14px;line-height:1.6;"><p style="margin:0 0 12px;">{escaped}</p></div>'
    full_html = wrap_email_layout(inner_html, width='600px')
    send_kwargs: Dict[str, Any] = {
        'to': to_email,
        'subject': subject,
        'text': message,
        'reply_to': reply_to or None,
        'html': full_html,
    }
    if channel:
        send_kwargs['channel'] = channel
    res = send_mail_detailed(**send_kwargs)
    eff_cfg = _resolve_mail_cfg(channel=channel)
    EmailSendLog.objects.create(
        template_key=f'direct_admin_reply:{channel}' if channel else 'direct_admin_reply',
        template_name=f"Super Admin Direct ({eff_cfg.get('channel_label')})" if channel else 'Super Admin Direct / Reply',
        to_email=to_email,
        subject=subject[:255],
        status='sent' if res.get('sent') else (res.get('mode') or 'failed'),
        provider=str(res.get('provider') or 'smtp'),
        error=str(res.get('error') or '')[:500],
        is_test=False,
        context_preview={'channel': channel or 'global', 'reply_to': reply_to[:120], 'preview': message[:140]},
        sent_by=getattr(request, 'me', None),
    )
    if not res.get('sent'):
        raise ApiError(502, str(res.get('error') or 'Delivery failed'))
    return _ok({'sent': True, 'provider': res.get('provider'), 'sender_email': eff_cfg['sender_email'], 'channel': channel or 'global'})


@sa_view
def sa_email_inbox_preview(request):
    channel = str(request.GET.get('channel') or '').strip().lower()
    cfg = _resolve_mail_cfg(channel=channel)
    host = cfg.get('pop3_host') or ''
    port = int(cfg.get('pop3_port') or 995)
    user = cfg.get('smtp_user') or ''
    pw = cfg.get('smtp_pass') or ''
    if not (host and user and pw):
        return _ok({
            'configured': False,
            'messages': [],
            'hint': 'Configure POP3 (pop.gmail.com:995 or mail.gurukulgateway.com:995 + Password) under SMTP Setup, and enable POP if using Gmail.',
        })
    pop_user = f'recent:{user}' if ('gmail' in host.lower() and not user.lower().startswith('recent:')) else user
    pop = None
    try:
        pop = poplib.POP3_SSL(host, port, timeout=10)
        pop.user(pop_user)
        pop.pass_(pw)
        num_msgs = len(pop.list()[1])
        items = []
        start = max(1, num_msgs - 14)
        for idx in range(num_msgs, start - 1, -1):
            _, raw_lines, _ = pop.top(idx, 12)
            raw_bytes = b'\r\n'.join(raw_lines)
            msg = email.message_from_bytes(raw_bytes)
            from_hdr = _decode_mime_header(msg.get('From', ''))
            subj_hdr = _decode_mime_header(msg.get('Subject', '(No Subject)'))
            date_hdr = msg.get('Date', '')
            m_addr = re.search(r'<([^>]+)>', from_hdr)
            from_email = m_addr.group(1).strip() if m_addr else from_hdr.strip()
            items.append({
                'id': idx,
                'from': from_hdr,
                'from_email': from_email,
                'subject': subj_hdr,
                'date': date_hdr,
                'to': _decode_mime_header(msg.get('To', '')),
            })
        return _ok({'configured': True, 'total_in_mailbox': num_msgs, 'messages': items})
    except Exception as exc:
        return _ok({
            'configured': False,
            'messages': [],
            'error': str(exc),
            'hint': 'Enable POP in Gmail settings (See all settings -> Forwarding and POP/IMAP) and check your 16-char Google App Password.',
        })
    finally:
        if pop is not None:
            try:
                pop.quit()
            except Exception:
                pass


@sa_view
def sa_email_db_cleanup(request):
    if request.method == 'GET':
        pol = get_cleanup_policy()
        stats = get_db_storage_stats(pol)
        return _ok({'policy': pol, **stats})
    if request.method in ('POST', 'PUT', 'PATCH'):
        data = json_body(request)
        data = data if isinstance(data, dict) else {}
        pol = save_cleanup_policy(data)
        freed = None
        if data.get('clean_now'):
            freed = run_email_db_cleanup()
            pol = get_cleanup_policy()
            audit(request.me, 'email_db_cleanup', 'SiteSetting', 'email_cleanup_policy_v1', {'freed': freed}, request)
        stats = get_db_storage_stats(pol)
        return _ok({'ok': True, 'policy': pol, 'freed': freed, **stats})
    raise ApiError(405, 'Method not allowed')


@sa_view
def sa_email_channels(request):
    if request.method == 'GET':
        return _ok({
            'channels': public_mail_channels_list(),
            'global_provider': get_mail_provider_status(),
        })
    if request.method in ('POST', 'PUT', 'PATCH'):
        data = json_body(request)
        data = data if isinstance(data, dict) else {}
        save_mail_channels(data)
        audit(
            request.me,
            'update_email_channels',
            'SiteSetting',
            'mail_channels_v1',
            {'keys': [c['key'] for c in get_mail_channels()]},
            request,
        )
        return _ok({
            'ok': True,
            'channels': public_mail_channels_list(),
            'global_provider': get_mail_provider_status(),
        })
    raise ApiError(405, 'Method not allowed')


@sa_view
def sa_email_channel_test(request):
    if request.method != 'POST':
        raise ApiError(405, 'Method not allowed')
    data = json_body(request) or {}
    channel = str(data.get('channel') or '').strip().lower()
    to_email = str(data.get('to_email') or '').strip()
    if not to_email or '@' not in to_email:
        raise ApiError(400, 'Valid recipient email is required.')
    cfg = _resolve_mail_cfg(channel=channel)
    subj = f"[{cfg.get('channel_label') or 'Gurukul Gateway'}] Mailbox Channel Test"
    html_body = wrap_email_layout(
        f"<h3 style='margin:0 0 10px;'>Channel Test: {html_lib.escape(cfg.get('channel_label') or 'Global')}</h3>"
        f"<p><strong>From:</strong> {html_lib.escape(cfg['sender_name'])} &lt;{html_lib.escape(cfg['sender_email'])}&gt;</p>"
        f"<p><strong>SMTP Host:</strong> {html_lib.escape(cfg['smtp_host'] or 'not set')}:{cfg['smtp_port']}</p>"
        f"<p><strong>Counsellor Desk Inboxes:</strong> {html_lib.escape(', '.join(cfg.get('counsellor_emails') or []) or 'Global Super Admin only')}</p>",
        width='600px',
    )
    send_kwargs: Dict[str, Any] = {
        'to': to_email,
        'subject': subj,
        'text': f"Channel test from {cfg['sender_email']} via {cfg['smtp_host']}",
        'reply_to': cfg.get('reply_to_email') or None,
        'html': html_body,
    }
    if channel:
        send_kwargs['channel'] = channel
    res = send_mail_detailed(**send_kwargs)
    EmailSendLog.objects.create(
        template_key=f'channel_test:{channel}' if channel else 'channel_test',
        template_name=f"Channel Test ({cfg.get('channel_label') or 'Global'})",
        to_email=to_email,
        subject=subj[:255],
        status='sent' if res.get('sent') else (res.get('mode') or 'failed'),
        provider=str(res.get('provider') or 'none'),
        error=str(res.get('error') or '')[:500],
        is_test=True,
        context_preview={'channel': channel or 'global', 'sender_email': cfg['sender_email']},
        sent_by=getattr(request, 'me', None),
    )
    return _ok({'ok': bool(res.get('sent')), 'result': res, 'sender_email': cfg['sender_email'], 'channel': channel or 'global'})
