# # """Scoped listing pages: validation, labels, nearest scopes, SEO text and sitemap rows.
# # One module so views, SEO and the sitemap all build scoped pages the same way.

# # GET /api/schools/scope?state=&city=&board=&type=&gender=   ->  {valid, label, total, scope, nearest_scopes[], seo}
# # GET /api/schools/scope?path=maharashtra/cbse-boarding      ->  same, for clean URLs  /schools-in/maharashtra/cbse-boarding
# # GET /api/seo/scopes                                        ->  every scope that has schools (for sitemap.xml)
# # """
# # from collections import Counter
# # from urllib.parse import urlencode

# # from django.db import connection

# # from .models import GENDERS, SCHOOL_TYPES
# # from .scope_slugs import CITY_ALIASES, MASTER_BOARDS, MASTER_CITIES, alias_group, resolve_path  # noqa: F401
# # from .views import build_school_qs, ok, published, route

# # SCOPE_KEYS = ('state', 'city', 'board', 'type', 'gender')
# # _EMPTY_Q = {'q': None, 'city': None, 'state': None, 'type': None, 'board': None, 'gender': None,
# #             'admissionsOpen': None, 'hostel': None, 'minFee': None, 'maxFee': None}

# # # INDIA_STATES = [
# # #     'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh',
# # #     'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha',
# # #     'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
# # #     'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir',
# # #     'Ladakh', 'Lakshadweep', 'Puducherry',
# # # ]

# # from .states import INDIA_STATES, normalize_state  # noqa: E402

# # # ----------------------------------------------------------------------------- master data
# # def _db_values(column: str) -> list[str]:
# #     return [v for v in published().order_by(column).values_list(column, flat=True).distinct() if v]


# # def _db_boards() -> list[str]:
# #     with connection.cursor() as cur:
# #         cur.execute('SELECT DISTINCT b FROM schools s, unnest(s."boards") b '
# #                     "WHERE s.status NOT IN ('draft','pending','info_requested','rejected','suspended','archived') AND b <> '' ORDER BY b")
# #         return [r[0] for r in cur.fetchall()]


# # def _merge(master: list[str], db: list[str]) -> list[str]:
# #     """Master spelling first (so labels are properly cased), then database values the master list does not have."""
# #     seen = {m.lower() for m in master}
# #     return list(master) + [d for d in db if d.lower() not in seen and not seen.add(d.lower())]

# # def options() -> dict[str, list[str]]:
# #     return {'state': _merge(INDIA_STATES, _db_values('state')), 'city': _merge(MASTER_CITIES, _db_values('city')),
# #             'board': _merge(MASTER_BOARDS, _db_boards()), 'type': list(SCHOOL_TYPES), 'gender': list(GENDERS)}
    
    
# # def _canon(value: str, opts: list[str]) -> str | None:
# #     v = value.strip().lower()
# #     return next((o for o in opts if o.lower() == v), None)


# # def _fix_city_alias(city: str) -> str:
# #     """Master says 'Bengaluru' but the database says 'Bangalore': use the database spelling so counts are right."""
# #     group = alias_group(city)
# #     if len(group) == 1:
# #         return city
# #     db = {c.lower(): c for c in _db_values('city')}
# #     if city.lower() in db:
# #         return city
# #     return next((db[g.lower()] for g in group if g.lower() in db), city)


# # def validate_scope(params) -> tuple[dict | None, dict]:
# #     """Returns (clean_scope, errors). clean_scope is None when any value is unknown to the master data."""
# #     opts = options()
# #     path = (params.get('path') or '').strip('/ ')
# #     if path:
# #         scope = resolve_path(path.split('/'), opts['state'], opts['city'], opts['board'])
# #         if not scope:
# #             return None, {'path': f'Unknown scope path: {path}'}
# #         if scope.get('city'):
# #             scope['city'] = _fix_city_alias(scope['city'])
# #         return scope, {}
# #     raw = {k: (params.get(k) or '').strip() for k in SCOPE_KEYS}
# #     raw = {k: v for k, v in raw.items() if v}
# #     if not raw:
# #         return None, {'scope': 'No scope given'}
# #     clean, bad = {}, {}
# #     for k, v in raw.items():
# #         found = _canon(v, opts[k])
# #         if found:
# #             clean[k] = found
# #         else:
# #             bad[k] = f'Unknown {k}: {v}'
# #     if bad:
# #         return None, bad
# #     if clean.get('city'):
# #         clean['city'] = _fix_city_alias(clean['city'])
# #     return clean, {}


