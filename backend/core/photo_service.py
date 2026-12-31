import re
from django.utils import timezone  # noqa: F401

from .errors import ApiError as AppError
from .imagekit import delete_image, upload_image
from .models import Photo, School

MAX_GALLERY = 12


def add_photo(school_id: int, owner_id, b: dict, auto: bool) -> Photo:
    """Uploads to ImageKit and records the photo. Owner uploads start 'pending'; admin uploads are approved and applied at once."""
    role = b["role"]
    if role == "gallery" and Photo.objects.filter(school_id=school_id, role="gallery").exclude(status="rejected").count() >= MAX_GALLERY:
        raise AppError(409, f"A school can have up to {MAX_GALLERY} gallery photos")
    if role != "gallery":
        for old in Photo.objects.filter(school_id=school_id, role=role, status="pending"):
            delete_image(old.file_id)
            old.delete()
    raw_url = str(b.get("url") or b.get("imageUrl") or "").strip()
    if raw_url and not b.get("data"):
        file_id, url = "", raw_url[:500]
    else:
        file_id, url = upload_image(b["data"], b["fileName"], f"/gurukul/schools/{school_id}")
    photo = Photo.objects.create(school_id=school_id, url=url, file_id=file_id, role=role, owner_id=owner_id, caption=b.get("caption") or "",
                                 category=b.get("category") or ("Cover" if role == "cover" else "Other"), is_cover=role == "cover",
                                 status="approved" if auto else "pending")
    wm_opts = b.get("watermark")
    if wm_opts:
        try:
            from .watermark import get_platform_watermark_settings, watermark_photo
            platform_defaults = get_platform_watermark_settings()
            opts = wm_opts if isinstance(wm_opts, dict) else {}
            # For owner uploads (auto=False), strictly enforce Super Admin's platform watermark design
            final_opts = platform_defaults if not auto else {**platform_defaults, **opts}
            photo = watermark_photo(
                photo,
                style=final_opts.get("style", "diagonal"),
                text=final_opts.get("text", "GurukulGateway"),
                opacity=final_opts.get("opacity", 38),
                size=final_opts.get("size", 70),
                color=final_opts.get("color", "white"),
            )
        except Exception as e:
            print("Upload-time watermark failed:", e)

    if auto:
        apply_approved(photo.pk)
    return photo


def apply_approved(photo_id: int) -> None:
    """cover -> school.image, logo -> school.logo, gallery -> school.gallery."""
    photo = Photo.objects.filter(pk=photo_id).first()
    school = School.objects.filter(pk=photo.school_id).first() if photo else None
    if not photo or not school:
        return
    if photo.role == "cover":
        _retire_old(photo.school_id, "cover", photo.pk)
        school.image = photo.url
    elif photo.role == "logo":
        _retire_old(photo.school_id, "logo", photo.pk)
        school.logo = photo.url
    elif photo.url not in school.gallery:
        school.gallery = [*school.gallery, photo.url]
    school.save()


def _retire_old(school_id: int, role: str, keep_id: int) -> None:
    for old in Photo.objects.filter(school_id=school_id, role=role, status="approved").exclude(pk=keep_id):
        if old.file_id:
            delete_image(old.file_id)
        if getattr(old, "original_file_id", None) and old.original_file_id != old.file_id:
            delete_image(old.original_file_id)
        old.delete()


def _norm_url(u: str | None) -> str:
    if not u:
        return ""
    m = re.match(r"^https?://[^/\s]+(/api/media/[A-Za-z0-9]+)", str(u).strip())
    return m.group(1) if m else str(u).strip()


def remove_photo(photo: Photo) -> None:
    """Deletes the record, the stored file and any public reference to it."""
    school_id = photo.school_id
    urls_to_clean = {u for u in (photo.url, getattr(photo, "original_url", None)) if u}
    norm_to_clean = {_norm_url(u) for u in urls_to_clean if u}
    is_cover_role = photo.role == "cover" or getattr(photo, "is_cover", False)
    is_logo_role = photo.role == "logo"

    if photo.file_id:
        delete_image(photo.file_id)
    if getattr(photo, "original_file_id", None) and photo.original_file_id != photo.file_id:
        delete_image(photo.original_file_id)
    photo.delete()

    school = School.objects.filter(pk=school_id).first()
    if school:
        if is_cover_role or school.image in urls_to_clean or _norm_url(school.image) in norm_to_clean:
            school.image = None
        if is_logo_role or school.logo in urls_to_clean or _norm_url(school.logo) in norm_to_clean:
            school.logo = None
        school.gallery = [
            u for u in (school.gallery or [])
            if u not in urls_to_clean and _norm_url(u) not in norm_to_clean
        ]
        school.save()


