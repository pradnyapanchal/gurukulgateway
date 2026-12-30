"""In-app notifications + emails (ports of utils/notify.ts and utils/ownerMail.ts). None of these ever raise."""
import logging
import re

from . import conf as settings

from .mail import send_mail
from .models import Notification, User

log = logging.getLogger("gurukul")
FE = settings.FRONTEND_URL


def notify(user_id, type_: str, title: str, body: str = "", link: str | None = None,
           dedup_key: str = "", meta: dict | None = None) -> None:
    if not user_id:
        return
    try:
        uid = str(user_id)
        dkey = (dedup_key or "").strip()[:160]
        if dkey and Notification.objects.filter(user_id=uid, dedup_key=dkey).exists():
            return
        Notification.objects.create(
            user_id=uid,
            type=type_,
            title=title,
            body=body,
            link=link,
            dedup_key=dkey,
            meta=meta or {},
        )
    except Exception as e:  # noqa: BLE001
        log.error("notify failed: %s", e)


def notify_admins(type_: str, title: str, body: str = "", link: str | None = None,
                  dedup_key: str = "", meta: dict | None = None) -> None:
    for uid in User.objects.filter(role="admin", status="active").values_list("pk", flat=True):
        notify(uid, type_, title, body, link, dedup_key=dedup_key, meta=meta)


def try_send(to: str, subject: str, text: str, reply_to: str | None = None, channel: str = "") -> bool:
    try:
        kwargs = {"reply_to": reply_to}
        if channel:
            kwargs["channel"] = channel
        send_mail(to, subject, text, **kwargs)
        return True
    except Exception as e:  # noqa: BLE001
        log.error("Email to %s failed: %s", to, e)
        return False


def admin_emails() -> list[str]:
    if settings.ADMIN_NOTIFY_EMAIL:
        return [e.strip() for e in settings.ADMIN_NOTIFY_EMAIL.split(",") if e.strip()]
    return list(User.objects.filter(role="admin", status="active").values_list("email", flat=True))


def send_all(to: list[str], subject: str, text: str, reply_to: str | None = None, channel: str = "") -> None:
    for a in to:
        try_send(a, subject, text, reply_to=reply_to, channel=channel)


def label(s) -> str:
    return f"{s.name}{f' ({s.branch_name})' if getattr(s, 'branch_name', None) else ''}, {s.city}"


def owner_recipients(s) -> list[str]:
    owner = User.objects.filter(pk=s.owner_id).first() if getattr(s, "owner_id", None) else None
    out: list[str] = []
    for e in [owner.email if owner else None, getattr(s, "email", None)]:
        if e and re.fullmatch(r"\S+@\S+\.\S+", e) and e.lower() not in out:
            out.append(e.lower())
    return out