# # # ----------------------------------------------------------------------------- counting + labels
# # def count_scope(scope: dict) -> int:
# #     return build_school_qs({**_EMPTY_Q, **scope}).count()


# # def scope_label(scope: dict) -> str:
# #     """'CBSE Boarding Schools in Maharashtra'. Used for the H1, breadcrumb and SEO title."""
# #     typ = (scope.get('type') or 'School').replace(' School', '')
# #     noun = 'Schools' if typ == 'School' else f'{typ} Schools'
# #     parts = [scope['board']] if scope.get('board') else []
# #     if scope.get('gender'):
# #         parts.append({'Boys': "Boys'", 'Girls': "Girls'", 'Co-ed': 'Co-ed'}[scope['gender']])
# #     label = ' '.join(parts + [noun])
# #     where = ', '.join(x for x in (scope.get('city'), scope.get('state')) if x)
# #     return f'{label} in {where}' if where else label


# # def scope_seo(scope: dict, total: int) -> dict:
# #     label = scope_label(scope)
# #     return {
# #         'title': f'{label} ({total}) | GurukulGateway' if total else f'{label} | GurukulGateway',
# #         'description': (f'Browse {total} {label} on GurukulGateway. Compare fees, boards, ratings and admission details, '
# #                         f'then book free counselling.' if total else
# #                         f'{label}: no schools listed yet. Talk to our counsellors for help finding the right school.'),
# #         'h1': f'{label} ({total})' if total else label,
# #         'noindex': total == 0,
# #     }


# # def scope_query(scope: dict) -> str:
# #     return urlencode({'scope': 1, **{k: scope[k] for k in SCOPE_KEYS if scope.get(k)}})


# # # ----------------------------------------------------------------------------- nearest scopes
# # def nearest_scopes(scope: dict, limit: int = 6) -> list[dict]:
# #     """Empty-state links: drop one key at a time (same board nationally, same state with any board, ...),
# #     plus other states that do have schools for the remaining filters, most schools first."""
# #     out, seen = [], set()

# #     def add(s: dict):
# #         key = tuple(sorted(s.items()))
# #         if not s or key in seen or s == scope:
# #             return
# #         seen.add(key)
# #         n = count_scope(s)
# #         if n:
# #             out.append({'label': scope_label(s), 'query': scope_query(s), 'scope': s, 'total': n})

# #     for drop in ('city', 'gender', 'type', 'board', 'state'):
# #         if drop in scope:
# #             add({k: v for k, v in scope.items() if k != drop})
# #     if scope.get('state'):
# #         rest = {k: v for k, v in scope.items() if k not in ('state', 'city')}
# #         if rest:
# #             states = build_school_qs({**_EMPTY_Q, **rest}).exclude(state__iexact=scope['state']).values_list('state', flat=True)
# #             by_low: Counter = Counter(s.lower() for s in states)
# #             names = {s.lower(): s for s in INDIA_STATES}
# #             for low, _ in by_low.most_common(3):
# #                 add({**rest, 'state': names.get(low, low.title())})
# #     return out[:limit]


# # # ----------------------------------------------------------------------------- views
# # def scope_view(request):
# #     def get(r):
# #         clean, bad = validate_scope(r.GET)
# #         if clean is None:
# #             resp = ok({'valid': False, 'label': '', 'total': 0, 'scope': {}, 'nearest_scopes': [], 'errors': bad})
# #             resp['Cache-Control'] = 'no-store'
# #             return resp
# #         total = count_scope(clean)
# #         resp = ok({'valid': True, 'label': scope_label(clean), 'total': total, 'scope': clean,
# #                    'nearest_scopes': nearest_scopes(clean) if total == 0 else [], 'seo': scope_seo(clean, total)})
# #         resp['Cache-Control'] = 'public, max-age=60'
# #         return resp
# #     return route(request, {'GET': get})


