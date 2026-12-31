"""Free Gmail App Password / VPS Mailcow / Zoho Free SMTP + POP3 email delivery (no Brevo, Resend, or Hostinger)."""
import json
import logging
import os
import re
from typing import Any, Dict, List, Optional

from django.core.cache import cache
from django.core.mail import get_connection
from django.core.mail.message import EmailMessage, EmailMultiAlternatives

from . import conf as settings

log = logging.getLogger("gurukul")
M = settings.MAIL

CACHE_KEY_SMTP = "gg_smtp_settings_v1"
CACHE_KEY_CHANNELS = "gg_mail_channels_v1"

DEFAULT_GG_MAIL_CHANNELS: List[Dict[str, Any]] = [
    {
        "key": "general",
        "label": "General Counselling Desk",
        "description": "Homepage & general school admissions counselling requests",
        "enabled": True,
        "sender_name": "Gurukul Gateway Counselling",
        "sender_email": "",
        "reply_to_email": "",
        "counsellor_emails": [],
        "smtp_mode": "inherit",
        "provider_mode": "gmail",
        "smtp_host": "",
        "smtp_port": 587,
        "smtp_user": "",
        "smtp_pass": "",
        "pop3_host": "",
        "pop3_port": 995,
        "custom": False,
    },
    {
        "key": "boarding",
        "label": "Boarding Schools Counselling",
        "description": "Residential & boarding school admission enquiries",
        "enabled": True,
        "sender_name": "Gurukul Gateway Boarding Desk",
        "sender_email": "",
        "reply_to_email": "",
        "counsellor_emails": [],
        "smtp_mode": "inherit",
        "provider_mode": "gmail",
        "smtp_host": "",
        "smtp_port": 587,
        "smtp_user": "",
        "smtp_pass": "",
        "pop3_host": "",
        "pop3_port": 995,
        "custom": False,
    },
    {
        "key": "day",
        "label": "Day Schools Counselling",
        "description": "City day school enquiries & campus visits",
        "enabled": True,
        "sender_name": "Gurukul Gateway Day Schools Desk",
        "sender_email": "",
        "reply_to_email": "",
        "counsellor_emails": [],
        "smtp_mode": "inherit",
        "provider_mode": "gmail",
        "smtp_host": "",
        "smtp_port": 587,
        "smtp_user": "",
        "smtp_pass": "",
        "pop3_host": "",
        "pop3_port": 995,
        "custom": False,
    },
    {
        "key": "play",
        "label": "Play Schools Counselling",
        "description": "Playgroup, nursery & early-learning enquiries",
        "enabled": True,
        "sender_name": "Gurukul Gateway Play Schools Desk",
        "sender_email": "",
        "reply_to_email": "",
        "counsellor_emails": [],
        "smtp_mode": "inherit",
        "provider_mode": "gmail",
        "smtp_host": "",
        "smtp_port": 587,
        "smtp_user": "",
        "smtp_pass": "",
        "pop3_host": "",
        "pop3_port": 995,
        "custom": False,
    },
    {
        "key": "profile_counselling",
        "label": "School Profile Counselling",
        "description": "Direct school profile counselling & admission forms",
        "enabled": True,
        "sender_name": "Gurukul Gateway Admissions Desk",
        "sender_email": "",
        "reply_to_email": "",
        "counsellor_emails": [],
        "smtp_mode": "inherit",
        "provider_mode": "gmail",
        "smtp_host": "",
        "smtp_port": 587,
        "smtp_user": "",
        "smtp_pass": "",
        "pop3_host": "",
        "pop3_port": 995,
        "custom": False,
    },
    {
        "key": "owners",
        "label": "School Owners & Partner Desk",
        "description": "School owner registrations, approvals & partner broadcasts",
        "enabled": True,
        "sender_name": "Gurukul Gateway Partner Desk",
        "sender_email": "",
        "reply_to_email": "",
        "counsellor_emails": [],
        "smtp_mode": "inherit",
        "provider_mode": "gmail",
        "smtp_host": "",
        "smtp_port": 587,
        "smtp_user": "",
        "smtp_pass": "",
        "pop3_host": "",
        "pop3_port": 995,
        "custom": False,
    },
    {
        "key": "otp_auth",
        "label": "OTP & Account Security",
        "description": "Verification OTPs, password resets & email security alerts",
        "enabled": True,
        "sender_name": "Gurukul Gateway Security",
        "sender_email": "",
        "reply_to_email": "",
        "counsellor_emails": [],
        "smtp_mode": "inherit",
        "provider_mode": "gmail",
        "smtp_host": "",
        "smtp_port": 587,
        "smtp_user": "",
        "smtp_pass": "",
        "pop3_host": "",
        "pop3_port": 995,
        "custom": False,
    },
]


