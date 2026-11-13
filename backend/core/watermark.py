"""Watermark engine for GurukulGateway school photos.

Rules & Features:
1. Originals are NEVER overwritten. The untouched original file is preserved in photo.original_url.
2. Re-applying a watermark always starts from the original, so marks never stack or degrade quality.
3. Restoring brings the clean original back and deletes the stamped copy.
4. Deleting a photo deletes both the watermarked and original files.
5. 4 Watermark Styles:
   - 'diagonal': Diagonal text tilted ~22 degrees across the center
   - 'center': Straight horizontal text across the center
   - 'bottom-right': Compact watermark near the bottom-right corner
   - 'tiled': Repeated diagonal pattern across the whole photo
6. Configurable:
   - text: default "GurukulGateway"
   - opacity: 5 to 100%, default 38%
   - size: 10 to 100%, default 70%
   - color: "white", "black", "gold", or hex
7. Output is kept under 4 MB.
"""

from __future__ import annotations

import base64
import io
import re
from typing import TYPE_CHECKING

import requests
from PIL import Image, ImageDraw, ImageFont, ImageOps

if TYPE_CHECKING:
    from .models import Photo

DEFAULT_TEXT = "GurukulGateway"
DEFAULT_OPACITY = 38
DEFAULT_SIZE = 70
DEFAULT_COLOR = "white"
DEFAULT_STYLE = "diagonal"
MAX_BYTES = 4 * 1024 * 1024  # 4 MB limit


def parse_color(color_name_or_hex: str | None) -> tuple[int, int, int]:
    """Parses color names or hex strings into RGB tuple."""
    c = str(color_name_or_hex or "white").lower().strip()
    if c == "white":
        return (255, 255, 255)
    if c == "black":
        return (24, 24, 24)
    if c == "gold":
        return (245, 197, 66)
    if c.startswith("#") and len(c) in (4, 7):
        if len(c) == 4:
            return tuple(int(c[i] * 2, 16) for i in (1, 2, 3))
        return tuple(int(c[i : i + 2], 16) for i in (1, 3, 5))
    return (255, 255, 255)


def get_font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    """Loads a bold TrueType font with fallbacks across Windows, Linux, and macOS."""
    font_paths = [
        "C:/Windows/Fonts/arialbd.ttf",
        "C:/Windows/Fonts/segoeuib.ttf",
        "C:/Windows/Fonts/arial.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/System/Library/Fonts/Helvetica.ttc",
        "LiberationSans-Bold.ttf",
        "arialbd.ttf",
        "arial.ttf",
    ]
    target_size = max(12, int(size))
    for path in font_paths:
        try:
            return ImageFont.truetype(path, target_size)
        except Exception:
            continue
    return ImageFont.load_default()


def normalize_style(style: str | None) -> str:
    s = str(style or "diagonal").lower().strip()
    if "center" in s or "straight" in s:
        return "center"
    if "bottom" in s or "right" in s or "corner" in s:
        return "bottom-right"
    if "tile" in s or "repeat" in s:
        return "tiled"
    return "diagonal"


