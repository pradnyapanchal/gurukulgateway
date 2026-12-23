"""Multi-provider email delivery (Brevo, Resend, Webhook, EmailJS, SMTP) with diagnostics and templated lifecycle events."""
import logging
import os
import re
from typing import Any, Dict, Optional

import requests
from django.core.mail import get_connection
from django.core.mail.message import EmailMessage, EmailMultiAlternatives

from . import conf as settings

log = logging.getLogger("gurukul")
M = settings.MAIL


def _is_valid_email(addr: str) -> bool:
    return bool(re.match(r'^[^@\s]+@[^@\s]+\.[^@\s]+$', (addr or '').strip()))


def _resolve_mail_cfg() -> Dict[str, Any]:
    brevo_key = (
        os.environ.get("BREVO_API_KEY")
        or M.get("BREVO_API_KEY")
        or settings.env("BRAVO_API_KEY", "")
        or settings.env("BRAVO_KEY", "")
        or ""
    ).strip()
    smtp_pass_raw = (
        os.environ.get("SMTP_PASS")
        or os.environ.get("SMTP_PASSWORD")
        or os.environ.get("EMAIL_HOST_PASSWORD")
        or M.get("SMTP_PASS")
        or ""
    ).strip()
    if not brevo_key and smtp_pass_raw.startswith("xkeysib-"):
        brevo_key = smtp_pass_raw

    resend_key = (os.environ.get("RESEND_API_KEY") or M.get("RESEND_API_KEY") or "").strip()
    webhook_url = (os.environ.get("MAIL_WEBHOOK_URL") or M.get("MAIL_WEBHOOK_URL") or "").strip()
    webhook_token = (os.environ.get("MAIL_WEBHOOK_TOKEN") or M.get("MAIL_WEBHOOK_TOKEN") or "").strip()
    emailjs_ok = bool(
        M.get("EMAILJS_SERVICE_ID")
        and M.get("EMAILJS_TEMPLATE_ID")
        and M.get("EMAILJS_PUBLIC_KEY")
        and M.get("EMAILJS_PRIVATE_KEY")
    )

    smtp_host = (os.environ.get("SMTP_HOST") or os.environ.get("EMAIL_HOST") or M.get("SMTP_HOST") or "").strip()
    smtp_port = int(os.environ.get("SMTP_PORT") or os.environ.get("EMAIL_PORT") or M.get("SMTP_PORT") or 587)
    smtp_user = (os.environ.get("SMTP_USER") or os.environ.get("EMAIL_HOST_USER") or M.get("SMTP_USER") or "").strip()
    smtp_pass = smtp_pass_raw.replace(" ", "").strip()

    raw_from = (
        os.environ.get("BREVO_SENDER_EMAIL")
        or os.environ.get("MAIL_FROM")
        or M.get("MAIL_FROM")
        or smtp_user
        or "noreply@gurukulgateway.com"
    ).strip()
    sender_name = (os.environ.get("BREVO_SENDER_NAME") or "Gurukul Gateway").strip()
    sender_email = raw_from
    if "<" in sender_email and ">" in sender_email:
        sender_name = sender_email.split("<")[0].strip() or sender_name
        sender_email = sender_email.split("<")[1].split(">")[0].strip()

    reply_to = (os.environ.get("MAIL_REPLY_TO") or M.get("MAIL_REPLY_TO") or smtp_user or "support@gurukulgateway.com").strip()

    return {
        "brevo_key": brevo_key,
        "resend_key": resend_key,
        "webhook_url": webhook_url,
        "webhook_token": webhook_token,
        "emailjs_ok": emailjs_ok,
        "smtp_host": smtp_host,
        "smtp_port": smtp_port,
        "smtp_user": smtp_user,
        "smtp_pass": smtp_pass,
        "sender_name": sender_name,
        "sender_email": sender_email,
        "from_header": f"{sender_name} <{sender_email}>",
        "reply_to": reply_to,
    }