def _sanitize_email_list(raw: Any) -> List[str]:
    if isinstance(raw, str):
        parts = re.split(r"[,;\n\r]+", raw)
    elif isinstance(raw, list):
        parts = [str(x or "") for x in raw]
    else:
        parts = []
    out: List[str] = []
    seen = set()
    for p in parts:
        addr = p.strip()
        low = addr.lower()
        if _is_valid_email(addr) and low not in seen:
            seen.add(low)
            out.append(addr)
    return out


def _is_valid_email(addr: str) -> bool:
    return bool(re.match(r'^[^@\s]+@[^@\s]+\.[^@\s]+$', (addr or '').strip()))


def get_smtp_settings() -> Dict[str, Any]:
    """Read cached DB-backed Free Gmail App Password / Custom SMTP configuration from SiteSetting('smtp_settings_v1')."""
    from .cache_epoch import get_cache_epoch
    ck = f"{CACHE_KEY_SMTP}:{get_cache_epoch()}"
    cached = cache.get(ck)
    if isinstance(cached, dict) and cached:
        return dict(cached)
    raw: Dict[str, Any] = {}
    try:
        from .models import SiteSetting
        row = SiteSetting.objects.filter(pk='smtp_settings_v1').first()
        if row and row.value:
            parsed = json.loads(row.value)
            if isinstance(parsed, dict):
                raw = parsed
    except Exception:
        raw = {}
    pm = str(raw.get("provider_mode") or "gmail").strip().lower()
    if pm not in ("gmail", "smtp"):
        pm = "gmail"
    res = {
        "provider_mode": pm,
        "smtp_host": str(raw.get("smtp_host") or ("smtp.gmail.com" if pm == "gmail" else "")).strip(),
        "smtp_port": int(raw.get("smtp_port") or 587),
        "smtp_user": str(raw.get("smtp_user") or "").strip(),
        "smtp_pass": str(raw.get("smtp_pass") or "").replace(" ", "").strip(),
        "pop3_host": str(raw.get("pop3_host") or "pop.gmail.com").strip(),
        "pop3_port": int(raw.get("pop3_port") or 995),
        "sender_email": str(raw.get("sender_email") or "").strip(),
        "reply_to_email": str(raw.get("reply_to_email") or "").strip(),
        "sender_name": str(raw.get("sender_name") or "Gurukul Gateway").strip(),
    }
    cache.set(ck, res, timeout=120)
    return dict(res)


