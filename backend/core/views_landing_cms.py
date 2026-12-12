"""Advanced Dynamic Landing Pages CMS API (DB-backed via SiteSetting JSON, zero destructive migrations).

Preserves 100% of existing landing pages, FAQs, shared below-listing content, and revision snapshots,
while adding full section/table page builder, independent per-section filter engine, reusable templates,
saved dynamic school groups, draft/publish separation, and bulk template apply.

Public:
  GET  /api/landing-pages/resolve?slug=<slug>&city=...&state=...&type=...&board=...
  GET  /api/landing-pages/shared-below

Super Admin (require_roles('super_admin', 'admin')):
  GET/POST       /api/admin/landing-pages
  GET/PATCH/DEL  /api/admin/landing-pages/<page_id>
  GET/POST       /api/admin/landing-pages/shared-below
  POST           /api/admin/landing-pages/faqs
  GET            /api/admin/landing-pages/schools-picker
  GET            /api/admin/landing-pages/blogs-picker
  POST           /api/admin/landing-pages/filter-preview
  GET/POST       /api/admin/landing-pages/templates
  DELETE         /api/admin/landing-pages/templates/<tpl_id>
  POST           /api/admin/landing-pages/templates/apply
  GET/POST       /api/admin/landing-pages/groups
  DELETE         /api/admin/landing-pages/groups/<group_id>
  POST           /api/admin/landing-pages/restore-version
"""
import copy
import json
import re
import uuid
from datetime import datetime, timezone

from django.db.models import Avg, Count, Q

from .auth import require_roles
from .errors import ApiError
from .models import Review, School, SiteSetting
from .views import ok, published, route


def _parse_body(request):
    try:
        return json.loads((request.body or b'{}').decode('utf-8'))
    except Exception:
        raise ApiError(400, 'Invalid JSON body.')


PAGES_KEY = 'dynamic_landing_pages_v1'
FAQS_KEY = 'dynamic_landing_faqs_v1'
VERSIONS_KEY = 'dynamic_landing_versions_v1'
SHARED_BELOW_KEY = 'dynamic_landing_shared_below_v1'
TEMPLATES_KEY = 'dynamic_landing_templates_v1'
GROUPS_KEY = 'dynamic_landing_groups_v1'

BELOW_FIELDS = (
    'overviewText',
    'whyPopularText',
    'admissionProcessText',
    'howToChooseText',
    'methodologyText',
    'bottomText',
    'authorName',
    'authorRole',
    'authorBio',
)

VALID_SHARED_SCOPES = ('all', 'Boarding School', 'Day School', 'Play School')

ALLOWED_DATA_FIELDS = {
    'rank': 'Rank',
    'name': 'School Name',
    'city': 'City',
    'state': 'State',
    'location': 'Location (City, State)',
    'locality': 'Locality / Area',
    'boards': 'Board Affiliation',
    'feeLabel': 'Annual Fees',
    'studentTeacherRatio': 'Student-Teacher Ratio',
    'founded': 'Year of Establishment',
    'gender': 'Co-ed / Gender Status',
    'type': 'School Category',
    'boardingType': 'Boarding Type',
    'classes': 'Classes Offered',
    'rating': 'Genuine Review Rating',
    'reviews': 'Approved Review Count',
    'views': 'Profile Views',
    'facilities': 'Key Facilities',
    'admissionsOpen': 'Admissions Status',
    'verified': 'Verification Status',
    'international': 'International Status',
}

ALLOWED_SORTS = {
    'highest_rated',
    'lowest_fees',
    'highest_fees',
    'most_viewed',
    'recently_added',
    'alphabetical',
    'manual',
    'featured',
}

_SCRIPT_RE = re.compile(r'<\s*(script|iframe|object|embed|style)[^>]*>.*?<\s*/\s*\1\s*>', re.I | re.S)
_EVENT_ATTR_RE = re.compile(r'\son[a-z]+\s*=\s*(?:"[^"]*"|\'[^\']*\'|[^\s>]+)', re.I)
_JS_HREF_RE = re.compile(r'(href|src)\s*=\s*(["\'])\s*javascript:[^"\']*\2', re.I)


def _sanitize_html(raw: str) -> str:
    txt = str(raw or '')
    txt = _SCRIPT_RE.sub('', txt)
    txt = _EVENT_ATTR_RE.sub('', txt)
    txt = _JS_HREF_RE.sub(r'\1="#"', txt)
    return txt.strip()


def _safe_url(raw: str) -> str:
    s = str(raw or '').strip()
    if not s:
        return ''
    low = s.lower()
    if low.startswith(('http://', 'https://', '/', '#')):
        return s
    return ''


def _now_iso():
    return datetime.now(timezone.utc).isoformat()


def _clean_slug(raw: str) -> str:
    return (raw or '').strip().lower().strip('/')


def _load_json(key: str, default):
    row = SiteSetting.objects.filter(pk=key).first()
    if not row or not row.value:
        return copy.deepcopy(default)
    try:
        data = json.loads(row.value)
        return data if isinstance(data, type(default)) else copy.deepcopy(default)
    except Exception:
        return copy.deepcopy(default)


def _save_json(key: str, data, note: str = ''):
    SiteSetting.objects.update_or_create(
        key=key,
        defaults={'value': json.dumps(data, ensure_ascii=False), 'note': note[:200]},
    )


def _format_fee_label(s: School) -> str:
    if s.fee_label and str(s.fee_label).strip():
        return str(s.fee_label).strip()
    fmin = int(s.fee_min or 0)
    fmax = int(s.fee_max or 0)
    if fmin <= 0 and fmax <= 0:
        return ''
    if fmin > 0 and fmax > fmin:
        return f'₹{fmin:,} – ₹{fmax:,}/yr'
    val = fmin or fmax
    return f'₹{val:,}/yr'


def _genuine_review_stats_map(school_ids: list[int]) -> dict[int, tuple[float, int]]:
    """Return {school_id: (avg_rating, count)} strictly from genuine published Review rows."""
    if not school_ids:
        return {}
    rows = (
        Review.objects.filter(school_id__in=school_ids, status='published')
        .values('school_id')
        .annotate(cnt=Count('id'), avg=Avg('rating'))
    )
    out = {}
    for r in rows:
        cnt = int(r['cnt'] or 0)
        avg = round(float(r['avg'] or 0.0), 1) if cnt > 0 else 0.0
        out[int(r['school_id'])] = (avg, cnt)
    return out


def _apply_school_filters(filters: dict, base_qs=None):
    """Strictly parameterized Django ORM filter builder over real School columns."""
    qs = base_qs if base_qs is not None else published()
    if not isinstance(filters, dict):
        return qs

    combinator = str(filters.get('combinator') or 'AND').upper()
    if combinator not in ('AND', 'OR'):
        combinator = 'AND'

    clauses = []

    def _str_list(key):
        val = filters.get(key)
        if isinstance(val, list):
            return [str(x).strip() for x in val if str(x).strip()]
        if isinstance(val, str) and val.strip():
            return [x.strip() for x in val.split(',') if x.strip()]
        return []

    states = _str_list('states') or _str_list('state')
    if states:
        q = Q()
        for st in states:
            q |= Q(state__icontains=st)
        clauses.append(q)

    cities = _str_list('cities') or _str_list('city')
    if cities:
        q = Q()
        for ct in cities:
            # Handle Bengaluru / Bangalore equivalence cleanly
            if ct.lower() in ('bengaluru', 'bangalore'):
                q |= Q(city__icontains='bengaluru') | Q(city__icontains='bangalore')
            else:
                q |= Q(city__icontains=ct)
        clauses.append(q)

    localities = _str_list('localities') or _str_list('locality')
    if localities:
        q = Q()
        for loc in localities:
            q |= Q(locality__icontains=loc) | Q(area__icontains=loc)
        clauses.append(q)

    pincodes = _str_list('pincodes') or _str_list('pincode')
    if pincodes:
        q = Q()
        for pc in pincodes:
            q |= Q(pincode__icontains=pc)
        clauses.append(q)

    categories = _str_list('categories') or _str_list('types') or _str_list('type')
    if categories:
        q = Q()
        for cat in categories:
            low = cat.lower()
            if 'international' in low:
                q |= Q(international=True) | Q(boards__icontains='IB') | Q(boards__icontains='Cambridge') | Q(boards__icontains='IGCSE')
            elif 'government' in low or 'govt' in low:
                q |= Q(name__icontains='Jawahar Navodaya') | Q(name__icontains='Sainik') | Q(name__icontains='Kendriya') | Q(name__icontains='Rashtriya') | Q(categories__icontains='Government')
            elif 'day-cum-boarding' in low or 'day cum boarding' in low:
                q |= Q(boarding_type__icontains='Day-cum-Boarding') | Q(boarding_type__icontains='Day cum')
            elif 'day boarding' in low:
                q |= Q(boarding_type__icontains='Day Boarding')
            elif 'full boarding' in low or 'residential' in low:
                q |= Q(boarding_type__icontains='Full') | Q(type__iexact='Boarding School') | Q(hostel=True)
            elif 'boarding' in low:
                q |= Q(type__iexact='Boarding School') | Q(hostel=True)
            elif 'day' in low:
                q |= Q(type__iexact='Day School')
            elif 'play' in low:
                q |= Q(type__iexact='Play School')
            elif 'private' in low:
                q |= ~Q(name__icontains='Jawahar Navodaya') & ~Q(name__icontains='Sainik') & ~Q(name__icontains='Kendriya')
            else:
                q |= Q(type__icontains=cat) | Q(boarding_type__icontains=cat) | Q(categories__icontains=cat)
        clauses.append(q)

    boards = _str_list('boards') or _str_list('board')
    if boards:
        q = Q()
        for bd in boards:
            low = bd.lower()
            if 'icse' in low or 'cisce' in low:
                q |= Q(boards__icontains='ICSE') | Q(boards__icontains='CISCE') | Q(boards__icontains='ISC')
            elif 'cambridge' in low or 'igcse' in low:
                q |= Q(boards__icontains='Cambridge') | Q(boards__icontains='IGCSE') | Q(boards__icontains='CAIE')
            elif 'ib' == low or 'international baccalaureate' in low:
                q |= Q(boards__icontains='IB')
            else:
                q |= Q(boards__icontains=bd)
        clauses.append(q)

    genders = _str_list('genders') or _str_list('gender')
    if genders:
        q = Q()
        for gd in genders:
            low = gd.lower()
            if 'girl' in low:
                q |= Q(gender__iexact='Girls')
            elif 'boy' in low:
                q |= Q(gender__iexact='Boys')
            elif 'co' in low:
                q |= Q(gender__iexact='Co-ed')
        if q:
            clauses.append(q)

    try:
        fmin = int(filters.get('feeMin') or 0)
        if fmin > 0:
            clauses.append(Q(fee_min__gte=fmin) | Q(fee_max__gte=fmin))
    except (TypeError, ValueError):
        pass

    try:
        fmax = int(filters.get('feeMax') or 0)
        if fmax > 0:
            clauses.append(Q(fee_min__gt=0, fee_min__lte=fmax))
    except (TypeError, ValueError):
        pass

    classes = _str_list('classes')
    if classes:
        q = Q()
        for cl in classes:
            q |= Q(classes__icontains=cl) | Q(class_levels__icontains=cl)
        clauses.append(q)

    facilities = _str_list('facilities')
    if facilities:
        q = Q()
        for fac in facilities:
            q |= Q(facilities__icontains=fac)
        clauses.append(q)

    try:
        ymin = int(filters.get('foundedMin') or 0)
        if ymin > 0:
            clauses.append(Q(founded__gte=ymin))
    except (TypeError, ValueError):
        pass

    try:
        ymax = int(filters.get('foundedMax') or 0)
        if ymax > 0:
            clauses.append(Q(founded__lte=ymax))
    except (TypeError, ValueError):
        pass

    if filters.get('hasStr'):
        clauses.append(~Q(student_teacher_ratio__isnull=True) & ~Q(student_teacher_ratio=''))
    if filters.get('admissionsOpen'):
        clauses.append(Q(admissions_open=True))
    if filters.get('verifiedOnly'):
        clauses.append(Q(verified=True))
    if filters.get('featuredOnly'):
        clauses.append(Q(partner=True) | Q(pin_recommended=True))
    if filters.get('internationalOnly'):
        clauses.append(Q(international=True))

    search_q = str(filters.get('search') or '').strip()
    if search_q:
        clauses.append(Q(name__icontains=search_q) | Q(city__icontains=search_q) | Q(area__icontains=search_q))

    if not clauses:
        return qs

    if combinator == 'OR':
        combined = Q()
        for c in clauses:
            combined |= c
        return qs.filter(combined).distinct()

    for c in clauses:
        qs = qs.filter(c)
    return qs.distinct()