# ---- registrations & claim school requests
def notify_registration_received(reg, owner_email: str) -> None:
    is_claim = bool(getattr(reg, "is_claim", False) or getattr(reg, "claimed_school_id", None))
    req_kind = "Claim School Request" if is_claim else "New School Registration"
    submitted_str = reg.created_at.strftime("%d %b %Y, %I:%M %p") if getattr(reg, "created_at", None) else ""
    direct_link = f"/super-admin/school-registrations?id={reg.pk}"

    # 1. Immediately create deduplicated in-app notification for all active Super Admins
    notify_admins(
        "claim.submitted" if is_claim else "registration.submitted",
        f"{req_kind}: {reg.school_name}",
        f"{reg.owner_name} submitted a {'claim request' if is_claim else 'registration'} for {reg.school_name} ({reg.city}, {reg.state}) on {submitted_str}. Status: Pending.",
        direct_link,
        dedup_key=f"reg_created:{reg.pk}",
        meta={
            "registrationId": str(reg.pk),
            "schoolId": reg.claimed_school_id or reg.school_id,
            "schoolName": reg.school_name,
            "ownerName": reg.owner_name,
            "ownerEmail": reg.owner_email or owner_email,
            "city": reg.city,
            "state": reg.state,
            "status": reg.status,
            "isClaim": is_claim,
            "submittedAt": reg.created_at.isoformat() if getattr(reg, "created_at", None) else None,
        },
    )

    # 2. Create confirmation notification for the owner as well
    if getattr(reg, "owner_id", None):
        notify(
            reg.owner_id,
            "claim.received" if is_claim else "registration.received",
            f"{req_kind} Submitted: {reg.school_name}",
            f"Your request for {reg.school_name} has been received and is pending Super Admin review.",
            "/owner/dashboard",
            dedup_key=f"owner_reg_created:{reg.pk}",
            meta={"registrationId": str(reg.pk), "schoolName": reg.school_name, "status": "pending", "isClaim": is_claim},
        )

    # 3. Emails
    try_send(owner_email, f"We received your {'claim request' if is_claim else 'school registration'} for {reg.school_name}",
             f"Hello {reg.owner_name},\n\nThank you for submitting your {'claim request' if is_claim else 'registration'} for {reg.school_name} on GurukulGateway.\n\nYour request is PENDING. Our team will review it, and we will email you at this address as soon as it is approved.\n\n- GurukulGateway")
    send_all(admin_emails(), f"{req_kind}: {reg.school_name}",
             f'{reg.owner_name} submitted a {"claim request" if is_claim else "registration"} for "{reg.school_name}" ({reg.school_type}, {reg.city}, {reg.state}).\n\nReview it:\n{FE}{direct_link}')


def notify_owner_decision(reg, decision: str) -> bool:
    owner = User.objects.filter(pk=reg.owner_id).first()
    if not owner:
        return False
    is_claim = bool(getattr(reg, "is_claim", False) or getattr(reg, "claimed_school_id", None))
    kind_label = "school claim" if is_claim else "school registration"
    note = f"\n\nNote from the admin: {reg.review_note}" if reg.review_note else ""
    in_app_titles = {
        "approved": f"{'School Claim' if is_claim else 'Registration'} Approved: {reg.school_name}",
        "rejected": f"{'School Claim' if is_claim else 'Registration'} Rejected: {reg.school_name}",
        "suspended": f"School Account Suspended: {reg.school_name}",
        "info_requested": f"Additional Information Requested: {reg.school_name}",
        "pending": f"{'School Claim' if is_claim else 'Registration'} Pending Review: {reg.school_name}",
    }
    in_app_bodies = {
        "approved": f"Your {kind_label} for {reg.school_name} has been approved. You can now manage your school profile.",
        "rejected": f"Your {kind_label} for {reg.school_name} was not approved.{(' Remarks: ' + reg.review_note) if reg.review_note else ''}",
        "suspended": f"Your account for {reg.school_name} has been suspended.{(' Remarks: ' + reg.review_note) if reg.review_note else ''}",
        "info_requested": f"Super Admin requested additional information for {reg.school_name}.{(' Remarks: ' + reg.review_note) if reg.review_note else ''}",
        "pending": f"Your {kind_label} for {reg.school_name} is under review.{(' Remarks: ' + reg.review_note) if reg.review_note else ''}",
    }
    rev_ts = reg.reviewed_at.isoformat() if getattr(reg, "reviewed_at", None) else ""
    notify(
        owner.pk,
        f"claim.{decision}" if is_claim else f"registration.{decision}",
        in_app_titles.get(decision, f"Update on {reg.school_name}"),
        in_app_bodies.get(decision, ""),
        "/owner/dashboard",
        dedup_key=f"reg_decision:{reg.pk}:{decision}:{rev_ts[:19]}",
        meta={
            "registrationId": str(reg.pk),
            "schoolId": reg.school_id or reg.claimed_school_id,
            "schoolName": reg.school_name,
            "status": decision,
            "remarks": reg.review_note or "",
            "isClaim": is_claim,
        },
    )

    bodies = {
        "approved": (f"Your school {reg.school_name} is approved", f"Good news, {reg.owner_name}!\n\n{reg.school_name} has been approved on GurukulGateway.\n\nYou can now sign in to your owner panel with your registered email ({owner.email}) and the password you chose while registering:\n{FE}/owner/login\n\nFrom the panel you can follow your registration and update your school profile.\n\n- GurukulGateway"),
        "rejected": ("Update on your school registration", f"Hello {reg.owner_name},\n\nWe could not approve the {kind_label} of {reg.school_name}.{note}\n\nIf you think this is a mistake, please reply to this email or contact our support team.\n\n- GurukulGateway"),
        "suspended": ("Your school account was suspended", f"Hello {reg.owner_name},\n\nThe account for {reg.school_name} has been suspended and the school is no longer listed.{note}\n\nPlease contact our support team to resolve this.\n\n- GurukulGateway"),
        "info_requested": (f"We need more information about {reg.school_name}", f"Hello {reg.owner_name},\n\nBefore we can approve {reg.school_name}, we need some more information.{note}\n\nPlease reply to this email with the details.\n\n- GurukulGateway"),
        "pending": ("Your registration is pending", f"Hello {reg.owner_name},\n\nThe {kind_label} of {reg.school_name} is still pending review.{note}\n\nWe will email you as soon as there is a decision.\n\n- GurukulGateway"),
    }
    subject, text = bodies[decision]
    return try_send(owner.email, subject, text)