def save_smtp_settings(data: Dict[str, Any]) -> Dict[str, Any]:
    """Persist Super Admin Free Gmail App Password / SMTP & POP3 configuration in SiteSetting."""
    from .models import SiteSetting
    cur = get_smtp_settings()
    if "provider_mode" in data:
        pm = str(data.get("provider_mode") or "gmail").strip().lower()
        if pm in ("gmail", "smtp"):
            cur["provider_mode"] = pm
            if pm == "gmail" and not str(data.get("smtp_host") or "").strip():
                cur["smtp_host"] = "smtp.gmail.com"
                cur["smtp_port"] = 587
                cur["pop3_host"] = "pop.gmail.com"
                cur["pop3_port"] = 995
    for k in ("smtp_host", "smtp_user", "pop3_host", "sender_email", "reply_to_email", "sender_name"):
        if k in data:
            cur[k] = str(data.get(k) or "").strip()
    if "smtp_port" in data:
        try:
            cur["smtp_port"] = max(1, min(65535, int(data["smtp_port"] or 587)))
        except (TypeError, ValueError):
            pass
    if "pop3_port" in data:
        try:
            cur["pop3_port"] = max(1, min(65535, int(data["pop3_port"] or 995)))
        except (TypeError, ValueError):
            pass
    raw_pass = str(data.get("smtp_pass") or "").strip()
    if raw_pass and raw_pass != "********":
        cur["smtp_pass"] = raw_pass.replace(" ", "").strip()
    elif data.get("clear_smtp_pass"):
        cur["smtp_pass"] = ""
    SiteSetting.objects.update_or_create(
        key="smtp_settings_v1",
        defaults={
            "value": json.dumps(cur),
            "note": "Super Admin Free Gmail App Password & SMTP/POP3 mail configuration",
        },
    )
    from .cache_epoch import bump_cache_epoch
    bump_cache_epoch()
    cache.delete(CACHE_KEY_SMTP)
    return cur