def get_mail_provider_status() -> Dict[str, Any]:
    """Return safe, non-secret diagnostics for Super Admin Email Dashboard."""
    cfg = _resolve_mail_cfg()
    has_brevo = bool(cfg["brevo_key"])
    has_resend = bool(cfg["resend_key"])
    has_webhook = bool(cfg["webhook_url"])
    has_emailjs = bool(cfg["emailjs_ok"])
    has_smtp = bool(cfg["smtp_host"] and cfg["smtp_user"] and cfg["smtp_pass"])
    active = (
        "brevo"
        if has_brevo
        else "resend"
        if has_resend
        else "webhook"
        if has_webhook
        else "emailjs"
        if has_emailjs
        else "smtp"
        if has_smtp
        else "none"
    )
    configured = active != "none"
    hint = (
        f'Active provider: {active.upper()} (Sender: {cfg["sender_name"]} <{cfg["sender_email"]}>)'
        if configured
        else "No email provider configured. Set BREVO_API_KEY, RESEND_API_KEY, or SMTP_HOST/SMTP_USER/SMTP_PASS in server environment variables."
    )
    return {
        "configured": configured,
        "active_provider": active,
        "sender_email": cfg["sender_email"],
        "sender_name": cfg["sender_name"],
        "smtp_host": cfg["smtp_host"] if has_smtp else "",
        "providers": {
            "brevo": has_brevo,
            "resend": has_resend,
            "smtp": has_smtp,
            "webhook": has_webhook,
            "emailjs": has_emailjs,
        },
        "hint": hint,
    }


def mail_configured() -> bool:
    return bool(get_mail_provider_status()["configured"])


def send_mail_detailed(
    to: str,
    subject: str,
    text: str,
    reply_to: Optional[str] = None,
    html: Optional[str] = None,
) -> Dict[str, Any]:
    res = _send_mail_detailed_impl(to=to, subject=subject, text=text, reply_to=reply_to, html=html)
    _notify_mail_event(res, (to or "").strip(), subject)
    return res


