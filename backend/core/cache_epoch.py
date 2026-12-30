"""Cross-worker cache epoch helper using Postgres SiteSetting + Django cache.
Works safely under multi-worker Gunicorn with or without Redis."""
import time
from django.core.cache import cache

_LOCAL_KEY = 'gg_cache_epoch_v1'
_SETTING_KEY = 'cache_epoch'


def get_cache_epoch() -> str:
    cached = cache.get(_LOCAL_KEY)
    if cached is not None:
        return str(cached)
    val = '1'
    try:
        from .models import SiteSetting
        row = SiteSetting.objects.filter(key=_SETTING_KEY).first()
        if row and row.value:
            val = str(row.value).strip() or '1'
    except Exception:
        pass
    # Keep per-worker memoization short (5s) when LocMemCache is used; instant when Redis is shared.
    cache.set(_LOCAL_KEY, val, timeout=5)
    return val


def bump_cache_epoch() -> str:
    val = str(int(time.time() * 1000))
    try:
        from .models import SiteSetting
        SiteSetting.objects.update_or_create(
            key=_SETTING_KEY,
            defaults={'value': val, 'note': 'Cross-worker cache invalidation epoch'},
        )
    except Exception:
        pass
    cache.set(_LOCAL_KEY, val, timeout=5)
    cache.delete('gg_home_sections_v1')
    cache.delete('gg_display_count_overrides')
    cache.delete('gg_featured_school_ids')
    return val