def _normalize_channel_item(raw: Dict[str, Any], base: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    b = dict(base or {})
    key = re.sub(r"[^a-z0-9_]+", "_", str(raw.get("key") or b.get("key") or "").strip().lower()).strip("_")
    pm = str(raw.get("provider_mode") or b.get("provider_mode") or "gmail").strip().lower()
    if pm not in ("gmail", "smtp"):
        pm = "gmail"
    sm = str(raw.get("smtp_mode") or b.get("smtp_mode") or "inherit").strip().lower()
    if sm not in ("inherit", "custom"):
        sm = "inherit"
    try:
        smtp_port = max(1, min(65535, int(raw.get("smtp_port") if raw.get("smtp_port") not in (None, "") else (b.get("smtp_port") or 587))))
    except (TypeError, ValueError):
        smtp_port = 587
    try:
        pop3_port = max(1, min(65535, int(raw.get("pop3_port") if raw.get("pop3_port") not in (None, "") else (b.get("pop3_port") or 995))))
    except (TypeError, ValueError):
        pop3_port = 995
    if raw.get("clear_smtp_pass"):
        smtp_pass = ""
    elif raw.get("smtp_pass") and str(raw.get("smtp_pass")).strip() not in ("", "********"):
        smtp_pass = str(raw["smtp_pass"]).replace(" ", "").strip()
    else:
        smtp_pass = str(b.get("smtp_pass") or "").replace(" ", "").strip()
    c_emails = (
        _sanitize_email_list(raw.get("counsellor_emails"))
        if "counsellor_emails" in raw
        else list(b.get("counsellor_emails") or [])
    )
    return {
        "key": key or "custom_channel",
        "label": str(raw.get("label") or b.get("label") or key or "Custom Channel").strip()[:80],
        "description": str(raw.get("description") if "description" in raw else (b.get("description") or "")).strip()[:200],
        "enabled": bool(raw["enabled"]) if "enabled" in raw else bool(b.get("enabled", True)),
        "sender_name": str(raw.get("sender_name") if "sender_name" in raw else (b.get("sender_name") or "Gurukul Gateway")).strip()[:100],
        "sender_email": str(raw.get("sender_email") if "sender_email" in raw else (b.get("sender_email") or "")).strip()[:160],
        "reply_to_email": str(raw.get("reply_to_email") if "reply_to_email" in raw else (b.get("reply_to_email") or "")).strip()[:160],
        "counsellor_emails": c_emails,
        "smtp_mode": sm,
        "provider_mode": pm,
        "smtp_host": str(raw.get("smtp_host") if "smtp_host" in raw else (b.get("smtp_host") or "")).strip()[:160],
        "smtp_port": smtp_port,
        "smtp_user": str(raw.get("smtp_user") if "smtp_user" in raw else (b.get("smtp_user") or "")).strip()[:160],
        "smtp_pass": smtp_pass,
        "pop3_host": str(raw.get("pop3_host") if "pop3_host" in raw else (b.get("pop3_host") or "")).strip()[:160],
        "pop3_port": pop3_port,
        "custom": bool(b.get("custom", True)) if base else True,
    }


def get_mail_channels() -> List[Dict[str, Any]]:
    from .cache_epoch import get_cache_epoch
    ck = f"{CACHE_KEY_CHANNELS}:{get_cache_epoch()}"
    cached = cache.get(ck)
    if isinstance(cached, list) and cached:
        return [dict(item) for item in cached]
    saved_raw: Any = []
    try:
        from .models import SiteSetting
        row = SiteSetting.objects.filter(pk="mail_channels_v1").first()
        if row and row.value:
            parsed = json.loads(row.value)
            if isinstance(parsed, dict):
                saved_raw = parsed.get("channels", [])
            elif isinstance(parsed, list):
                saved_raw = parsed
    except Exception:
        saved_raw = []
    saved_map: Dict[str, Dict[str, Any]] = {}
    if isinstance(saved_raw, list):
        for item in saved_raw:
            if isinstance(item, dict) and item.get("key"):
                k = re.sub(r"[^a-z0-9_]+", "_", str(item["key"]).strip().lower()).strip("_")
                if k:
                    saved_map[k] = item
    result: List[Dict[str, Any]] = []
    seen = set()
    for d in DEFAULT_GG_MAIL_CHANNELS:
        k = d["key"]
        seen.add(k)
        merged = _normalize_channel_item(saved_map.get(k, {}), base=d)
        merged["custom"] = False
        result.append(merged)
    for k, item in saved_map.items():
        if k not in seen:
            norm = _normalize_channel_item(item, base={"key": k, "custom": True})
            norm["custom"] = True
            result.append(norm)
            seen.add(k)
    cache.set(ck, result, timeout=120)
    return [dict(item) for item in result]


def save_mail_channels(payload: Dict[str, Any]) -> List[Dict[str, Any]]:
    from .models import SiteSetting
    current = {c["key"]: c for c in get_mail_channels()}
    builtin_keys = {d["key"] for d in DEFAULT_GG_MAIL_CHANNELS}

    delete_key = re.sub(r"[^a-z0-9_]+", "_", str(payload.get("delete_key") or "").strip().lower()).strip("_")
    if delete_key and delete_key in current and delete_key not in builtin_keys:
        current.pop(delete_key, None)
    elif isinstance(payload.get("channels"), list):
        for item in payload["channels"]:
            if not isinstance(item, dict):
                continue
            k = re.sub(r"[^a-z0-9_]+", "_", str(item.get("key") or "").strip().lower()).strip("_")
            if not k:
                continue
            base = current.get(k) or {"key": k, "custom": k not in builtin_keys}
            norm = _normalize_channel_item(item, base=base)
            norm["custom"] = k not in builtin_keys
            current[k] = norm
    elif isinstance(payload.get("channel"), dict):
        item = payload["channel"]
        k = re.sub(r"[^a-z0-9_]+", "_", str(item.get("key") or item.get("label") or "").strip().lower()).strip("_")
        if k:
            base = current.get(k) or {"key": k, "custom": k not in builtin_keys}
            norm = _normalize_channel_item(item, base=base)
            norm["custom"] = k not in builtin_keys
            current[k] = norm

    ordered: List[Dict[str, Any]] = []
    for d in DEFAULT_GG_MAIL_CHANNELS:
        if d["key"] in current:
            ordered.append(current[d["key"]])
    for k, val in current.items():
        if k not in builtin_keys:
            ordered.append(val)

    SiteSetting.objects.update_or_create(
        key="mail_channels_v1",
        defaults={
            "value": json.dumps({"channels": ordered}),
            "note": "Per-counselling stream mailboxes and routing configuration",
        },
    )
    from .cache_epoch import bump_cache_epoch
    bump_cache_epoch()
    cache.delete(CACHE_KEY_CHANNELS)
    return ordered


def public_mail_channels_list() -> List[Dict[str, Any]]:
    global_cfg = _resolve_mail_cfg()
    out: List[Dict[str, Any]] = []
    for ch in get_mail_channels():
        eff = _resolve_mail_cfg(channel=ch["key"]) if ch.get("enabled") else global_cfg
        out.append({
            "key": ch["key"],
            "label": ch["label"],
            "description": ch.get("description") or "",
            "enabled": bool(ch.get("enabled", True)),
            "sender_name": ch.get("sender_name") or "",
            "sender_email": ch.get("sender_email") or "",
            "reply_to_email": ch.get("reply_to_email") or "",
            "effective_sender_email": eff.get("sender_email") or global_cfg.get("sender_email") or "",
            "counsellor_emails": list(ch.get("counsellor_emails") or []),
            "smtp_mode": ch.get("smtp_mode") or "inherit",
            "provider_mode": ch.get("provider_mode") or "gmail",
            "smtp_host": ch.get("smtp_host") or "",
            "smtp_port": int(ch.get("smtp_port") or 587),
            "smtp_user": ch.get("smtp_user") or "",
            "has_smtp_password": bool(ch.get("smtp_pass")),
            "pop3_host": ch.get("pop3_host") or "",
            "pop3_port": int(ch.get("pop3_port") or 995),
            "custom": bool(ch.get("custom", False)),
            "configured": bool(eff.get("smtp_host") and eff.get("smtp_user") and eff.get("smtp_pass")),
        })
    return out


def get_channel_counsellor_emails(channel: str = "") -> List[str]:
    ck = (channel or "").strip().lower()
    if not ck:
        return []
    for ch in get_mail_channels():
        if ch["key"] == ck and ch.get("enabled"):
            return list(ch.get("counsellor_emails") or [])
    return []


def resolve_gg_counselling_channel(
    school=None,
    school_type: str = "",
    source_page: str = "",
    is_profile: bool = False,
) -> str:
    hay_parts = [school_type or "", source_page or ""]
    if school is not None:
        hay_parts.extend([
            str(getattr(school, "school_type", "") or ""),
            str(getattr(school, "type", "") or ""),
            str(getattr(school, "category", "") or ""),
            str(getattr(school, "name", "") or ""),
        ])
    hay = " ".join(hay_parts).lower()
    if any(tok in hay for tok in ("play school", "playschool", "pre-school", "preschool", "montessori", "kindergarten")):
        return "play"
    if "day school" in hay or (school_type or "").strip().lower() == "day":
        return "day"
    if "boarding" in hay or "residential" in hay:
        return "boarding"
    if is_profile or school is not None:
        return "profile_counselling"
    return "general"


def _resolve_mail_cfg(channel: str = "") -> Dict[str, Any]:
    db_smtp = get_smtp_settings()
    smtp_pass = (
        db_smtp["smtp_pass"]
        or os.environ.get("SMTP_PASS")
        or os.environ.get("SMTP_PASSWORD")
        or os.environ.get("EMAIL_HOST_PASSWORD")
        or M.get("SMTP_PASS")
        or ""
    ).replace(" ", "").strip()

    smtp_user = (
        db_smtp["smtp_user"]
        or os.environ.get("SMTP_USER")
        or os.environ.get("EMAIL_HOST_USER")
        or M.get("SMTP_USER")
        or ""
    ).strip()
    smtp_host = (
        db_smtp["smtp_host"]
        or os.environ.get("SMTP_HOST")
        or os.environ.get("EMAIL_HOST")
        or M.get("SMTP_HOST")
        or ""
    ).strip()
    if not smtp_host and db_smtp["provider_mode"] == "gmail" and smtp_user:
        smtp_host = "smtp.gmail.com"
    smtp_port = int(db_smtp["smtp_port"] or os.environ.get("SMTP_PORT") or os.environ.get("EMAIL_PORT") or M.get("SMTP_PORT") or 587)

    raw_from = (
        db_smtp["sender_email"]
        or os.environ.get("MAIL_FROM")
        or M.get("MAIL_FROM")
        or smtp_user
        or "info@gurukulgateway.com"
    ).strip()
    sender_name = (db_smtp["sender_name"] or os.environ.get("MAIL_FROM_NAME") or "Gurukul Gateway").strip()
    sender_email = raw_from
    if "<" in sender_email and ">" in sender_email:
        sender_name = sender_email.split("<")[0].strip() or sender_name
        sender_email = sender_email.split("<")[1].split(">")[0].strip()

    reply_to = (db_smtp["reply_to_email"] or os.environ.get("MAIL_REPLY_TO") or M.get("MAIL_REPLY_TO") or sender_email or smtp_user or "info@gurukulgateway.com").strip()

    cfg: Dict[str, Any] = {
        "provider_mode": db_smtp["provider_mode"],
        "smtp_host": smtp_host,
        "smtp_port": smtp_port,
        "smtp_user": smtp_user,
        "smtp_pass": smtp_pass,
        "pop3_host": db_smtp["pop3_host"],
        "pop3_port": db_smtp["pop3_port"],
        "sender_name": sender_name,
        "sender_email": sender_email,
        "reply_to_email": db_smtp["reply_to_email"] or sender_email,
        "from_header": f"{sender_name} <{sender_email}>",
        "reply_to": reply_to,
        "channel": "",
        "channel_label": "Global Default",
        "counsellor_emails": [],
    }
    chan_key = (channel or "").strip().lower()
    if chan_key:
        ch = next((c for c in get_mail_channels() if c["key"] == chan_key and c.get("enabled")), None)
        if ch:
            cfg["channel"] = ch["key"]
            cfg["channel_label"] = ch["label"]
            cfg["counsellor_emails"] = list(ch.get("counsellor_emails") or [])
            if ch.get("smtp_mode") == "custom" and ch.get("smtp_host") and ch.get("smtp_user") and ch.get("smtp_pass"):
                cfg["provider_mode"] = ch.get("provider_mode") or cfg["provider_mode"]
                cfg["smtp_host"] = ch["smtp_host"]
                cfg["smtp_port"] = int(ch.get("smtp_port") or 587)
                cfg["smtp_user"] = ch["smtp_user"]
                cfg["smtp_pass"] = ch["smtp_pass"]
                if ch.get("pop3_host"):
                    cfg["pop3_host"] = ch["pop3_host"]
                    cfg["pop3_port"] = int(ch.get("pop3_port") or 995)
            elif ch.get("smtp_mode") == "custom" and ch.get("pop3_host"):
                cfg["pop3_host"] = ch["pop3_host"]
                cfg["pop3_port"] = int(ch.get("pop3_port") or 995)
            if _is_valid_email(ch.get("sender_email") or ""):
                cfg["sender_email"] = ch["sender_email"].strip()
            elif ch.get("smtp_mode") == "custom" and _is_valid_email(ch.get("smtp_user") or ""):
                cfg["sender_email"] = ch["smtp_user"].strip()
            if (ch.get("sender_name") or "").strip():
                cfg["sender_name"] = ch["sender_name"].strip()
            if _is_valid_email(ch.get("reply_to_email") or ""):
                cfg["reply_to_email"] = ch["reply_to_email"].strip()
                cfg["reply_to"] = ch["reply_to_email"].strip()
            elif _is_valid_email(ch.get("sender_email") or ""):
                cfg["reply_to_email"] = cfg["sender_email"]
                cfg["reply_to"] = cfg["sender_email"]
            cfg["from_header"] = f'{cfg["sender_name"]} <{cfg["sender_email"]}>'
    return cfg


def get_mail_provider_status() -> Dict[str, Any]:
    """Return safe, non-secret diagnostics for Super Admin Free Gmail / SMTP / POP3 Dashboard."""
    cfg = _resolve_mail_cfg()
    has_smtp = bool(cfg["smtp_host"] and cfg["smtp_user"] and cfg["smtp_pass"])
    is_gmail = has_smtp and "gmail" in (cfg["smtp_host"] or "").lower()
    active = "gmail" if is_gmail else ("smtp" if has_smtp else "none")
    configured = has_smtp
    hint = (
        f'Active provider: FREE {active.upper()} SMTP ({cfg["smtp_host"]}:{cfg["smtp_port"]}) + POP3 ({cfg["pop3_host"]}:{cfg["pop3_port"]}) — Sender: {cfg["sender_name"]} <{cfg["sender_email"]}>'
        if has_smtp
        else "Configure Free Gmail App Password (smtp.gmail.com:587 + pop.gmail.com:995) or Custom Free SMTP below."
    )
    return {
        "configured": configured,
        "active_provider": active,
        "provider_mode": cfg["provider_mode"],
        "sender_email": cfg["sender_email"],
        "reply_to_email": cfg["reply_to_email"],
        "sender_name": cfg["sender_name"],
        "smtp_host": cfg["smtp_host"],
        "smtp_port": cfg["smtp_port"],
        "smtp_user": cfg["smtp_user"],
        "has_smtp_password": bool(cfg["smtp_pass"]),
        "pop3_host": cfg["pop3_host"],
        "pop3_port": cfg["pop3_port"],
        "providers": {
            "smtp": has_smtp,
            "gmail": is_gmail,
            "pop3": bool(cfg["pop3_host"] and cfg["smtp_user"] and cfg["smtp_pass"]),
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
    channel: str = "",
) -> Dict[str, Any]:
    kwargs: Dict[str, Any] = {"to": to, "subject": subject, "text": text, "reply_to": reply_to, "html": html}
    if channel:
        kwargs["channel"] = channel
    res = _send_mail_detailed_impl(**kwargs)
    _notify_mail_event(res, (to or "").strip(), subject)
    return res


def _send_mail_detailed_impl(
    to: str,
    subject: str,
    text: str,
    reply_to: Optional[str] = None,
    html: Optional[str] = None,
    channel: str = "",
) -> Dict[str, Any]:
    recipient = (to or "").strip()
    if not _is_valid_email(recipient):
        return {
            "sent": False,
            "mode": "invalid_recipient",
            "provider": "none",
            "error": f'Invalid recipient email address: "{recipient}"',
        }

    cfg = _resolve_mail_cfg(channel=channel)
    rep_addr = (reply_to or cfg["reply_to"] or "").strip()
    rep = [rep_addr] if rep_addr and _is_valid_email(rep_addr) else []

    if not settings.IS_PROD:
        print(f"[mail:dev] to={recipient}\n  subject={subject}\n  reply_to={rep_addr}", flush=True)

    errors = []
    if cfg["smtp_host"] and cfg["smtp_user"] and cfg["smtp_pass"]:
        primary_port = int(cfg["smtp_port"])
        ports_to_try = [primary_port]
        if primary_port == 587:
            ports_to_try.append(465)
        elif primary_port == 465:
            ports_to_try.append(587)
        is_gmail = "gmail" in (cfg["smtp_host"] or "").lower()
        provider_label = "gmail" if is_gmail else "smtp"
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
                return {
                    "sent": True,
                    "mode": "sent",
                    "provider": provider_label,
                    "sender_email": cfg["sender_email"],
                    "channel": cfg.get("channel") or "global",
                    "status": 250,
                    "error": "",
                }
            except Exception as exc:
                errors.append(f'SMTP error ({cfg["smtp_host"]}:{port}): {exc}')

    if errors:
        combined = " | ".join(errors)
        log.warning("Email delivery failed to %s: %s", recipient, combined)
        return {"sent": False, "mode": "failed", "provider": "smtp", "error": combined}

    err = "No Free SMTP / Gmail credentials configured (set smtp.gmail.com, username & 16-char App Password)."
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


def send_mail(
    to: str,
    subject: str,
    text: str,
    reply_to: Optional[str] = None,
    html: Optional[str] = None,
    channel: str = "",
) -> None:
    kwargs: Dict[str, Any] = {"to": to, "subject": subject, "text": text, "reply_to": reply_to, "html": html}
    if channel:
        kwargs["channel"] = channel
    res = send_mail_detailed(**kwargs)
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
