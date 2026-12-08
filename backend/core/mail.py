"""Email: webhook, EmailJS or SMTP (with Gmail support, Reply-To header, and lifecycle event templates). In development every message is also printed."""
import logging
from typing import Optional

import requests
from . import conf as settings
from django.core.mail import get_connection
from django.core.mail.message import EmailMessage, EmailMultiAlternatives

log = logging.getLogger("gurukul")
M = settings.MAIL


def mail_configured() -> bool:
    return bool(M.get("BREVO_API_KEY") or M.get("RESEND_API_KEY") or M.get("MAIL_WEBHOOK_URL") or (M.get("EMAILJS_SERVICE_ID") and M.get("EMAILJS_TEMPLATE_ID") and M.get("EMAILJS_PUBLIC_KEY") and M.get("EMAILJS_PRIVATE_KEY"))
                or (M.get("SMTP_HOST") and M.get("SMTP_USER") and M.get("SMTP_PASS")))


def send_mail(to: str, subject: str, text: str, reply_to: Optional[str] = None, html: Optional[str] = None) -> None:
    if not settings.IS_PROD:
        print(f"[mail:dev] to={to}\n  subject={subject}\n  reply_to={reply_to}\n  {text}", flush=True)
    
    rep = [reply_to or M.get("MAIL_REPLY_TO") or M.get("SMTP_USER") or "support@gurukulgateway.com"]
    from_email = M.get("MAIL_FROM") or f"GurukulGateway <{M.get('SMTP_USER') or 'noreply@gurukulgateway.com'}>"

    brevo_key = (M.get("BREVO_API_KEY") or settings.env("BRAVO_API_KEY", "") or settings.env("BRAVO_KEY", "") or "").strip()
    if not brevo_key and (M.get("SMTP_PASS") or "").strip().startswith("xkeysib-"):
        brevo_key = (M.get("SMTP_PASS") or "").strip()
    if brevo_key:
        sender_email = M.get("MAIL_FROM") or M.get("SMTP_USER") or "pradnyapanchal130@gmail.com"
        sender_name = "Gurukul Gateway"
        if "<" in sender_email and ">" in sender_email:
            sender_name = sender_email.split("<")[0].strip() or "Gurukul Gateway"
            sender_email = sender_email.split("<")[1].split(">")[0].strip()
        payload = {
            "sender": {"name": sender_name, "email": sender_email},
            "to": [{"email": to}],
            "subject": subject,
            "textContent": text,
        }
        if html:
            payload["htmlContent"] = html
        if rep and rep[0]:
            payload["replyTo"] = {"email": rep[0]}
        r = requests.post("https://api.brevo.com/v3/smtp/email", timeout=15,
                          headers={"api-key": brevo_key, "Content-Type": "application/json", "Accept": "application/json"},
                          json=payload)
        if not r.ok:
            raise RuntimeError(f"Brevo answered {r.status_code}: {r.text[:200]}")
        return

    resend_key = (M.get("RESEND_API_KEY") or "").strip()
    if resend_key:
        resend_from = M.get("MAIL_FROM") or "GurukulGateway <onboarding@resend.dev>"
        payload = {"from": resend_from, "to": [to], "subject": subject, "text": text}
        if html:
            payload["html"] = html
        if rep and rep[0]:
            payload["reply_to"] = rep[0]
        r = requests.post("https://api.resend.com/emails", timeout=15,
                          headers={"Authorization": f"Bearer {resend_key}", "Content-Type": "application/json"},
                          json=payload)
        if not r.ok:
            raise RuntimeError(f"Resend answered {r.status_code}: {r.text[:200]}")
        return

    if M.get("MAIL_WEBHOOK_URL"):
        headers = {"Authorization": f"Bearer {M['MAIL_WEBHOOK_TOKEN']}"} if M.get("MAIL_WEBHOOK_TOKEN") else {}
        r = requests.post(M["MAIL_WEBHOOK_URL"], json={"to": to, "subject": subject, "text": text, "reply_to": rep[0]}, headers=headers, timeout=15)
        if not r.ok:
            raise RuntimeError(f"Delivery webhook answered {r.status_code}")
        return

    if M.get("EMAILJS_SERVICE_ID") and M.get("EMAILJS_TEMPLATE_ID") and M.get("EMAILJS_PUBLIC_KEY") and M.get("EMAILJS_PRIVATE_KEY"):
        r = requests.post("https://api.emailjs.com/api/v1.0/email/send", timeout=15, json={
            "service_id": M["EMAILJS_SERVICE_ID"], "template_id": M["EMAILJS_TEMPLATE_ID"], "user_id": M["EMAILJS_PUBLIC_KEY"],
            "accessToken": M["EMAILJS_PRIVATE_KEY"], "template_params": {"to_email": to, "subject": subject, "message": text, "reply_to": rep[0]}})
        if not r.ok:
            raise RuntimeError(f"EmailJS answered {r.status_code}: {r.text[:200]}")
        return

    smtp_user = (M.get("SMTP_USER") or "").strip()
    smtp_pass = (M.get("SMTP_PASS") or "").replace(" ", "").strip()
    if M.get("SMTP_HOST") and smtp_user and smtp_pass:
        conn = get_connection("django.core.mail.backends.smtp.EmailBackend", host=M["SMTP_HOST"].strip(), port=int(M["SMTP_PORT"]), username=smtp_user,
                              password=smtp_pass, use_ssl=int(M["SMTP_PORT"]) == 465, use_tls=int(M["SMTP_PORT"]) != 465, timeout=15)
        if html:
            msg = EmailMultiAlternatives(subject=subject, body=text, from_email=from_email, to=[to], reply_to=rep, connection=conn)
            msg.attach_alternative(html, "text/html")
        else:
            msg = EmailMessage(subject=subject, body=text, from_email=from_email, to=[to], reply_to=rep, connection=conn)
        msg.send()
        return

    if settings.IS_PROD:
        log.warning("No email provider is set (SMTP_*, EMAILJS_* or MAIL_WEBHOOK_URL): email was NOT sent")