def _query_schools_for_config(cfg: dict, groups_by_id: dict | None = None) -> tuple[int, list[dict], dict]:
    """Execute a dynamic/manual/group school query and return (total, serialized_schools, stats)."""
    selection_mode = str(cfg.get('selectionMode') or 'all_matching').strip()
    sort_by = str(cfg.get('sortBy') or 'highest_rated').strip()
    if sort_by not in ALLOWED_SORTS:
        sort_by = 'highest_rated'
    try:
        limit = max(1, min(100, int(cfg.get('limit') or 10)))
    except (TypeError, ValueError):
        limit = 10

    filters = cfg.get('filters') if isinstance(cfg.get('filters'), dict) else {}
    manual_ids = []
    for x in (cfg.get('selectedSchoolIds') or []):
        try:
            n = int(x)
            if n > 0 and n not in manual_ids:
                manual_ids.append(n)
        except (TypeError, ValueError):
            pass

    if selection_mode == 'group':
        gid = str(cfg.get('groupId') or '').strip()
        if groups_by_id is None:
            groups = _load_json(GROUPS_KEY, [])
            groups_by_id = {str(g.get('id')): g for g in groups if isinstance(g, dict)}
        grp = groups_by_id.get(gid)
        if grp:
            filters = grp.get('filters') if isinstance(grp.get('filters'), dict) else {}
            if grp.get('selectionMode') == 'manual' and grp.get('selectedSchoolIds'):
                selection_mode = 'manual'
                manual_ids = [int(x) for x in grp.get('selectedSchoolIds') if str(x).isdigit()]

    if selection_mode == 'manual':
        if not manual_ids:
            return 0, [], _compute_stats_from_qs(School.objects.none())
        qs = published().filter(id__in=manual_ids)
    else:
        qs = _apply_school_filters(filters)

    total = qs.count()
    stats = _compute_stats_from_qs(qs)

    # Fetch candidate rows (bounded) and enrich with genuine published review stats
    if selection_mode == 'manual':
        items = list(qs)
        by_id = {s.id: s for s in items}
        ordered = [by_id[i] for i in manual_ids if i in by_id]
        schools_list = ordered[:limit]
    else:
        if sort_by == 'lowest_fees':
            qs_sorted = qs.filter(fee_min__gt=0).order_by('fee_min', 'name')
            schools_list = list(qs_sorted[:limit])
            if len(schools_list) < limit:
                seen = {s.id for s in schools_list}
                extra = list(qs.exclude(id__in=seen).order_by('name')[: limit - len(schools_list)])
                schools_list.extend(extra)
        elif sort_by == 'highest_fees':
            schools_list = list(qs.order_by('-fee_max', '-fee_min', 'name')[:limit])
        elif sort_by == 'most_viewed':
            schools_list = list(qs.order_by('-views', '-id')[:limit])
        elif sort_by == 'recently_added':
            schools_list = list(qs.order_by('-created_at', '-id')[:limit])
        elif sort_by == 'alphabetical':
            schools_list = list(qs.order_by('name')[:limit])
        elif sort_by == 'featured':
            schools_list = list(qs.order_by('-pin_recommended', '-partner', 'manual_rank', '-views', 'name')[:limit])
        else:
            # highest_rated: fetch top candidates and sort by genuine published reviews first
            cand = list(qs.order_by('-pin_recommended', '-views', 'name')[:250])
            rev_map = _genuine_review_stats_map([s.id for s in cand])
            cand.sort(key=lambda s: (rev_map.get(s.id, (0.0, 0))[0], rev_map.get(s.id, (0.0, 0))[1], s.views or 0), reverse=True)
            schools_list = cand[:limit]

    rev_map = _genuine_review_stats_map([s.id for s in schools_list])
    serialized = []
    for idx, s in enumerate(schools_list, 1):
        avg_r, rev_cnt = rev_map.get(s.id, (0.0, 0))
        serialized.append({
            'rank': idx,
            'id': s.id,
            'slug': s.slug,
            'name': s.name,
            'href': f'/schools/{s.slug}',
            'city': s.city or '',
            'state': s.state or '',
            'location': ', '.join(x for x in (s.city, s.state) if x),
            'locality': s.locality or s.area or '',
            'boards': ', '.join(s.boards or []),
            'boardsList': list(s.boards or []),
            'feeMin': int(s.fee_min or 0),
            'feeMax': int(s.fee_max or 0),
            'feeLabel': _format_fee_label(s),
            'studentTeacherRatio': (s.student_teacher_ratio or '').strip(),
            'founded': s.founded or '',
            'gender': s.gender or '',
            'type': s.type or '',
            'boardingType': s.boarding_type or '',
            'classes': s.classes or '',
            'rating': avg_r if rev_cnt > 0 else '',
            'reviews': rev_cnt,
            'views': int(s.views or 0),
            'facilities': ', '.join((s.facilities or [])[:5]),
            'admissionsOpen': 'Open' if s.admissions_open else 'Closed',
            'verified': 'Verified' if s.verified else 'Standard',
            'international': 'Yes' if s.international else 'No',
        })
    return total, serialized, stats


def _compute_stats_from_qs(qs) -> dict:
    total = qs.count()
    board_counts: dict[str, int] = {}
    gender_counts = {'Co-ed': 0, 'Boys': 0, 'Girls': 0}
    boarding_counts = {'Full Boarding': 0, 'Day Boarding': 0, 'Day-cum-Boarding': 0}
    fee_ranges = {'Below ₹1L': 0, '₹1L – ₹3L': 0, '₹3L – ₹6L': 0, 'Above ₹6L': 0}
    intl_count = 0
    for row in qs.values('boards', 'gender', 'boarding_type', 'fee_min', 'international')[:2000]:
        for b in (row.get('boards') or []):
            key = str(b).strip()
            if key:
                board_counts[key] = board_counts.get(key, 0) + 1
        g = row.get('gender') or ''
        if g in gender_counts:
            gender_counts[g] += 1
        bt = (row.get('boarding_type') or '').lower()
        if 'day-cum' in bt or 'day cum' in bt:
            boarding_counts['Day-cum-Boarding'] += 1
        elif 'day' in bt:
            boarding_counts['Day Boarding'] += 1
        elif 'full' in bt or 'boarding' in bt:
            boarding_counts['Full Boarding'] += 1
        fmin = float(row.get('fee_min') or 0)
        if fmin > 0:
            if fmin < 100000:
                fee_ranges['Below ₹1L'] += 1
            elif fmin < 300000:
                fee_ranges['₹1L – ₹3L'] += 1
            elif fmin < 600000:
                fee_ranges['₹3L – ₹6L'] += 1
            else:
                fee_ranges['Above ₹6L'] += 1
        if row.get('international'):
            intl_count += 1
    top_boards = sorted(board_counts.items(), key=lambda kv: kv[1], reverse=True)[:8]
    return {
        'total': total,
        'boardDistribution': ', '.join(f'{k} ({v})' for k, v in top_boards) if top_boards else 'Not Available',
        'feeBreakdown': ', '.join(f'{k}: {v}' for k, v in fee_ranges.items() if v > 0) or 'Not Available',
        'boardingTypes': ', '.join(f'{k}: {v}' for k, v in boarding_counts.items() if v > 0) or 'Full Boarding, Day Boarding, Day-cum-Boarding',
        'genderCounts': ', '.join(f'{k}: {v}' for k, v in gender_counts.items() if v > 0) or 'Not Available',
        'internationalCount': intl_count,
    }


def _map_schools_to_table_rows(schools: list[dict], columns: list[dict], missing_label: str = 'Not Available') -> tuple[list[dict], list[str]]:
    """Map real school dicts to custom table columns and detect missing-data warnings."""
    rows = []
    missing_counts: dict[str, int] = {}
    for s in schools:
        cells = []
        for col in columns:
            field = str(col.get('field') or 'name')
            label = str(col.get('label') or ALLOWED_DATA_FIELDS.get(field, field))
            raw_val = s.get(field, '')
            is_empty = raw_val == '' or raw_val is None or (field == 'rating' and (raw_val == 0 or raw_val == ''))
            if is_empty:
                missing_counts[label] = missing_counts.get(label, 0) + 1
                display = '' if missing_label == '__omit__' else missing_label
            elif field == 'rating':
                display = f'{raw_val}/5 ({s.get("reviews", 0)} reviews)'
            elif field == 'views':
                display = f'{int(raw_val):,}'
            else:
                display = str(raw_val)
            cell = {'value': display}
            if field == 'name' and s.get('href'):
                cell['href'] = s['href']
            cells.append(cell)
        rows.append({'id': f's-{s["id"]}', 'schoolId': s['id'], 'cells': cells})
    warnings = [f'{cnt} of {len(schools)} schools are missing "{lbl}"' for lbl, cnt in missing_counts.items() if cnt > 0]
    return rows, warnings


def _default_starter_templates() -> list[dict]:
    return [
        {
            'id': 'tpl-top-schools-fees',
            'name': 'Top Schools with Fees Structure',
            'description': 'Dynamic or manual ranking table with Board, Annual Fees, Student-Teacher Ratio & Year Established.',
            'sectionType': 'top_schools_table',
            'heading': 'Top 10 Schools with Fees Structure (2027-28)',
            'intro': 'Compare verified annual fees, board affiliations, student-teacher ratios, and campus credentials.',
            'note': 'Fees are indicative annual ranges from school profiles and official disclosures.',
            'tableMode': 'dynamic',
            'selectionMode': 'all_matching',
            'sortBy': 'highest_rated',
            'limit': 10,
            'missingValueLabel': 'Not Available',
            'filters': {},
            'columns': [
                {'id': 'c1', 'label': 'Rank', 'field': 'rank'},
                {'id': 'c2', 'label': 'School Name', 'field': 'name'},
                {'id': 'c3', 'label': 'Board', 'field': 'boards'},
                {'id': 'c4', 'label': 'Approx. Annual Fees', 'field': 'feeLabel'},
                {'id': 'c5', 'label': 'Student-Teacher Ratio', 'field': 'studentTeacherRatio'},
                {'id': 'c6', 'label': 'Year of Establishment', 'field': 'founded'},
            ],
            'updatedAt': _now_iso()[:10],
        },
        {
            'id': 'tpl-affordable-schools',
            'name': 'Affordable Schools with Low Fees',
            'description': 'Schools filtered by annual fee ceiling sorted from lowest fees upwards.',
            'sectionType': 'school_category_table',
            'heading': 'Affordable Schools with Low Fees',
            'intro': 'Value-focused institutions offering quality education with accessible annual fees.',
            'note': '',
            'tableMode': 'dynamic',
            'selectionMode': 'all_matching',
            'sortBy': 'lowest_fees',
            'limit': 10,
            'missingValueLabel': 'Not Available',
            'filters': {'feeMax': 200000},
            'columns': [
                {'id': 'c1', 'label': 'School Name', 'field': 'name'},
                {'id': 'c2', 'label': 'Location', 'field': 'location'},
                {'id': 'c3', 'label': 'Board', 'field': 'boards'},
                {'id': 'c4', 'label': 'Annual Fees', 'field': 'feeLabel'},
                {'id': 'c5', 'label': 'Gender', 'field': 'gender'},
            ],
            'updatedAt': _now_iso()[:10],
        },
        {
            'id': 'tpl-best-girls-schools',
            'name': 'Best Schools for Girls',
            'description': 'Dedicated table of Girls schools with board, fees, and year established.',
            'sectionType': 'school_category_table',
            'heading': 'Best Schools for Girls',
            'intro': 'Leading girls boarding and day institutions offering safe campuses and holistic growth.',
            'note': '',
            'tableMode': 'dynamic',
            'selectionMode': 'all_matching',
            'sortBy': 'highest_rated',
            'limit': 10,
            'missingValueLabel': 'Not Available',
            'filters': {'genders': ['Girls']},
            'columns': [
                {'id': 'c1', 'label': 'School Name', 'field': 'name'},
                {'id': 'c2', 'label': 'Location', 'field': 'location'},
                {'id': 'c3', 'label': 'Board', 'field': 'boards'},
                {'id': 'c4', 'label': 'Annual Fees', 'field': 'feeLabel'},
                {'id': 'c5', 'label': 'Year of Establishment', 'field': 'founded'},
            ],
            'updatedAt': _now_iso()[:10],
        },
        {
            'id': 'tpl-international-schools',
            'name': 'International Schools (IB / Cambridge)',
            'description': 'Global curriculum schools offering IB or Cambridge IGCSE with facilities overview.',
            'sectionType': 'school_category_table',
            'heading': 'Best International Schools',
            'intro': 'Explore IB and Cambridge IGCSE accredited schools with global university placement pathways.',
            'note': '',
            'tableMode': 'dynamic',
            'selectionMode': 'all_matching',
            'sortBy': 'highest_rated',
            'limit': 10,
            'missingValueLabel': 'Not Available',
            'filters': {'boards': ['IB', 'Cambridge']},
            'columns': [
                {'id': 'c1', 'label': 'School Name', 'field': 'name'},
                {'id': 'c2', 'label': 'Board / Curriculum', 'field': 'boards'},
                {'id': 'c3', 'label': 'Annual Fees', 'field': 'feeLabel'},
                {'id': 'c4', 'label': 'Facilities', 'field': 'facilities'},
                {'id': 'c5', 'label': 'Year of Establishment', 'field': 'founded'},
            ],
            'updatedAt': _now_iso()[:10],
        },
        {
            'id': 'tpl-comparison-table',
            'name': 'Interactive School Comparison Table',
            'description': 'Filterable & sortable live comparison widget for parents on the public page.',
            'sectionType': 'interactive_comparison',
            'heading': 'Interactive School Comparison Table',
            'intro': 'Search, filter by board or fee range, and sort schools side-by-side.',
            'note': '',
            'tableMode': 'dynamic',
            'selectionMode': 'all_matching',
            'sortBy': 'highest_rated',
            'limit': 25,
            'missingValueLabel': 'Not Available',
            'filters': {},
            'columns': [
                {'id': 'c1', 'label': 'School Name', 'field': 'name'},
                {'id': 'c2', 'label': 'Location', 'field': 'location'},
                {'id': 'c3', 'label': 'Boards', 'field': 'boards'},
                {'id': 'c4', 'label': 'Annual Fee', 'field': 'feeLabel'},
                {'id': 'c5', 'label': 'Rating', 'field': 'rating'},
            ],
            'updatedAt': _now_iso()[:10],
        },
    ]