# # def seo_scopes_view(request):
# #     """Every scope with at least one school (state, city, board, type and their combinations), for sitemap.xml."""
# #     def get(r):
# #         names = {'state': {s.lower(): s for s in INDIA_STATES}, 'city': {c.lower(): c for c in MASTER_CITIES},
# #                  'board': {b.lower(): b for b in MASTER_BOARDS}}
# #         norm = lambda kind, v: names[kind].get((v or '').lower(), v)  # noqa: E731
# #         c: Counter = Counter()
# #         for st, city, typ, boards in published().values_list('state', 'city', 'type', 'boards'):
# #             st = normalize_state(st)
# #             if not st:
# #                 continue  # unknown or messy state: keep it out of the sitemap
# #             city = norm('city', city)
# #             c[(('state', st),)] += 1
# #             c[(('state', st), ('city', city))] += 1
# #             c[(('type', typ),)] += 1
# #             c[(('state', st), ('type', typ))] += 1
# #             c[(('state', st), ('city', city), ('type', typ))] += 1
# #             for b in boards or []:
# #                 b = norm('board', b)
# #                 c[(('board', b),)] += 1
# #                 c[(('state', st), ('board', b))] += 1
# #                 c[(('state', st), ('board', b), ('type', typ))] += 1
# #         items = [{'scope': dict(k), 'total': n} for k, n in c.items() if all(v for _, v in k)]
# #         resp = ok({'scopes': items})
# #         resp['Cache-Control'] = 'public, max-age=300'
# #         return resp
# #     return route(request, {'GET': get})






# """Scoped listing pages: validation, labels, nearest scopes, SEO text and sitemap rows.
# One module so views, SEO and the sitemap all build scoped pages the same way.

# GET /api/schools/scope?state=&city=&board=&type=&gender=   ->  {valid, label, total, scope, nearest_scopes[], seo}
# GET /api/schools/scope?path=maharashtra/cbse-boarding      ->  same, for clean URLs  /schools-in/maharashtra/cbse-boarding
# GET /api/seo/scopes                                        ->  every scope that has schools (for sitemap.xml)
# """
# from collections import Counter
# from urllib.parse import urlencode

# from django.db import connection

# from .models import GENDERS, SCHOOL_TYPES
# from .scope_slugs import CITY_ALIASES, MASTER_BOARDS, MASTER_CITIES, alias_group, resolve_path  # noqa: F401
# from .views import build_school_qs, ok, published, route

# SCOPE_KEYS = ('state', 'city', 'board', 'type', 'gender')
# _EMPTY_Q = {'q': None, 'city': None, 'state': None, 'type': None, 'board': None, 'gender': None,
#             'admissionsOpen': None, 'hostel': None, 'minFee': None, 'maxFee': None}

# from .states import INDIA_STATES, normalize_state  # noqa: E402  (single source of truth)


# # ----------------------------------------------------------------------------- master data
# def _db_values(column: str) -> list[str]:
#     return [v for v in published().order_by(column).values_list(column, flat=True).distinct() if v]


# def _db_boards() -> list[str]:
#     with connection.cursor() as cur:
#         cur.execute('SELECT DISTINCT b FROM schools s, unnest(s."boards") b '
#                     "WHERE s.status NOT IN ('draft','pending','info_requested','rejected','suspended','archived') AND b <> '' ORDER BY b")
#         return [r[0] for r in cur.fetchall()]


# def _merge(master: list[str], db: list[str]) -> list[str]:
#     """Master spelling first (so labels are properly cased), then database values the master list does not have."""
#     seen = {m.lower() for m in master}
#     return list(master) + [d for d in db if d.lower() not in seen and not seen.add(d.lower())]


# def options() -> dict[str, list[str]]:
#     return {'state': list(INDIA_STATES), 'city': _merge(MASTER_CITIES, _db_values('city')),
#             'board': _merge(MASTER_BOARDS, _db_boards()), 'type': list(SCHOOL_TYPES), 'gender': list(GENDERS)}


# def _canon(value: str, opts: list[str]) -> str | None:
#     v = value.strip().lower()
#     return next((o for o in opts if o.lower() == v), None)


