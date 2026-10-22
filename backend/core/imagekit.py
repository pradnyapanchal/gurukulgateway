import base64
import re

import requests
from . import conf as settings

from .errors import ApiError as AppError


def ready() -> bool:
    return bool(settings.IMAGEKIT_PRIVATE_KEY and settings.IMAGEKIT_URL_ENDPOINT)


def _auth() -> dict:
    return {"Authorization": "Basic " + base64.b64encode(f"{settings.IMAGEKIT_PRIVATE_KEY}:".encode()).decode()}


def upload_image(data_url: str, file_name: str, folder: str) -> tuple[str, str]:
    m = re.fullmatch(r"data:(image/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)", data_url)
    if not m:
        raise AppError(422, "Upload a JPG, PNG or WebP image")
    if len(m.group(2)) * 3 // 4 > 4 * 1024 * 1024:
        raise AppError(422, "Each photo must be 4 MB or smaller")
    name = re.sub(r"[^\w.-]+", "_", file_name)[:80] or "photo.jpg"
    if not ready():  # no ImageKit keys: keep the image in PostgreSQL and serve it from /api/media/<id>
        from .models import StoredImage
        img = StoredImage.objects.create(file_name=name, content_type=m.group(1), size=len(m.group(2)) * 3 // 4, folder=folder, data=base64.b64decode(m.group(2)))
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
    if not file_id or not ready():
        return
    try:
        requests.delete(f"https://api.imagekit.io/v1/files/{file_id}", headers=_auth(), timeout=15)
    except Exception as e:  # noqa: BLE001 - a leftover file must never block removing the record
        print("ImageKit delete failed:", e)