def _send_mail_detailed_impl(
    to: str,
    subject: str,
    text: str,
    reply_to: Optional[str] = None,
    html: Optional[str] = None,
) -> Dict[str, Any]:
    recipient = (to or "").strip()
    if not _is_valid_email(recipient):
        return {
            "sent": False,
            "mode": "invalid_recipient",
            "provider": "none",
            "error": f'Invalid recipient email address: "{recipient}"',
        }

    cfg = _resolve_mail_cfg()
    rep_addr = (reply_to or cfg["reply_to"] or "").strip()
    rep = [rep_addr] if rep_addr and _is_valid_email(rep_addr) else []

    if not settings.IS_PROD:
        print(f"[mail:dev] to={recipient}\n  subject={subject}\n  reply_to={rep_addr}", flush=True)

    errors = []
    attempted_provider = "none"

    # 1. Brevo API
    if cfg["brevo_key"]:
        attempted_provider = "brevo"
        payload: Dict[str, Any] = {
            "sender": {"name": cfg["sender_name"], "email": cfg["sender_email"]},
            "to": [{"email": recipient}],
            "subject": subject,
            "textContent": text,
        }
        if html:
            payload["htmlContent"] = html
        if rep:
            payload["replyTo"] = {"email": rep[0]}
        try:
            r = requests.post(
                "https://api.brevo.com/v3/smtp/email",
                timeout=15,
                headers={"api-key": cfg["brevo_key"], "Content-Type": "application/json", "Accept": "application/json"},
                json=payload,
            )
            if r.ok:
                return {"sent": True, "mode": "sent", "provider": "brevo", "status": r.status_code, "error": ""}
            detail = r.text[:300]
            try:
                j = r.json()
                detail = j.get("message") or j.get("code") or detail
            except Exception:
                pass
            errors.append(f"Brevo HTTP {r.status_code}: {detail}")
        except Exception as exc:
            errors.append(f"Brevo error: {exc}")

    # 2. Resend API
    if cfg["resend_key"]:
        attempted_provider = "resend"
        payload = {"from": cfg["from_header"], "to": [recipient], "subject": subject, "text": text}
        if html:
            payload["html"] = html
        if rep:
            payload["reply_to"] = rep[0]
        try:
            r = requests.post(
                "https://api.resend.com/emails",
                timeout=15,
                headers={"Authorization": f'Bearer {cfg["resend_key"]}', "Content-Type": "application/json"},
                json=payload,
            )
            if r.ok:
                return {"sent": True, "mode": "sent", "provider": "resend", "status": r.status_code, "error": ""}
            errors.append(f"Resend HTTP {r.status_code}: {r.text[:250]}")
        except Exception as exc:
            errors.append(f"Resend error: {exc}")

    # 3. Webhook
    if cfg["webhook_url"]:
        attempted_provider = "webhook"
        headers = {"Authorization": f'Bearer {cfg["webhook_token"]}'} if cfg["webhook_token"] else {}
        try:
            r = requests.post(
                cfg["webhook_url"],
                json={"to": recipient, "subject": subject, "text": text, "html": html or "", "reply_to": rep[0] if rep else ""},
                headers=headers,
                timeout=15,
            )
            if r.ok:
                return {"sent": True, "mode": "sent", "provider": "webhook", "status": r.status_code, "error": ""}
            errors.append(f"Webhook HTTP {r.status_code}: {r.text[:200]}")
        except Exception as exc:
            errors.append(f"Webhook error: {exc}")

    # 4. EmailJS
    if cfg["emailjs_ok"]:
        attempted_provider = "emailjs"
        try:
            r = requests.post(
                "https://api.emailjs.com/api/v1.0/email/send",
                timeout=15,
                json={
                    "service_id": M["EMAILJS_SERVICE_ID"],
                    "template_id": M["EMAILJS_TEMPLATE_ID"],
                    "user_id": M["EMAILJS_PUBLIC_KEY"],
                    "accessToken": M["EMAILJS_PRIVATE_KEY"],
                    "template_params": {"to_email": recipient, "subject": subject, "message": text, "reply_to": rep[0] if rep else ""},
                },
            )
            if r.ok:
                return {"sent": True, "mode": "sent", "provider": "emailjs", "status": r.status_code, "error": ""}
            errors.append(f"EmailJS HTTP {r.status_code}: {r.text[:200]}")
        except Exception as exc:
            errors.append(f"EmailJS error: {exc}")

    # 5. SMTP (try configured port first, then fallback between 587 STARTTLS and 465 SSL)
    if cfg["smtp_host"] and cfg["smtp_user"] and cfg["smtp_pass"]:
        attempted_provider = "smtp"
        primary_port = int(cfg["smtp_port"])
        ports_to_try = [primary_port]
        if primary_port == 587:
            ports_to_try.append(465)
        elif primary_port == 465:
            ports_to_try.append(587)
        for port in ports_to_try:
            try:
                conn = get_connection(
                    "django.core.mail.backends.smtp.EmailBackend",
                    host=cfg["smtp_host"],
                    port=port,
                    username=cfg["smtp_user"],
                    password=cfg["smtp_pass"],
                    use_ssl=(port == 465),
                    use_tls=(port != 465),
                    timeout=15,
                )
                if html:
                    msg = EmailMultiAlternatives(subject=subject, body=text, from_email=cfg["from_header"], to=[recipient], reply_to=rep or None, connection=conn)
                    msg.attach_alternative(html, "text/html")
                else:
                    msg = EmailMessage(subject=subject, body=text, from_email=cfg["from_header"], to=[recipient], reply_to=rep or None, connection=conn)
                msg.send(fail_silently=False)
                return {"sent": True, "mode": "sent", "provider": "smtp", "status": 250, "error": ""}
            except Exception as exc:
                errors.append(f'SMTP error ({cfg["smtp_host"]}:{port}): {exc}')

    if errors:
        combined = " | ".join(errors)
        log.warning("Email delivery failed to %s: %s", recipient, combined)
        return {"sent": False, "mode": "failed", "provider": attempted_provider, "error": combined}

    err = "No email provider configured (set BREVO_API_KEY, RESEND_API_KEY, or SMTP_HOST/SMTP_USER/SMTP_PASS)."
    if settings.IS_PROD:
        log.warning(err)
    return {"sent": False, "mode": "not_configured", "provider": "none", "error": err}