def _default_starter_groups() -> list[dict]:
    return [
        {
            'id': 'grp-bengaluru-cbse',
            'name': 'Bengaluru CBSE Schools',
            'description': 'All published CBSE schools in Bengaluru (auto-updates from database).',
            'selectionMode': 'all_matching',
            'filters': {'cities': ['Bengaluru'], 'boards': ['CBSE']},
            'selectedSchoolIds': [],
            'updatedAt': _now_iso()[:10],
        },
        {
            'id': 'grp-affordable-boarding',
            'name': 'Affordable Boarding Schools',
            'description': 'Boarding schools with annual fees up to ₹2,00,000.',
            'selectionMode': 'all_matching',
            'filters': {'categories': ['Boarding Schools'], 'feeMax': 200000},
            'selectedSchoolIds': [],
            'updatedAt': _now_iso()[:10],
        },
        {
            'id': 'grp-girls-boarding',
            'name': "Girls' Boarding Schools",
            'description': 'Published girls boarding schools across India.',
            'selectionMode': 'all_matching',
            'filters': {'categories': ['Boarding Schools'], 'genders': ['Girls']},
            'selectedSchoolIds': [],
            'updatedAt': _now_iso()[:10],
        },
        {
            'id': 'grp-bengaluru-international',
            'name': 'International Schools in Bengaluru',
            'description': 'IB and Cambridge IGCSE schools in Bengaluru.',
            'selectionMode': 'all_matching',
            'filters': {'cities': ['Bengaluru'], 'boards': ['IB', 'Cambridge']},
            'selectedSchoolIds': [],
            'updatedAt': _now_iso()[:10],
        },
    ]


def _build_bengaluru_example_sections() -> list[dict]:
    """Complete, 100%-editable Bengaluru Schools example covering all sections A–N."""
    return [
        {
            'id': 'sec-top10-fees',
            'type': 'top_schools_table',
            'heading': 'Top 10 Schools in Bengaluru with Fees Structure (2027-28)',
            'intro': 'Compare Bengaluru schools by board affiliation, approximate annual fees, student-teacher ratio, and year of establishment.',
            'note': 'All fee figures are indicative annual estimates and subject to official school announcements.',
            'visible': True,
            'order': 1,
            'source': 'individual',
            'dataMode': 'dynamic',
            'lastRefreshedAt': _now_iso(),
            'tables': [
                {
                    'id': 'tbl-top10-blr',
                    'heading': 'Top 10 Schools in Bengaluru – Fees & Key Metrics',
                    'description': 'Dynamically populated from live verified Bengaluru school profiles.',
                    'visible': True,
                    'mode': 'dynamic',
                    'selectionMode': 'all_matching',
                    'groupId': '',
                    'selectedSchoolIds': [],
                    'filters': {'cities': ['Bengaluru']},
                    'sortBy': 'highest_rated',
                    'limit': 10,
                    'missingValueLabel': 'Not Available',
                    'columns': [
                        {'id': 'c1', 'label': 'School Name', 'field': 'name'},
                        {'id': 'c2', 'label': 'Board', 'field': 'boards'},
                        {'id': 'c3', 'label': 'Approx. Annual Fees', 'field': 'feeLabel'},
                        {'id': 'c4', 'label': 'Student-Teacher Ratio', 'field': 'studentTeacherRatio'},
                        {'id': 'c5', 'label': 'Year of Establishment', 'field': 'founded'},
                    ],
                    'rows': [],
                },
            ],
            'links': [{'label': 'Explore All Bengaluru Schools', 'href': '/explore-schools?city=Bengaluru'}],
        },
        {
            'id': 'sec-key-highlights',
            'type': 'key_highlights',
            'heading': 'Schools in Bengaluru – Key Highlights',
            'intro': 'Live database snapshot of Bengaluru schools by board, annual fees, boarding model, and gender.',
            'visible': True,
            'order': 2,
            'source': 'individual',
            'dataMode': 'dynamic',
            'filters': {'cities': ['Bengaluru']},
            'highlightsRows': [
                {'id': 'h1', 'category': 'Number of Schools', 'details': '{{total_schools}}'},
                {'id': 'h2', 'category': 'Board Distribution', 'details': '{{board_distribution}}'},
                {'id': 'h3', 'category': 'Annual Fee Breakdown', 'details': '{{fee_breakdown}}'},
                {'id': 'h4', 'category': 'Types of Boarding Schools', 'details': '{{boarding_types}}'},
                {'id': 'h5', 'category': 'Schools by Gender', 'details': '{{gender_counts}}'},
                {'id': 'h6', 'category': 'International Schools', 'details': '{{international_count}}'},
                {'id': 'h7', 'category': 'Admission Process', 'details': 'Online Enquiry → Campus Visit → Interaction/Assessment → Document Verification → Admission Confirmation'},
                {'id': 'h8', 'category': 'Why Schools Are Popular', 'details': 'Bengaluru blends strong CBSE/ICSE foundations with IB & Cambridge global campuses, STEM labs, and safe residential ecosystems.'},
            ],
            'tables': [],
        },
        {
            'id': 'sec-quick-facts',
            'type': 'quick_facts',
            'heading': 'Quick Facts about Schools in Bengaluru (2027-28)',
            'intro': 'Essential facts for parents planning admissions in Bengaluru.',
            'visible': True,
            'order': 3,
            'source': 'individual',
            'facts': [
                {'id': 'qf1', 'text': 'Admissions for the 2027-28 academic session typically open between August and January across major CBSE, ICSE, and IB campuses.', 'linkLabel': 'Check Admission Calendar', 'linkHref': '/account/calendar'},
                {'id': 'qf2', 'text': 'Parents can choose among Full Boarding, Day Boarding, Day-cum-Boarding, and Day School formats across Whitefield, Sarjapur, Yelahanka, and South Bengaluru.', 'linkLabel': 'Explore Boarding Schools', 'linkHref': '/boarding-schools-in-bengaluru'},
                {'id': 'qf3', 'text': 'Use our verified comparison tool to evaluate annual fee structures, board curricula, and published parent reviews side by side.', 'linkLabel': 'Compare Schools', 'linkHref': '/compare'},
            ],
            'tables': [],
        },
        {
            'id': 'sec-top5-popularity',
            'type': 'popularity_ranking',
            'heading': 'Top 5 Schools in Bengaluru – By Profile Views & Interest',
            'intro': 'Ranked transparently using live profile views recorded on GurukulGateway (no fabricated scores).',
            'visible': True,
            'order': 4,
            'source': 'individual',
            'dataMode': 'dynamic',
            'rankingMethod': 'most_viewed',
            'tables': [
                {
                    'id': 'tbl-top5-pop',
                    'heading': 'Most Viewed Schools in Bengaluru',
                    'description': 'Ordered by genuine parent profile views in the database.',
                    'visible': True,
                    'mode': 'dynamic',
                    'selectionMode': 'all_matching',
                    'filters': {'cities': ['Bengaluru']},
                    'sortBy': 'most_viewed',
                    'limit': 5,
                    'missingValueLabel': 'Not Available',
                    'columns': [
                        {'id': 'c1', 'label': 'Rank', 'field': 'rank'},
                        {'id': 'c2', 'label': 'School Name', 'field': 'name'},
                        {'id': 'c3', 'label': 'Board', 'field': 'boards'},
                        {'id': 'c4', 'label': 'Approx. Annual Fees', 'field': 'feeLabel'},
                        {'id': 'c5', 'label': 'Profile Views', 'field': 'views'},
                    ],
                    'rows': [],
                },
            ],
        },
        {
            'id': 'sec-cat-girls',
            'type': 'school_category_table',
            'heading': 'Best Schools for Girls in Bengaluru',
            'intro': 'Girls schools in Bengaluru offering strong academics, leadership programs, and secure campuses.',
            'visible': True,
            'order': 5,
            'source': 'individual',
            'dataMode': 'dynamic',
            'tables': [
                {
                    'id': 'tbl-girls-blr',
                    'heading': 'Girls Schools in Bengaluru',
                    'visible': True,
                    'mode': 'dynamic',
                    'selectionMode': 'all_matching',
                    'filters': {'cities': ['Bengaluru'], 'genders': ['Girls']},
                    'sortBy': 'highest_rated',
                    'limit': 8,
                    'missingValueLabel': 'Not Available',
                    'columns': [
                        {'id': 'c1', 'label': 'School Name', 'field': 'name'},
                        {'id': 'c2', 'label': 'Annual Fees', 'field': 'feeLabel'},
                        {'id': 'c3', 'label': 'Board', 'field': 'boards'},
                        {'id': 'c4', 'label': 'Co-ed Status', 'field': 'gender'},
                        {'id': 'c5', 'label': 'Year of Establishment', 'field': 'founded'},
                    ],
                    'rows': [],
                },
            ],
            'links': [{'label': 'View All Girls Schools', 'href': '/explore-schools?city=Bengaluru&gender=Girls'}],
        },
        {
            'id': 'sec-cat-cbse',
            'type': 'school_category_table',
            'heading': 'Best CBSE Schools in Bengaluru',
            'intro': 'Top CBSE-affiliated schools in Bengaluru with independent filter criteria.',
            'visible': True,
            'order': 6,
            'source': 'individual',
            'dataMode': 'dynamic',
            'tables': [
                {
                    'id': 'tbl-cbse-blr',
                    'heading': 'CBSE Schools in Bengaluru',
                    'visible': True,
                    'mode': 'dynamic',
                    'selectionMode': 'all_matching',
                    'filters': {'cities': ['Bengaluru'], 'boards': ['CBSE']},
                    'sortBy': 'highest_rated',
                    'limit': 8,
                    'missingValueLabel': 'Not Available',
                    'columns': [
                        {'id': 'c1', 'label': 'School Name', 'field': 'name'},
                        {'id': 'c2', 'label': 'Annual Fees', 'field': 'feeLabel'},
                        {'id': 'c3', 'label': 'Board', 'field': 'boards'},
                        {'id': 'c4', 'label': 'Co-ed Status', 'field': 'gender'},
                        {'id': 'c5', 'label': 'Year of Establishment', 'field': 'founded'},
                    ],
                    'rows': [],
                },
            ],
            'links': [{'label': 'Explore CBSE Schools in Bengaluru', 'href': '/explore-schools?city=Bengaluru&board=CBSE'}],
        },
        {
            'id': 'sec-cat-affordable',
            'type': 'school_category_table',
            'heading': 'Affordable Schools in Bengaluru with Low Fees',
            'intro': 'Schools in Bengaluru with annual fees up to ₹2,00,000, sorted from lowest fees upwards.',
            'visible': True,
            'order': 7,
            'source': 'individual',
            'dataMode': 'dynamic',
            'tables': [
                {
                    'id': 'tbl-affordable-blr',
                    'heading': 'Affordable Schools (Up to ₹2L/year)',
                    'visible': True,
                    'mode': 'dynamic',
                    'selectionMode': 'all_matching',
                    'filters': {'cities': ['Bengaluru'], 'feeMax': 200000},
                    'sortBy': 'lowest_fees',
                    'limit': 8,
                    'missingValueLabel': 'Not Available',
                    'columns': [
                        {'id': 'c1', 'label': 'School Name', 'field': 'name'},
                        {'id': 'c2', 'label': 'Annual Fees', 'field': 'feeLabel'},
                        {'id': 'c3', 'label': 'Board', 'field': 'boards'},
                        {'id': 'c4', 'label': 'Co-ed Status', 'field': 'gender'},
                        {'id': 'c5', 'label': 'Year of Establishment', 'field': 'founded'},
                    ],
                    'rows': [],
                },
            ],
        },
        {
            'id': 'sec-cat-govt',
            'type': 'school_category_table',
            'heading': 'Government & Public Boarding Schools Network',
            'intro': 'Example of a custom-column manual table that you can freely edit, add columns to, or switch to dynamic database mode.',
            'visible': True,
            'order': 8,
            'source': 'individual',
            'dataMode': 'manual',
            'tables': [
                {
                    'id': 'tbl-govt-manual',
                    'heading': 'Government Boarding & Public School Networks',
                    'description': 'Custom columns example — edit cells, add links, or add/remove columns anytime.',
                    'visible': True,
                    'mode': 'manual',
                    'columns': [
                        {'id': 'c1', 'label': 'School Network', 'field': 'custom'},
                        {'id': 'c2', 'label': 'Curriculum', 'field': 'custom'},
                        {'id': 'c3', 'label': 'Established', 'field': 'custom'},
                        {'id': 'c4', 'label': 'Key Feature', 'field': 'custom'},
                    ],
                    'rows': [
                        {'id': 'r1', 'cells': [{'value': 'Jawahar Navodaya Vidyalaya (JNV)'}, {'value': 'CBSE'}, {'value': '1986'}, {'value': 'Merit-based residential education for rural & urban talent'}]},
                        {'id': 'r2', 'cells': [{'value': 'Sainik Schools Society'}, {'value': 'CBSE'}, {'value': '1961'}, {'value': 'Disciplined residential schooling preparing cadets for NDA'}]},
                        {'id': 'r3', 'cells': [{'value': 'Kendriya Vidyalaya Sangathan (KVS)'}, {'value': 'CBSE'}, {'value': '1963'}, {'value': 'Uniform national curriculum ideal for transferable families'}]},
                    ],
                },
            ],
        },
        {
            'id': 'sec-why-popular',
            'type': 'why_popular',
            'heading': 'Why Are Schools in Bengaluru Becoming Popular?',
            'bodyHtml': '<h3>Academic Innovation & Global Curricula</h3><p>Bengaluru offers one of India\'s widest selections of CBSE, ICSE, IB, and Cambridge IGCSE schools, giving families flexibility for both Indian competitive exams and international university admissions.</p><h3>Holistic Sports, STEM & Safe Campuses</h3><ul><li>Dedicated robotics, coding, and maker labs integrated into middle and senior school timetables.</li><li>Sprawling residential and day-boarding campuses in green belts like Sarjapur, Whitefield, and Yelahanka.</li><li>Strong parent-school communication, verified campus safety protocols, and structured pastoral care.</li></ul>',
            'visible': True,
            'order': 9,
            'source': 'individual',
            'tables': [],
        },
        {
            'id': 'sec-admission-process',
            'type': 'admission_process',
            'heading': 'Admission Process & Documents Required',
            'intro': 'Standard step-by-step admissions workflow across Bengaluru schools for 2027-28.',
            'steps': [
                'Shortlist 3–5 schools based on board, commute/boarding format, and annual fee budget.',
                'Submit an online enquiry or common application form with student details.',
                'Attend a scheduled campus tour, student interaction, or grade-level readiness assessment.',
                'Verify required documents and complete registration fee payment upon admission offer.',
            ],
            'documents': [
                'Student Birth Certificate (Municipal / Official copy)',
                'Previous 2 Years Academic Report Cards & Transfer Certificate (Class 2 onwards)',
                'Passport-size photographs of student and parents/guardians',
                'Aadhaar Card / Passport copy & Address Proof',
                'Medical fitness & immunization certificate (mandatory for boarding schools)',
            ],
            'visible': True,
            'order': 10,
            'source': 'individual',
            'tables': [],
        },
        {
            'id': 'sec-how-to-choose',
            'type': 'how_to_choose',
            'heading': 'How to Choose the Best School in Bengaluru',
            'intro': 'Practical checklist used by admissions counsellors when guiding families.',
            'guidancePoints': [
                {'id': 'gp1', 'title': 'Match Curriculum to Long-Term Goals', 'description': 'CBSE aligns strongly with JEE/NEET/CUET, ICSE emphasizes language and analytical depth, while IB and Cambridge excel for global university readiness.'},
                {'id': 'gp2', 'title': 'Verify Total Annual Cost Transparently', 'description': 'Check tuition, boarding/hostel, transport, meals, lab fees, and refundable deposits together rather than headline tuition alone.'},
                {'id': 'gp3', 'title': 'Evaluate Student-Teacher Ratio & Pastoral Care', 'description': 'Smaller class sizes (1:10 to 1:18) directly improve individualized mentoring, especially for residential students.'},
            ],
            'visible': True,
            'order': 11,
            'source': 'individual',
            'tables': [],
        },
        {
            'id': 'sec-methodology',
            'type': 'ranking_methodology',
            'heading': 'Ranking Methodology & Data Verification',
            'bodyHtml': '<p>All school lists and tables on GurukulGateway are generated directly from verified school database records and genuine approved parent reviews. Missing fields are clearly marked as <strong>Not Available</strong> rather than estimated, and profile popularity metrics reflect real parent engagement.</p>',
            'visible': True,
            'order': 12,
            'source': 'individual',
            'tables': [],
        },
        {
            'id': 'sec-editorial',
            'type': 'editorial_desk',
            'heading': 'Expert Editorial & Research Desk',
            'authorName': 'GurukulGateway Admissions Research Desk',
            'authorRole': 'K-12 Boarding & Day School Verification Team',
            'description': 'Our editorial team reviews school disclosures, curriculum affiliations, fee brackets, and verified parent submissions to keep every city guide accurate for 2027-28.',
            'verificationInfo': 'Data cross-checked against live school profiles and approved parent feedback.',
            'visible': True,
            'order': 13,
            'source': 'individual',
            'tables': [],
        },
        {
            'id': 'sec-comparison',
            'type': 'interactive_comparison',
            'heading': 'Interactive School Comparison Table – Bengaluru',
            'intro': 'Search schools, filter by board or annual fee range, and sort dynamically on the live page.',
            'visible': True,
            'order': 14,
            'source': 'individual',
            'dataMode': 'dynamic',
            'comparisonConfig': {
                'enableSearch': True,
                'enableBoardFilter': True,
                'enableFeeFilter': True,
                'enableSort': True,
                'filters': {'cities': ['Bengaluru']},
                'limit': 30,
                'columns': [
                    {'id': 'c1', 'label': 'School Name', 'field': 'name'},
                    {'id': 'c2', 'label': 'Location', 'field': 'location'},
                    {'id': 'c3', 'label': 'Boards', 'field': 'boards'},
                    {'id': 'c4', 'label': 'Annual Fee', 'field': 'feeLabel'},
                    {'id': 'c5', 'label': 'Rating', 'field': 'rating'},
                ],
            },
            'tables': [],
        },
        {
            'id': 'sec-reviews',
            'type': 'verified_reviews',
            'heading': 'Verified Parent Reviews – Bengaluru Schools',
            'intro': 'Genuine approved reviews submitted by parents and students (never auto-generated).',
            'filters': {'cities': ['Bengaluru']},
            'maxReviews': 6,
            'visible': True,
            'order': 15,
            'source': 'individual',
            'tables': [],
        },
        {
            'id': 'sec-faqs',
            'type': 'faqs',
            'heading': 'Frequently Asked Questions about Schools in Bengaluru',
            'enableSchema': True,
            'visible': True,
            'order': 16,
            'source': 'individual',
            'tables': [],
        },
        {
            'id': 'sec-blogs',
            'type': 'related_blogs',
            'heading': 'Related Admission Guides & Blogs',
            'viewAllLabel': 'View All Blogs',
            'viewAllHref': '/blog',
            'selectedBlogIds': [],
            'visible': True,
            'order': 17,
            'source': 'individual',
            'tables': [],
        },
    ]


