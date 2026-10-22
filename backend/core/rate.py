import time
from functools import wraps

from django.core.cache import cache

from .errors import ApiError as AppError
from .middleware import client_ip


def rate_limit(window_minutes: int, limit: int, message: str, *, only_failures: bool = False, scope: str | None = None):
    """Per-IP fixed-window limiter. only_failures=True counts only responses with status >= 400 (like skipSuccessfulRequests)."""
    def deco(view):
        name = scope or view.__name__

        @wraps(view)
        def wrapped(request, *a, **kw):
            window = int(time.time() // (window_minutes * 60))
            key = f"rl:{name}:{client_ip(request)}:{window}"
            cache.add(key, 0, window_minutes * 60 + 30)
            current = cache.get(key, 0)
            if current >= limit:
                raise AppError(429, message)
            if not only_failures:
                cache.incr(key)
            try:
                resp = view(request, *a, **kw)
            except Exception:
                if only_failures:
                    cache.incr(key)
                raise
            return resp
        return wrapped
    return deco
