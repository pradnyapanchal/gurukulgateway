"""Watermark API views for GurukulGateway.
Used by Super Admin and School Owner panels in Next.js.
"""

from __future__ import annotations

import base64
import json

from django.http import HttpRequest, JsonResponse
from django.views.decorators.csrf import csrf_exempt

from .models import Photo, School
from .panel_services import audit
from .serializers import photo_json
from .views_panel import admin_view, done, json_body, num, owner_view
from .watermark import (
    DEFAULT_COLOR,
    DEFAULT_OPACITY,
    DEFAULT_SIZE,
    DEFAULT_STYLE,
    DEFAULT_TEXT,
    apply_watermark,
    get_platform_watermark_settings,
    load_image_bytes,
    restore_original_photo,
    set_platform_watermark_settings,
    watermark_photo,
)


@csrf_exempt
def watermark_get_config(request: HttpRequest) -> JsonResponse:
    """Returns the platform watermark configuration standardized by Super Admin."""
    if request.method != "GET":
        return JsonResponse({"error": "Method not allowed"}, status=405)
    return done(get_platform_watermark_settings())


@admin_view
def admin_save_watermark_config(request: HttpRequest) -> JsonResponse:
    """Super Admin: Save and standardize the platform watermark design for all schools and owners."""
    from .parity_extra_views import record_change_and_notify
    before = get_platform_watermark_settings()
    b = json_body(request)
    cfg = set_platform_watermark_settings(b)
    audit(request.me, "admin.watermark.update_config", "SiteSetting", "watermark_config", cfg, request)
    record_change_and_notify(request.me, "watermark", "watermark_config", "Watermark Settings", "update", before, cfg, notify_owners=True)
    return done(cfg)


@csrf_exempt
def watermark_preview(request: HttpRequest) -> JsonResponse:
    """Generates an instant watermarked preview image.
    Accepts JSON body: data (base64 or url), style, text, opacity, size, color.
    """
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        b = json_body(request)
        img_data = b.get("data")
        if not img_data:
            # Generate a clean demo gradient swatch for live previews
            from PIL import Image, ImageDraw
            demo = Image.new("RGB", (640, 400), color=(41, 72, 125))
            draw = ImageDraw.Draw(demo)
            for y in range(400):
                r = int(35 + (y / 400) * 45)
                g = int(60 + (y / 400) * 80)
                b_val = int(120 + (y / 400) * 70)
                draw.line([(0, y), (640, y)], fill=(r, g, b_val))
            import io
            buf = io.BytesIO()
            demo.save(buf, format="JPEG", quality=85)
            raw = buf.getvalue()
        else:
            raw = load_image_bytes(img_data)

        stamped, mime = apply_watermark(
            raw,
            style=b.get("style", DEFAULT_STYLE),
            text=b.get("text", DEFAULT_TEXT),
            opacity=b.get("opacity", DEFAULT_OPACITY),
            size=b.get("size", DEFAULT_SIZE),
            color=b.get("color", DEFAULT_COLOR),
        )
        data_url = f"data:{mime};base64,{base64.b64encode(stamped).decode()}"
        return done({"dataUrl": data_url})
    except Exception as e:
        return JsonResponse({"error": str(e)}, status=400)


@admin_view
def admin_watermark_photo(request: HttpRequest, id: str) -> JsonResponse:
    """Admin: Apply/re-apply watermark to a single photo."""
    p = Photo.objects.filter(pk=num(id)).first()
    if not p:
        return JsonResponse({"error": "Photo not found"}, status=404)
    b = json_body(request)
    watermark_photo(
        p,
        style=b.get("style", DEFAULT_STYLE),
        text=b.get("text", DEFAULT_TEXT),
        opacity=b.get("opacity", DEFAULT_OPACITY),
        size=b.get("size", DEFAULT_SIZE),
        color=b.get("color", DEFAULT_COLOR),
    )
    audit(request.me, "admin.photo.watermark", "Photo", p.pk, b, request)
    return done(photo_json(p))


@admin_view
def admin_restore_photo(request: HttpRequest, id: str) -> JsonResponse:
    """Admin: Restore original unwatermarked photo."""
    p = Photo.objects.filter(pk=num(id)).first()
    if not p:
        return JsonResponse({"error": "Photo not found"}, status=404)
    restore_original_photo(p)
    audit(request.me, "admin.photo.restore_original", "Photo", p.pk, None, request)
    return done(photo_json(p))


@admin_view
def admin_bulk_watermark(request: HttpRequest) -> JsonResponse:
    """Admin: Bulk apply watermark across selected photos or all photos of schools."""
    b = json_body(request)
    photo_ids = b.get("photoIds") or []
    school_ids = b.get("schoolIds") or []

    qs = Photo.objects.none()
    if photo_ids:
        qs = qs | Photo.objects.filter(id__in=[num(x) for x in photo_ids if str(x).isdigit()])
    if school_ids:
        qs = qs | Photo.objects.filter(school_id__in=[num(x) for x in school_ids if str(x).isdigit()])

    photos = list(qs)
    updated = []
    style = b.get("style", DEFAULT_STYLE)
    text = b.get("text", DEFAULT_TEXT)
    opacity = b.get("opacity", DEFAULT_OPACITY)
    size = b.get("size", DEFAULT_SIZE)
    color = b.get("color", DEFAULT_COLOR)

    for p in photos:
        try:
            watermark_photo(p, style=style, text=text, opacity=opacity, size=size, color=color)
            updated.append(photo_json(p))
        except Exception as err:
            print(f"Failed to watermark photo {p.id}: {err}")

    audit(request.me, "admin.photos.bulk_watermark", "Photo", None, {"count": len(updated)}, request)
    return done({"count": len(updated), "photos": updated})