def _ensure_starter_seed():
    """Non-destructively seed starter templates, dynamic groups, and the Bengaluru example landing page if absent."""
    templates = _load_json(TEMPLATES_KEY, [])
    if not templates:
        templates = _default_starter_templates()
        _save_json(TEMPLATES_KEY, templates, 'Reusable landing page content templates')

    groups = _load_json(GROUPS_KEY, [])
    if not groups:
        groups = _default_starter_groups()
        _save_json(GROUPS_KEY, groups, 'Saved dynamic school groups')

    pages = _load_json(PAGES_KEY, [])
    has_blr = any(
        _clean_slug(p.get('urlPath') or '') in ('schools-in-bengaluru', 'explore-schools?city=bengaluru', 'boarding-schools-in-bengaluru')
        or (str(p.get('city') or '').strip().lower() in ('bengaluru', 'bangalore') and len(p.get('sections') or []) > 0)
        for p in pages if isinstance(p, dict)
    )
    if not has_blr:
        blr_page = _normalize_page({
            'id': 'lp-example-bengaluru-schools',
            'pageName': 'Schools in Bengaluru (Example CMS Page)',
            'urlPath': 'schools-in-bengaluru',
            'liveHref': '/explore-schools?city=Bengaluru',
            'status': 'published',
            'city': 'Bengaluru',
            'state': 'Karnataka',
            'type': 'Boarding School',
            'board': '',
            'h1': 'Best Schools in Bengaluru (2027-28) – Fees, Reviews & Admissions',
            'metaTitle': 'Top Schools in Bengaluru (2027-28) | Fees, Boards, Reviews & Admissions',
            'metaDescription': 'Explore verified schools in Bengaluru with annual fee structures, CBSE/ICSE/IB/Cambridge boards, interactive comparison tables, and genuine parent reviews.',
            'seoConfig': {
                'seoTitle': 'Top Schools in Bengaluru (2027-28) | Fees, Boards, Reviews & Admissions',
                'metaDescription': 'Explore verified schools in Bengaluru with annual fee structures, CBSE/ICSE/IB/Cambridge boards, interactive comparison tables, and genuine parent reviews.',
                'h1': 'Best Schools in Bengaluru (2027-28) – Fees, Reviews & Admissions',
                'focusKeyword': 'schools in bengaluru',
                'secondaryKeywords': 'best schools in bengaluru, boarding schools in bangalore, cbse schools bengaluru fees',
                'canonicalUrl': 'https://gurukulgateway-bay.vercel.app/explore-schools?city=Bengaluru',
                'noIndex': False,
                'noFollow': False,
                'ogTitle': 'Best Schools in Bengaluru (2027-28) – Fees & Reviews',
                'ogDescription': 'Compare top schools in Bengaluru with verified fees, boards, and genuine parent reviews.',
                'ogImage': '',
                'schemaTypes': ['BreadcrumbList', 'ItemList', 'FAQPage'],
                'includeInSitemap': True,
            },
            'customFaqs': [
                {'id': 'faq-blr-1', 'question': 'When do school admissions open in Bengaluru for 2027-28?', 'answer': 'Most CBSE, ICSE, IB, and boarding schools in Bengaluru open admissions between August and January for the upcoming academic year.', 'status': 'active', 'order': 1},
                {'id': 'faq-blr-2', 'question': 'What is the average annual fee for schools in Bengaluru?', 'answer': 'Annual fees vary by board and boarding model, ranging from affordable options below ₹2 lakh to international IB/IGCSE residential campuses.', 'status': 'active', 'order': 2},
                {'id': 'faq-blr-3', 'question': 'Which boards are most popular in Bengaluru schools?', 'answer': 'CBSE and ICSE/CISCE are the most widely offered boards, alongside rapidly growing IB and Cambridge IGCSE international schools.', 'status': 'active', 'order': 3},
            ],
            'sections': _build_bengaluru_example_sections(),
        })
        pages.insert(0, blr_page)
        _save_json(PAGES_KEY, pages, 'Dynamic SEO landing pages')
    return pages, templates, groups