# def _fix_city_alias(city: str) -> str:
#     """Master says 'Bengaluru' but the database says 'Bangalore': use the database spelling so counts are right."""
#     group = alias_group(city)
#     if len(group) == 1:
#         return city
#     db = {c.lower(): c for c in _db_values('city')}
#     if city.lower() in db:
#         return city
#     return next((db[g.lower()] for g in group if g.lower() in db), city)


# def validate_scope(params) -> tuple[dict | None, dict]:
#     """Returns (clean_scope, errors). clean_scope is None when any value is unknown to the master data."""
#     opts = options()
#     path = (params.get('path') or '').strip('/ ')
#     if path:
#         scope = resolve_path(path.split('/'), opts['state'], opts['city'], opts['board'])
#         if not scope:
#             return None, {'path': f'Unknown scope path: {path}'}
#         if scope.get('city'):
#             scope['city'] = _fix_city_alias(scope['city'])
#         return scope, {}
#     raw = {k: (params.get(k) or '').strip() for k in SCOPE_KEYS}
#     raw = {k: v for k, v in raw.items() if v}
#     if not raw:
#         return None, {'scope': 'No scope given'}
#     clean, bad = {}, {}
#     for k, v in raw.items():
#         found = _canon(v, opts[k])
#         if found:
#             clean[k] = found
#         else:
#             bad[k] = f'Unknown {k}: {v}'
#     if bad:
#         return None, bad
#     if clean.get('city'):
#         clean['city'] = _fix_city_alias(clean['city'])
#     return clean, {}


# # ----------------------------------------------------------------------------- counting + labels
# def count_scope(scope: dict) -> int:
#     return build_school_qs({**_EMPTY_Q, **scope}).count()


# def scope_label(scope: dict) -> str:
#     """'CBSE Boarding Schools in Maharashtra'. Used for the H1, breadcrumb and SEO title."""
#     typ = (scope.get('type') or 'School').replace(' School', '')
#     noun = 'Schools' if typ == 'School' else f'{typ} Schools'
#     parts = [scope['board']] if scope.get('board') else []
#     if scope.get('gender'):
#         parts.append({'Boys': "Boys'", 'Girls': "Girls'", 'Co-ed': 'Co-ed'}[scope['gender']])
#     label = ' '.join(parts + [noun])
#     where = ', '.join(x for x in (scope.get('city'), scope.get('state')) if x)
#     return f'{label} in {where}' if where else label


# def scope_seo(scope: dict, total: int) -> dict:
#     label = scope_label(scope)
#     return {
#         'title': f'{label} ({total}) | GurukulGateway' if total else f'{label} | GurukulGateway',
#         'description': (f'Browse {total} {label} on GurukulGateway. Compare fees, boards, ratings and admission details, '
#                         f'then book free counselling.' if total else
#                         f'{label}: no schools listed yet. Talk to our counsellors for help finding the right school.'),
#         'h1': f'{label} ({total})' if total else label,
#         'noindex': total == 0,
#     }


# def scope_query(scope: dict) -> str:
#     return urlencode({'scope': 1, **{k: scope[k] for k in SCOPE_KEYS if scope.get(k)}})


# # ----------------------------------------------------------------------------- nearest scopes
# def nearest_scopes(scope: dict, limit: int = 6) -> list[dict]:
#     """Empty-state links: drop one key at a time (same board nationally, same state with any board, ...),
#     plus other states that do have schools for the remaining filters, most schools first."""
#     out, seen = [], set()

#     def add(s: dict):
#         key = tuple(sorted(s.items()))
#         if not s or key in seen or s == scope:
#             return
#         seen.add(key)
#         n = count_scope(s)
#         if n:
#             out.append({'label': scope_label(s), 'query': scope_query(s), 'scope': s, 'total': n})

#     for drop in ('city', 'gender', 'type', 'board', 'state'):
#         if drop in scope:
#             add({k: v for k, v in scope.items() if k != drop})
#     if scope.get('state'):
#         rest = {k: v for k, v in scope.items() if k not in ('state', 'city')}
#         if rest:
#             states = build_school_qs({**_EMPTY_Q, **rest}).exclude(state__iexact=scope['state']).values_list('state', flat=True)
#             by_low: Counter = Counter(s.lower() for s in states)
#             names = {s.lower(): s for s in INDIA_STATES}
#             for low, _ in by_low.most_common(3):
#                 add({**rest, 'state': names.get(low, low.title())})
#     return out[:limit]


