"""Email: webhook, EmailJS or SMTP (same priority and env names as utils/mailer.ts). In development every message is also printed."""
import logging

import requests
from . import conf as settings
from django.core.mail import get_connection
from django.core.mail.message import EmailMessage

log = logging.getLogger("gurukul")
M = settings.MAIL


def mail_configured() -> bool:
    return bool(M["MAIL_WEBHOOK_URL"] or (M["EMAILJS_SERVICE_ID"] and M["EMAILJS_TEMPLATE_ID"] and M["EMAILJS_PUBLIC_KEY"] and M["EMAILJS_PRIVATE_KEY"])
                or (M["SMTP_HOST"] and M["SMTP_USER"] and M["SMTP_PASS"]))


def send_mail(to: str, subject: str, text: str) -> None:
    if not settings.IS_PROD:
        print(f"[mail:dev] to={to}\n  subject={subject}\n  {text}", flush=True)
    if M["MAIL_WEBHOOK_URL"]:
        headers = {"Authorization": f"Bearer {M['MAIL_WEBHOOK_TOKEN']}"} if M["MAIL_WEBHOOK_TOKEN"] else {}
        r = requests.post(M["MAIL_WEBHOOK_URL"], json={"to": to, "subject": subject, "text": text}, headers=headers, timeout=15)
        if not r.ok:
            raise RuntimeError(f"Delivery webhook answered {r.status_code}")
        return
    if M["EMAILJS_SERVICE_ID"] and M["EMAILJS_TEMPLATE_ID"] and M["EMAILJS_PUBLIC_KEY"] and M["EMAILJS_PRIVATE_KEY"]:
        r = requests.post("https://api.emailjs.com/api/v1.0/email/send", timeout=15, json={
            "service_id": M["EMAILJS_SERVICE_ID"], "template_id": M["EMAILJS_TEMPLATE_ID"], "user_id": M["EMAILJS_PUBLIC_KEY"],
            "accessToken": M["EMAILJS_PRIVATE_KEY"], "template_params": {"to_email": to, "subject": subject, "message": text}})
        if not r.ok:
            raise RuntimeError(f"EmailJS answered {r.status_code}: {r.text[:200]}")
        return
    if M["SMTP_HOST"] and M["SMTP_USER"] and M["SMTP_PASS"]:
        conn = get_connection("django.core.mail.backends.smtp.EmailBackend", host=M["SMTP_HOST"], port=M["SMTP_PORT"], username=M["SMTP_USER"],
                              password=M["SMTP_PASS"], use_ssl=M["SMTP_PORT"] == 465, use_tls=M["SMTP_PORT"] != 465, timeout=20)
        EmailMessage(subject, text, M["MAIL_FROM"] or f"GurukulGateway <{M['SMTP_USER']}>", [to], connection=conn).send()
        return
    if settings.IS_PROD:
        log.warning("No email provider is set (SMTP_*, EMAILJS_* or MAIL_WEBHOOK_URL): email was NOT sent")