def _sanitize_section(sec: dict, idx: int) -> dict:
    if not isinstance(sec, dict):
        return {}
    out = copy.deepcopy(sec)
    out['id'] = str(out.get('id') or f'sec-{uuid.uuid4().hex[:8]}')
    out['type'] = str(out.get('type') or 'rich_text').strip()
    out['heading'] = str(out.get('heading') or '').strip()
    out['intro'] = str(out.get('intro') or '').strip()
    out['note'] = str(out.get('note') or '').strip()
    if 'bodyHtml' in out:
        out['bodyHtml'] = _sanitize_html(out.get('bodyHtml') or '')
    out['visible'] = bool(out.get('visible', True))
    out['order'] = int(out.get('order') if out.get('order') is not None else idx + 1)
    out['source'] = str(out.get('source') or 'individual')
    if isinstance(out.get('links'), list):
        clean_links = []
        for lk in out['links']:
            if isinstance(lk, dict) and str(lk.get('label') or '').strip():
                href = _safe_url(lk.get('href') or '')
                if href:
                    clean_links.append({'label': str(lk['label']).strip(), 'href': href})
        out['links'] = clean_links
    if isinstance(out.get('tables'), list):
        clean_tables = []
        for t_idx, tbl in enumerate(out['tables']):
            if not isinstance(tbl, dict):
                continue
            ct = copy.deepcopy(tbl)
            ct['id'] = str(ct.get('id') or f'tbl-{uuid.uuid4().hex[:8]}')
            ct['heading'] = str(ct.get('heading') or f'Table {t_idx + 1}').strip()
            ct['description'] = str(ct.get('description') or '').strip()
            ct['visible'] = bool(ct.get('visible', True))
            ct['mode'] = 'dynamic' if ct.get('mode') == 'dynamic' else 'manual'
            if isinstance(ct.get('rows'), list):
                for row in ct['rows']:
                    if isinstance(row, dict) and isinstance(row.get('cells'), list):
                        for cell in row['cells']:
                            if isinstance(cell, dict) and cell.get('href'):
                                cell['href'] = _safe_url(cell['href'])
            clean_tables.append(ct)
        out['tables'] = clean_tables
    return out


def _normalize_seo_config(raw_seo: dict, raw_page: dict) -> dict:
    s = raw_seo if isinstance(raw_seo, dict) else {}
    return {
        'seoTitle': str(s.get('seoTitle') or raw_page.get('metaTitle') or '').strip(),
        'metaDescription': str(s.get('metaDescription') or raw_page.get('metaDescription') or '').strip(),
        'h1': str(s.get('h1') or raw_page.get('h1') or '').strip(),
        'focusKeyword': str(s.get('focusKeyword') or '').strip(),
        'secondaryKeywords': str(s.get('secondaryKeywords') or '').strip(),
        'canonicalUrl': _safe_url(s.get('canonicalUrl') or raw_page.get('canonicalUrl') or ''),
        'noIndex': bool(s.get('noIndex', raw_page.get('noIndex', False))),
        'noFollow': bool(s.get('noFollow', False)),
        'ogTitle': str(s.get('ogTitle') or '').strip(),
        'ogDescription': str(s.get('ogDescription') or '').strip(),
        'ogImage': _safe_url(s.get('ogImage') or ''),
        'schemaTypes': [str(x) for x in (s.get('schemaTypes') or ['BreadcrumbList', 'ItemList', 'FAQPage']) if str(x).strip()],
        'includeInSitemap': bool(s.get('includeInSitemap', True)),
    }


def _seo_status_for(page: dict) -> str:
    sc = page.get('seoConfig') if isinstance(page.get('seoConfig'), dict) else {}
    has_t = bool(sc.get('seoTitle') or page.get('metaTitle'))
    has_d = bool(sc.get('metaDescription') or page.get('metaDescription'))
    has_h1 = bool(sc.get('h1') or page.get('h1'))
    if has_t and has_d and has_h1:
        return 'complete'
    if has_t or has_d or has_h1:
        return 'partial'
    return 'missing'


def _normalize_page(raw: dict) -> dict:
    url_path = _clean_slug(raw.get('urlPath') or raw.get('url_path') or '')
    if not url_path:
        raise ApiError(400, 'URL slug / path is required.')

    raw_ids = raw.get('selectedSchoolIds') or raw.get('selected_school_ids') or []
    school_ids = []
    for x in raw_ids:
        try:
            n = int(x)
            if n > 0 and n not in school_ids:
                school_ids.append(n)
        except (TypeError, ValueError):
            pass

    custom_faqs = []
    for f_idx, item in enumerate(raw.get('customFaqs') or raw.get('custom_faqs') or []):
        if isinstance(item, dict):
            q = str(item.get('question') or item.get('q') or '').strip()
            a = _sanitize_html(item.get('answer') or item.get('a') or '')
            if q and a:
                custom_faqs.append({
                    'id': str(item.get('id') or f'faq-{f_idx + 1}-{uuid.uuid4().hex[:4]}'),
                    'question': q,
                    'answer': a,
                    'linkLabel': str(item.get('linkLabel') or '').strip(),
                    'linkHref': _safe_url(item.get('linkHref') or ''),
                    'status': 'disabled' if item.get('status') == 'disabled' else 'active',
                    'order': int(item.get('order') if item.get('order') is not None else f_idx + 1),
                })

    sections = []
    if isinstance(raw.get('sections'), list):
        sections = [_sanitize_section(s, idx) for idx, s in enumerate(raw['sections']) if isinstance(s, dict)]
        sections.sort(key=lambda x: x.get('order', 0))

    draft_sections = None
    if isinstance(raw.get('draftSections'), list):
        draft_sections = [_sanitize_section(s, idx) for idx, s in enumerate(raw['draftSections']) if isinstance(s, dict)]
        draft_sections.sort(key=lambda x: x.get('order', 0))

    seo_cfg = _normalize_seo_config(raw.get('seoConfig') or {}, raw)
    draft_seo = _normalize_seo_config(raw['draftSeoConfig'], raw) if isinstance(raw.get('draftSeoConfig'), dict) else None

    live_href = str(raw.get('liveHref') or '').strip() or ('/' + url_path)
    if not live_href.startswith('/'):
        live_href = '/' + live_href

    page_name = str(raw.get('pageName') or raw.get('h1') or raw.get('metaTitle') or url_path.replace('-', ' ').title()).strip()

    return {
        'id': str(raw.get('id') or f'lp-{int(datetime.now(timezone.utc).timestamp() * 1000)}'),
        'pageName': page_name,
        'urlPath': url_path,
        'liveHref': live_href,
        'status': 'draft' if raw.get('status') == 'draft' else 'published',
        'city': str(raw.get('city') or '').strip(),
        'state': str(raw.get('state') or '').strip(),
        'type': str(raw.get('type') or '').strip(),
        'board': str(raw.get('board') or '').strip(),
        'gender': str(raw.get('gender') or '').strip(),
        'feeTo': str(raw.get('feeTo') or '').strip(),
        'international': bool(raw.get('international', False)),
        'lowFees': bool(raw.get('lowFees', False)),
        'defaultSort': str(raw.get('defaultSort') or '').strip(),
        'selectedSchoolIds': school_ids,
        'selectedBlogIds': [str(bid) for bid in (raw.get('selectedBlogIds') or raw.get('selected_blog_ids') or []) if str(bid).strip()],
        'schoolCount': int(raw.get('schoolCount') or 0),
        'feeMin': int(raw.get('feeMin') or 0),
        'feeMax': int(raw.get('feeMax') or 0),
        'avgFee': int(raw.get('avgFee') or 0),
        'avgRating': float(raw.get('avgRating') or 0),
        'reviewCount': int(raw.get('reviewCount') or 0),
        'rankingMode': str(raw.get('rankingMode') or 'weighted'),
        'ratingWeight': int(raw.get('ratingWeight') or 60),
        'feeWeight': int(raw.get('feeWeight') or 40),
        'metaTitle': seo_cfg['seoTitle'],
        'metaDescription': seo_cfg['metaDescription'],
        'canonicalUrl': seo_cfg['canonicalUrl'],
        'noIndex': seo_cfg['noIndex'],
        'breadcrumbLabel': str(raw.get('breadcrumbLabel') or '').strip(),
        'h1': seo_cfg['h1'],
        'introText': str(raw.get('introText') or '').strip(),
        'overviewText': _sanitize_html(raw.get('overviewText') or ''),
        'whyPopularText': _sanitize_html(raw.get('whyPopularText') or ''),
        'admissionProcessText': _sanitize_html(raw.get('admissionProcessText') or ''),
        'howToChooseText': _sanitize_html(raw.get('howToChooseText') or ''),
        'methodologyText': _sanitize_html(raw.get('methodologyText') or ''),
        'bottomText': _sanitize_html(raw.get('bottomText') or ''),
        'authorName': str(raw.get('authorName') or '').strip(),
        'authorRole': str(raw.get('authorRole') or '').strip(),
        'authorBio': str(raw.get('authorBio') or '').strip(),
        'faqIds': [str(fid) for fid in (raw.get('faqIds') or []) if fid],
        'customFaqs': custom_faqs,
        'seoConfig': seo_cfg,
        'sections': sections,
        'draftSections': draft_sections,
        'draftSeoConfig': draft_seo,
        'hasDraftChanges': bool(draft_sections is not None or draft_seo is not None),
        'updatedAt': _now_iso()[:10],
    }


def _normalize_shared_entry(raw: dict) -> dict:
    out = {}
    for fld in BELOW_FIELDS:
        val = str(raw.get(fld) or '').strip()
        out[fld] = _sanitize_html(val) if fld.endswith('Text') else val
    if isinstance(raw.get('sharedSections'), list):
        out['sharedSections'] = [_sanitize_section(s, i) for i, s in enumerate(raw['sharedSections']) if isinstance(s, dict)]
    else:
        out['sharedSections'] = []
    out['updatedAt'] = _now_iso()[:10]
    return out


def _load_shared_below() -> dict:
    raw = _load_json(SHARED_BELOW_KEY, {})
    return raw if isinstance(raw, dict) else {}


def _merge_below_content(page: dict, school_type: str = '') -> dict:
    shared = _load_shared_below()
    cat_key = (page.get('type') or school_type or '').strip()
    cat_shared = shared.get(cat_key) if cat_key and isinstance(shared.get(cat_key), dict) else {}
    all_shared = shared.get('all') if isinstance(shared.get('all'), dict) else {}
    merged = dict(page)
    sources = {}
    for fld in BELOW_FIELDS:
        single_val = str(page.get(fld) or '').strip()
        cat_val = str(cat_shared.get(fld) or '').strip()
        all_val = str(all_shared.get(fld) or '').strip()
        if single_val:
            merged[fld] = single_val
            sources[fld] = 'single'
        elif cat_val:
            merged[fld] = cat_val
            sources[fld] = f'shared:{cat_key}'
        elif all_val:
            merged[fld] = all_val
            sources[fld] = 'shared:all'
        else:
            merged[fld] = ''
            sources[fld] = 'default'
    merged['belowSources'] = sources

    # Merge shared sections without overwriting page-specific sections (matched by sharedSourceId or id)
    page_secs = list(page.get('sections') or [])
    existing_keys = {str(s.get('sharedSourceId') or s.get('id')) for s in page_secs if isinstance(s, dict)}
    inherited = []
    for scope_name, entry in ((f'shared:{cat_key}', cat_shared), ('shared:all', all_shared)):
        for s in (entry.get('sharedSections') or []):
            if not isinstance(s, dict) or not s.get('visible', True):
                continue
            sid = str(s.get('id') or '')
            if sid and sid not in existing_keys:
                cloned = copy.deepcopy(s)
                cloned['source'] = scope_name
                cloned['sharedSourceId'] = sid
                inherited.append(cloned)
                existing_keys.add(sid)
    if inherited:
        combined = page_secs + inherited
        combined.sort(key=lambda x: x.get('order', 999))
        merged['sections'] = combined
    return merged


