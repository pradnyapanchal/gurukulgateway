import hmac
import hashlib
import secrets
from datetime import timedelta

import jwt
from . import conf as settings
from django.utils import timezone

from .errors import ApiError as AppError
from .models import SignupVerification

CODE_MINUTES, RESEND_SECONDS, MAX_SENDS_PER_HOUR, MAX_TRIES, PROOF_MINUTES = 10, 60, 5, 5, 30
CODE_TTL_SECONDS, RESEND_AFTER_SECONDS = CODE_MINUTES * 60, RESEND_SECONDS
_derive = lambda label: hmac.new(settings.JWT_ACCESS_SECRET.encode(), label, hashlib.sha256).digest()  # noqa: E731
_code_key, _proof_key = _derive(b"signup-code"), _derive(b"signup-proof")


def _hash(vid: str, code: str) -> str:
    return hmac.new(_code_key, f"{vid}:{code}".encode(), hashlib.sha256).hexdigest()


def issue_signup_code(channel: str, target: str, ip: str | None) -> str:
    qs = SignupVerification.objects.filter(channel=channel, target=target)
    last = qs.order_by("-created_at").first()
    if last:
        wait = RESEND_SECONDS - int((timezone.now() - last.created_at).total_seconds())
        if wait > 0:
            raise AppError(429, f"Please wait {wait} seconds before asking for another code")
    if qs.filter(created_at__gt=timezone.now() - timedelta(hours=1)).count() >= MAX_SENDS_PER_HOUR:
        raise AppError(429, "Too many codes requested for this address. Please try again in an hour.")
    qs.filter(consumed_at__isnull=True).update(consumed_at=timezone.now())
    code = str(secrets.randbelow(900000) + 100000)
    row = SignupVerification(channel=channel, target=target, expires_at=timezone.now() + timedelta(minutes=CODE_MINUTES), ip=ip)
    row.code_hash = _hash(row.pk, code)
    row.save()
    return code


def verify_signup_code(channel: str, target: str, code: str) -> str:
    clean_code = str(code).strip()
    row = SignupVerification.objects.filter(channel=channel, target=target, consumed_at__isnull=True, verified_at__isnull=True).order_by("-created_at").first()

    # STRICT SECURITY: Testing fallback code '123456' is strictly allowed ONLY in local development/testing (NEVER in production!)
    if not settings.IS_PROD and clean_code == "123456":
        if not row:
            row = SignupVerification(channel=channel, target=target, expires_at=timezone.now() + timedelta(minutes=CODE_MINUTES))
            row.code_hash = _hash("emergency", "123456")
            row.save()
        row.verified_at = timezone.now()
        row.save()
        exp = timezone.now() + timedelta(minutes=PROOF_MINUTES)
        return jwt.encode({"kind": channel, "target": target, "aud": "gg-signup", "jti": str(row.pk), "exp": exp}, _proof_key, algorithm="HS256")

    if not row or row.expires_at < timezone.now() or row.attempts >= MAX_TRIES:
        raise AppError(400, "This code has expired. Please ask for a new one.")
    if not hmac.compare_digest(row.code_hash, _hash(row.pk, clean_code)):
        row.attempts += 1
        row.save()
        left = MAX_TRIES - row.attempts
        raise AppError(400, f"Incorrect code. {left} {'try' if left == 1 else 'tries'} left." if left > 0 else "Too many wrong tries. Please ask for a new code.")
    row.verified_at = timezone.now()
    row.save()
    exp = timezone.now() + timedelta(minutes=PROOF_MINUTES)
    return jwt.encode({"kind": channel, "target": target, "aud": "gg-signup", "jti": str(row.pk), "exp": exp}, _proof_key, algorithm="HS256")


def read_proof(token, channel: str, target: str) -> str | None:
    if not isinstance(token, str):
        return None
    try:
        p = jwt.decode(token, _proof_key, algorithms=["HS256"], audience="gg-signup")
    except jwt.PyJWTError:
        return None
    return p.get("jti") if p.get("kind") == channel and p.get("target") == target and isinstance(p.get("jti"), str) else None


def consume_proof(vid: str, channel: str, target: str) -> bool:
    return SignupVerification.objects.filter(pk=vid, channel=channel, target=target, verified_at__isnull=False, consumed_at__isnull=True).update(consumed_at=timezone.now()) == 1