def apply_watermark(
    image_bytes: bytes,
    style: str = DEFAULT_STYLE,
    text: str = DEFAULT_TEXT,
    opacity: int = DEFAULT_OPACITY,
    size: int = DEFAULT_SIZE,
    color: str = DEFAULT_COLOR,
) -> tuple[bytes, str]:
    """Stamps a watermark onto the provided image bytes.

    Returns (watermarked_bytes, mime_type).
    """
    im = Image.open(io.BytesIO(image_bytes))
    im = ImageOps.exif_transpose(im)
    has_alpha = im.mode in ("RGBA", "LA") or ("transparency" in im.info)
    base = im.convert("RGBA") if has_alpha else im.convert("RGB")
    W, H = base.size

    txt = (text or DEFAULT_TEXT).strip() or DEFAULT_TEXT
    norm_style = normalize_style(style)
    op = max(5, min(100, int(opacity if opacity is not None else DEFAULT_OPACITY)))
    alpha = int(255 * (op / 100.0))
    sz = max(10, min(100, int(size if size is not None else DEFAULT_SIZE))) / 100.0
    rgb = parse_color(color)

    # Calculate contrast shadow for readability against any background
    is_dark = (rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114) < 128
    shadow_rgb = (255, 255, 255) if is_dark else (0, 0, 0)
    shadow_alpha = int(alpha * 0.5)

    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)

    if norm_style == "diagonal":
        target_w = W * 0.76 * sz
        font_size = max(14, int(target_w / (max(1, len(txt)) * 0.58)))
        font = get_font(font_size)
        bbox = draw.textbbox((0, 0), txt, font=font)
        tw = bbox[2] - bbox[0]
        th = bbox[3] - bbox[1]

        pad = int(max(tw, th) * 0.45)
        stamp_w, stamp_h = tw + pad * 2, th + pad * 2
        txt_img = Image.new("RGBA", (stamp_w, stamp_h), (0, 0, 0, 0))
        txt_draw = ImageDraw.Draw(txt_img)
        txt_draw.text((pad + 2, pad + 2), txt, font=font, fill=(*shadow_rgb, shadow_alpha))
        txt_draw.text((pad, pad), txt, font=font, fill=(*rgb, alpha))

        # Rotate tilted upwards by ~20 degrees
        rotated = txt_img.rotate(20, expand=True, resample=Image.BICUBIC)
        rw, rh = rotated.size
        cx = (W - rw) // 2
        cy = (H - rh) // 2
        overlay.paste(rotated, (cx, cy), rotated)

    elif norm_style == "center":
        target_w = W * 0.72 * sz
        font_size = max(14, int(target_w / (max(1, len(txt)) * 0.58)))
        font = get_font(font_size)
        bbox = draw.textbbox((0, 0), txt, font=font)
        tw = bbox[2] - bbox[0]
        th = bbox[3] - bbox[1]
        cx = (W - tw) // 2
        cy = (H - th) // 2
        draw.text((cx + 2, cy + 2), txt, font=font, fill=(*shadow_rgb, shadow_alpha))
        draw.text((cx, cy), txt, font=font, fill=(*rgb, alpha))

    elif norm_style == "bottom-right":
        target_w = max(110, W * 0.32 * sz)
        font_size = max(12, int(target_w / (max(1, len(txt)) * 0.58)))
        font = get_font(font_size)
        bbox = draw.textbbox((0, 0), txt, font=font)
        tw = bbox[2] - bbox[0]
        th = bbox[3] - bbox[1]
        margin_x = max(14, int(W * 0.04))
        margin_y = max(12, int(H * 0.04))
        cx = max(0, W - tw - margin_x)
        cy = max(0, H - th - margin_y)
        draw.text((cx + 1, cy + 1), txt, font=font, fill=(*shadow_rgb, shadow_alpha))
        draw.text((cx, cy), txt, font=font, fill=(*rgb, alpha))

    elif norm_style == "tiled":
        target_w = max(85, W * 0.26 * sz)
        font_size = max(11, int(target_w / (max(1, len(txt)) * 0.58)))
        font = get_font(font_size)
        bbox = draw.textbbox((0, 0), txt, font=font)
        tw = bbox[2] - bbox[0]
        th = bbox[3] - bbox[1]
        pad = int(max(tw, th) * 0.45)
        txt_img = Image.new("RGBA", (tw + pad * 2, th + pad * 2), (0, 0, 0, 0))
        txt_draw = ImageDraw.Draw(txt_img)
        tiled_alpha = int(alpha * 0.85)
        txt_draw.text((pad + 1, pad + 1), txt, font=font, fill=(*shadow_rgb, int(shadow_alpha * 0.85)))
        txt_draw.text((pad, pad), txt, font=font, fill=(*rgb, tiled_alpha))
        rotated = txt_img.rotate(22, expand=True, resample=Image.BICUBIC)
        rw, rh = rotated.size

        step_x = int(rw * 1.35)
        step_y = int(rh * 1.35)
        for y in range(-rh // 2, H + rh, step_y):
            row_idx = (y // step_y) % 2
            offset_x = (step_x // 2) if row_idx == 1 else 0
            for x in range(-rw // 2 + offset_x, W + rw, step_x):
                overlay.paste(rotated, (x, y), rotated)

    # Composite overlay onto base image
    if has_alpha:
        result = Image.alpha_composite(base, overlay)
        buf = io.BytesIO()
        result.save(buf, format="WEBP" if im.format == "WEBP" else "PNG")
        out = buf.getvalue()
        mime = "image/webp" if im.format == "WEBP" else "image/png"
    else:
        base_rgba = base.convert("RGBA")
        comp = Image.alpha_composite(base_rgba, overlay)
        result = comp.convert("RGB")
        buf = io.BytesIO()
        result.save(buf, format="JPEG", quality=88)
        out = buf.getvalue()
        mime = "image/jpeg"

    # Enforce 4 MB limit if necessary
    if len(out) > MAX_BYTES:
        buf = io.BytesIO()
        comp = result.convert("RGB")
        comp.save(buf, format="JPEG", quality=75)
        out = buf.getvalue()
        mime = "image/jpeg"

    return out, mime


def load_image_bytes(url: str) -> bytes:
    """Loads image bytes from data URLs, local database media, or remote URLs."""
    if not url:
        raise ValueError("Empty image URL")

    # Data URL
    if url.startswith("data:"):
        m = re.match(r"^data:[^;]+;base64,(.+)$", url)
        if m:
            return base64.b64decode(m.group(1))

    # StoredImage in PostgreSQL: /api/media/<id>
    media_m = re.search(r"/api/media/([A-Za-z0-9]+)", url)
    if media_m:
        from .models import StoredImage
        img_id = media_m.group(1)
        row = StoredImage.objects.filter(pk=img_id).first()
        if row and row.data:
            return bytes(row.data)

    # Remote HTTP/HTTPS URL (CloudFront, Cloudinary, ImageKit, etc.)
    resp = requests.get(url, timeout=30)
    resp.raise_for_status()
    return resp.content


def watermark_photo(
    photo: Photo,
    style: str = DEFAULT_STYLE,
    text: str = DEFAULT_TEXT,
    opacity: int = DEFAULT_OPACITY,
    size: int = DEFAULT_SIZE,
    color: str = DEFAULT_COLOR,
) -> Photo:
    """Applies watermark to a Photo record without ever overwriting the original."""
    from .imagekit import upload_image
    from .photo_service import sync_school_images

    # 1. Preserve original untouched if not already stored
    if not photo.original_url:
        photo.original_url = photo.url
        photo.original_file_id = photo.file_id

    # 2. Always re-apply from the ORIGINAL so watermarks never stack
    raw_bytes = load_image_bytes(photo.original_url)

    # 3. Apply watermark
    stamped_bytes, mime = apply_watermark(
        raw_bytes,
        style=style,
        text=text,
        opacity=opacity,
        size=size,
        color=color,
    )

    # 4. Upload stamped version
    data_url = f"data:{mime};base64,{base64.b64encode(stamped_bytes).decode()}"
    file_name = f"watermark_{photo.role}_{photo.id}.jpg"
    folder = f"/gurukul/schools/{photo.school_id}"
    new_file_id, new_url = upload_image(data_url, file_name, folder)

    # 5. Update Photo record
    photo.url = new_url
    photo.file_id = new_file_id
    photo.is_watermarked = True
    photo.watermark_settings = {
        "style": normalize_style(style),
        "text": text or DEFAULT_TEXT,
        "opacity": int(opacity if opacity is not None else DEFAULT_OPACITY),
        "size": int(size if size is not None else DEFAULT_SIZE),
        "color": color or DEFAULT_COLOR,
    }
    photo.save()

    # 6. If photo is approved, update live school profile
    if photo.status == "approved":
        sync_school_images(photo.school_id)

    return photo


def restore_original_photo(photo: Photo) -> Photo:
    """Restores the untouched original photo, deletes the stamped copy, and resets status."""
    from .imagekit import delete_image
    from .photo_service import sync_school_images

    if not photo.is_watermarked or not photo.original_url:
        return photo

    # Delete stamped file from storage
    if photo.file_id:
        try:
            delete_image(photo.file_id)
        except Exception:
            pass

    # Restore original untouched address
    photo.url = photo.original_url
    photo.file_id = photo.original_file_id
    photo.is_watermarked = False
    photo.original_url = None
    photo.original_file_id = None
    photo.watermark_settings = None
    photo.save()

    # Sync live school images if approved
    if photo.status == "approved":
        sync_school_images(photo.school_id)

    return photo


def get_platform_watermark_settings() -> dict:
    """Returns the standardized platform watermark configuration set by Super Admin.
    Owner panels and school uploads inherit this exact design.
    """
    from .models import SiteSetting
    import json

    try:
        s = SiteSetting.objects.filter(key="watermark_config").first()
        if s and s.value:
            data = json.loads(s.value)
            return {
                "enabled": bool(data.get("enabled", True)),
                "style": normalize_style(data.get("style", DEFAULT_STYLE)),
                "text": str(data.get("text") or DEFAULT_TEXT),
                "opacity": max(5, min(100, int(data.get("opacity", DEFAULT_OPACITY)))),
                "size": max(10, min(100, int(data.get("size", DEFAULT_SIZE)))),
                "color": str(data.get("color") or DEFAULT_COLOR),
            }
    except Exception as e:
        print("Failed to read platform watermark settings:", e)

    return {
        "enabled": True,
        "style": DEFAULT_STYLE,
        "text": DEFAULT_TEXT,
        "opacity": DEFAULT_OPACITY,
        "size": DEFAULT_SIZE,
        "color": DEFAULT_COLOR,
    }


def set_platform_watermark_settings(settings: dict) -> dict:
    """Saves the platform-wide watermark design defined by Super Admin into SiteSetting."""
    from .models import SiteSetting
    import json

    cfg = {
        "enabled": bool(settings.get("enabled", True)),
        "style": normalize_style(settings.get("style")),
        "text": str(settings.get("text") or DEFAULT_TEXT),
        "opacity": max(5, min(100, int(settings.get("opacity", DEFAULT_OPACITY)))),
        "size": max(10, min(100, int(settings.get("size", DEFAULT_SIZE)))),
        "color": str(settings.get("color") or DEFAULT_COLOR),
    }

    SiteSetting.objects.update_or_create(
        key="watermark_config",
        defaults={
            "value": json.dumps(cfg),
            "note": "Platform-wide standard watermark design set by Super Admin",
        },
    )
    return cfg