def _resolve_sections_live(sections: list[dict], page_ctx: dict) -> list[dict]:
    """Hydrate dynamic tables, key highlights tokens, interactive comparison data, genuine reviews & blogs."""
    groups = _load_json(GROUPS_KEY, [])
    groups_by_id = {str(g.get('id')): g for g in groups if isinstance(g, dict)}
    resolved = []

    # Load live published blogs once if needed
    all_blogs = []
    if any(s.get('type') == 'related_blogs' for s in sections if isinstance(s, dict)):
        try:
            from .views_blogs import _load_posts
            all_blogs = [b for b in _load_posts() if b.get('status') in ('published', 'scheduled')]
        except Exception:
            all_blogs = []

    for sec in sorted([s for s in sections if isinstance(s, dict)], key=lambda x: x.get('order', 0)):
        out = copy.deepcopy(sec)
        stype = out.get('type')

        # Hydrate tables inside ANY section
        if isinstance(out.get('tables'), list):
            hydrated_tables = []
            for tbl in out['tables']:
                t = copy.deepcopy(tbl)
                if t.get('mode') == 'dynamic':
                    # Inherit page city/state/board if table has no explicit location filter
                    eff_filters = copy.deepcopy(t.get('filters') or {})
                    if not eff_filters and (page_ctx.get('city') or page_ctx.get('state')):
                        if page_ctx.get('city'):
                            eff_filters['cities'] = [page_ctx['city']]
                        if page_ctx.get('state'):
                            eff_filters['states'] = [page_ctx['state']]
                    total, schools, _stats = _query_schools_for_config(
                        {
                            'selectionMode': t.get('selectionMode') or 'all_matching',
                            'filters': eff_filters,
                            'selectedSchoolIds': t.get('selectedSchoolIds') or [],
                            'groupId': t.get('groupId') or '',
                            'sortBy': t.get('sortBy') or 'highest_rated',
                            'limit': t.get('limit') or 10,
                        },
                        groups_by_id=groups_by_id,
                    )
                    cols = t.get('columns') or [
                        {'id': 'c1', 'label': 'School Name', 'field': 'name'},
                        {'id': 'c2', 'label': 'Board', 'field': 'boards'},
                        {'id': 'c3', 'label': 'Annual Fees', 'field': 'feeLabel'},
                    ]
                    rows, warnings = _map_schools_to_table_rows(schools, cols, t.get('missingValueLabel') or 'Not Available')
                    t['resolvedRows'] = rows
                    t['totalMatching'] = total
                    t['missingWarnings'] = warnings
                    t['refreshedAt'] = _now_iso()
                else:
                    t['resolvedRows'] = t.get('rows') or []
                    t['totalMatching'] = len(t['resolvedRows'])
                hydrated_tables.append(t)
            out['tables'] = hydrated_tables

        # Hydrate Key Highlights dynamic tokens
        if stype == 'key_highlights':
            eff_filters = copy.deepcopy(out.get('filters') or {})
            if not eff_filters and page_ctx.get('city'):
                eff_filters['cities'] = [page_ctx['city']]
            if not eff_filters and page_ctx.get('state'):
                eff_filters['states'] = [page_ctx['state']]
            total, _top_s, stats = _query_schools_for_config({'selectionMode': 'all_matching', 'filters': eff_filters, 'limit': 5}, groups_by_id)
            top_names = ', '.join(s['name'] for s in _top_s[:5]) or 'Not Available'
            repl = {
                '{{total_schools}}': f'{total} Verified Schools',
                '{{board_distribution}}': stats['boardDistribution'],
                '{{fee_breakdown}}': stats['feeBreakdown'],
                '{{boarding_types}}': stats['boardingTypes'],
                '{{gender_counts}}': stats['genderCounts'],
                '{{international_count}}': f'{stats["internationalCount"]} International Schools',
                '{{top_schools}}': top_names,
            }
            resolved_hl = []
            for row in (out.get('highlightsRows') or []):
                det = str(row.get('details') or '')
                for k, v in repl.items():
                    det = det.replace(k, v)
                resolved_hl.append({'id': row.get('id'), 'category': row.get('category', ''), 'details': det})
            out['resolvedHighlights'] = resolved_hl

        # Hydrate Interactive Comparison Table
        if stype == 'interactive_comparison':
            cc = out.get('comparisonConfig') if isinstance(out.get('comparisonConfig'), dict) else {}
            eff_filters = copy.deepcopy(cc.get('filters') or {})
            if not eff_filters and page_ctx.get('city'):
                eff_filters['cities'] = [page_ctx['city']]
            total, schools, _st = _query_schools_for_config(
                {
                    'selectionMode': cc.get('selectionMode') or 'all_matching',
                    'filters': eff_filters,
                    'selectedSchoolIds': cc.get('selectedSchoolIds') or [],
                    'groupId': cc.get('groupId') or '',
                    'sortBy': cc.get('sortBy') or 'highest_rated',
                    'limit': cc.get('limit') or 30,
                },
                groups_by_id,
            )
            out['comparisonSchools'] = schools
            out['comparisonTotal'] = total

        # Hydrate Genuine Approved Parent Reviews ONLY
        if stype == 'verified_reviews':
            eff_filters = copy.deepcopy(out.get('filters') or {})
            if not eff_filters and page_ctx.get('city'):
                eff_filters['cities'] = [page_ctx['city']]
            qs = _apply_school_filters(eff_filters)
            s_ids = list(qs.values_list('id', flat=True)[:500])
            max_rev = max(1, min(20, int(out.get('maxReviews') or 6)))
            rev_qs = Review.objects.filter(school_id__in=s_ids, status='published').select_related('school').order_by('-created_at')
            rev_total = rev_qs.count()
            agg_avg = round(float(rev_qs.aggregate(a=Avg('rating'))['a'] or 0.0), 1) if rev_total > 0 else 0.0
            rev_items = []
            for rv in rev_qs[:max_rev]:
                rev_items.append({
                    'id': rv.id,
                    'author': rv.author or 'Verified Parent',
                    'role': rv.role or 'Parent',
                    'rating': rv.rating,
                    'text': rv.text or '',
                    'schoolName': rv.school.name if rv.school_id else '',
                    'schoolSlug': rv.school.slug if rv.school_id else '',
                    'createdAt': rv.created_at.isoformat()[:10] if rv.created_at else '',
                })
            out['resolvedReviews'] = rev_items
            out['reviewsCount'] = rev_total
            out['reviewsAverage'] = agg_avg

        # Hydrate Related Blogs
        if stype == 'related_blogs':
            sel_ids = [str(x) for x in (out.get('selectedBlogIds') or []) if str(x).strip()]
            by_id = {str(b.get('id') or b.get('slug')): b for b in all_blogs}
            picked = [by_id[i] for i in sel_ids if i in by_id]
            if not picked and all_blogs:
                picked = all_blogs[:4]
            out['resolvedBlogs'] = [
                {
                    'id': b.get('id') or b.get('slug'),
                    'slug': b.get('slug') or '',
                    'title': b.get('title') or '',
                    'excerpt': b.get('excerpt') or b.get('metaDescription') or '',
                    'coverImage': b.get('coverImage') or '',
                    'category': b.get('category') or 'Admissions',
                    'publishedAt': (b.get('goLiveAt') or b.get('updatedAt') or '')[:10],
                }
                for b in picked
            ]

        resolved.append(out)
    return resolved


# ---------------------------------------------------------------------------
# Public Endpoints
# ---------------------------------------------------------------------------

def shared_below_public(request):
    return route(request, {'GET': _shared_below_public})


def _shared_below_public(request):
    resp = ok(_load_shared_below())
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


def resolve_landing_page(request):
    return route(request, {'GET': _resolve_landing_page})


def _resolve_landing_page(request):
    raw_slug = request.GET.get('slug') or request.GET.get('url') or ''
    slug = _clean_slug(raw_slug)
    city = str(request.GET.get('city') or '').strip()
    state = str(request.GET.get('state') or '').strip()
    school_type = str(request.GET.get('type') or '').strip()
    board = str(request.GET.get('board') or '').strip()
    include_shared = str(request.GET.get('includeShared') or '').lower() in ('1', 'true', 'yes')

    pages, _, _ = _ensure_starter_seed()
    found = None

    # 1. Exact slug / liveHref match
    if slug:
        for p in pages:
            if p.get('status', 'published') != 'published':
                continue
            p_slug = _clean_slug(p.get('urlPath') or '')
            p_href = _clean_slug(p.get('liveHref') or '')
            if p_slug == slug or p_href == slug:
                found = copy.deepcopy(p)
                break

    # 2. Match by query dimensions (e.g. /explore-schools?city=Bengaluru)
    if not found and (city or state or board):
        c_low = city.lower()
        s_low = state.lower()
        b_low = board.lower()
        t_low = school_type.lower()
        best_score = 0
        for p in pages:
            if p.get('status', 'published') != 'published':
                continue
            pc = str(p.get('city') or '').strip().lower()
            ps = str(p.get('state') or '').strip().lower()
            pb = str(p.get('board') or '').strip().lower()
            pt = str(p.get('type') or '').strip().lower()
            score = 0
            if c_low:
                city_match = (pc == c_low) or (c_low in ('bengaluru', 'bangalore') and pc in ('bengaluru', 'bangalore'))
                if not city_match:
                    continue
                score += 10
            elif pc:
                continue
            if s_low and ps == s_low:
                score += 5
            if b_low:
                if pb == b_low:
                    score += 4
                elif pb:
                    continue
            elif pb:
                score -= 2
            if t_low and pt == t_low:
                score += 3
            if len(p.get('sections') or []) > 0:
                score += 2
            if score > best_score:
                best_score = score
                found = copy.deepcopy(p)

    if not found:
        if include_shared:
            merged_shared = _merge_below_content({'urlPath': slug, 'type': school_type, 'city': city, 'state': state}, school_type)
            has_any = any(bool(merged_shared.get(f)) for f in BELOW_FIELDS) or bool(merged_shared.get('sections'))
            if has_any and merged_shared.get('sections'):
                merged_shared['resolvedSections'] = _resolve_sections_live(merged_shared['sections'], merged_shared)
            resp = ok(merged_shared if has_any else None)
            resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
            return resp
        resp = ok(None)
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp

    found = _merge_below_content(found, school_type)
    # Strip unpublished draft fields from public response
    found.pop('draftSections', None)
    found.pop('draftSeoConfig', None)

    visible_secs = [s for s in (found.get('sections') or []) if isinstance(s, dict) and s.get('visible', True)]
    found['resolvedSections'] = _resolve_sections_live(visible_secs, found)

    shared_faqs = _load_json(FAQS_KEY, [])
    shared_by_id = {str(f.get('id')): f for f in shared_faqs if isinstance(f, dict)}
    resolved_faqs = []
    for cf in sorted(found.get('customFaqs') or [], key=lambda x: x.get('order', 0)):
        if cf.get('status', 'active') != 'disabled' and cf.get('question') and cf.get('answer'):
            resolved_faqs.append(cf)
    for fid in (found.get('faqIds') or []):
        sf = shared_by_id.get(str(fid))
        if sf and sf.get('question') and sf.get('answer'):
            resolved_faqs.append({'question': sf['question'], 'answer': sf['answer']})
    found['resolvedFaqs'] = resolved_faqs

    resp = ok(found)
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


# ---------------------------------------------------------------------------
# Super Admin Endpoints
# ---------------------------------------------------------------------------

def admin_shared_below(request):
    return route(request, {'GET': _admin_get_shared_below, 'POST': _admin_save_shared_below})


def _admin_get_shared_below(request):
    require_roles(request, 'super_admin', 'admin')
    resp = ok(_load_shared_below())
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


def _admin_save_shared_below(request):
    user = require_roles(request, 'super_admin', 'admin')
    body = _parse_body(request)
    if not isinstance(body, dict):
        raise ApiError(400, 'Invalid JSON body.')
    current = _load_shared_below()
    prev_snapshot = copy.deepcopy(current)
    scope_label = 'all'
    if isinstance(body.get('scopes'), dict):
        for scope_key, entry in body['scopes'].items():
            if scope_key in VALID_SHARED_SCOPES and isinstance(entry, dict):
                current[scope_key] = _normalize_shared_entry(entry)
        scope_label = ', '.join(body['scopes'].keys())
    else:
        scope_key = str(body.get('scope') or 'all').strip() or 'all'
        if scope_key not in VALID_SHARED_SCOPES:
            raise ApiError(400, f'Invalid scope "{scope_key}".')
        current[scope_key] = _normalize_shared_entry(body)
        scope_label = scope_key
    _save_json(SHARED_BELOW_KEY, current, 'Shared landing page below-listing content')
    try:
        from .views_superadmin_extra import _record_change_history
        _record_change_history(
            user=user,
            entity_type='landing_shared_below',
            entity_id=scope_label,
            action='update',
            summary=f'Updated Shared Below Content ({scope_label})',
            before=prev_snapshot,
            after=current,
        )
    except Exception:
        pass
    resp = ok({'sharedBelow': current})
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


def _build_filter_options() -> dict:
    qs = published()
    states = sorted({str(x).strip() for x in qs.values_list('state', flat=True) if x and str(x).strip()})
    cities = sorted({str(x).strip() for x in qs.values_list('city', flat=True) if x and str(x).strip()})
    types = sorted({str(x).strip() for x in qs.values_list('type', flat=True) if x and str(x).strip()})
    boards_set = set()
    fac_set = set()
    for b_arr, f_arr in qs.values_list('boards', 'facilities')[:1500]:
        for b in (b_arr or []):
            if str(b).strip():
                boards_set.add(str(b).strip())
        for f in (f_arr or []):
            if str(f).strip():
                fac_set.add(str(f).strip())
    return {
        'states': states,
        'cities': cities,
        'types': types,
        'categories': [
            'Boarding Schools',
            'Day Schools',
            'Play Schools',
            'Full Boarding',
            'Day Boarding',
            'Day-cum-Boarding',
            'International Schools',
            'Government Schools',
            'Private Schools',
        ],
        'boards': sorted(boards_set) or ['CBSE', 'ICSE', 'CISCE', 'IB', 'Cambridge', 'IGCSE', 'State Board'],
        'genders': ['Co-ed', 'Boys', 'Girls'],
        'facilities': sorted(fac_set)[:40],
        'dataFields': [{'key': k, 'label': v} for k, v in ALLOWED_DATA_FIELDS.items()],
    }


