"""In-app notifications + emails (ports of utils/notify.ts and utils/ownerMail.ts). None of these ever raise."""
import logging
import re

from . import conf as settings

from .mail import send_mail
from .models import Notification, User

log = logging.getLogger("gurukul")
FE = settings.FRONTEND_URL


def notify(user_id, type_: str, title: str, body: str = "", link: str | None = None) -> None:
    if not user_id:
        return
    try:
        Notification.objects.create(user_id=str(user_id), type=type_, title=title, body=body, link=link)
    except Exception as e:  # noqa: BLE001
        log.error("notify failed: %s", e)


def notify_admins(type_: str, title: str, body: str = "", link: str | None = None) -> None:
    for uid in User.objects.filter(role="admin", status="active").values_list("pk", flat=True):
        notify(uid, type_, title, body, link)


def try_send(to: str, subject: str, text: str) -> bool:
    try:
        send_mail(to, subject, text)
        return True
    except Exception as e:  # noqa: BLE001
        log.error("Email to %s failed: %s", to, e)
        return False


def admin_emails() -> list[str]:
    if settings.ADMIN_NOTIFY_EMAIL:
        return [e.strip() for e in settings.ADMIN_NOTIFY_EMAIL.split(",") if e.strip()]
    return list(User.objects.filter(role="admin", status="active").values_list("email", flat=True))


def send_all(to: list[str], subject: str, text: str) -> None:
    for a in to:
        try_send(a, subject, text)


def label(s) -> str:
    return f"{s.name}{f' ({s.branch_name})' if getattr(s, 'branch_name', None) else ''}, {s.city}"


def owner_recipients(s) -> list[str]:
    owner = User.objects.filter(pk=s.owner_id).first() if getattr(s, "owner_id", None) else None
    out: list[str] = []
    for e in [owner.email if owner else None, getattr(s, "email", None)]:
        if e and re.fullmatch(r"\S+@\S+\.\S+", e) and e.lower() not in out:
            out.append(e.lower())
    return out


# ---- registrations
def notify_registration_received(reg, owner_email: str) -> None:
    try_send(owner_email, "We received your school registration",
             f"Hello {reg.owner_name},\n\nThank you for registering {reg.school_name} on GurukulGateway.\n\nYour request is PENDING. Our team will review it, and we will email you at this address as soon as it is approved. After approval you can sign in to your owner panel with this email and the password you chose.\n\nYou do not need to do anything else.\n\n- GurukulGateway")
    send_all(admin_emails(), f"New school registration: {reg.school_name}",
             f'{reg.owner_name} registered "{reg.school_name}" ({reg.school_type}, {reg.city}, {reg.state}).\nThe email address was verified with a one-time code.\n\nReview it (approve, reject or keep pending):\n{FE}/admin/school-registrations')


def notify_owner_decision(reg, decision: str) -> bool:
    owner = User.objects.filter(pk=reg.owner_id).first()
    if not owner:
        return False
    note = f"\n\nNote from the admin: {reg.review_note}" if reg.review_note else ""
    bodies = {
        "approved": (f"Your school {reg.school_name} is approved", f"Good news, {reg.owner_name}!\n\n{reg.school_name} has been approved on GurukulGateway.\n\nYou can now sign in to your owner panel with your registered email ({owner.email}) and the password you chose while registering:\n{FE}/owner/login\n\nFrom the panel you can follow your registration and update your school profile.\n\n- GurukulGateway"),
        "rejected": ("Update on your school registration", f"Hello {reg.owner_name},\n\nWe could not approve the registration of {reg.school_name}.{note}\n\nIf you think this is a mistake, please reply to this email or contact our support team.\n\n- GurukulGateway"),
        "suspended": ("Your school account was suspended", f"Hello {reg.owner_name},\n\nThe account for {reg.school_name} has been suspended and the school is no longer listed.{note}\n\nPlease contact our support team to resolve this.\n\n- GurukulGateway"),
        "info_requested": (f"We need more information about {reg.school_name}", f"Hello {reg.owner_name},\n\nBefore we can approve {reg.school_name}, we need some more information.{note}\n\nPlease reply to this email with the details.\n\n- GurukulGateway"),
        "pending": ("Your registration is pending", f"Hello {reg.owner_name},\n\nThe registration of {reg.school_name} is still pending review.{note}\n\nWe will email you as soon as there is a decision.\n\n- GurukulGateway"),
    }
    subject, text = bodies[decision]
    return try_send(owner.email, subject, text)