# # ----------------------------------------------------------------------------- views
# def scope_view(request):
#     def get(r):
#         clean, bad = validate_scope(r.GET)
#         if clean is None:
#             resp = ok({'valid': False, 'label': '', 'total': 0, 'scope': {}, 'nearest_scopes': [], 'errors': bad})
#             resp['Cache-Control'] = 'no-store'
#             return resp
#         total = count_scope(clean)
#         resp = ok({'valid': True, 'label': scope_label(clean), 'total': total, 'scope': clean,
#                    'nearest_scopes': nearest_scopes(clean) if total == 0 else [], 'seo': scope_seo(clean, total)})
#         resp['Cache-Control'] = 'public, max-age=60'
#         return resp
#     return route(request, {'GET': get})


# def seo_scopes_view(request):
#     """Every scope with at least one school (state, city, board, type and their combinations), for sitemap.xml."""
#     def get(r):
#         names = {'state': {s.lower(): s for s in INDIA_STATES}, 'city': {c.lower(): c for c in MASTER_CITIES},
#                  'board': {b.lower(): b for b in MASTER_BOARDS}}
#         norm = lambda kind, v: names[kind].get((v or '').lower(), v)  # noqa: E731
#         c: Counter = Counter()
#         for st, city, typ, boards in published().values_list('state', 'city', 'type', 'boards'):
#             st = normalize_state(st)
#             if not st:
#                 continue  # unknown or messy state: keep it out of the sitemap
#             city = norm('city', city)
#             c[(('state', st),)] += 1
#             c[(('state', st), ('city', city))] += 1
#             c[(('type', typ),)] += 1
#             c[(('state', st), ('type', typ))] += 1
#             c[(('state', st), ('city', city), ('type', typ))] += 1
#             for b in boards or []:
#                 b = norm('board', b)
#                 c[(('board', b),)] += 1
#                 c[(('state', st), ('board', b))] += 1
#                 c[(('state', st), ('board', b), ('type', typ))] += 1
#         items = [{'scope': dict(k), 'total': n} for k, n in c.items() if all(v for _, v in k)]
#         resp = ok({'scopes': items})
#         resp['Cache-Control'] = 'public, max-age=300'
#         return resp
#     return route(request, {'GET': get})












































"""Scoped listing pages: validation, labels, nearest scopes, SEO text and sitemap rows.
One module so views, SEO and the sitemap all build scoped pages the same way.

GET /api/schools/scope?state=&city=&board=&type=&gender=   ->  {valid, label, total, scope, nearest_scopes[], seo}
GET /api/schools/scope?path=maharashtra/cbse-boarding      ->  same, for clean URLs  /schools-in/maharashtra/cbse-boarding
GET /api/seo/scopes                                        ->  every scope that has schools (for sitemap.xml)
"""
from collections import Counter
from urllib.parse import urlencode

from django.db import connection

from .models import GENDERS, SCHOOL_TYPES
from .scope_slugs import CITY_ALIASES, MASTER_BOARDS, MASTER_CITIES, alias_group, resolve_path  # noqa: F401
from .views import build_school_qs, ok, published, route

SCOPE_KEYS = ('state', 'city', 'board', 'type', 'gender')
_EMPTY_Q = {'q': None, 'city': None, 'state': None, 'type': None, 'board': None, 'gender': None,
            'admissionsOpen': None, 'hostel': None, 'minFee': None, 'maxFee': None}

from .states import INDIA_STATES, normalize_state  # noqa: E402  (single source of truth)


# ----------------------------------------------------------------------------- master data
def _db_values(column: str) -> list[str]:
    return [v for v in published().order_by(column).values_list(column, flat=True).distinct() if v]


def _db_boards() -> list[str]:
    with connection.cursor() as cur:
        cur.execute('SELECT DISTINCT b FROM schools s, unnest(s."boards") b '
                    "WHERE s.status NOT IN ('draft','pending','info_requested','rejected','suspended','archived','hidden') AND b <> '' ORDER BY b")
        return [r[0] for r in cur.fetchall()]