def admin_landing_pages(request):
    return route(request, {'GET': _admin_list_pages, 'POST': _admin_upsert_page})


def _admin_list_pages(request):
    require_roles(request, 'super_admin', 'admin')
    pages, templates, groups = _ensure_starter_seed()
    faqs = _load_json(FAQS_KEY, [])
    versions = _load_json(VERSIONS_KEY, [])
    shared_below = _load_shared_below()

    # Compute live matching counts & summary badges cleanly
    enriched_pages = []
    for p in pages:
        item = dict(p)
        secs = item.get('draftSections') if isinstance(item.get('draftSections'), list) else (item.get('sections') or [])
        item['sectionCount'] = len(secs)
        item['tableCount'] = sum(len(s.get('tables') or []) for s in secs if isinstance(s, dict))
        item['seoStatus'] = _seo_status_for(item)
        if not item.get('pageName'):
            item['pageName'] = item.get('h1') or item.get('metaTitle') or item.get('urlPath', '').replace('-', ' ').title()
        # Live school count based on page city/state/board/type
        if item.get('city') or item.get('state') or item.get('board') or item.get('type'):
            f = {}
            if item.get('city'):
                f['cities'] = [item['city']]
            if item.get('state'):
                f['states'] = [item['state']]
            if item.get('board'):
                f['boards'] = [item['board']]
            if item.get('type'):
                f['categories'] = [item['type']]
            item['schoolCount'] = _apply_school_filters(f).count()
        enriched_pages.append(item)

    enriched_groups = []
    for g in groups:
        gd = dict(g)
        if gd.get('selectionMode') == 'manual':
            gd['matchingCount'] = len(gd.get('selectedSchoolIds') or [])
        else:
            gd['matchingCount'] = _apply_school_filters(gd.get('filters') or {}).count()
        enriched_groups.append(gd)

    resp = ok({
        'pages': enriched_pages,
        'faqs': faqs,
        'versions': versions,
        'sharedBelow': shared_below,
        'templates': templates,
        'schoolGroups': enriched_groups,
        'filterOptions': _build_filter_options(),
    })
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


def _push_version(versions: list, page: dict, action_note: str):
    versions.insert(0, {
        'versionId': f'ver-{int(datetime.now(timezone.utc).timestamp() * 1000)}-{uuid.uuid4().hex[:4]}',
        'pageId': page.get('id'),
        'pageName': page.get('pageName') or page.get('h1') or page.get('urlPath'),
        'urlPath': page.get('urlPath'),
        'note': action_note,
        'sectionCount': len(page.get('sections') or []),
        'savedAt': _now_iso(),
        'snapshot': copy.deepcopy(page),
    })
    return versions[:120]


def _admin_upsert_page(request):
    user = require_roles(request, 'super_admin', 'admin')
    body = _parse_body(request)
    if not isinstance(body, dict):
        raise ApiError(400, 'Invalid JSON body.')

    if isinstance(body.get('pages'), list):
        existing = _load_json(PAGES_KEY, [])
        by_slug = {_clean_slug(p.get('urlPath') or ''): p for p in existing}
        for item in body['pages']:
            norm = _normalize_page(item)
            by_slug[norm['urlPath']] = norm
        merged = list(by_slug.values())
        _save_json(PAGES_KEY, merged, 'Dynamic SEO landing pages')
        return ok({'pages': merged})

    action = str(body.get('cmsAction') or 'publish').strip().lower()
    pages = _load_json(PAGES_KEY, [])
    versions = _load_json(VERSIONS_KEY, [])

    # Duplicate an existing page
    if action == 'duplicate':
        src_id = str(body.get('sourceId') or '').strip()
        src = next((p for p in pages if str(p.get('id')) == src_id), None)
        if not src:
            raise ApiError(404, 'Source landing page not found.')
        dup = copy.deepcopy(src)
        dup['id'] = f'lp-{int(datetime.now(timezone.utc).timestamp() * 1000)}'
        dup['pageName'] = f'{src.get("pageName") or src.get("urlPath")} (Copy)'
        dup['urlPath'] = f'{_clean_slug(src.get("urlPath") or "page")}-copy-{uuid.uuid4().hex[:4]}'
        dup['liveHref'] = '/' + dup['urlPath']
        dup['status'] = 'draft'
        dup['updatedAt'] = _now_iso()[:10]
        pages.insert(0, dup)
        _save_json(PAGES_KEY, pages, 'Dynamic SEO landing pages')
        return ok({'page': dup, 'pages': pages})

    # Find existing record by id or urlPath
    target_id = str(body.get('id') or '').strip()
    target_slug = _clean_slug(body.get('urlPath') or body.get('url_path') or '')
    prev = None
    prev_idx = -1
    for i, p in enumerate(pages):
        if (target_id and str(p.get('id')) == target_id) or (not target_id and target_slug and _clean_slug(p.get('urlPath') or '') == target_slug):
            prev = p
            prev_idx = i
            break

    # Draft save: keeps live `sections` & `seoConfig` untouched while updating `draftSections` / `draftSeoConfig`
    if action == 'save_draft' and prev is not None:
        updated = copy.deepcopy(prev)
        if isinstance(body.get('sections'), list):
            updated['draftSections'] = [_sanitize_section(s, idx) for idx, s in enumerate(body['sections']) if isinstance(s, dict)]
        if isinstance(body.get('seoConfig'), dict):
            updated['draftSeoConfig'] = _normalize_seo_config(body['seoConfig'], body)
        if 'customFaqs' in body:
            updated['customFaqs'] = _normalize_page({**updated, 'customFaqs': body['customFaqs']})['customFaqs']
        if body.get('pageName'):
            updated['pageName'] = str(body['pageName']).strip()
        updated['hasDraftChanges'] = True
        updated['updatedAt'] = _now_iso()[:10]
        pages[prev_idx] = updated
        _save_json(PAGES_KEY, pages, 'Dynamic SEO landing pages')
        resp = ok({'page': updated, 'pages': pages, 'versions': versions})
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp

    if action == 'discard_draft' and prev is not None:
        updated = copy.deepcopy(prev)
        updated['draftSections'] = None
        updated['draftSeoConfig'] = None
        updated['hasDraftChanges'] = False
        pages[prev_idx] = updated
        _save_json(PAGES_KEY, pages, 'Dynamic SEO landing pages')
        resp = ok({'page': updated, 'pages': pages})
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp

    # Publish / Create / Update live page
    merged_input = {**(prev or {}), **body}
    # If publishing pending draft without new sections supplied, promote draftSections
    if action == 'publish' and prev is not None:
        if 'sections' not in body and isinstance(prev.get('draftSections'), list):
            merged_input['sections'] = prev['draftSections']
        if 'seoConfig' not in body and isinstance(prev.get('draftSeoConfig'), dict):
            merged_input['seoConfig'] = prev['draftSeoConfig']
        merged_input['draftSections'] = None
        merged_input['draftSeoConfig'] = None
        if 'status' not in body:
            merged_input['status'] = 'published'

    norm = _normalize_page(merged_input)
    if prev is not None:
        norm['id'] = prev.get('id') or norm['id']
        versions = _push_version(versions, prev, f'Before {action} by {getattr(user, "email", "admin")}')
        pages[prev_idx] = norm
    else:
        pages.insert(0, norm)

    _save_json(PAGES_KEY, pages, 'Dynamic SEO landing pages')
    _save_json(VERSIONS_KEY, versions, 'Landing page version snapshots')

    try:
        from .views_superadmin_extra import _record_change_history
        _record_change_history(
            user=user,
            entity_type='landing_page',
            entity_id=norm['id'],
            action='update' if prev else 'create',
            summary=f'{action.title()} landing page: {norm["pageName"]} (/{norm["urlPath"]})',
            before=prev,
            after=norm,
        )
    except Exception:
        pass

    resp = ok({'page': norm, 'pages': pages, 'versions': versions})
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


def admin_landing_page_detail(request, page_id: str):
    return route(request, {
        'GET': lambda req: _admin_get_page(req, page_id),
        'PATCH': lambda req: _admin_patch_page(req, page_id),
        'DELETE': lambda req: _admin_delete_page(req, page_id),
    })


def _admin_get_page(request, page_id: str):
    require_roles(request, 'super_admin', 'admin')
    pages = _load_json(PAGES_KEY, [])
    page = next((p for p in pages if str(p.get('id')) == str(page_id)), None)
    if not page:
        raise ApiError(404, 'Landing page not found.')
    out = copy.deepcopy(page)
    active_secs = out.get('draftSections') if isinstance(out.get('draftSections'), list) else (out.get('sections') or [])
    out['previewSections'] = _resolve_sections_live(active_secs, out)
    resp = ok({'page': out})
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


def _admin_patch_page(request, page_id: str):
    user = require_roles(request, 'super_admin', 'admin')
    body = _parse_body(request)
    pages = _load_json(PAGES_KEY, [])
    versions = _load_json(VERSIONS_KEY, [])
    for i, p in enumerate(pages):
        if str(p.get('id')) == str(page_id):
            versions = _push_version(versions, p, 'Before quick edit')
            updated = copy.deepcopy(p)
            if 'pageName' in body:
                updated['pageName'] = str(body['pageName']).strip() or updated.get('pageName', '')
            if 'urlPath' in body:
                new_slug = _clean_slug(body['urlPath'])
                if not new_slug:
                    raise ApiError(400, 'URL slug cannot be empty.')
                updated['urlPath'] = new_slug
                updated['liveHref'] = '/' + new_slug
            if 'status' in body and body['status'] in ('published', 'draft'):
                updated['status'] = body['status']
            if 'city' in body:
                updated['city'] = str(body['city'] or '').strip()
            if 'state' in body:
                updated['state'] = str(body['state'] or '').strip()
            if 'type' in body:
                updated['type'] = str(body['type'] or '').strip()
            if 'board' in body:
                updated['board'] = str(body['board'] or '').strip()
            updated['updatedAt'] = _now_iso()[:10]
            pages[i] = updated
            _save_json(PAGES_KEY, pages, 'Dynamic SEO landing pages')
            _save_json(VERSIONS_KEY, versions, 'Landing page version snapshots')
            return ok({'page': updated, 'pages': pages})
    raise ApiError(404, 'Landing page not found.')


def _admin_delete_page(request, page_id: str):
    user = require_roles(request, 'super_admin', 'admin')
    pages = _load_json(PAGES_KEY, [])
    versions = _load_json(VERSIONS_KEY, [])
    target = next((p for p in pages if str(p.get('id')) == str(page_id)), None)
    if target:
        versions = _push_version(versions, target, f'Before delete by {getattr(user, "email", "admin")}')
        _save_json(VERSIONS_KEY, versions, 'Landing page version snapshots')
    remaining = [p for p in pages if str(p.get('id')) != str(page_id)]
    _save_json(PAGES_KEY, remaining, 'Dynamic SEO landing pages')
    return ok({'deleted': True, 'pages': remaining, 'versions': versions})


def admin_landing_faqs(request):
    return route(request, {'POST': _admin_save_faqs})


def _admin_save_faqs(request):
    require_roles(request, 'super_admin', 'admin')
    body = _parse_body(request)
    raw_faqs = body.get('faqs') if isinstance(body, dict) else None
    if not isinstance(raw_faqs, list):
        raise ApiError(400, 'faqs list is required.')
    cleaned = []
    for item in raw_faqs:
        if isinstance(item, dict):
            q = str(item.get('question') or '').strip()
            a = _sanitize_html(item.get('answer') or '')
            if q and a:
                cleaned.append({
                    'id': str(item.get('id') or f'faq-{len(cleaned) + 1}'),
                    'question': q,
                    'answer': a,
                    'category': str(item.get('category') or 'General').strip(),
                })
    _save_json(FAQS_KEY, cleaned, 'Shared landing page FAQ library')
    return ok({'faqs': cleaned})


def admin_schools_picker(request):
    return route(request, {'GET': _admin_schools_picker})


def _admin_schools_picker(request):
    require_roles(request, 'super_admin', 'admin')
    filters = {
        'search': request.GET.get('q') or '',
        'cities': [request.GET.get('city')] if request.GET.get('city') else [],
        'states': [request.GET.get('state')] if request.GET.get('state') else [],
        'boards': [request.GET.get('board')] if request.GET.get('board') else [],
        'categories': [request.GET.get('type')] if request.GET.get('type') else [],
        'genders': [request.GET.get('gender')] if request.GET.get('gender') else [],
    }
    total, schools, _stats = _query_schools_for_config({
        'selectionMode': 'all_matching',
        'filters': filters,
        'sortBy': 'highest_rated',
        'limit': 80,
    })
    return ok({'total': total, 'schools': schools})


def admin_blogs_picker(request):
    return route(request, {'GET': _admin_blogs_picker})


