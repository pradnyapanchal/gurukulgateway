"""Tiny Cloudinary client built on `requests` (already in requirements.txt), so no new package is needed.

Configure ONE of these in backend/.env (or the Render environment):

    CLOUDINARY_URL=cloudinary://<api_key>:<api_secret>@<cloud_name>

or the three separate values:

    CLOUDINARY_CLOUD_NAME=...
    CLOUDINARY_API_KEY=...
    CLOUDINARY_API_SECRET=...
"""
import hashlib
import os
import re
import time
from urllib.parse import urlparse

import requests

# Delivery transform added to every stored link: best format (webp/avif) + automatic quality, max 1600px wide.
DELIVERY = "f_auto,q_auto,c_limit,w_1600"


class CloudinaryError(Exception):
    pass


def _config() -> tuple[str, str, str]:
    url = os.environ.get("CLOUDINARY_URL", "").strip()
    if url:
        p = urlparse(url)
        if p.scheme == "cloudinary" and p.username and p.password and p.hostname:
            return p.hostname, p.username, p.password
    return (
        os.environ.get("CLOUDINARY_CLOUD_NAME", "").strip(),
        os.environ.get("CLOUDINARY_API_KEY", "").strip(),
        os.environ.get("CLOUDINARY_API_SECRET", "").strip(),
    )


def ready() -> bool:
    return all(_config())


def _sign(params: dict, secret: str) -> str:
    to_sign = "&".join(f"{k}={params[k]}" for k in sorted(params) if params[k] not in (None, ""))
    return hashlib.sha1((to_sign + secret).encode()).hexdigest()


def delivery_url(secure_url: str) -> str:
    """https://res.cloudinary.com/x/image/upload/v1/a.jpg -> .../upload/f_auto,q_auto,c_limit,w_1600/v1/a.jpg"""
    if "/image/upload/" in secure_url and DELIVERY not in secure_url:
        return secure_url.replace("/image/upload/", f"/image/upload/{DELIVERY}/", 1)
    return secure_url


def upload(source, public_id: str, filename: str = "image") -> tuple[str, str]:
    """Uploads `source` and returns (public_id, delivery_url).

    `source` can be an http(s) URL (Cloudinary fetches it), a `data:` URI, or raw bytes.
    If Cloudinary cannot fetch a remote URL itself, the file is downloaded here and sent as bytes.
    """
    cloud, key, secret = _config()
    if not (cloud and key and secret):
        raise CloudinaryError("Cloudinary is not configured (set CLOUDINARY_URL in backend/.env)")
    try:
        return _post(cloud, key, secret, source, public_id, filename)
    except CloudinaryError:
        if isinstance(source, str) and source.startswith(("http://", "https://")):
            data = _download(source)  # fallback: some hosts block Cloudinary's fetcher
            return _post(cloud, key, secret, data, public_id, filename)
        raise


def _post(cloud, key, secret, source, public_id, filename):
    params = {"public_id": public_id, "overwrite": "true", "timestamp": str(int(time.time()))}
    body = {**params, "api_key": key, "signature": _sign(params, secret)}
    files = None
    if isinstance(source, (bytes, bytearray)):
        files = {"file": (re.sub(r"[^\w.-]+", "_", filename) or "image", bytes(source))}
    else:
        body["file"] = source
    try:
        r = requests.post(f"https://api.cloudinary.com/v1_1/{cloud}/image/upload", data=body, files=files, timeout=120)
    except requests.RequestException as e:
        raise CloudinaryError(f"network error: {e}") from e
    try:
        j = r.json()
    except ValueError:
        raise CloudinaryError(f"bad response ({r.status_code})") from None
    if not r.ok or "secure_url" not in j:
        raise CloudinaryError((j.get("error") or {}).get("message") or f"upload failed ({r.status_code})")
    return j.get("public_id", public_id), delivery_url(j["secure_url"])


def _download(url: str, max_bytes: int = 10 * 1024 * 1024) -> bytes:
    try:
        r = requests.get(url, timeout=40, headers={"User-Agent": "Mozilla/5.0 (GurukulGateway image import)"})
    except requests.RequestException as e:
        raise CloudinaryError(f"could not download {url}: {e}") from e
    if not r.ok:
        raise CloudinaryError(f"could not download {url} (HTTP {r.status_code})")
    if len(r.content) > max_bytes:
        raise CloudinaryError("image is larger than 10 MB")
    if not (r.headers.get("content-type", "").startswith("image/") or r.content[:4] in (b"\xff\xd8\xff\xe0", b"\x89PNG", b"RIFF")
            or r.content[:3] == b"\xff\xd8\xff"):
        raise CloudinaryError("that link is not an image")
    return r.content


def upload_data_url(data_url: str, file_name: str, folder: str) -> tuple[str, str]:
    """Used by the admin/owner photo upload (data:image/...;base64,....). Returns (public_id, url)."""
    base = re.sub(r"[^\w-]+", "_", os.path.splitext(file_name)[0])[:40] or "photo"
    pid = f"{folder.strip('/')}/{base}-{hashlib.sha1(data_url.encode()).hexdigest()[:8]}"
    return upload(data_url, pid, file_name)


def delete(public_id: str | None) -> None:
    """Best effort: a leftover file must never block removing a record."""
    cloud, key, secret = _config()
    if not (public_id and cloud and key and secret):
        return
    params = {"public_id": public_id, "timestamp": str(int(time.time()))}
    try:
        requests.post(f"https://api.cloudinary.com/v1_1/{cloud}/image/destroy", timeout=20,
                      data={**params, "api_key": key, "signature": _sign(params, secret)})
    except Exception as e:  # noqa: BLE001
        print("Cloudinary delete failed:", e)




