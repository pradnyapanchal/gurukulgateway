import base64
import hashlib
import hmac
import random
import secrets
from datetime import timedelta
from django.conf import settings
from django.utils import timezone
from .models import Captcha

# Non-confusable alphanumeric characters: omitted O, 0, I, 1, L to ensure high readability
CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
LENGTH = 6
TTL = 300  # 5 minutes

_key = hmac.new(settings.JWT_ACCESS_SECRET.encode(), b"captcha-answer", hashlib.sha256).digest()
_rnd = random.SystemRandom()


def _hash(cid: str, answer: str) -> str:
    return hmac.new(_key, f"{cid}:{answer.strip().upper()}".encode(), hashlib.sha256).hexdigest()


def _between(a: int, b: int) -> int:
    return _rnd.randint(a, b)


def draw_svg(text: str) -> str:
    # 260x44 aspect ratio matches the form input container perfectly so text is never squashed or stretched
    W, H, hue = 260, 44, _between(0, 359)
    out = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" preserveAspectRatio="none">',
        f'<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl({hue},65%,95%)"/><stop offset="1" stop-color="hsl({(hue + 45) % 360},65%,88%)"/></linearGradient></defs>',
        f'<rect width="{W}" height="{H}" fill="url(#g)"/>',
    ]
    # Smooth subtle security curves
    for _ in range(3):
        out.append(
            f'<path d="M0 {_between(8, H - 8)} Q{_between(40, 90)} {_between(0, H)} {_between(120, 180)} {_between(0, H)} T{W} {_between(8, H - 8)}" stroke="hsl({_between(0, 359)},50%,45%)" stroke-width="{_between(1, 2)}" fill="none" opacity="0.55"/>'
        )
    # Evenly distribute characters across the full width
    step = (W - 28) / len(text)
    for i, ch in enumerate(text):
        x = 14 + i * step + _between(-2, 2)
        y = 31 + _between(-2, 2)
        out.append(
            f'<text transform="translate({x} {y}) rotate({_between(-10, 10)})" font-size="{_between(24, 28)}" font-weight="700" font-family="system-ui, -apple-system, Segoe UI, Roboto, sans-serif" fill="hsl({_between(0, 359)},75%,{_between(20, 32)}%)">{ch}</text>'
        )
    # Background security confetti dots
    for _ in range(25):
        out.append(
            f'<circle cx="{_between(0, W)}" cy="{_between(0, H)}" r="{_between(1, 2)}" fill="hsl({_between(0, 359)},45%,45%)" opacity="0.45"/>'
        )
    out.append("</svg>")
    return "".join(out)


def issue_captcha() -> dict:
    answer = "".join(_rnd.choice(CHARS) for _ in range(LENGTH))
    cid = secrets.token_hex(16)
    Captcha.objects.create(cid=cid, answer_hash=_hash(cid, answer), expires_at=timezone.now() + timedelta(seconds=TTL))
    return {"id": cid, "image": "data:image/svg+xml;base64," + base64.b64encode(draw_svg(answer).encode()).decode(), "expiresInSeconds": TTL}


def consume_captcha(cid, answer) -> bool:
    """Checks the answer and burns the challenge in the same step, right or wrong."""
    import re
    if not isinstance(cid, str) or not isinstance(answer, str) or not re.fullmatch(r"[a-f0-9]{32}", cid):
        return False
    n = Captcha.objects.filter(cid=cid, used_at__isnull=True, expires_at__gt=timezone.now()).update(used_at=timezone.now())
    if not n:
        return False
    row = Captcha.objects.get(cid=cid)
    return hmac.compare_digest(row.answer_hash, _hash(cid, answer))