def _merge(master: list[str], db: list[str]) -> list[str]:
    """Master spelling first (so labels are properly cased), then database values the master list does not have."""
    seen = {m.lower() for m in master}
    return list(master) + [d for d in db if d.lower() not in seen and not seen.add(d.lower())]


def options() -> dict[str, list[str]]:
    return {'state': list(INDIA_STATES), 'city': _merge(MASTER_CITIES, _db_values('city')),
            'board': _merge(MASTER_BOARDS, _db_boards()), 'type': list(SCHOOL_TYPES), 'gender': list(GENDERS)}


def _canon(value: str, opts: list[str]) -> str | None:
    v = value.strip().lower()
    return next((o for o in opts if o.lower() == v), None)


def _fix_city_alias(city: str) -> str:
    """Master says 'Bengaluru' but the database says 'Bangalore': use the database spelling so counts are right."""
    group = alias_group(city)
    if len(group) == 1:
        return city
    db = {c.lower(): c for c in _db_values('city')}
    if city.lower() in db:
        return city
    return next((db[g.lower()] for g in group if g.lower() in db), city)


def validate_scope(params) -> tuple[dict | None, dict]:
    """Returns (clean_scope, errors). clean_scope is None when any value is unknown to the master data."""
    opts = options()
    path = (params.get('path') or '').strip('/ ')
    if path:
        scope = resolve_path(path.split('/'), opts['state'], opts['city'], opts['board'])
        if not scope:
            return None, {'path': f'Unknown scope path: {path}'}
        if scope.get('city'):
            scope['city'] = _fix_city_alias(scope['city'])
        return scope, {}
    raw = {k: (params.get(k) or '').strip() for k in SCOPE_KEYS}
    raw = {k: v for k, v in raw.items() if v}
    if not raw:
        return None, {'scope': 'No scope given'}
    clean, bad = {}, {}
    for k, v in raw.items():
        found = _canon(v, opts[k])
        if found:
            clean[k] = found
        else:
            bad[k] = f'Unknown {k}: {v}'
    if bad:
        return None, bad
    if clean.get('city'):
        clean['city'] = _fix_city_alias(clean['city'])
    return clean, {}


# ----------------------------------------------------------------------------- counting + labels
def count_scope(scope: dict) -> int:
    return build_school_qs({**_EMPTY_Q, **scope}).count()


def scope_label(scope: dict) -> str:
    """'CBSE Boarding Schools in Maharashtra'. Used for the H1, breadcrumb and SEO title."""
    typ = (scope.get('type') or 'School').replace(' School', '')
    noun = 'Schools' if typ == 'School' else f'{typ} Schools'
    parts = [scope['board']] if scope.get('board') else []
    if scope.get('gender'):
        parts.append({'Boys': "Boys'", 'Girls': "Girls'", 'Co-ed': 'Co-ed'}[scope['gender']])
    label = ' '.join(parts + [noun])
    where = ', '.join(x for x in (scope.get('city'), scope.get('state')) if x)
    return f'{label} in {where}' if where else label


def scope_seo(scope: dict, total: int) -> dict:
    label = scope_label(scope)
    return {
        'title': f'{label} ({total}) | GurukulGateway' if total else f'{label} | GurukulGateway',
        'description': (f'Browse {total} {label} on GurukulGateway. Compare fees, boards, ratings and admission details, '
                        f'then book free counselling.' if total else
                        f'{label}: no schools listed yet. Talk to our counsellors for help finding the right school.'),
        'h1': f'{label} ({total})' if total else label,
        'noindex': total == 0,
    }


def scope_query(scope: dict) -> str:
    return urlencode({'scope': 1, **{k: scope[k] for k in SCOPE_KEYS if scope.get(k)}})


