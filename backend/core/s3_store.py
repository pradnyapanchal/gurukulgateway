"""One connector for EVERY storage service that speaks the Amazon S3 standard:
Amazon S3, Cloudflare R2, Backblaze B2, DigitalOcean Spaces, Wasabi, Supabase Storage, Linode, MinIO, Google Cloud Storage (HMAC)...
No extra package needed (uses `requests`). Connect a service by setting these in backend/.env and in Render > Environment:

    S3_BUCKET=my-bucket
    S3_ACCESS_KEY=...
    S3_SECRET_KEY=...
    S3_ENDPOINT=https://<account>.r2.cloudflarestorage.com      (not needed for Amazon S3: give S3_REGION instead)
    S3_REGION=auto                                              (optional; R2 = auto, Amazon S3 default us-east-1)
    S3_PUBLIC_URL=https://pub-xxxx.r2.dev                       (the public address of the bucket / your CDN; optional)

The bucket must allow the public to READ files (the website shows them straight from the bucket).
"""
import hashlib
import hmac
import os
import re
import time
from urllib.parse import quote, urlparse

import requests


class S3Error(Exception):
    pass


def _cfg() -> dict:
    g = lambda k: os.environ.get(k, "").strip()  # noqa: E731
    endpoint, region = g("S3_ENDPOINT").rstrip("/"), g("S3_REGION")
    if not endpoint and region:
        endpoint = f"https://s3.{region}.amazonaws.com"
    if not region:
        region = "auto" if "r2.cloudflarestorage.com" in endpoint else "us-east-1"
    return {"endpoint": endpoint, "bucket": g("S3_BUCKET"), "access": g("S3_ACCESS_KEY"), "secret": g("S3_SECRET_KEY"),
            "region": region, "public": g("S3_PUBLIC_URL").rstrip("/")}


def ready() -> bool:
    c = _cfg()
    return bool(c["endpoint"] and c["bucket"] and c["access"] and c["secret"])


def describe() -> str:
    c = _cfg()
    return f"S3-compatible storage ({urlparse(c['endpoint']).hostname}, bucket {c['bucket']})"


def _hmac(key: bytes, msg: str) -> bytes:
    return hmac.new(key, msg.encode(), hashlib.sha256).digest()


def sigv4(method: str, host: str, path: str, query: str, headers: dict, payload_hash: str,
          access: str, secret: str, region: str, service: str, amz_date: str) -> dict:
    """AWS Signature Version 4. `headers` = the headers to sign (host and x-amz-date included). Returns the headers to send."""
    h = {k.lower(): " ".join(str(v).split()) for k, v in headers.items()}
    names = sorted(h)
    canonical = "\n".join([method, path, query, "".join(f"{k}:{h[k]}\n" for k in names), ";".join(names), payload_hash])
    day = amz_date[:8]
    scope = f"{day}/{region}/{service}/aws4_request"
    to_sign = "\n".join(["AWS4-HMAC-SHA256", amz_date, scope, hashlib.sha256(canonical.encode()).hexdigest()])
    k = _hmac(_hmac(_hmac(_hmac(("AWS4" + secret).encode(), day), region), service), "aws4_request")
    sig = hmac.new(k, to_sign.encode(), hashlib.sha256).hexdigest()
    out = dict(headers)
    out["Authorization"] = f"AWS4-HMAC-SHA256 Credential={access}/{scope}, SignedHeaders={';'.join(names)}, Signature={sig}"
    return out


def _request(method: str, key: str, body: bytes = b"", content_type: str = ""):
    c = _cfg()
    if not ready():
        raise S3Error("S3 storage is not configured (S3_BUCKET, S3_ACCESS_KEY, S3_SECRET_KEY, S3_ENDPOINT)")
    path = "/" + quote(f"{c['bucket']}/{key}", safe="/-_.~")  # path-style address: works on every S3-compatible service
    host = urlparse(c["endpoint"]).netloc
    payload_hash = hashlib.sha256(body).hexdigest()
    headers = {"host": host, "x-amz-content-sha256": payload_hash, "x-amz-date": time.strftime("%Y%m%dT%H%M%SZ", time.gmtime())}
    if content_type:
        headers["content-type"] = content_type
    signed = sigv4(method, host, path, "", headers, payload_hash, c["access"], c["secret"], c["region"], "s3", headers["x-amz-date"])
    signed.pop("host", None)
    if method == "PUT":
        signed["Cache-Control"] = "public, max-age=31536000, immutable"
    try:
        return requests.request(method, c["endpoint"] + path, data=body or None, headers=signed, timeout=60)
    except requests.RequestException as e:
        raise S3Error(f"network error: {e}") from e


def upload(raw: bytes, key: str, content_type: str) -> str:
    """Saves `raw` at `key` and returns the public link."""
    r = _request("PUT", key, raw, content_type)
    if not r.ok:
        m = re.search(r"<Message>(.*?)</Message>", r.text or "", re.S)
        raise S3Error(m.group(1) if m else f"upload failed (HTTP {r.status_code})")
    c = _cfg()
    base = c["public"] or f"{c['endpoint']}/{c['bucket']}"
    return f"{base}/{quote(key, safe='/-_.~')}"


def delete(key: str) -> None:
    """Best effort: a leftover file must never block removing a record."""
    try:
        _request("DELETE", key)
    except Exception as e:  # noqa: BLE001
        print("S3 delete failed:", e)