def _admin_blogs_picker(request):
    require_roles(request, 'super_admin', 'admin')
    try:
        from .views_blogs import _load_posts
        posts = [b for b in _load_posts() if b.get('status') in ('published', 'scheduled')]
    except Exception:
        posts = []
    q = (request.GET.get('q') or '').strip().lower()
    out = []
    for b in posts:
        title = str(b.get('title') or '')
        if q and q not in title.lower():
            continue
        out.append({
            'id': str(b.get('id') or b.get('slug') or ''),
            'slug': str(b.get('slug') or ''),
            'title': title,
            'category': str(b.get('category') or 'Admissions'),
            'publishedAt': str(b.get('goLiveAt') or b.get('updatedAt') or '')[:10],
        })
    return ok({'blogs': out[:60]})


def admin_filter_preview(request):
    """POST /api/admin/landing-pages/filter-preview — Live Advanced Filter & Table Preview Engine."""
    return route(request, {'POST': _admin_filter_preview})


def _admin_filter_preview(request):
    require_roles(request, 'super_admin', 'admin')
    body = _parse_body(request)
    if not isinstance(body, dict):
        raise ApiError(400, 'Invalid JSON body.')
    total, schools, stats = _query_schools_for_config(body)
    columns = body.get('columns') if isinstance(body.get('columns'), list) and body.get('columns') else [
        {'id': 'c1', 'label': 'School Name', 'field': 'name'},
        {'id': 'c2', 'label': 'Board', 'field': 'boards'},
        {'id': 'c3', 'label': 'Annual Fees', 'field': 'feeLabel'},
        {'id': 'c4', 'label': 'Student-Teacher Ratio', 'field': 'studentTeacherRatio'},
        {'id': 'c5', 'label': 'Year of Establishment', 'field': 'founded'},
    ]
    missing_label = str(body.get('missingValueLabel') or 'Not Available')
    rows, warnings = _map_schools_to_table_rows(schools, columns, missing_label)
    resp = ok({
        'totalMatching': total,
        'schools': schools,
        'columns': columns,
        'rows': rows,
        'missingWarnings': warnings,
        'stats': stats,
        'refreshedAt': _now_iso(),
    })
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


def admin_templates(request):
    return route(request, {'GET': _admin_list_templates, 'POST': _admin_upsert_template})


def _admin_list_templates(request):
    require_roles(request, 'super_admin', 'admin')
    _, templates, _ = _ensure_starter_seed()
    return ok({'templates': templates})


def _admin_upsert_template(request):
    require_roles(request, 'super_admin', 'admin')
    body = _parse_body(request)
    if not isinstance(body, dict):
        raise ApiError(400, 'Invalid JSON body.')
    templates = _load_json(TEMPLATES_KEY, [])
    name = str(body.get('name') or '').strip()
    if not name:
        raise ApiError(400, 'Template name is required.')
    tpl_id = str(body.get('id') or f'tpl-{uuid.uuid4().hex[:8]}')
    item = {
        'id': tpl_id,
        'name': name,
        'description': str(body.get('description') or '').strip(),
        'sectionType': str(body.get('sectionType') or 'school_category_table').strip(),
        'heading': str(body.get('heading') or name).strip(),
        'intro': str(body.get('intro') or '').strip(),
        'note': str(body.get('note') or '').strip(),
        'tableMode': 'manual' if body.get('tableMode') == 'manual' else 'dynamic',
        'selectionMode': str(body.get('selectionMode') or 'all_matching'),
        'groupId': str(body.get('groupId') or ''),
        'selectedSchoolIds': [int(x) for x in (body.get('selectedSchoolIds') or []) if str(x).isdigit()],
        'filters': body.get('filters') if isinstance(body.get('filters'), dict) else {},
        'sortBy': str(body.get('sortBy') or 'highest_rated'),
        'limit': max(1, min(100, int(body.get('limit') or 10))),
        'missingValueLabel': str(body.get('missingValueLabel') or 'Not Available'),
        'columns': body.get('columns') if isinstance(body.get('columns'), list) else [],
        'updatedAt': _now_iso()[:10],
    }
    replaced = False
    for i, t in enumerate(templates):
        if str(t.get('id')) == tpl_id:
            templates[i] = item
            replaced = True
            break
    if not replaced:
        templates.insert(0, item)
    _save_json(TEMPLATES_KEY, templates, 'Reusable landing page content templates')
    return ok({'template': item, 'templates': templates})


def admin_template_detail(request, tpl_id: str):
    return route(request, {'DELETE': lambda req: _admin_delete_template(req, tpl_id)})


def _admin_delete_template(request, tpl_id: str):
    require_roles(request, 'super_admin', 'admin')
    templates = _load_json(TEMPLATES_KEY, [])
    remaining = [t for t in templates if str(t.get('id')) != str(tpl_id)]
    _save_json(TEMPLATES_KEY, remaining, 'Reusable landing page content templates')
    return ok({'deleted': True, 'templates': remaining})


def admin_apply_template(request):
    """POST /api/admin/landing-pages/templates/apply — Apply a template to 1, selected, or matching pages without overwriting custom edits."""
    return route(request, {'POST': _admin_apply_template})


def _admin_apply_template(request):
    user = require_roles(request, 'super_admin', 'admin')
    body = _parse_body(request)
    tpl_id = str(body.get('templateId') or '').strip()
    templates = _load_json(TEMPLATES_KEY, [])
    tpl = next((t for t in templates if str(t.get('id')) == tpl_id), None)
    if not tpl:
        raise ApiError(404, 'Template not found.')

    pages = _load_json(PAGES_KEY, [])
    versions = _load_json(VERSIONS_KEY, [])
    target_mode = str(body.get('targetMode') or 'selected')  # 'selected' | 'all' | 'matching'
    page_ids = {str(x) for x in (body.get('pageIds') or [])}
    page_filter = body.get('pageFilter') if isinstance(body.get('pageFilter'), dict) else {}
    apply_mode = str(body.get('mode') or 'add')  # 'add' | 'replace'
    preserve_custom = bool(body.get('preserveCustom', True))
    dry_run = bool(body.get('dryRun', False))

    affected = []
    for p in pages:
        pid = str(p.get('id'))
        match = False
        if target_mode == 'all':
            match = True
        elif target_mode == 'selected':
            match = pid in page_ids
        elif target_mode == 'matching':
            match = True
            if page_filter.get('city') and str(p.get('city') or '').lower() != str(page_filter['city']).lower():
                match = False
            if page_filter.get('state') and str(p.get('state') or '').lower() != str(page_filter['state']).lower():
                match = False
            if page_filter.get('type') and str(p.get('type') or '').lower() != str(page_filter['type']).lower():
                match = False
        if match:
            affected.append(p)

    if dry_run:
        return ok({
            'affectedCount': len(affected),
            'affectedPages': [{'id': p.get('id'), 'pageName': p.get('pageName') or p.get('urlPath'), 'urlPath': p.get('urlPath')} for p in affected],
        })

    applied_count = 0
    for p in affected:
        versions = _push_version(versions, p, f'Before applying template "{tpl["name"]}"')
        secs = list(p.get('sections') or [])
        # Build section from template inheriting page city if template has no city filter
        eff_filters = copy.deepcopy(tpl.get('filters') or {})
        if not eff_filters.get('cities') and p.get('city'):
            eff_filters['cities'] = [p['city']]
        if not eff_filters.get('states') and p.get('state'):
            eff_filters['states'] = [p['state']]
        new_sec = {
            'id': f'sec-{uuid.uuid4().hex[:8]}',
            'templateId': tpl['id'],
            'type': tpl.get('sectionType') or 'school_category_table',
            'heading': tpl.get('heading') or tpl['name'],
            'intro': tpl.get('intro') or '',
            'note': tpl.get('note') or '',
            'visible': True,
            'order': len(secs) + 1,
            'source': f'template:{tpl["id"]}',
            'dataMode': tpl.get('tableMode') or 'dynamic',
            'tables': [
                {
                    'id': f'tbl-{uuid.uuid4().hex[:8]}',
                    'heading': tpl.get('heading') or tpl['name'],
                    'description': tpl.get('intro') or '',
                    'visible': True,
                    'mode': tpl.get('tableMode') or 'dynamic',
                    'selectionMode': tpl.get('selectionMode') or 'all_matching',
                    'groupId': tpl.get('groupId') or '',
                    'selectedSchoolIds': tpl.get('selectedSchoolIds') or [],
                    'filters': eff_filters,
                    'sortBy': tpl.get('sortBy') or 'highest_rated',
                    'limit': tpl.get('limit') or 10,
                    'missingValueLabel': tpl.get('missingValueLabel') or 'Not Available',
                    'columns': copy.deepcopy(tpl.get('columns') or []),
                    'rows': [],
                },
            ],
        }
        existing_idx = next((idx for idx, s in enumerate(secs) if s.get('templateId') == tpl['id']), -1)
        if apply_mode == 'replace' and existing_idx >= 0:
            if preserve_custom and secs[existing_idx].get('source') == 'customized':
                continue
            new_sec['order'] = secs[existing_idx].get('order', existing_idx + 1)
            secs[existing_idx] = new_sec
        else:
            secs.append(new_sec)
        p['sections'] = secs
        p['updatedAt'] = _now_iso()[:10]
        applied_count += 1

    _save_json(PAGES_KEY, pages, 'Dynamic SEO landing pages')
    _save_json(VERSIONS_KEY, versions, 'Landing page version snapshots')
    return ok({'appliedCount': applied_count, 'pages': pages, 'versions': versions})


def admin_groups(request):
    return route(request, {'GET': _admin_list_groups, 'POST': _admin_upsert_group})


def _admin_list_groups(request):
    require_roles(request, 'super_admin', 'admin')
    _, _, groups = _ensure_starter_seed()
    out = []
    for g in groups:
        gd = dict(g)
        gd['matchingCount'] = len(gd.get('selectedSchoolIds') or []) if gd.get('selectionMode') == 'manual' else _apply_school_filters(gd.get('filters') or {}).count()
        out.append(gd)
    return ok({'schoolGroups': out})


def _admin_upsert_group(request):
    require_roles(request, 'super_admin', 'admin')
    body = _parse_body(request)
    if not isinstance(body, dict):
        raise ApiError(400, 'Invalid JSON body.')
    name = str(body.get('name') or '').strip()
    if not name:
        raise ApiError(400, 'Group name is required.')
    groups = _load_json(GROUPS_KEY, [])
    gid = str(body.get('id') or f'grp-{uuid.uuid4().hex[:8]}')
    item = {
        'id': gid,
        'name': name,
        'description': str(body.get('description') or '').strip(),
        'selectionMode': 'manual' if body.get('selectionMode') == 'manual' else 'all_matching',
        'filters': body.get('filters') if isinstance(body.get('filters'), dict) else {},
        'selectedSchoolIds': [int(x) for x in (body.get('selectedSchoolIds') or []) if str(x).isdigit()],
        'updatedAt': _now_iso()[:10],
    }
    replaced = False
    for i, g in enumerate(groups):
        if str(g.get('id')) == gid:
            groups[i] = item
            replaced = True
            break
    if not replaced:
        groups.insert(0, item)
    _save_json(GROUPS_KEY, groups, 'Saved dynamic school groups')
    item['matchingCount'] = len(item['selectedSchoolIds']) if item['selectionMode'] == 'manual' else _apply_school_filters(item['filters']).count()
    return ok({'group': item, 'schoolGroups': groups})


def admin_group_detail(request, group_id: str):
    return route(request, {'DELETE': lambda req: _admin_delete_group(req, group_id)})


def _admin_delete_group(request, group_id: str):
    require_roles(request, 'super_admin', 'admin')
    groups = _load_json(GROUPS_KEY, [])
    remaining = [g for g in groups if str(g.get('id')) != str(group_id)]
    _save_json(GROUPS_KEY, remaining, 'Saved dynamic school groups')
    return ok({'deleted': True, 'schoolGroups': remaining})


def admin_restore_version(request):
    return route(request, {'POST': _admin_restore_version})


def _admin_restore_version(request):
    require_roles(request, 'super_admin', 'admin')
    body = _parse_body(request)
    vid = str(body.get('versionId') or '').strip()
    versions = _load_json(VERSIONS_KEY, [])
    ver = next((v for v in versions if str(v.get('versionId')) == vid), None)
    if not ver or not isinstance(ver.get('snapshot'), dict):
        raise ApiError(404, 'Version snapshot not found.')
    snap = copy.deepcopy(ver['snapshot'])
    snap['updatedAt'] = _now_iso()[:10]
    pages = _load_json(PAGES_KEY, [])
    replaced = False
    for i, p in enumerate(pages):
        if str(p.get('id')) == str(snap.get('id')):
            pages[i] = snap
            replaced = True
            break
    if not replaced:
        pages.insert(0, snap)
    _save_json(PAGES_KEY, pages, 'Dynamic SEO landing pages')
    return ok({'restored': True, 'page': snap, 'pages': pages})