@admin_view
def admin_bulk_restore(request: HttpRequest) -> JsonResponse:
    """Admin: Bulk restore original photos."""
    b = json_body(request)
    photo_ids = b.get("photoIds") or []
    school_ids = b.get("schoolIds") or []

    qs = Photo.objects.filter(is_watermarked=True)
    if photo_ids:
        qs = qs.filter(id__in=[num(x) for x in photo_ids if str(x).isdigit()])
    if school_ids:
        qs = qs.filter(school_id__in=[num(x) for x in school_ids if str(x).isdigit()])

    photos = list(qs)
    restored = []
    for p in photos:
        try:
            restore_original_photo(p)
            restored.append(photo_json(p))
        except Exception as err:
            print(f"Failed to restore photo {p.id}: {err}")

    audit(request.me, "admin.photos.bulk_restore", "Photo", None, {"count": len(restored)}, request)
    return done({"count": len(restored), "photos": restored})


# -------------------------------- Owner Views --------------------------------


@owner_view
def owner_watermark_photo(request: HttpRequest, photo_id: str) -> JsonResponse:
    """Owner: Apply/re-apply watermark using the Super Admin's standardized platform design."""
    p = Photo.objects.filter(pk=num(photo_id), school__owner=request.me).first()
    if not p:
        return JsonResponse({"error": "Photo not found or permission denied"}, status=404)
    cfg = get_platform_watermark_settings()
    watermark_photo(
        p,
        style=cfg.get("style", DEFAULT_STYLE),
        text=cfg.get("text", DEFAULT_TEXT),
        opacity=cfg.get("opacity", DEFAULT_OPACITY),
        size=cfg.get("size", DEFAULT_SIZE),
        color=cfg.get("color", DEFAULT_COLOR),
    )
    audit(request.me, "owner.photo.watermark", "Photo", p.pk, cfg, request)
    return done(photo_json(p))


@owner_view
def owner_restore_photo(request: HttpRequest, photo_id: str) -> JsonResponse:
    """Owner: Restore original unwatermarked photo."""
    p = Photo.objects.filter(pk=num(photo_id), school__owner=request.me).first()
    if not p:
        return JsonResponse({"error": "Photo not found or permission denied"}, status=404)
    restore_original_photo(p)
    audit(request.me, "owner.photo.restore_original", "Photo", p.pk, None, request)
    return done(photo_json(p))


@owner_view
def owner_bulk_watermark(request: HttpRequest) -> JsonResponse:
    """Owner: Bulk apply watermark across selected photos."""
    b = json_body(request)
    photo_ids = b.get("photoIds") or []
    school_id = b.get("schoolId")

    qs = Photo.objects.filter(school__owner=request.me)
    if photo_ids:
        qs = qs.filter(id__in=[num(x) for x in photo_ids if str(x).isdigit()])
    elif school_id:
        qs = qs.filter(school_id=num(school_id))
    else:
        return JsonResponse({"error": "No photos selected"}, status=400)

    photos = list(qs)
    updated = []
    cfg = get_platform_watermark_settings()
    style = cfg.get("style", DEFAULT_STYLE)
    text = cfg.get("text", DEFAULT_TEXT)
    opacity = cfg.get("opacity", DEFAULT_OPACITY)
    size = cfg.get("size", DEFAULT_SIZE)
    color = cfg.get("color", DEFAULT_COLOR)

    for p in photos:
        try:
            watermark_photo(p, style=style, text=text, opacity=opacity, size=size, color=color)
            updated.append(photo_json(p))
        except Exception as err:
            print(f"Failed to watermark photo {p.id}: {err}")

    audit(request.me, "owner.photos.bulk_watermark", "Photo", None, {"count": len(updated)}, request)
    return done({"count": len(updated), "photos": updated})


@owner_view
def owner_bulk_restore(request: HttpRequest) -> JsonResponse:
    """Owner: Bulk restore original photos."""
    b = json_body(request)
    photo_ids = b.get("photoIds") or []
    school_id = b.get("schoolId")

    qs = Photo.objects.filter(school__owner=request.me, is_watermarked=True)
    if photo_ids:
        qs = qs.filter(id__in=[num(x) for x in photo_ids if str(x).isdigit()])
    elif school_id:
        qs = qs.filter(school_id=num(school_id))

    photos = list(qs)
    restored = []
    for p in photos:
        try:
            restore_original_photo(p)
            restored.append(photo_json(p))
        except Exception as err:
            print(f"Failed to restore photo {p.id}: {err}")

    audit(request.me, "owner.photos.bulk_restore", "Photo", None, {"count": len(restored)}, request)
    return done({"count": len(restored), "photos": restored})
