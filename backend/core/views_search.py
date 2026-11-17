"""Search API.

  GET /api/search/suggest?q=banglore        typeahead: schools, localities, cities, states, boards, "did you mean", detected language
  GET /api/schools/browse?...               the listing page: ONE PAGE of schools (default 12), filtered and ranked by the server,
                                            plus (facets=1) the filter counts for the sidebar

Nothing here loads every school. The listing returns only the page that was asked for.
"""
import hashlib

from django.core.cache import cache
from django.db import connection
from django.db.models import Case, Count, ExpressionWrapper, F, FloatField, IntegerField, Q, Value, When
from django.db.models.functions import Coalesce

from . import search
from .errors import ApiError
from .serializers import school_json
from .views import meta, ok, published, route

DEFAULT_LIMIT, MAX_LIMIT = 12, 48


def _weighted_rank_expr():
    """Weighted custom ranking score combining rating (60%), fee transparency & value (25%), and verification/partner status (15%)."""
    rating_score = Coalesce(F('rating'), Value(4.0), output_field=FloatField()) * Value(12.0, output_field=FloatField())
    verified_boost = Case(When(verified=True, then=Value(10.0)), default=Value(0.0), output_field=FloatField())
    partner_boost = Case(When(partner=True, then=Value(8.0)), default=Value(0.0), output_field=FloatField())
    fee_value_score = Case(
        When(fee_min__gt=0, fee_min__lte=150000, then=Value(15.0)),
        When(fee_min__gt=150000, fee_min__lte=350000, then=Value(12.0)),
        When(fee_min__gt=350000, then=Value(9.0)),
        default=Value(4.0),
        output_field=FloatField(),
    )
    return ExpressionWrapper(
        rating_score + verified_boost + partner_boost + fee_value_score,
        output_field=FloatField(),
    )


SORTS = {
    'popularity': lambda: ['-pin_recommended', '-_weighted_score', F('views').desc(nulls_last=True), '-rating', 'id'],
    'recommended': lambda: ['-pin_recommended', '-_weighted_score', '-rating', 'id'],
    'weighted': lambda: ['-pin_recommended', '-_weighted_score', '-rating', 'id'],
    'rating': lambda: ['-rating', '-reviews', 'id'],
    'fee-low': lambda: [Case(When(fee_max=0, then=1), default=0, output_field=IntegerField()), 'fee_min', 'id'],  # undisclosed fees last
    'fee-high': lambda: ['-fee_max', 'id'],
    'name': lambda: ['name', 'id'],
    'newest': lambda: ['-created_at', 'id'],
}
# the same ranges as the "Monthly Fees" filter on the website: key -> (min, max)
FEE_BUCKETS = {'below-3000': (0, 2999), '3000-6000': (3000, 6000), '6001-10000': (6001, 10000), '10001-15000': (10001, 15000),
               'above-15000': (15001, None)}

# filter group id (same ids as the website sidebar) -> how it is stored
GROUP_COLUMNS = {
    'state': ('scalar', 'state'), 'area': ('scalar', 'area'), 'city': ('scalar', 'city'), 'class': ('scalar', 'classes'),
    'gender': ('scalar', 'gender'), 'session': ('scalar', 'session'), 'type': ('scalar', 'type'),
    'board': ('array', 'boards'), 'level': ('array', 'class_levels'), 'category': ('array', 'categories'),
    'activities': ('array', 'facilities'), 'facilities': ('hostel', 'hostel'),
}


# ----------------------------------------------------------------------------- typeahead
def suggest(request):
    return route(request, {'GET': _suggest})


def _suggest(request):
    q = (request.GET.get('q') or '').strip()[:120]
    try:
        limit = max(1, min(10, int(request.GET.get('limit', 6))))
    except ValueError:
        limit = 6
    idx = search.get_index()
    data = idx.suggest(q, limit)
    if len(q) < 2:
        data['popular'] = search.popular(idx)
    resp = ok(data)
    resp['Cache-Control'] = 'public, max-age=20'
    return resp


# ----------------------------------------------------------------------------- listing
def _list(params, name):
    """All values of a repeated parameter (?board=CBSE&board=ICSE) and also comma lists, without blanks."""
    out = []
    for raw in params.getlist(name):
        out.extend(p.strip() for p in raw.split(',') if p.strip())
    return out[:40]