# ---- school listings (owner panel)
def notify_school_built(s) -> None:
    send_all(admin_emails(), f"School building started: {label(s)}", f"An owner created a new {s.type} listing.\n\nSchool: {label(s)}, {s.state}\nStatus: DRAFT (not public yet).\n\nYou will get another email when it is submitted.")
    send_all(owner_recipients(s), f"{label(s)} was created as a draft", f"Your school {label(s)} was created on GurukulGateway.\n\nNext: verify your email and phone, complete the profile, then submit it for review:\n{FE}/owner/dashboard\n\n- GurukulGateway")
    notify(s.owner_id, "school.built", "School created", f"{label(s)} is saved as a draft. Verify it, then submit for review.", "/owner/dashboard")
    notify_admins("school.built", "New school being built", label(s), "/admin/submissions")


def notify_verified(s, what: str) -> None:
    notify(s.owner_id, "school.verified", f"{what} verified", label(s), "/owner/dashboard")
    send_all(owner_recipients(s), f"{what} verified for {label(s)}", f"{what} was verified for {label(s)}. Once email and phone are both verified and the profile is complete you can submit it for review.\n\n- GurukulGateway")


def notify_profile_submitted(s) -> None:
    send_all(admin_emails(), f"Profile submitted for review: {label(s)}", f"A school profile was submitted for approval.\n\nSchool: {label(s)}, {s.state}\nType: {s.type}\nContact verification: email and phone verified.\n\nReview it:\n{FE}/admin/submissions")
    send_all(owner_recipients(s), f"We received {s.name} for review", f"Your school profile {label(s)} was submitted. It stays hidden from parents until an admin approves it. We will email you with the decision.\n\n- GurukulGateway")
    notify(s.owner_id, "school.submitted", "Submitted for review", f"{label(s)} is waiting for the admin.", "/owner/dashboard")
    notify_admins("school.submitted", "Profile waiting for review", label(s), "/admin/submissions")


def notify_listing_decision(s, decision: str) -> bool:
    from .email_templates_service import send_templated_email
    from django.utils import timezone as dj_tz
    to = owner_recipients(s)
    note = f"\n\nNote from the admin: {s.review_note}" if s.review_note else ""
    t = {
        "approved": ("School approved", f"{label(s)} is now live", f"Good news! {label(s)} is approved and visible to parents.{note}\n\nManage it here: {FE}/owner/dashboard\n\n- GurukulGateway"),
        "rejected": ("Changes needed", f"Changes needed for {label(s)}", f"We could not approve {label(s)} yet.{note}\n\nEdit the profile and submit it again: {FE}/owner/dashboard\n\n- GurukulGateway"),
        "info_requested": ("More information needed", f"More information needed for {label(s)}", f"Before we can approve {label(s)} we need more information.{note}\n\nUpdate the profile and submit it again: {FE}/owner/dashboard\n\n- GurukulGateway"),
    }[decision]
    tpl_key = "college_verified" if decision == "approved" else "college_needs_changes"
    owner_name = getattr(getattr(s, 'owner', None), 'first_name', '') or 'Partner'
    for addr in to:
        try:
            send_templated_email(
                key=tpl_key,
                to_email=addr,
                context={
                    'owner_name': owner_name,
                    'college_name': label(s),
                    'verified_on': dj_tz.localdate().strftime('%d %b %Y'),
                    'reason': s.review_note or 'Please review and update your institution details.',
                    'profile_url': f'{FE}/owner/dashboard',
                },
            )
        except Exception:
            pass
    notify(s.owner_id, f"school.{decision}", t[0], f"{label(s)}{': ' + s.review_note if s.review_note else ''}", "/owner/dashboard")
    return len(to) > 0


def notify_photo_submitted(s, role: str) -> None:
    send_all(admin_emails(), f"Photo waiting for approval: {label(s)}", f"A {role} photo was uploaded for {label(s)}.\n\nReview it:\n{FE}/admin/photos")
    notify_admins("photo.submitted", "Photo waiting for approval", f"{role} · {label(s)}", "/admin/photos")


def notify_photo_decision(s, role: str, decision: str, note: str | None = None) -> None:
    send_all(owner_recipients(s), f"Your {role} photo was {decision}", f"The {role} photo for {label(s)} was {decision}.{f' Note from the admin: {note}' if note else ''}\n\n{FE}/owner/dashboard\n\n- GurukulGateway")
    notify(s.owner_id, "photo.approved" if decision == "approved" else "photo.rejected", f"Photo {decision}", f"{role} · {label(s)}{': ' + note if note else ''}", "/owner/dashboard")


def send_verify_code(s, channel: str, code: str) -> None:
    from .email_templates_service import send_templated_email
    for addr in owner_recipients(s):
        try:
            send_templated_email(
                key='otp',
                to_email=addr,
                context={'otp': code, 'college_name': label(s)},
            )
        except Exception:
            pass
