# import base64
# import re

# import requests
# from . import conf as settings

# from .errors import ApiError as AppError


# def ready() -> bool:
#     return bool(settings.IMAGEKIT_PRIVATE_KEY and settings.IMAGEKIT_URL_ENDPOINT)


# def _auth() -> dict:
#     return {"Authorization": "Basic " + base64.b64encode(f"{settings.IMAGEKIT_PRIVATE_KEY}:".encode()).decode()}


# def upload_image(data_url: str, file_name: str, folder: str) -> tuple[str, str]:
#     m = re.fullmatch(r"data:(image/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)", data_url)
#     if not m:
#         raise AppError(422, "Upload a JPG, PNG or WebP image")
#     if len(m.group(2)) * 3 // 4 > 4 * 1024 * 1024:
#         raise AppError(422, "Each photo must be 4 MB or smaller")
#     name = re.sub(r"[^\w.-]+", "_", file_name)[:80] or "photo.jpg"
#     if not ready():  # no ImageKit keys: keep the image in PostgreSQL and serve it from /api/media/<id>
#         from .models import StoredImage
#         img = StoredImage.objects.create(file_name=name, content_type=m.group(1), size=len(m.group(2)) * 3 // 4, folder=folder, data=base64.b64decode(m.group(2)))
#         return f"db:{img.id}", f"{settings.PUBLIC_API_URL.rstrip('/')}/api/media/{img.id}"
#     r = requests.post("https://upload.imagekit.io/api/v1/files/upload", headers=_auth(), timeout=60,
#                       data={"file": data_url, "fileName": name, "folder": folder, "useUniqueFileName": "true"})
#     if not r.ok:
#         raise AppError(502, f"ImageKit rejected the upload ({r.status_code})")
#     j = r.json()
#     return j["fileId"], j["url"]


# def delete_image(file_id: str | None) -> None:
#     if file_id and file_id.startswith("db:"):
#         from .models import StoredImage
#         StoredImage.objects.filter(pk=file_id[3:]).delete()
#         return
#     if not file_id or not ready():
#         return
#     try:
#         requests.delete(f"https://api.imagekit.io/v1/files/{file_id}", headers=_auth(), timeout=15)
#     except Exception as e:  # noqa: BLE001 - a leftover file must never block removing the record
#         print("ImageKit delete failed:", e)











"""Photo storage used by every upload (admin panel, owner panel, Django admin, "Import from file").

NOTHING TO CHOOSE: the website uses whichever storage service has its keys set in backend/.env / Render > Environment.
First one found wins, in this order:
    1. any S3-compatible service  (Amazon S3, Cloudflare R2, Backblaze B2, DigitalOcean Spaces, Wasabi, Supabase...)  S3_BUCKET + S3_ACCESS_KEY + S3_SECRET_KEY + S3_ENDPOINT
    2. Cloudinary                 CLOUDINARY_URL
    3. ImageKit                   IMAGEKIT_PRIVATE_KEY + IMAGEKIT_URL_ENDPOINT
    4. the Render database        (no keys needed, served at /api/media/<id>)
So connecting a service = adding its keys; removing the keys sends photos back to the database.
Optional: IMAGE_STORAGE=s3|cloudinary|imagekit|database forces one of them (an error is shown if its keys are missing).
Admin > Settings > image_optimize (on/off) shrinks every new photo to at most 1600 px wide (logos 600 px) and saves it as WebP.
"""
import base64
import hashlib
import io
import os
import re

import requests
from . import conf as settings

from . import cloudinary_store as cloudinary
from . import s3_store as s3
from .errors import ApiError as AppError

MAX_WIDTH = 1600
LOGO_WIDTH = 600


def ready() -> bool:
    return bool(settings.IMAGEKIT_PRIVATE_KEY and settings.IMAGEKIT_URL_ENDPOINT)


def _auth() -> dict:
    return {"Authorization": "Basic " + base64.b64encode(f"{settings.IMAGEKIT_PRIVATE_KEY}:".encode()).decode()}


def _setting(key: str, default: str) -> str:
    """Admin > Settings value first, then the environment variable, then the default."""
    try:
        from .models import SiteSetting
        row = SiteSetting.objects.filter(pk=key).first()
        if row and (row.value or "").strip():
            return row.value.strip().lower()
    except Exception:  # noqa: BLE001 - settings must never block an upload
        pass
    return (os.environ.get(key.upper(), "") or default).strip().lower()


def storage_choice() -> str:
    """'s3' | 'cloudinary' | 'imagekit' | 'database' - whichever service has its keys set (first one found)."""
    ok = {"s3": s3.ready(), "cloudinary": cloudinary.ready(), "imagekit": ready(), "database": True}
    forced = os.environ.get("IMAGE_STORAGE", "").strip().lower()
    forced = {"db": "database", "render": "database", "postgres": "database", "r2": "s3"}.get(forced, forced)
    if forced in ok:
        if not ok[forced]:
            raise AppError(500, f"IMAGE_STORAGE is set to {forced} but its keys are missing on the server")
        return forced
    return next(name for name in ("s3", "cloudinary", "imagekit", "database") if ok[name])


