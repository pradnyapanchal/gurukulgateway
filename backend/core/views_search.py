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
from .cache_epoch import get_cache_epoch
from .errors import ApiError
from .models import Review
from .serializers import clear_request_display_cache, school_browse_json, school_json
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


def _featured_school_ids() -> set[int]:
    """Collect school IDs featured via SiteSetting ('featured_school_ids') or active HomeSection ('featured')."""
    ids: set[int] = set()
    try:
        import json
        from .models import HomeSection, SiteSetting

        row = SiteSetting.objects.filter(key='featured_school_ids').first()
        if row and row.value:
            raw = json.loads(row.value)
            if isinstance(raw, list):
                ids.update(int(x) for x in raw if str(x).isdigit())
        sec = HomeSection.objects.filter(key='featured', is_active=True).prefetch_related('items').first()
        if sec is not None:
            ids.update(int(i.school_id) for i in sec.items.all() if i.school_id)
    except Exception:
        pass
    return ids


def parse_filters(params, idx):
    f = {'q': (params.get('q') or '').strip()[:120], 'groups': {}, 'intl': params.get('intl') in ('1', 'true'),
         'partner': params.get('partner') in ('1', 'true') or params.get('featured') in ('1', 'true'), 'open': params.get('open') in ('1', 'true'),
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
            if g == 'type' and 'Day School' in values:
                qs = qs.filter(Q(type__in=values) | Q(boarding_type__icontains='Day'))
            else:
                qs = qs.filter(**{f'{col}__in': values})
        elif kind == 'array':
            qs = qs.filter(**{f'{col}__overlap': values})
        elif 'Hostel' in values:
            qs = qs.filter(hostel=True)
    if f['intl'] and 'intl' not in skip:
        qs = qs.filter(international=True)
    if f['partner'] and 'partner' not in skip:
        extra_featured_ids = _featured_school_ids()
        if extra_featured_ids:
            qs = qs.filter(Q(partner=True) | Q(pin_recommended=True) | Q(id__in=extra_featured_ids))
        else:
            qs = qs.filter(Q(partner=True) | Q(pin_recommended=True))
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
            if g == 'type':
                day_cum_extra = qs.filter(boarding_type__icontains='Day').exclude(type='Day School').count()
                type_map = {r[col]: r['n'] for r in rows if r[col]}
                if day_cum_extra:
                    type_map['Day School'] = type_map.get('Day School', 0) + day_cum_extra
                groups[g] = sorted([[k, v] for k, v in type_map.items()], key=lambda x: (-x[1], x[0]))
            elif g == 'city':
                from collections import Counter
                from .states import normalize_city_label
                c_counts: Counter[str] = Counter()
                for r in rows:
                    cl = normalize_city_label(r[col])
                    if cl:
                        c_counts[cl] += r['n']
                groups[g] = sorted([[k, v] for k, v in c_counts.items()], key=lambda x: (-x[1], x[0]))
            elif g == 'state':
                from collections import Counter
                from .states import normalize_state
                s_counts: Counter[str] = Counter()
                for r in rows:
                    st = normalize_state(r[col]) or ''
                    if st:
                        s_counts[st] += r['n']
                groups[g] = sorted([[k, v] for k, v in s_counts.items()], key=lambda x: (-x[1], x[0]))
            else:
                groups[g] = [[r[col], r['n']] for r in rows if r[col]]
        elif kind == 'array':
            groups[g] = _array_counts(qs, col)
        else:
            n = qs.filter(hostel=True).count()
            groups[g] = [['Hostel', n]] if n else []
    qs = apply_filters(base_qs, f, ranked_ids, skip=('intl', 'partner', 'open', 'rating', 'fee'))
    extra_featured = _featured_school_ids()
    partner_cond = Q(partner=True) | Q(pin_recommended=True) | (Q(id__in=extra_featured) if extra_featured else Q(pk__in=[]))
    agg = {'international': Count('id', filter=Q(international=True)), 'partner': Count('id', filter=partner_cond),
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
    clear_request_display_cache()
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

    if f['ids'] and not p.get('sort'):
        allowed = set(qs.values_list('id', flat=True))
        ordered = [i for i in f['ids'] if i in allowed]
        total = len(ordered)
        page_ids = ordered[start:start + limit]
        by_id = {s.id: s for s in base.filter(id__in=page_ids)}
        items = [by_id[i] for i in page_ids if i in by_id]
    elif sort == 'relevance':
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
        epoch = get_cache_epoch()
        key = f'facets:{epoch}:{idx.version}:' + request.META.get('QUERY_STRING', '').split('&page=')[0][:900]
        key = 'facets:' + hashlib.md5(key.encode()).hexdigest()
        facets = cache.get(key)
        if facets is None:
            facets = compute_facets(base, f, ranked_ids)
            cache.set(key, facets, 60)
        extra['facets'] = facets
    serializer_fn = school_json if p.get('full') == '1' else school_browse_json
    resp = ok([serializer_fn(s) for s in items], meta=meta(total, page, limit), **extra)
    resp['Cache-Control'] = 'public, max-age=15, stale-while-revalidate=60'
    return resp


def _digest_school_row(s):
    return {
        'id': s.id,
        'slug': s.slug,
        'name': s.name,
        'city': s.city or '',
        'state': s.state or '',
        'boards': list(s.boards or []),
        'gender': s.gender or 'Co-ed',
        'type': s.type or '',
        'boardingType': s.boarding_type or '',
        'feeMin': int(s.fee_min or 0),
        'feeMax': int(s.fee_max or 0),
        'feeLabel': s.fee_label or '',
        'studentTeacherRatio': s.student_teacher_ratio or '',
        'founded': s.founded,
        'rating': float(s.rating or 0),
        'reviews': int(s.reviews or 0),
        'views': int(s.views or 0),
        'international': bool(s.international),
    }


def _author_initials(name):
    parts = [p for p in (name or 'Parent').strip().split() if p]
    if not parts:
        return 'PR'
    if len(parts) == 1:
        return parts[0][:2].upper()
    return (parts[0][0] + parts[-1][0]).upper()


def seo_digest(request):
    """GET /api/schools/seo-digest?... — live SEO stats, Top 10 fee table, sub-tables & scoped reviews for any listing page."""
    return route(request, {'GET': _seo_digest})


def _seo_digest(request):
    clear_request_display_cache()
    p = request.GET
    epoch = get_cache_epoch()
    digest_key = 'seo_digest:' + hashlib.md5(f'{epoch}:{request.META.get("QUERY_STRING", "")[:900]}'.encode()).hexdigest()
    cached_payload = cache.get(digest_key)
    if cached_payload is not None:
        resp = ok(cached_payload)
        resp['Cache-Control'] = 'public, max-age=45, stale-while-revalidate=120'
        return resp
    idx = search.get_index()
    f = parse_filters(p, idx)
    ranked = idx.rank(f['q']) if f['q'] else None
    ranked_ids = ranked['ids'] if ranked else []

    base = published()
    qs = apply_filters(base, f, ranked_ids)

    # Broader location+type scope (ignoring gender/board/fee filters) so sub-tables like Girls/Boys/CBSE/IB still populate nicely
    broad_qs = apply_filters(base, f, ranked_ids, skip=('gender', 'board', 'fee', 'intl'))

    total = qs.count()
    agg = qs.aggregate(
        coed=Count('id', filter=Q(gender__iexact='Co-ed')),
        boys=Count('id', filter=Q(gender__iexact='Boys')),
        girls=Count('id', filter=Q(gender__iexact='Girls')),
        international=Count('id', filter=Q(international=True)),
        fee_under_1l=Count('id', filter=Q(fee_max__gt=0, fee_min__lt=100000)),
        fee_1_2l=Count('id', filter=Q(fee_max__gt=0, fee_min__gte=100000, fee_min__lt=200000)),
        fee_2_3l=Count('id', filter=Q(fee_max__gt=0, fee_min__gte=200000, fee_min__lt=300000)),
        fee_3_5l=Count('id', filter=Q(fee_max__gt=0, fee_min__gte=300000, fee_min__lt=500000)),
        fee_5_8l=Count('id', filter=Q(fee_max__gt=0, fee_min__gte=500000, fee_min__lt=800000)),
        fee_8_10l=Count('id', filter=Q(fee_max__gt=0, fee_min__gte=800000, fee_min__lt=1000000)),
        fee_above_10l=Count('id', filter=Q(fee_max__gt=0, fee_min__gte=1000000)),
        full_boarding=Count('id', filter=Q(boarding_type__icontains='Full')),
        day_boarding=Count('id', filter=Q(boarding_type__icontains='Day Boarding')),
        day_cum_boarding=Count('id', filter=Q(boarding_type__icontains='Cum')),
    )

    board_counts = {}
    for b_name, b_cnt in _array_counts(qs, 'boards'):
        board_counts[b_name] = b_cnt

    # Top 10 schools for this exact page (preserve exact custom order if explicit ids were picked by Super Admin)
    is_low_fee = f['feeTo'] is not None
    if f['ids']:
        by_id = {s.id: s for s in qs}
        ordered_chosen = [by_id[i] for i in f['ids'] if i in by_id]
        top10 = [_digest_school_row(s) for s in ordered_chosen[:20]]
    elif is_low_fee:
        top10_qs = qs.annotate(_weighted_score=_weighted_rank_expr()).order_by(
            Case(When(fee_min__gt=0, then=Value(0)), default=Value(1), output_field=IntegerField()),
            'fee_min',
            '-_weighted_score',
            'id',
        )[:10]
        top10 = [_digest_school_row(s) for s in top10_qs]
    else:
        top10_qs = qs.annotate(_weighted_score=_weighted_rank_expr()).order_by(*SORTS['popularity']())[:10]
        top10 = [_digest_school_row(s) for s in top10_qs]

    # Top 5 by popularity / search engagement
    top_search_qs = qs.annotate(_weighted_score=_weighted_rank_expr()).order_by(
        F('views').desc(nulls_last=True), '-reviews', '-rating', '-_weighted_score', 'id'
    )[:5]
    top_by_search = [_digest_school_row(s) for s in top_search_qs]

    # Category sub-tables within this location/type scope
    def _sub5(sub_qs, order_by=None):
        q2 = sub_qs.annotate(_weighted_score=_weighted_rank_expr())
        if order_by:
            q2 = q2.order_by(*order_by)
        else:
            q2 = q2.order_by(*SORTS['popularity']())
        return [_digest_school_row(s) for s in q2[:5]]

    sub_tables = {
        'girls': _sub5(broad_qs.filter(gender__iexact='Girls')),
        'boys': _sub5(broad_qs.filter(gender__iexact='Boys')),
        'coed': _sub5(broad_qs.filter(gender__iexact='Co-ed')),
        'affordable': _sub5(
            broad_qs.filter(fee_max__gt=0, fee_min__lte=500000),
            order_by=['fee_min', '-_weighted_score', 'id'],
        ),
        'cbse': _sub5(broad_qs.filter(boards__contains=['CBSE'])),
        'ib': _sub5(broad_qs.filter(boards__contains=['IB'])),
        'international': _sub5(
            broad_qs.filter(Q(international=True) | Q(boards__contains=['IB']) | Q(boards__contains=['IGCSE']) | Q(boards__contains=['Cambridge']))
        ),
    }

    # Real scoped published reviews strictly matching the current filtered schools
    review_qs = (
        Review.objects.select_related('school')
        .filter(school__in=qs, status='published')
        .order_by('-reviewed_on', '-helpful', '-id')[:24]
    )
    reviews = [
        {
            'id': r.id,
            'author': r.author or 'Verified Parent',
            'initials': _author_initials(r.author),
            'role': r.role or 'Parent',
            'rating': round(float(r.rating or 4.0), 1),
            'title': r.title or '',
            'text': r.text or '',
            'ratings': r.ratings or {},
            'helpful': int(r.helpful or 0),
            'reviewedOn': r.reviewed_on.isoformat() if r.reviewed_on else '',
            'schoolId': r.school_id,
            'schoolName': r.school.name,
            'schoolSlug': r.school.slug,
            'schoolCity': r.school.city or '',
            'schoolFeeLabel': r.school.fee_label or '',
            'schoolType': r.school.type or '',
            'schoolGender': r.school.gender or '',
        }
        for r in review_qs
    ]

    payload = {
        'stats': {
            'total': total,
            'boards': board_counts,
            'genderCounts': {
                'coed': agg['coed'],
                'boys': agg['boys'],
                'girls': agg['girls'],
            },
            'internationalCount': agg['international'],
            'boardingTypes': {
                'fullBoarding': agg['full_boarding'],
                'dayBoarding': agg['day_boarding'],
                'dayCumBoarding': agg['day_cum_boarding'],
            },
            'feeBrackets': {
                'below1L': agg['fee_under_1l'],
                '1to2L': agg['fee_1_2l'],
                '2to3L': agg['fee_2_3l'],
                '3to5L': agg['fee_3_5l'],
                '5to8L': agg['fee_5_8l'],
                '8to10L': agg['fee_8_10l'],
                'above10L': agg['fee_above_10l'],
            },
        },
        'top10': top10,
        'topBySearch': top_by_search,
        'subTables': sub_tables,
        'reviews': reviews,
    }
    cache.set(digest_key, payload, 45)
    resp = ok(payload)
    resp['Cache-Control'] = 'public, max-age=45, stale-while-revalidate=120'
    return resp


def _slugify_geo(val: str) -> str:
    import re
    s = re.sub(r'[^a-z0-9]+', '-', str(val or '').lower().replace('&', ' and ')).strip('-')
    return s


def affiliated_summary(request):
    """Live State-wise & City-wise counts by affiliation board for /affiliated/<board>/<scope>."""
    if request.method != 'GET':
        raise ApiError(405, 'Method not allowed')
    clear_request_display_cache()
    from collections import Counter, defaultdict
    from .states import BUILTIN_CITY_TO_STATE, infer_state, normalize_state

    board_param = (request.GET.get('board') or '').strip()
    board_norm = board_param.lower().replace('-', ' ').strip()
    type_param = (request.GET.get('type') or 'Boarding School').strip()

    epoch = get_cache_epoch()
    aff_key = 'aff_summary:' + hashlib.md5(f'{epoch}:{board_norm}:{type_param}'.encode()).hexdigest()
    cached_aff = cache.get(aff_key)
    if cached_aff is not None:
        resp = ok(cached_aff)
        resp['Cache-Control'] = 'public, max-age=60, stale-while-revalidate=180'
        return resp

    qs = published()
    if type_param and type_param.lower() not in ('all', '*'):
        qs = qs.filter(type=type_param)

    rows = list(qs.values_list('state', 'city', 'boards'))
    board_counts: Counter[str] = Counter()
    board_display: dict[str, str] = {}

    def _clean(val) -> str:
        return ' '.join(str(val or '').split('|')[0].strip().split())

    for _, _, arr in rows:
        if not arr:
            continue
        seen_in_row = set()
        for raw_b in arr:
            b = _clean(raw_b)
            if not b or b.lower() == 'boarding':
                continue
            k = b.lower()
            if k not in seen_in_row:
                seen_in_row.add(k)
                board_counts[k] += 1
                if k not in board_display:
                    board_display[k] = b

    boards_list = [
        {
            'name': board_display[k],
            'slug': _slugify_geo(board_display[k]) or k.replace(' ', '-'),
            'count': cnt,
        }
        for k, cnt in sorted(board_counts.items(), key=lambda x: (-x[1], board_display[x[0]]))
    ]

    def _matches_board(arr) -> bool:
        if not board_norm:
            return True
        if not arr:
            return False
        for raw_b in arr:
            b = _clean(raw_b).lower()
            if not b:
                continue
            if b == board_norm:
                return True
            if board_norm in ('state', 'state board') and 'state' in b:
                return True
            if board_norm in ('ib', 'ib board') and b in ('ib', 'ib board'):
                return True
            if board_norm in ('igcse', 'cambridge', 'cambridge igcse', 'caie', 'caie igcse') and ('igcse' in b or 'cambridge' in b or 'caie' in b):
                return True
        return False

    state_counts: Counter[str] = Counter()
    state_display: dict[str, str] = {}
    state_city_counts: dict[str, Counter[str]] = defaultdict(Counter)
    city_counts: Counter[str] = Counter()
    city_display: dict[str, str] = {}
    city_state: dict[str, str] = {}
    total_matching = 0

    for raw_state, raw_city, arr in rows:
        if not _matches_board(arr):
            continue
        total_matching += 1
        st = normalize_state(_clean(raw_state))
        ct = _clean(raw_city)
        if not st:
            inferred_st, inferred_ct = infer_state(_clean(raw_state), ct, BUILTIN_CITY_TO_STATE)
            st = inferred_st
            if inferred_ct and not ct:
                ct = inferred_ct
        if st:
            sk = st.lower()
            state_counts[sk] += 1
            if sk not in state_display or (st.istitle() and not state_display[sk].istitle()):
                state_display[sk] = st
            if ct:
                state_city_counts[sk][ct] += 1
        if ct:
            ck = ct.lower()
            city_counts[ck] += 1
            if ck not in city_display or (ct.istitle() and not city_display[ck].istitle()):
                city_display[ck] = ct
            if st and ck not in city_state:
                city_state[ck] = st

    states_out = []
    for sk, cnt in sorted(state_counts.items(), key=lambda x: (-x[1], state_display[x[0]])):
        top_cities = [c for c, _ in state_city_counts[sk].most_common(3)]
        s_name = state_display[sk]
        states_out.append({
            'name': s_name,
            'slug': _slugify_geo(s_name),
            'count': cnt,
            'top_cities': top_cities,
        })

    cities_out = []
    for ck, cnt in sorted(city_counts.items(), key=lambda x: (-x[1], city_display[x[0]])):
        c_name = city_display[ck]
        cities_out.append({
            'name': c_name,
            'state': city_state.get(ck, ''),
            'slug': _slugify_geo(c_name),
            'count': cnt,
        })

    aff_payload = {
        'board': board_param,
        'total_schools': total_matching,
        'boards': boards_list,
        'states': states_out,
        'cities': cities_out,
    }
    cache.set(aff_key, aff_payload, 60)
    resp = ok(aff_payload)
    resp['Cache-Control'] = 'public, max-age=60, stale-while-revalidate=180'
    return resp


def location_facets(request):
    """GET /api/schools/location-facets?type=Day+School — live State -> City counts from DB for CategoryPicker."""
    if request.method != 'GET':
        raise ApiError(405, 'Method not allowed')
    from collections import Counter, defaultdict
    from .states import BUILTIN_CITY_TO_STATE, infer_state, normalize_city_label, normalize_state

    type_param = (request.GET.get('type') or '').strip()
    idx = search.get_index()
    cache_key = f'locfacets:{idx.version}:{type_param.lower()}'
    cached = cache.get(cache_key)
    if cached is not None:
        resp = ok(cached)
        resp['Cache-Control'] = 'public, max-age=30'
        return resp

    qs = published()
    if type_param and type_param.lower() not in ('all', '*'):
        if type_param == 'Day School':
            qs = qs.filter(Q(type='Day School') | Q(boarding_type__icontains='Day'))
        else:
            qs = qs.filter(type=type_param)

    raw_rows = list(qs.values('state', 'city').annotate(n=Count('id')))
    city_to_state = dict(BUILTIN_CITY_TO_STATE)
    for r in raw_rows:
        st = normalize_state(r.get('state'))
        ct = normalize_city_label(r.get('city'))
        if st and ct:
            city_to_state.setdefault(ct.casefold(), st)

    state_totals: Counter[str] = Counter()
    state_cities: dict[str, Counter[str]] = defaultdict(Counter)
    total = 0

    for r in raw_rows:
        n = int(r.get('n') or 0)
        if not n:
            continue
        total += n
        raw_st = (r.get('state') or '').strip()
        raw_ct = (r.get('city') or '').strip()
        st = normalize_state(raw_st)
        ct = normalize_city_label(raw_ct)
        if not st:
            inf_st, inf_ct = infer_state(raw_st, raw_ct, city_to_state)
            st = inf_st or ('All India' if raw_st.casefold() == 'india' else '')
            if inf_ct and not ct:
                ct = normalize_city_label(inf_ct)
        if not st:
            continue
        state_totals[st] += n
        if ct and st != 'All India' and not (st == 'Delhi' and ct == 'Delhi'):
            state_cities[st][ct] += n

    states_out = []
    for st in sorted(state_totals.keys(), key=lambda x: ('zzz' if x == 'All India' else x.casefold())):
        cities_list = [
            {'name': c, 'count': cnt}
            for c, cnt in sorted(state_cities[st].items(), key=lambda kv: kv[0].casefold())
        ]
        states_out.append({'name': st, 'count': state_totals[st], 'cities': cities_list})

    payload = {'type': type_param or 'All', 'total': total, 'states': states_out}
    cache.set(cache_key, payload, 60)
    resp = ok(payload)
    resp['Cache-Control'] = 'public, max-age=30'
    return resp