def _int(params, name, default, lo, hi):
    try:
        v = int(params.get(name, default))
    except (TypeError, ValueError):
        raise ApiError(400, 'Validation failed', {name: ['Invalid input: expected int']})
    return max(lo, min(hi, v))


def _number(params, name):
    v = params.get(name)
    if v in (None, ''):
        return None
    try:
        return float(v)
    except ValueError:
        raise ApiError(400, 'Validation failed', {name: ['Invalid input: expected number']})


def parse_filters(params, idx):
    f = {'q': (params.get('q') or '').strip()[:120], 'groups': {}, 'intl': params.get('intl') in ('1', 'true'),
         'partner': params.get('partner') in ('1', 'true'), 'open': params.get('open') in ('1', 'true'),
         'rating': _number(params, 'rating'), 'feeFrom': _number(params, 'feeFrom'), 'feeTo': _number(params, 'feeTo'), 'ids': []}
    for g in GROUP_COLUMNS:
        values = _list(params, g)
        if g in ('state', 'city', 'area'):
            fixed = []
            for v in values:                       # Bengaluru -> Bangalore, any capital letters
                fixed.extend(idx.resolve(g, v))
            values = fixed
        elif g == 'board':
            fixed = []
            for v in values:
                fixed.extend(idx.resolve('board', v))
            values = fixed
        if values:
            f['groups'][g] = values
    for v in _list(params, 'ids'):
        if v.isdigit():
            f['ids'].append(int(v))
    return f


def apply_filters(qs, f, ranked_ids, skip=()):
    """Narrow `qs`. Anything named in `skip` is left out (the filter counts need that)."""
    if f['q'] and 'q' not in skip:
        qs = qs.filter(id__in=ranked_ids)
    if f['ids'] and 'ids' not in skip:
        qs = qs.filter(id__in=f['ids'])
    for g, values in f['groups'].items():
        if g in skip:
            continue
        kind, col = GROUP_COLUMNS[g]
        if kind == 'scalar':
            qs = qs.filter(**{f'{col}__in': values})
        elif kind == 'array':
            qs = qs.filter(**{f'{col}__overlap': values})
        elif 'Hostel' in values:
            qs = qs.filter(hostel=True)
    if f['intl'] and 'intl' not in skip:
        qs = qs.filter(international=True)
    if f['partner'] and 'partner' not in skip:
        qs = qs.filter(partner=True)
    if f['open'] and 'open' not in skip:
        qs = qs.filter(admissions_open=True)
    if f['rating'] is not None and 'rating' not in skip:
        qs = qs.filter(rating__gte=f['rating'])
    if (f['feeFrom'] is not None or f['feeTo'] is not None) and 'fee' not in skip:
        lo = f['feeFrom'] if f['feeFrom'] is not None else 0
        qs = qs.filter(fee_max__gte=lo, fee_max__gt=0)          # schools that do not show a fee are not "cheap"
        if f['feeTo'] is not None:
            qs = qs.filter(fee_min__lte=f['feeTo'])
    return qs


# ----------------------------------------------------------------------------- filter counts
def _array_counts(qs, col):
    """How many schools carry each value of an array column (boards, levels, ...)."""
    try:
        sub_sql, sub_params = qs.order_by().values('id').query.sql_with_params()
        sql = (f'SELECT v, COUNT(*) FROM (SELECT DISTINCT s.id AS sid, v FROM schools s CROSS JOIN LATERAL unnest(s."{col}") AS v '
               f'WHERE s.id IN ({sub_sql})) t WHERE v <> \'\' GROUP BY v ORDER BY 2 DESC, 1 LIMIT 200')
        with connection.cursor() as cur:
            cur.execute(sql, sub_params)
            return [[v, n] for v, n in cur.fetchall()]
    except Exception:  # noqa: BLE001  (empty queryset, other database...) -> count in Python instead
        from collections import Counter
        c = Counter()
        for arr in qs.order_by().values_list(col, flat=True):
            for v in set(arr or []):
                if v:
                    c[v] += 1
        return [[v, n] for v, n in sorted(c.items(), key=lambda x: (-x[1], x[0]))[:200]]


