import base64
import hashlib
import hmac
import math
import random
import secrets
from datetime import timedelta
from django.conf import settings
from django.utils import timezone
from .models import Captcha

# Non-confusable alphanumeric characters: omitted O, 0, I, 1, L to ensure human readability while defeating bots
CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
LENGTH = 6
TTL = 300  # 5 minutes

FONTS = [
    "system-ui, -apple-system, sans-serif",
    "Arial, Helvetica, sans-serif",
    "Trebuchet MS, sans-serif",
    "Verdana, Geneva, sans-serif",
    "Georgia, serif",
]

_key = hmac.new(settings.JWT_ACCESS_SECRET.encode(), b"captcha-answer", hashlib.sha256).digest()
_rnd = random.SystemRandom()


def _hash(cid: str, answer: str) -> str:
    return hmac.new(_key, f"{cid}:{answer.strip().upper()}".encode(), hashlib.sha256).hexdigest()


def _between(a: int, b: int) -> int:
    return _rnd.randint(a, b)


def draw_svg(text: str) -> str:
    """Generates an enhanced anti-bot CAPTCHA:
    - Sinusoidal undulating baseline to defeat linear OCR bounding boxes.
    - Intersecting foreground strike-through lines that slice through characters to prevent contour segmentation.
    - Varying font families, weights, and rotation angles (-18deg to +18deg).
    - Multi-hue gradient and color noise speckles to disrupt automated binarization/thresholding.
    - Native 260x44 aspect ratio with preserveAspectRatio='none' to fill 100% of the container with zero gutters.
    """
    W, H, hue = 260, 44, _between(0, 359)
    out = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" preserveAspectRatio="none">',
        f'<defs><linearGradient id="bg_grad" x1="0" y1="0" x2="1" y2="1">'
        f'<stop offset="0%" stop-color="hsl({hue},60%,94%)"/>'
        f'<stop offset="50%" stop-color="hsl({(hue + 30) % 360},65%,90%)"/>'
        f'<stop offset="100%" stop-color="hsl({(hue + 75) % 360},60%,85%)"/>'
        f'</linearGradient></defs>',
        f'<rect width="{W}" height="{H}" fill="url(#bg_grad)"/>',
    ]

    # Background security noise curves
    for _ in range(4):
        p1 = f"{_between(0, 30)} {_between(4, H - 4)}"
        c1 = f"{_between(35, 100)} {_between(0, H)}"
        c2 = f"{_between(105, 175)} {_between(0, H)}"
        p2 = f"{_between(180, W)} {_between(4, H - 4)}"
        color = f"hsl({_between(0, 359)},55%,60%)"
        out.append(f'<path d="M{p1} C{c1} {c2} {p2}" stroke="{color}" stroke-width="{_between(1, 2)}" fill="none" opacity="0.6"/>')

    # Security confetti dots (background layer)
    for _ in range(30):
        cx, cy, r = _between(2, W - 2), _between(2, H - 2), _between(1, 2)
        out.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="hsl({_between(0, 359)},50%,45%)" opacity="0.5"/>')

    # Characters with undulating sinusoidal baseline, variable fonts, and anti-OCR rotation
    step = (W - 28) / len(text)
    for i, ch in enumerate(text):
        x = 14 + i * step + _between(-2, 2)
        # Sinusoidal wave baseline shift
        y = 28 + int(5.5 * math.sin(i * 1.3 + 0.4)) + _between(-2, 2)
        rot = _between(-18, 18)
        font = _rnd.choice(FONTS)
        color = f"hsl({_between(0, 359)},80%,{_between(18, 30)}%)"
        size = _between(25, 29)
        weight = _rnd.choice(["700", "800", "900"])
        out.append(
            f'<text transform="translate({x} {y}) rotate({rot})" font-size="{size}" font-weight="{weight}" '
            f'font-family="{font}" fill="{color}">{ch}</text>'
        )

    # Foreground anti-OCR strike-through curves that cut directly across character strokes
    for _ in range(2):
        y_start = _between(14, 30)
        y_end = _between(14, 30)
        ctrl_y = _between(6, H - 6)
        out.append(
            f'<path d="M0 {y_start} Q{_between(60, 190)} {ctrl_y} {W} {y_end}" '
            f'stroke="hsl({_between(0, 359)},70%,38%)" stroke-width="1.8" fill="none" opacity="0.75"/>'
        )

    # Additional fine foreground noise
    for _ in range(15):
        cx, cy, r = _between(5, W - 5), _between(5, H - 5), 1
        out.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="hsl({_between(0, 359)},60%,35%)" opacity="0.45"/>')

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