def notify_field_changes_submitted(school, owner, records: list, batch_id: str) -> None:
    count = len(records)
    if count <= 0:
        return
    owner_name = f"{owner.first_name} {owner.last_name}".strip() if owner else "School Owner"
    field_labels = ", ".join(r.field_label for r in records[:4])
    if count > 4:
        field_labels += f" +{count - 4} more"
    admin_link = f"/super-admin/submissions?tab=pending&schoolId={school.pk}"
    notify_admins(
        "approval.field_submitted",
        f"Profile Update Pending: {school.name} ({count} field{'s' if count != 1 else ''})",
        f"{owner_name} submitted {count} changed field{'s' if count != 1 else ''} for {school.name} ({school.city}): {field_labels}.",
        admin_link,
        dedup_key=f"field_submit_admin:{school.pk}:{batch_id}",
        meta={
            "schoolId": school.pk,
            "schoolName": school.name,
            "ownerName": owner_name,
            "changedCount": count,
            "batchId": batch_id,
            "fields": [r.field_label for r in records],
        },
    )
    if owner:
        notify(
            owner.pk,
            "approval.submitted",
            f"Changes Submitted for Approval: {school.name}",
            f"{count} changed field{'s' if count != 1 else ''} ({field_labels}) sent to Super Admin for review.",
            "/owner/approvals",
            dedup_key=f"field_submit_owner:{school.pk}:{batch_id}",
            meta={"schoolId": school.pk, "schoolName": school.name, "changedCount": count, "batchId": batch_id},
        )


def notify_field_decision(school, owner_id, records: list, decision: str, remarks: str = "") -> None:
    if not owner_id or not records:
        return
    count = len(records)
    labels = ", ".join(r.field_label for r in records[:4])
    if count > 4:
        labels += f" +{count - 4} more"
    status_label = {
        "approved": "Approved",
        "rejected": "Rejected",
        "revision_requested": "Revision Requested",
    }.get(decision, decision.title())
    remark_txt = f" Remarks: {remarks}" if remarks else ""
    ids_key = ",".join(sorted(str(r.pk) for r in records))[:80]
    notify(
        owner_id,
        f"approval.{decision}",
        f"{status_label}: {school.name} ({count} field{'s' if count != 1 else ''})",
        f"{labels} — {status_label}.{remark_txt}",
        "/owner/approvals",
        dedup_key=f"field_decide:{decision}:{ids_key}",
        meta={
            "schoolId": school.pk,
            "schoolName": school.name,
            "decision": decision,
            "fields": [r.field_label for r in records],
            "remarks": remarks,
        },
    )


