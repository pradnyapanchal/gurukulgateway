import base64
import hashlib
import hmac
import secrets
from datetime import timedelta
from random import SystemRandom

from . import conf as settings
from django.utils import timezone

from .models import Captcha

_rnd = SystemRandom()
CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"  # no 0/O, 1/I/L look-alikes
LENGTH, TTL = 6, 300
_key = hmac.new(settings.JWT_ACCESS_SECRET.encode(), b"captcha-answer", hashlib.sha256).digest()


def _hash(cid: str, answer: str) -> str:
    return hmac.new(_key, f"{cid}:{answer.strip().upper()}".encode(), hashlib.sha256).hexdigest()


def _between(a: int, b: int) -> int:
    return _rnd.randint(a, b)


def draw_svg(text: str) -> str:
    W, H, hue = 220, 76, _between(0, 359)
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" preserveAspectRatio="none">',
           f'<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl({hue},70%,93%)"/><stop offset="1" stop-color="hsl({(hue + 70) % 360},70%,85%)"/></linearGradient></defs>',
           f'<rect width="{W}" height="{H}" fill="url(#g)"/>']
    for _ in range(5):
        out.append(f'<path d="M{_between(0, 40)} {_between(5, H - 5)} C{_between(40, 100)} {_between(0, H)} {_between(100, 160)} {_between(0, H)} {_between(170, W)} {_between(5, H - 5)}" stroke="hsl({_between(0, 359)},60%,55%)" stroke-width="{_between(1, 2)}" fill="none" opacity="0.55"/>')
    step = (W - 20) / len(text)
    for i, ch in enumerate(text):
        x, y = 10 + i * step + _between(-2, 2), 52 + _between(-6, 6)
        out.append(f'<text transform="translate({x} {y}) rotate({_between(-25, 25)}) skewX({_between(-12, 12)})" font-size="{_between(38, 48)}" font-weight="700" font-family="\'Courier New\',Courier,monospace" fill="hsl({_between(0, 359)},65%,{_between(20, 36)}%)">{ch}</text>')
    for _ in range(3):
        out.append(f'<path d="M0 {_between(15, H - 15)} Q{_between(40, 90)} {_between(0, H)} {_between(100, 150)} {_between(15, H - 15)} T{W} {_between(15, H - 15)}" stroke="hsl({_between(0, 359)},55%,35%)" stroke-width="{_between(1, 2)}" fill="none" opacity="0.8"/>')
    for _ in range(45):
        out.append(f'<circle cx="{_between(0, W)}" cy="{_between(0, H)}" r="{_between(1, 2)}" fill="hsl({_between(0, 359)},50%,40%)" opacity="0.6"/>')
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