def storage_name() -> str:
    """Human text for the admin Settings page."""
    try:
        c = storage_choice()
    except AppError as e:
        return e.message
    return {"s3": s3.describe(), "cloudinary": "Cloudinary", "imagekit": "ImageKit",
            "database": "the Render database (no storage service connected)"}[c]


def optimize(raw: bytes, mime: str, file_name: str) -> tuple[bytes, str, str]:
    """Shrinks and converts to WebP. Returns the original untouched if optimizing is off, Pillow is missing or anything fails."""
    if _setting("image_optimize", "on") in ("off", "no", "0", "false"):
        return raw, mime, file_name
    try:
        from PIL import Image, ImageOps
    except ImportError:
        return raw, mime, file_name
    try:
        im = ImageOps.exif_transpose(Image.open(io.BytesIO(raw)))
        width = LOGO_WIDTH if "logo" in file_name.lower() else MAX_WIDTH
        resized = im.width > width
        if resized:
            im = im.resize((width, max(1, round(im.height * width / im.width))), Image.LANCZOS)
        if im.mode not in ("RGB", "RGBA"):
            im = im.convert("RGBA" if ("transparency" in im.info or im.mode in ("LA", "PA")) else "RGB")
        buf = io.BytesIO()
        im.save(buf, "WEBP", quality=80, method=6)
        out = buf.getvalue()
    except Exception:  # noqa: BLE001 - a picture we cannot read is stored as it came
        return raw, mime, file_name
    if not resized and len(out) >= len(raw):
        return raw, mime, file_name
    return out, "image/webp", re.sub(r"\.[A-Za-z0-9]+$", "", file_name) + ".webp"


def upload_image(data_url: str, file_name: str, folder: str) -> tuple[str, str]:
    m = re.fullmatch(r"data:(image/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)", data_url)
    if not m:
        raise AppError(422, "Upload a JPG, PNG or WebP image")
    if len(m.group(2)) * 3 // 4 > 4 * 1024 * 1024:
        raise AppError(422, "Each photo must be 4 MB or smaller")
    name = re.sub(r"[^\w.-]+", "_", file_name)[:80] or "photo.jpg"
    raw, mime, name = optimize(base64.b64decode(m.group(2)), m.group(1), name)
    data_url = f"data:{mime};base64,{base64.b64encode(raw).decode()}"

    choice = storage_choice()
    if choice == "cloudinary":
        try:
            return cloudinary.upload_data_url(data_url, name, folder)
        except cloudinary.CloudinaryError as e:
            raise AppError(502, f"Cloudinary rejected the upload: {e}") from e
    if choice == "s3":
        stem = re.sub(r"[^\w-]+", "_", os.path.splitext(name)[0])[:40] or "photo"
        key = f"{folder.strip('/')}/{stem}-{hashlib.sha1(raw).hexdigest()[:8]}{os.path.splitext(name)[1].lower() or '.jpg'}"
        try:
            return f"s3:{key}", s3.upload(raw, key, mime)
        except s3.S3Error as e:
            raise AppError(502, f"The storage service rejected the upload: {e}") from e
    if choice == "database":  # keep the image in PostgreSQL and serve it from /api/media/<id>
        from .models import StoredImage
        img = StoredImage.objects.create(file_name=name, content_type=mime, size=len(raw), folder=folder, data=raw)
        return f"db:{img.id}", f"{settings.PUBLIC_API_URL.rstrip('/')}/api/media/{img.id}"
    r = requests.post("https://upload.imagekit.io/api/v1/files/upload", headers=_auth(), timeout=60,
                      data={"file": data_url, "fileName": name, "folder": folder, "useUniqueFileName": "true"})
    if not r.ok:
        raise AppError(502, f"ImageKit rejected the upload ({r.status_code})")
    j = r.json()
    return j["fileId"], j["url"]


def delete_image(file_id: str | None) -> None:
    if file_id and file_id.startswith("db:"):
        from .models import StoredImage
        StoredImage.objects.filter(pk=file_id[3:]).delete()
        return
    if file_id and file_id.startswith("s3:"):  # S3-compatible storage key
        s3.delete(file_id[3:])
        return
    if file_id and file_id.startswith("gurukul/"):  # Cloudinary public id
        cloudinary.delete(file_id)
        return
    if not file_id or not ready():
        return
    try:
        requests.delete(f"https://api.imagekit.io/v1/files/{file_id}", headers=_auth(), timeout=15)
    except Exception as e:  # noqa: BLE001 - a leftover file must never block removing the record
        print("ImageKit delete failed:", e)