def compute_facets(base_qs, f, ranked_ids):
    groups = {}
    for g, (kind, col) in GROUP_COLUMNS.items():
        qs = apply_filters(base_qs, f, ranked_ids, skip=(g,))
        if kind == 'scalar':
            rows = qs.order_by().exclude(**{col: ''}).values(col).annotate(n=Count('id')).order_by('-n', col)[:200]
            groups[g] = [[r[col], r['n']] for r in rows if r[col]]
        elif kind == 'array':
            groups[g] = _array_counts(qs, col)
        else:
            n = qs.filter(hostel=True).count()
            groups[g] = [['Hostel', n]] if n else []
    qs = apply_filters(base_qs, f, ranked_ids, skip=('intl', 'partner', 'open', 'rating', 'fee'))
    agg = {'international': Count('id', filter=Q(international=True)), 'partner': Count('id', filter=Q(partner=True)),
           'admissionsOpen': Count('id', filter=Q(admissions_open=True)),
           'rating45': Count('id', filter=Q(rating__gte=4.5)), 'rating4': Count('id', filter=Q(rating__gte=4)),
           'rating3': Count('id', filter=Q(rating__gte=3)),
           'under6k': Count('id', filter=Q(fee_max__gt=0, fee_min__lte=6000))}
    for key, (lo, hi) in FEE_BUCKETS.items():
        cond = Q(fee_max__gt=0, fee_max__gte=lo)
        if hi is not None:
            cond &= Q(fee_min__lte=hi)
        agg['fee_' + key] = Count('id', filter=cond)
    res = qs.order_by().aggregate(**agg)
    return {'groups': groups,
            'flags': {k: res[k] for k in ('international', 'partner', 'admissionsOpen', 'rating45', 'rating4', 'rating3', 'under6k')},
            'fee': {k: res['fee_' + k] for k in FEE_BUCKETS}}


# ----------------------------------------------------------------------------- the listing endpoint
def browse(request):
    return route(request, {'GET': _browse})


def _browse(request):
    p = request.GET
    idx = search.get_index()
    f = parse_filters(p, idx)
    page = _int(p, 'page', 1, 1, 100000)
    limit = _int(p, 'limit', DEFAULT_LIMIT, 1, MAX_LIMIT)
    sort = p.get('sort') or ('relevance' if f['q'] else 'popularity')
    if sort == 'relevance' and not f['q']:
        sort = 'popularity'
    if sort != 'relevance' and sort not in SORTS:
        raise ApiError(400, 'Validation failed', {'sort': ['Invalid option: expected one of relevance, ' + ', '.join(SORTS)]})

    ranked = idx.rank(f['q']) if f['q'] else None
    ranked_ids = ranked['ids'] if ranked else []
    base = published()
    qs = apply_filters(base, f, ranked_ids)
    start = (page - 1) * limit

    if sort == 'relevance':
        allowed = set(qs.values_list('id', flat=True))
        ordered = [i for i in ranked_ids if i in allowed]
        total = len(ordered)
        page_ids = ordered[start:start + limit]
        by_id = {s.id: s for s in base.filter(id__in=page_ids)}
        items = [by_id[i] for i in page_ids if i in by_id]
    else:
        total = qs.count()
        items = list(qs.annotate(_weighted_score=_weighted_rank_expr()).order_by(*SORTS[sort]())[start:start + limit])

    extra = {}
    if f['q']:
        info = idx.suggest(f['q'], 1)
        extra['search'] = {'query': f['q'], 'detected': info['detected'], 'didYouMean': info['didYouMean'],
                           'interpreted': info['interpreted'], 'intent': info['intent']}
    if p.get('facets') in ('1', 'true'):
        key = f'facets:{idx.version}:' + request.META.get('QUERY_STRING', '').split('&page=')[0][:900]
        key = 'facets:' + hashlib.md5(key.encode()).hexdigest()
        facets = cache.get(key)
        if facets is None:
            facets = compute_facets(base, f, ranked_ids)
            cache.set(key, facets, 30)
        extra['facets'] = facets
    resp = ok([school_json(s) for s in items], meta=meta(total, page, limit), **extra)
    resp['Cache-Control'] = 'public, max-age=1'
    return resp