def _notify_mail_event(res: Dict[str, Any], recipient: str, subject: str) -> None:
    try:
        from .notify import notify_admins
        if res.get("sent"):
            notify_admins(
                "email.sent",
                f"Email Sent: {subject[:100]}",
                f"To: {recipient} • Provider: {res.get('provider', 'smtp')}",
                "/super-admin/notification-settings",
            )
        else:
            mode = res.get("mode") or "failed"
            err = (res.get("error") or "Email delivery failed")[:220]
            notify_admins(
                "email.failed",
                f"Email {mode.replace('_', ' ').title()}: {subject[:90]}",
                f"To: {recipient} • {err}",
                "/super-admin/notification-settings",
            )
    except Exception:
        pass


def send_mail(to: str, subject: str, text: str, reply_to: Optional[str] = None, html: Optional[str] = None) -> None:
    res = send_mail_detailed(to=to, subject=subject, text=text, reply_to=reply_to, html=html)
    if not res.get("sent") and res.get("mode") == "failed":
        raise RuntimeError(res.get("error") or "Email delivery failed")


# -----------------------------------------------------------------------------
# Event Email Helpers — Routed through send_templated_email so Super Admin
# templates, Enable/Disable controls, recipient routing & logs govern EVERY email!
# -----------------------------------------------------------------------------
def _dispatch_event_template(key: str, to: str, context: Dict[str, Any]) -> Dict[str, Any]:
    from .email_templates_service import send_templated_email
    return send_templated_email(key=key, to_email=to, context=context)


def send_owner_approved_email(to: str, name: str) -> None:
    _dispatch_event_template("owner_approved", to, {
        "owner_name": name or to,
        "profile_url": f"{settings.FRONTEND_URL}/owner/login",
    })


def send_owner_rejected_email(to: str, name: str, reason: str) -> None:
    _dispatch_event_template("owner_rejected", to, {
        "owner_name": name or to,
        "reason": reason or "Verification requirements could not be confirmed.",
        "profile_url": f"{settings.FRONTEND_URL}/owner/login",
    })


def send_owner_info_requested_email(to: str, name: str, info_needed: str) -> None:
    _dispatch_event_template("owner_info_requested", to, {
        "owner_name": name or to,
        "reason": info_needed or "Please share updated verification documents.",
        "profile_url": f"{settings.FRONTEND_URL}/owner/dashboard",
    })


def send_school_live_email(to: str, school_name: str, school_slug: str) -> None:
    _dispatch_event_template("school_live", to, {
        "college_name": school_name,
        "school_name": school_name,
        "profile_url": f"{settings.FRONTEND_URL}/schools/{school_slug}",
        "dashboard_url": f"{settings.FRONTEND_URL}/owner/dashboard",
    })


def send_photo_rejected_email(to: str, school_name: str, reason: str) -> None:
    _dispatch_event_template("photo_rejected", to, {
        "college_name": school_name,
        "school_name": school_name,
        "reason": reason or "The uploaded image did not meet quality or verification standards.",
        "profile_url": f"{settings.FRONTEND_URL}/owner/photos",
    })


def send_school_edits_approved_email(to: str, school_name: str, school_slug: str) -> None:
    _dispatch_event_template("school_edits_approved", to, {
        "college_name": school_name,
        "school_name": school_name,
        "profile_url": f"{settings.FRONTEND_URL}/schools/{school_slug}",
    })


def send_school_edits_rejected_email(to: str, school_name: str, reason: str) -> None:
    _dispatch_event_template("school_edits_rejected", to, {
        "college_name": school_name,
        "school_name": school_name,
        "reason": reason or "The proposed updates could not be verified against institutional guidelines.",
        "profile_url": f"{settings.FRONTEND_URL}/owner/dashboard",
    })