# ----------------------------------------------------------------------------- nearest scopes
def nearest_scopes(scope: dict, limit: int = 6) -> list[dict]:
    """Empty-state links: drop one key at a time (same board nationally, same state with any board, ...),
    plus other states that do have schools for the remaining filters, most schools first."""
    out, seen = [], set()

    def add(s: dict):
        key = tuple(sorted(s.items()))
        if not s or key in seen or s == scope:
            return
        seen.add(key)
        n = count_scope(s)
        if n:
            out.append({'label': scope_label(s), 'query': scope_query(s), 'scope': s, 'total': n})

    for drop in ('city', 'gender', 'type', 'board', 'state'):
        if drop in scope:
            add({k: v for k, v in scope.items() if k != drop})
    if scope.get('state'):
        rest = {k: v for k, v in scope.items() if k not in ('state', 'city')}
        if rest:
            states = build_school_qs({**_EMPTY_Q, **rest}).exclude(state__iexact=scope['state']).values_list('state', flat=True)
            by_low: Counter = Counter(s.lower() for s in states)
            names = {s.lower(): s for s in INDIA_STATES}
            for low, _ in by_low.most_common(3):
                add({**rest, 'state': names.get(low, low.title())})
    return out[:limit]


def compute_live_scope_stats(scope: dict) -> dict:
    from django.db.models import Avg, Max, Min, Sum
    from django.utils import timezone
    qs = build_school_qs({**_EMPTY_Q, **scope})
    total = qs.count()
    if total == 0:
        return {
            'schoolCount': 0,
            'feeMin': 0,
            'feeMax': 0,
            'averageFee': 0,
            'averageRating': 0,
            'reviewCount': 0,
            'updatedAt': timezone.now().date().isoformat(),
        }
    fee_agg = qs.filter(fee_max__gt=0).aggregate(
        min_fee=Min('fee_min'),
        max_fee=Max('fee_max'),
        avg_fee=Avg('fee_min'),
    )
    rating_agg = qs.aggregate(
        avg_rating=Avg('rating'),
        total_reviews=Sum('reviews'),
    )
    return {
        'schoolCount': total,
        'feeMin': round(fee_agg['min_fee'] or 0),
        'feeMax': round(fee_agg['max_fee'] or 0),
        'averageFee': round(fee_agg['avg_fee'] or 0),
        'averageRating': round(rating_agg['avg_rating'] or 4.5, 1),
        'reviewCount': int(rating_agg['total_reviews'] or 0),
        'updatedAt': timezone.now().date().isoformat(),
    }


# ----------------------------------------------------------------------------- views
def scope_view(request):
    def get(r):
        clean, bad = validate_scope(r.GET)
        if clean is None:
            resp = ok({'valid': False, 'label': '', 'total': 0, 'scope': {}, 'nearest_scopes': [], 'errors': bad})
            resp['Cache-Control'] = 'no-store'
            return resp
        total = count_scope(clean)
        stats = compute_live_scope_stats(clean)
        resp = ok({'valid': True, 'label': scope_label(clean), 'total': total, 'scope': clean,
                   'stats': stats,
                   'nearest_scopes': nearest_scopes(clean) if total == 0 else [], 'seo': scope_seo(clean, total)})
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp
    return route(request, {'GET': get})


def seo_scopes_view(request):
    """Every scope with at least one school (state, city, board, type and their combinations), for sitemap.xml."""
    def get(r):
        names = {'state': {s.lower(): s for s in INDIA_STATES}, 'city': {c.lower(): c for c in MASTER_CITIES},
                 'board': {b.lower(): b for b in MASTER_BOARDS}}
        norm = lambda kind, v: names[kind].get((v or '').lower(), v)  # noqa: E731
        c: Counter = Counter()
        for st, city, typ, boards in published().values_list('state', 'city', 'type', 'boards'):
            st = normalize_state(st)
            if not st:
                continue  # unknown or messy state: keep it out of the sitemap
            city = norm('city', city)
            c[(('state', st),)] += 1
            c[(('state', st), ('city', city))] += 1
            c[(('type', typ),)] += 1
            c[(('state', st), ('type', typ))] += 1
            c[(('state', st), ('city', city), ('type', typ))] += 1
            for b in boards or []:
                b = norm('board', b)
                c[(('board', b),)] += 1
                c[(('state', st), ('board', b))] += 1
                c[(('state', st), ('board', b), ('type', typ))] += 1
        items = [{'scope': dict(k), 'total': n} for k, n in c.items() if all(v for _, v in k)]
        resp = ok({'scopes': items})
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp
    return route(request, {'GET': get})