def remove_school_images(school_id: int, target: str = "image", url: str | None = None) -> School | None:
    """Removes cover image, logo, a specific gallery URL, or all images for a school."""
    school = School.objects.filter(pk=school_id).first()
    if not school:
        return None

    target = (target or "image").lower().strip()
    photos = list(Photo.objects.filter(school_id=school_id))

    if target == "all":
        for p in photos:
            if p.file_id:
                delete_image(p.file_id)
            if getattr(p, "original_file_id", None) and p.original_file_id != p.file_id:
                delete_image(p.original_file_id)
            p.delete()
        school.image = None
        school.logo = None
        school.gallery = []
        school.save()
        return school

    if target == "logo":
        old_logo = school.logo
        norm_logo = _norm_url(old_logo)
        for p in photos:
            p_urls = {u for u in (p.url, getattr(p, "original_url", None)) if u}
            p_norms = {_norm_url(u) for u in p_urls}
            if p.role == "logo" or (old_logo and (old_logo in p_urls or norm_logo in p_norms)):
                if p.file_id:
                    delete_image(p.file_id)
                if getattr(p, "original_file_id", None) and p.original_file_id != p.file_id:
                    delete_image(p.original_file_id)
                p.delete()
        school.logo = None
        school.save()
        return school

    if target == "gallery" and url:
        norm_u = _norm_url(url)
        for p in photos:
            p_urls = {u for u in (p.url, getattr(p, "original_url", None)) if u}
            p_norms = {_norm_url(u) for u in p_urls}
            if url in p_urls or norm_u in p_norms:
                if p.file_id:
                    delete_image(p.file_id)
                if getattr(p, "original_file_id", None) and p.original_file_id != p.file_id:
                    delete_image(p.original_file_id)
                p.delete()
        school.gallery = [u for u in (school.gallery or []) if u != url and _norm_url(u) != norm_u]
        if school.image == url or _norm_url(school.image) == norm_u:
            school.image = None
        school.save()
        return school

    # Default: target == "image" (remove cover / main directory image)
    old_img = school.image
    norm_img = _norm_url(old_img)
    for p in photos:
        p_urls = {u for u in (p.url, getattr(p, "original_url", None)) if u}
        p_norms = {_norm_url(u) for u in p_urls}
        if p.role == "cover" or getattr(p, "is_cover", False) or (old_img and (old_img in p_urls or norm_img in p_norms)):
            if p.file_id:
                delete_image(p.file_id)
            if getattr(p, "original_file_id", None) and p.original_file_id != p.file_id:
                delete_image(p.original_file_id)
            p.delete()
    if old_img:
        school.gallery = [u for u in (school.gallery or []) if u != old_img and _norm_url(u) != norm_img]
    school.image = None
    school.save()
    return school


# ---------------------------------------------------------------------------------------------- uploads from the Django admin form
import base64  # noqa: E402
import re  # noqa: E402


def sniff_mime(data: bytes) -> str | None:
    """Real file type from the first bytes (the browser's file name / type is never trusted)."""
    if data[:3] == b"\xff\xd8\xff":
        return "image/jpeg"
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return "image/png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    return None


def add_photo_file(school_id: int, owner_id, role: str, uploaded, caption: str = "", auto: bool = True) -> Photo:
    """Stores an uploaded file (Django UploadedFile) as a Photo. Admin uploads are approved at once and shown on the profile/listing."""
    data = uploaded.read()
    mime = sniff_mime(data)
    if not mime:
        raise AppError(422, f"{uploaded.name}: upload a JPG, PNG or WebP image")
    url = f"data:{mime};base64,{base64.b64encode(data).decode()}"
    return add_photo(school_id, owner_id, {"role": role, "fileName": uploaded.name, "data": url, "caption": caption,
                                           "category": "Cover" if role == "cover" else "Other"}, auto)


def sync_school_images(school_id: int) -> None:
    """Rebuilds what the public site shows from the Photo rows: cover -> school.image, logo -> school.logo, gallery -> school.gallery
    (approved photos only, in sort order). Hiding (status != approved), re-ordering and deleting a photo all end up here.
    Gallery links that did not come from a Photo row (older imported data) are kept."""
    school = School.objects.filter(pk=school_id).first()
    if not school:
        return
    photos = list(Photo.objects.filter(school_id=school_id))
    # Crucial: known must include both current URLs and original unwatermarked URLs to avoid duplicates!
    known = {u for p in photos for u in (p.url, getattr(p, "original_url", None)) if u}
    live = [p for p in photos if p.status == "approved"]
    for role, field in (("cover", "image"), ("logo", "logo")):
        chosen = [p for p in live if p.role == role]
        if chosen:
            setattr(school, field, max(chosen, key=lambda p: p.pk).url)
        elif getattr(school, field) in known:  # its photo was hidden or removed
            setattr(school, field, None)
    gallery = sorted((p for p in live if p.role == "gallery"), key=lambda p: (p.sort_order, p.pk))
    # Deduplicate gallery urls cleanly preserving insertion order
    raw_gallery = [u for u in (school.gallery or []) if u not in known] + [p.url for p in gallery]
    school.gallery = list(dict.fromkeys(u for u in raw_gallery if u))
    school.save()


def sync_facilities(school_id: int, picks, extra: str = "") -> None:
    """Checked catalogue items become Facility rows (shown on the profile); unchecked catalogue items are removed.
    Also refreshes School.facilities (the short labels used by the listing filters)."""
    from .facility_catalog import all_keys
    from .models import Facility
    if picks is None:
        return
    wanted = {tuple(v.split("|", 1)) for v in picks if "|" in v}
    wanted |= {("Other", n.strip()[:120]) for n in re.split(r"[,;\n]", extra or "") if n.strip()}
    rows = {(f.group, f.name): f for f in Facility.objects.filter(school_id=school_id)}
    catalog = all_keys()
    for key in wanted:
        if key not in rows:
            Facility.objects.create(school_id=school_id, group=key[0], name=key[1], available=True)
        elif not rows[key].available:
            rows[key].available = True
            rows[key].save()
    for key, f in rows.items():
        if key in catalog and key not in wanted:
            f.delete()
    labels = list(Facility.objects.filter(school_id=school_id, available=True).order_by("sort_order", "id").values_list("name", flat=True))
    if labels:
        School.objects.filter(pk=school_id).update(facilities=labels)