# ---- school listings (owner panel)
def notify_school_built(s) -> None:
    send_all(admin_emails(), f"School building started: {label(s)}", f"An owner created a new {s.type} listing.\n\nSchool: {label(s)}, {s.state}\nStatus: DRAFT (not public yet).\n\nYou will get another email when it is submitted.")
    send_all(owner_recipients(s), f"{label(s)} was created as a draft", f"Your school {label(s)} was created on GurukulGateway.\n\nNext: verify your email and phone, complete the profile, then submit it for review:\n{FE}/owner/dashboard\n\n- GurukulGateway")
    notify(s.owner_id, "school.built", "School created", f"{label(s)} is saved as a draft. Verify it, then submit for review.", "/owner/dashboard", dedup_key=f"school_built_owner:{s.pk}")
    notify_admins("school.built", "New school being built", label(s), "/super-admin/submissions?tab=new_schools", dedup_key=f"school_built_admin:{s.pk}")


def notify_verified(s, what: str) -> None:
    notify(s.owner_id, "school.verified", f"{what} verified", label(s), "/owner/dashboard")
    send_all(owner_recipients(s), f"{what} verified for {label(s)}", f"{what} was verified for {label(s)}. Once email and phone are both verified and the profile is complete you can submit it for review.\n\n- GurukulGateway")


def notify_profile_submitted(s) -> None:
    send_all(admin_emails(), f"Profile submitted for review: {label(s)}", f"A school profile was submitted for approval.\n\nSchool: {label(s)}, {s.state}\nType: {s.type}\nContact verification: email and phone verified.\n\nReview it:\n{FE}/super-admin/submissions?tab=new_schools")
    send_all(owner_recipients(s), f"We received {s.name} for review", f"Your school profile {label(s)} was submitted. It stays hidden from parents until an admin approves it. We will email you with the decision.\n\n- GurukulGateway")
    notify(s.owner_id, "school.submitted", "Submitted for review", f"{label(s)} is waiting for the admin.", "/owner/dashboard")
    notify_admins("school.submitted", "Profile waiting for review", label(s), "/super-admin/submissions?tab=new_schools")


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
    send_all(admin_emails(), f"Photo waiting for approval: {label(s)}", f"A {role} photo was uploaded for {label(s)}.\n\nReview it:\n{FE}/super-admin/photos")
    notify_admins("photo.submitted", "Photo waiting for approval", f"{role} · {label(s)}", "/super-admin/photos")


def notify_photo_decision(s, role: str, decision: str, note: str | None = None) -> None:
    send_all(owner_recipients(s), f"Your {role} photo was {decision}", f"The {role} photo for {label(s)} was {decision}.{f' Note from the admin: {note}' if note else ''}\n\n{FE}/owner/dashboard\n\n- GurukulGateway")
    notify(s.owner_id, "photo.approved" if decision == "approved" else "photo.rejected", f"Photo {decision}", f"{role} · {label(s)}{': ' + note if note else ''}", "/owner/dashboard")


def send_verify_code(s, channel: str, code: str) -> dict:
    from .email_templates_service import send_templated_email
    from .mail import send_mail_detailed
    last_res = {'sent': False, 'error': 'No recipient email found.'}
    for addr in owner_recipients(s):
        try:
            res = send_templated_email(
                key='otp',
                to_email=addr,
                context={'otp': code, 'college_name': label(s)},
            )
            if not res.get('sent'):
                res = send_mail_detailed(
                    addr,
                    f'{code} is your GurukulGateway verification code',
                    f'Your 6-digit verification code is {code}. It expires in 10 minutes. Never share this code with anyone.',
                )
            last_res = res
            if res.get('sent'):
                return res
        except Exception as exc:
            last_res = {'sent': False, 'error': str(exc)}
    return last_res