# -----------------------------------------------------------------------------
# Event Email Helpers
# -----------------------------------------------------------------------------

def send_owner_approved_email(to: str, name: str) -> None:
    subject = "Your GurukulGateway School Owner Account is Approved!"
    text = f"""Hello {name},

Great news! Your GurukulGateway School Owner account has been reviewed and approved by our team.

You can now log in to your owner dashboard to claim or add your schools, manage admissions, upload campus photos, and respond to enquiries.

Sign in here: {settings.FRONTEND_URL}/owner/login

Welcome to the GurukulGateway family!

Best regards,
GurukulGateway Team
"""
    send_mail(to, subject, text)


def send_owner_rejected_email(to: str, name: str, reason: str) -> None:
    subject = "Update regarding your GurukulGateway Owner Registration"
    text = f"""Hello {name},

Thank you for your interest in registering as a school owner on GurukulGateway.

After reviewing your application, our administration team was unable to approve your registration at this time.

Reason:
{reason or 'Verification requirements could not be confirmed.'}

If you believe this was an error or would like to provide updated credentials, please feel free to reach out to us by replying to this email.

Best regards,
GurukulGateway Team
"""
    send_mail(to, subject, text)


def send_owner_info_requested_email(to: str, name: str, info_needed: str) -> None:
    subject = "Action Required: Additional Information Needed for GurukulGateway Verification"
    text = f"""Hello {name},

Our verification team is reviewing your GurukulGateway school owner registration. We need a bit more information before we can approve your account:

Details required:
{info_needed}

Please log in to your account or reply directly to this email with the requested details so we can complete your verification promptly.

Dashboard: {settings.FRONTEND_URL}/owner/dashboard

Best regards,
GurukulGateway Verification Team
"""
    send_mail(to, subject, text)


def send_school_live_email(to: str, school_name: str, school_slug: str) -> None:
    school_url = f"{settings.FRONTEND_URL}/schools/{school_slug}"
    subject = f"Congratulations! {school_name} is now LIVE on GurukulGateway"
    text = f"""Hello,

We are thrilled to let you know that {school_name} has been approved and is now publicly live on GurukulGateway!

Parents and students across India can now discover your school, review facilities, and submit direct enquiries.

View your live profile here:
{school_url}

Manage your profile, update fees, and view parent enquiries from your owner dashboard:
{settings.FRONTEND_URL}/owner/dashboard

Best regards,
GurukulGateway Team
"""
    send_mail(to, subject, text)


def send_photo_rejected_email(to: str, school_name: str, reason: str) -> None:
    subject = f"Campus Photo Review Update for {school_name}"
    text = f"""Hello,

A photo submitted for {school_name} on GurukulGateway could not be approved during moderation.

Reason:
{reason or 'The uploaded image did not meet quality or verification standards.'}

Please visit your owner dashboard to review photo guidelines (minimum 800x600 resolution, watermark-free, genuine campus photography) and re-upload:
{settings.FRONTEND_URL}/owner/photos

Best regards,
GurukulGateway Moderation Team
"""
    send_mail(to, subject, text)


def send_school_edits_approved_email(to: str, school_name: str, school_slug: str) -> None:
    school_url = f"{settings.FRONTEND_URL}/schools/{school_slug}"
    subject = f"Your Updates for {school_name} Have Been Approved & Published"
    text = f"""Hello,

Great news! The updates you submitted for {school_name} have been reviewed and approved by our administrators.

Your changes are now live and visible to parents and students on GurukulGateway:
{school_url}

Thank you for keeping your school profile accurate and up-to-date!

Best regards,
GurukulGateway Administration Team
"""
    send_mail(to, subject, text)


def send_school_edits_rejected_email(to: str, school_name: str, reason: str) -> None:
    subject = f"Review Update on Proposed Changes for {school_name}"
    text = f"""Hello,

Our administration team has reviewed the recent profile edits submitted for {school_name}.
We were unable to approve these changes at this time.

Reason / Feedback from Admin:
{reason or 'The proposed updates could not be verified against institutional guidelines.'}

Your public profile continues to display your existing verified data without interruption. You can review and resubmit your changes at any time from your owner dashboard:
{settings.FRONTEND_URL}/owner/dashboard

Best regards,
GurukulGateway Verification Team
"""
    send_mail(to, subject, text)
