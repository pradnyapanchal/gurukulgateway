"""Bulk school import engine (Excel / CSV / JSON / ZIP of CSVs).

Pipeline:  parse_files()  ->  analyse()  ->  (admin shows the preview)  ->  commit()
Nothing is written to the database until commit(); commit() runs in ONE transaction, so a failure saves nothing.
All three formats are first converted to the same internal shape (a list of "records"), so the checks behave identically.
"""
import csv
import io
import json
import re
import zipfile

from django.db import transaction

from . import models as m
from .helpers import slug_for, slugify

REQUIRED = ['name', 'city', 'state', 'type', 'classes', 'address']
RECOMMENDED = ['boards', 'gender', 'phone_or_email', 'fee_range', 'description']

SCHOOL_TEXT = ['name', 'branch_name', 'type', 'gender', 'address', 'city', 'state', 'area', 'classes', 'phone', 'email', 'website', 'medium',
               'session', 'academic_session', 'description', 'student_teacher_ratio', 'campus_size', 'boarding_type', 'logo', 'image', 'source_url']
SCHOOL_LIST = ['boards', 'highlights', 'languages', 'awards', 'categories', 'facilities', 'gallery']
SCHOOL_NUM = ['founded', 'application_fee', 'fee_min', 'fee_max', 'lat', 'lng']
SCHOOL_BOOL = ['hostel', 'admissions_open', 'international', 'is_main_campus']

ALIASES = {
    'school_name': 'name', 'schoolname': 'name', 'school': 'name', 'school_type': 'type', 'class_range': 'classes', 'classes_offered': 'classes',
    'board': 'boards', 'phone_number': 'phone', 'mobile': 'phone', 'contact': 'phone', 'email_address': 'email', 'web': 'website', 'url': 'website',
    'locality': 'area', 'branch': 'branch_name', 'about': 'description', 'cover': 'image', 'cover_photo': 'image', 'cover_url': 'image',
    'logo_url': 'logo', 'established': 'founded', 'founded_year': 'founded', 'year_founded': 'founded', 'teacher_ratio': 'student_teacher_ratio',
    'latitude': 'lat', 'longitude': 'lng', 'long': 'lng', 'lon': 'lng', 'minimum_fee': 'fee_min', 'maximum_fee': 'fee_max', 'language': 'languages',
    'class': 'class_name', 'class_': 'class_name', 'yearly_fee': 'annual_fee', 'yearly': 'annual_fee', 'monthly': 'monthly_fee', 'fee_per_month': 'monthly_fee',
    'apply_by_date': 'apply_by', 'last_date': 'apply_by', 'minimum_age': 'min_age', 'age_criteria': 'min_age', 'facility': 'name', 'photo': 'url',
    'youtube': 'youtube_link', 'link': 'youtube_link', 'video': 'youtube_link', 'pass': 'pass_percent', 'pass_': 'pass_percent', 'top': 'top_score',
    'key': 'school_key', 'school_id': 'school_key',
}
CHILD_SHEETS = {'class_fees': ['class fee', 'class_fee', 'classfee', 'fees'], 'facilities': ['facilit'], 'results': ['result'],
                'videos': ['video'], 'resources': ['resource'], 'photos': ['photo', 'gallery']}
TYPE_MAP = {'day': 'Day School', 'dayschool': 'Day School', 'boarding': 'Boarding School', 'boardingschool': 'Boarding School',
            'play': 'Play School', 'playschool': 'Play School', 'preschool': 'Play School'}
GENDER_MAP = {'coed': 'Co-ed', 'coeducation': 'Co-ed', 'coeducational': 'Co-ed', 'mixed': 'Co-ed', 'boys': 'Boys', 'boy': 'Boys', 'girls': 'Girls', 'girl': 'Girls'}
TRUE = {'yes', 'y', 'true', '1', 't', 'open', 'available'}
FALSE = {'no', 'n', 'false', '0', 'f', 'closed', ''}


def norm_key(h) -> str:
    k = re.sub(r'[^a-z0-9]+', '_', str(h or '').strip().lower()).strip('_')
    return ALIASES.get(k, k)


def squash(text) -> str:
    return re.sub(r'[^a-z0-9]', '', str(text or '').lower())


def _cell(v):
    if v is None:
        return ''
    if isinstance(v, float) and v.is_integer():
        return str(int(v))
    return str(v).strip()


def _rows_from_table(rows):
    rows = [r for r in rows if any(_cell(c) for c in r)]
    if not rows:
        return []
    head = [norm_key(c) for c in rows[0]]
    return [{head[i]: _cell(c) for i, c in enumerate(r) if i < len(head) and head[i]} | {'_row': n + 2} for n, r in enumerate(rows[1:])]


def _kind_of(name: str) -> str:
    n = name.lower().replace('-', ' ').replace('_', ' ')
    for kind, keys in CHILD_SHEETS.items():
        if any(k.replace('_', ' ') in n for k in keys):
            return kind
    return 'schools'


def parse_files(files):
    """files: list of (filename, bytes). Returns (records, errors)."""
    tables = {'schools': [], 'class_fees': [], 'facilities': [], 'results': [], 'videos': [], 'resources': [], 'photos': []}
    errors, json_records = [], []

    def add_csv(name, data):
        text = data.decode('utf-8-sig', errors='replace')
        tables[_kind_of(name)] += _rows_from_table(list(csv.reader(io.StringIO(text))))

    for name, data in files:
        low = name.lower()
        try:
            if low.endswith('.zip'):
                with zipfile.ZipFile(io.BytesIO(data)) as z:
                    for n in z.namelist():
                        if n.lower().endswith('.csv') and not n.startswith('__MACOSX'):
                            add_csv(n.rsplit('/', 1)[-1], z.read(n))
                        elif n.lower().endswith('.json'):
                            json_records += _json_list(z.read(n))
            elif low.endswith('.csv'):
                add_csv(name, data)
            elif low.endswith('.json'):
                json_records += _json_list(data)
            elif low.endswith(('.xlsx', '.xlsm')):
                import openpyxl
                wb = openpyxl.load_workbook(io.BytesIO(data), read_only=True, data_only=True)
                for ws in wb.worksheets:
                    if ws.title.lower().startswith(('instruction', 'help', 'read me', 'readme', 'allowed')):
                        continue
                    tables[_kind_of(ws.title)] += _rows_from_table([list(r) for r in ws.iter_rows(values_only=True)])
            else:
                errors.append(f'"{name}": unsupported file type. Use .xlsx, .csv, .json or a .zip of CSV files.')
        except Exception as e:  # a broken file must show a message, never a 500 page
            errors.append(f'"{name}": could not be read ({e.__class__.__name__}: {e}).')

    records = []
    by_key = {}
    for i, r in enumerate(tables['schools']):
        rec = {'school': {k: v for k, v in r.items() if k != 'school_key'}, 'row': r['_row'], 'key': r.get('school_key') or f'__row{i}',
               'class_fees': [], 'facilities': [], 'results': [], 'videos': [], 'resources': [], 'photos': [], 'notes': []}
        records.append(rec)
        by_key[rec['key'].lower()] = rec
    for kind in ('class_fees', 'facilities', 'results', 'videos', 'resources', 'photos'):
        for r in tables[kind]:
            key = (r.get('school_key') or '').lower()
            target = by_key.get(key) or (records[0] if len(records) == 1 and not key and tables['schools'] else None)
            if target is None:
                errors.append(f'{kind.replace("_", " ").title()} row {r["_row"]}: school_key "{r.get("school_key", "")}" matches no school in the Schools sheet.')
                continue
            target[kind].append(r)
    for jr in json_records:
        records.append(_from_json(jr, len(records)))
    return records, errors


def _json_list(data):
    obj = json.loads(data.decode('utf-8-sig'))
    if isinstance(obj, dict):
        obj = obj.get('schools', [obj])
    if not isinstance(obj, list):
        raise ValueError('JSON must be a list of school objects')
    return obj


def _from_json(o, i):
    flat = {}
    child = {'class_fees': [], 'facilities': [], 'results': [], 'videos': [], 'resources': [], 'photos': []}
    for k, v in o.items():
        nk = norm_key(k)
        if nk in child and isinstance(v, list):
            child[nk] = [{norm_key(a): (_cell(b) if not isinstance(b, (list, dict)) else b) for a, b in row.items()} | {'_row': j + 1} for j, row in enumerate(v)]
        elif isinstance(v, list):
            flat[nk] = ';'.join(str(x) for x in v)
        else:
            flat[nk] = v if isinstance(v, (int, float)) and not isinstance(v, bool) else _cell(v) if not isinstance(v, bool) else ('yes' if v else 'no')
    return {'school': flat, 'row': i + 1, 'key': f'__json{i}', 'notes': [], **child}


# ----------------------------------------------------------------------------- validation
def _num(v):
    if v in ('', None):
        return None
    return float(str(v).replace(',', '').replace('₹', '').replace('Rs.', '').replace('Rs', '').strip())


def _bool(v, default=None):
    s = str(v).strip().lower()
    if s in TRUE:
        return True
    if s in FALSE:
        return False if s != '' else default
    raise ValueError(v)


def _list(v):
    return [x.strip() for x in re.split(r'[;|]', str(v or '')) if x.strip()]


def clean_school(raw):
    """Returns (clean_dict, errors, warnings)."""
    errs, warns, d = [], [], {}
    for k in SCHOOL_TEXT:
        if raw.get(k) not in (None, ''):
            d[k] = str(raw[k]).strip()
    for k in SCHOOL_LIST:
        if raw.get(k) not in (None, ''):
            d[k] = _list(raw[k])
    for k in SCHOOL_NUM:
        try:
            v = _num(raw.get(k))
            if v is not None:
                d[k] = int(v) if k == 'founded' else v
        except ValueError:
            errs.append(f'"{k}" must be a number (got "{raw.get(k)}").')
    for k in SCHOOL_BOOL:
        try:
            v = _bool(raw.get(k, ''))
            if v is not None:
                d[k] = v
        except ValueError:
            errs.append(f'"{k}" must be Yes or No (got "{raw.get(k)}").')
    if d.get('type'):
        t = TYPE_MAP.get(squash(d['type']))
        if t:
            d['type'] = t
        elif d['type'] not in m.SCHOOL_TYPES:
            errs.append(f'type "{d["type"]}" is not allowed. Use: {", ".join(m.SCHOOL_TYPES)}.')
    if d.get('gender'):
        g = GENDER_MAP.get(squash(d['gender']))
        if g:
            d['gender'] = g
            if squash(raw.get('gender')) != squash(g) or raw.get('gender') != g:
                if raw.get('gender') != g:
                    warns.append(f'gender "{raw.get("gender")}" was read as "{g}".')
        else:
            errs.append(f'gender "{d["gender"]}" is not allowed. Use: Co-ed, Boys or Girls.')
    for k in REQUIRED:
        if not d.get(k):
            errs.append(f'Required column "{k}" is empty.')
    if d.get('phone') and not re.fullmatch(r'\+?[\d\s\-()]{7,18}', d['phone']):
        warns.append(f'phone "{d["phone"]}" does not look valid.')
    if d.get('email') and not re.fullmatch(r'[^@\s]+@[^@\s]+\.[^@\s]+', d['email']):
        warns.append(f'email "{d["email"]}" does not look valid.')
    if d.get('website') and not re.match(r'https?://', d['website']):
        d['website'] = 'https://' + d['website']
        warns.append('website had no http(s):// so https:// was added.')
    if 'lat' in d and not -90 <= d['lat'] <= 90:
        errs.append('lat must be between -90 and 90.')
    if 'lng' in d and not -180 <= d['lng'] <= 180:
        errs.append('lng must be between -180 and 180.')
    if 'fee_min' in d and 'fee_max' in d and d['fee_min'] > d['fee_max']:
        errs.append('fee_min cannot be greater than fee_max.')
    if d.get('founded') and not 1500 <= d['founded'] <= 2100:
        errs.append('founded must be a 4-digit year.')
    return d, errs, warns


def clean_children(rec):
    errs, warns, out = [], [], {}
    fees = []
    for r in rec['class_fees']:
        where = f'Class fees row {r["_row"]}'
        if not r.get('class_name'):
            errs.append(f'{where}: class_name is missing.')
            continue
        try:
            annual, monthly = _num(r.get('annual_fee')) or 0, _num(r.get('monthly_fee')) or 0
        except ValueError:
            errs.append(f'{where}: fee must be a number.')
            continue
        sess = r.get('session') or '2027-2028'
        if sess not in dict(m.SESSION_CHOICES):
            warns.append(f'{where}: session "{sess}" is not 2026-2027 / 2027-2028; the profile only shows those two.')
        try:
            op = _bool(r.get('admissions_open', ''), True)
        except ValueError:
            errs.append(f'{where}: admissions_open must be Yes or No.')
            continue
        fees.append({'session': sess, 'class_name': r['class_name'], 'annual_fee': annual, 'monthly_fee': monthly, 'apply_by': r.get('apply_by', ''),
                     'admissions_open': op, 'min_age': r.get('min_age', ''), 'age_as_on': r.get('age_as_on', ''), 'sort_order': len(fees)})
    out['class_fees'] = fees
    facs, groups = [], {g.lower(): g for g in m.FACILITY_GROUPS}
    for r in rec['facilities']:
        where = f'Facilities row {r["_row"]}'
        g = groups.get((r.get('group') or 'Other').lower())
        if not g:
            errs.append(f'{where}: group "{r.get("group")}" is unknown. Use one of: {", ".join(m.FACILITY_GROUPS)}.')
            continue
        if not r.get('name'):
            errs.append(f'{where}: name is missing.')
            continue
        try:
            av = _bool(r.get('available', ''), True)
        except ValueError:
            errs.append(f'{where}: available must be Yes or No.')
            continue
        facs.append({'group': g, 'name': r['name'], 'description': r.get('description', ''), 'available': av, 'sort_order': len(facs)})
    out['facilities'] = facs
    res = []
    for r in rec['results']:
        try:
            res.append({'year': int(_num(r.get('year')) or 0) or 2025, 'board': r.get('board') or 'CBSE', 'level': r.get('level') or 'Class 12',
                        'pass_percent': _num(r.get('pass_percent')) or 0, 'distinction': _num(r.get('distinction')) or 0, 'top_score': r.get('top_score', '')})
        except ValueError:
            errs.append(f'Results row {r["_row"]}: year / pass_percent / distinction must be numbers.')
    out['results'] = res
    out['videos'] = [{'title': r.get('title') or 'Video', 'youtube_id': r.get('youtube_link') or r.get('youtube_id') or '', 'sort_order': i}
                     for i, r in enumerate(rec['videos'])]
    out['resources'] = [{'title': r.get('title') or 'Resource', 'description': r.get('description', ''), 'url': r.get('url', ''), 'sort_order': i}
                        for i, r in enumerate(rec['resources'])]
    out['photos'] = [r for r in rec['photos'] if r.get('url')]
    return out, errs, warns


# ----------------------------------------------------------------------------- analysis (the preview)
def analyse(records):
    """Adds status (ok / warn / error), messages, duplicate info and the cleaned data to each record."""
    existing = list(m.School.objects.values('id', 'slug', 'name', 'city', 'phone', 'email', 'website'))
    by_slug = {s['slug']: s for s in existing}
    by_namecity = {(squash(s['name']), squash(s['city'])): s for s in existing}
    by_contact = {}
    for s in existing:
        for f in ('phone', 'email', 'website'):
            if s[f]:
                by_contact.setdefault((f, squash(s[f])), s)
    seen = {}
    for rec in records:
        d, errs, warns = clean_school(rec['school'])
        kids, e2, w2 = clean_children(rec)
        errs, warns = errs + e2, warns + w2
        for k in ('boards', 'gender', 'description'):
            if not d.get(k):
                warns.append(f'Recommended "{k}" is empty: that part of the profile will be blank.')
        if not (d.get('phone') or d.get('email')):
            warns.append('Recommended: phone or email is empty (the Contact box will be blank).')
        if not (d.get('fee_max') or kids['class_fees']):
            warns.append('No fee range or class fees: the profile will show "On request".')
        dup = None
        if d.get('name') and d.get('city'):
            slug = slug_for(d['name'], d.get('area'), d['city'], d.get('state') or '')
            hit = by_slug.get(slug) or by_namecity.get((squash(d['name']), squash(d['city'])))
            if hit:
                dup = {'kind': 'exact', 'id': hit['id'], 'name': hit['name'], 'why': 'same name + city / slug'}
            else:
                for f in ('phone', 'email', 'website'):
                    if d.get(f) and (f, squash(d[f])) in by_contact:
                        h = by_contact[(f, squash(d[f]))]
                        dup = {'kind': 'likely', 'id': h['id'], 'name': h['name'], 'why': f'same {f}'}
                        break
            fk = (squash(d['name']), squash(d['city']))
            if fk in seen:
                dup = {'kind': 'in_file', 'id': None, 'name': d['name'], 'why': f'repeated in this file (first at row {seen[fk]})'}
            else:
                seen[fk] = rec['row']
        rec.update(clean=d, kids=kids, errors=errs, warnings=warns, dup=dup,
                   state='error' if errs else 'warn' if warns or (dup and dup['kind'] != 'exact') else 'ok')
        if dup and dup['kind'] == 'exact':
            rec['state'] = 'warn' if not errs else 'error'
    return records


def _fill_children(school, kids, only_if_empty=False):
    """Adds the child rows. On an UPDATE (only_if_empty) a kind is added only when the school has none, so manual edits survive.
    Returns the list of kinds that were added (stored for undo)."""
    added = []
    rel = {'class_fees': school.class_fees, 'results': school.result_rows, 'videos': school.video_rows, 'resources': school.resources,
           'facilities': m.Facility.objects.filter(school=school), 'photos': m.Photo.objects.filter(school=school)}

    def want(kind):
        if not kids[kind]:
            return False
        if only_if_empty and rel[kind].exists():
            return False
        added.append(kind)
        return True
    if want('class_fees'):
        school.class_fees.all().delete()
        m.ClassFee.objects.bulk_create([m.ClassFee(school=school, **r) for r in kids['class_fees']])
    if want('facilities'):
        for fa in kids['facilities']:
            m.Facility.objects.update_or_create(school=school, group=fa['group'], name=fa['name'], defaults={k: fa[k] for k in ('description', 'available', 'sort_order')})
    if want('results'):
        for r in kids['results']:
            m.SchoolResult.objects.create(school=school, **r)
    if want('videos'):
        for v in kids['videos']:
            m.SchoolVideo(school=school, **v).save()
    if want('resources'):
        for r in kids['resources']:
            m.SchoolResource.objects.create(school=school, **r)
    if want('photos'):
        for p in kids['photos']:
            m.Photo.objects.get_or_create(school=school, url=p['url'], defaults={'caption': p.get('caption', ''), 'status': 'approved', 'role': 'gallery',
                                           'category': p.get('category') if p.get('category') in m.PHOTO_CATEGORIES else 'Other'})
    fees = [f['annual_fee'] for f in kids['class_fees'] if f['annual_fee'] > 0]
    if fees and 'class_fees' in added:
        school.fee_min, school.fee_max = min(fees), max(fees)
        school.fee_label = None
        school.save()
    return added


def commit(records, decisions, status='pending', default_action='skip'):
    """decisions: {row: 'skip'|'update'|'add'}. Returns summary dict. One transaction: any exception saves nothing."""
    summary = {'created': 0, 'updated': 0, 'skipped': 0, 'skipped_rows': [], 'created_ids': [], 'updated_log': {}}
    with transaction.atomic():
        for rec in records:
            if rec['errors']:
                summary['skipped'] += 1
                summary['skipped_rows'].append((rec['row'], rec['clean'].get('name', ''), '; '.join(rec['errors'])))
                continue
            d, dup = dict(rec['clean']), rec['dup']
            action = 'add'
            if dup:
                action = decisions.get(str(rec['row'])) or ('skip' if dup['kind'] in ('exact', 'in_file') else default_action if dup['kind'] == 'likely' else 'add')
                if dup['kind'] == 'in_file' and action == 'update':
                    action = 'skip'
            if action == 'skip':
                summary['skipped'] += 1
                summary['skipped_rows'].append((rec['row'], d.get('name', ''), f'Duplicate ({dup["why"]}): skipped' if dup else 'skipped'))
                continue
            if action == 'update' and dup and dup['id']:
                s = m.School.objects.get(pk=dup['id'])
                old = {}
                for k, v in d.items():
                    cur = getattr(s, k, None)
                    if cur in (None, '', [], 0, 0.0):  # fills only EMPTY fields: your manual edits are never overwritten
                        old[k] = cur
                        setattr(s, k, v)
                s.save()
                kinds = _fill_children(s, rec['kids'], only_if_empty=True)
                summary['updated_log'][str(s.pk)] = {'fields': old, 'kinds': kinds}
                summary['updated'] += 1
                continue
            s = m.School(**d)
            s.status = status
            if action == 'add' and dup and dup['kind'] == 'exact':
                s.slug = slugify(f'{s.slug or d["name"]} {d["city"]} {rec["row"]}')
            s.save()
            _fill_children(s, rec['kids'])
            summary['created'] += 1
            summary['created_ids'].append(s.pk)
    return summary


# ----------------------------------------------------------------------------- template workbook
def template_workbook():
    import openpyxl
    from openpyxl.styles import Font, PatternFill
    from openpyxl.worksheet.datavalidation import DataValidation
    wb = openpyxl.Workbook()
    head = PatternFill('solid', fgColor='1E3A8A')
    req = PatternFill('solid', fgColor='B91C1C')

    def sheet(title, cols, rows, required=()):
        ws = wb.active if wb.active.title == 'Sheet' else wb.create_sheet()
        ws.title = title
        ws.append(cols)
        for c in ws[1]:
            c.font, c.fill = Font(bold=True, color='FFFFFF'), (req if c.value in required else head)
        for r in rows:
            ws.append(r)
        for i, c in enumerate(cols, 1):
            ws.column_dimensions[openpyxl.utils.get_column_letter(i)].width = max(14, len(c) + 4)
        return ws

    s = sheet('Schools', ['school_key', 'name', 'type', 'gender', 'address', 'city', 'state', 'classes', 'boards', 'phone', 'email', 'website', 'description',
                          'area', 'branch_name', 'medium', 'session', 'founded', 'hostel', 'admissions_open', 'international', 'highlights', 'languages',
                          'awards', 'student_teacher_ratio', 'campus_size', 'boarding_type', 'application_fee', 'lat', 'lng', 'logo', 'image', 'gallery'],
              [['dps-ranchi', 'Delhi Public School', 'Day School', 'Co-ed', 'Morabadi Road', 'Ranchi', 'Jharkhand', 'Nursery - 12', 'CBSE', '9876543210',
                'info@dpsranchi.example', 'https://dpsranchi.example', 'A leading school in Ranchi.', 'Morabadi', '', 'English', '2027-28', 1999, 'No', 'Yes',
                'No', 'Smart classes; Olympiad coaching', 'English; Hindi', 'Best School 2025', '25:1', '12 acres', '', 1000, 23.36, 85.33, '', '', '']],
              required=('name', 'type', 'address', 'city', 'state', 'classes'))
    s.freeze_panes = 'B2'
    dv1 = DataValidation(type='list', formula1='"Day School,Boarding School,Play School"', allow_blank=True)
    dv2 = DataValidation(type='list', formula1='"Co-ed,Boys,Girls"', allow_blank=True)
    dv3 = DataValidation(type='list', formula1='"Yes,No"', allow_blank=True)
    for dv in (dv1, dv2, dv3):
        s.add_data_validation(dv)
    dv1.add('C2:C1000'); dv2.add('D2:D1000'); dv3.add('S2:U1000')
    sheet('Class fees', ['school_key', 'session', 'class_name', 'annual_fee', 'monthly_fee', 'apply_by', 'admissions_open', 'min_age', 'age_as_on'],
          [['dps-ranchi', '2027-2028', 'Nursery', 60000, 5000, '31 Dec 2026', 'Yes', '3 years and above', '31 March 2027'],
           ['dps-ranchi', '2027-2028', 'Class 1', 72000, '', '31 Dec 2026', 'Yes', '5 years and above', '31 March 2027']])
    sheet('Facilities', ['school_key', 'group', 'name', 'available', 'description'],
          [['dps-ranchi', 'Sports and Fitness', 'Swimming Pool', 'Yes', '25 m heated pool'], ['dps-ranchi', 'Boarding', 'Hostel', 'No', '']])
    sheet('Results', ['school_key', 'year', 'board', 'level', 'pass_percent', 'distinction', 'top_score'], [['dps-ranchi', 2025, 'CBSE', 'Class 12', 98.5, 40, '97%']])
    sheet('Videos', ['school_key', 'title', 'youtube_link'], [['dps-ranchi', 'Campus tour', 'https://youtu.be/abc123XYZ']])
    sheet('Resources', ['school_key', 'title', 'description', 'url'], [['dps-ranchi', 'Prospectus', 'PDF', 'https://dpsranchi.example/prospectus.pdf']])
    sheet('Photos', ['school_key', 'category', 'url', 'caption'], [['dps-ranchi', 'Campus', 'https://example.com/campus.jpg', 'Main building']])
    ws = wb.create_sheet('Instructions')
    for line in ['RED headers = required. Every sheet is linked by school_key (any short unique text, e.g. dps-ranchi).',
                 'Cells with several values (boards, highlights, languages, awards, gallery) use ; between values.',
                 'type: Day School / Boarding School / Play School.  gender: Co-ed / Boys / Girls.  Yes/No, TRUE/FALSE, 1/0 all work.',
                 'Facility group: ' + ', '.join(m.FACILITY_GROUPS),
                 'If monthly_fee is empty the site shows yearly / 12. fee_min / fee_max are filled from Class fees automatically.']:
        ws.append([line])
    ws.column_dimensions['A'].width = 140
    out = io.BytesIO()
    wb.save(out)
    return out.getvalue()


def sample_json():
    return json.dumps([{'name': 'Delhi Public School', 'type': 'Day School', 'gender': 'Co-ed', 'address': 'Morabadi Road', 'city': 'Ranchi',
                        'state': 'Jharkhand', 'classes': 'Nursery - 12', 'boards': ['CBSE'], 'phone': '9876543210',
                        'class_fees': [{'session': '2027-2028', 'class_name': 'Nursery', 'annual_fee': 60000, 'monthly_fee': 5000}],
                        'facilities': [{'group': 'Lab', 'name': 'Robotics Lab'}],
                        'results': [{'year': 2025, 'board': 'CBSE', 'level': 'Class 12', 'pass_percent': 98.5}],
                        'videos': [{'title': 'Campus tour', 'youtube_link': 'https://youtu.be/abc123XYZ'}]}], indent=2)


def undo_batch(batch):
    """Deletes every school the batch created and restores the fields it filled on existing schools. Returns (deleted, restored)."""
    if batch.undone_at:
        raise ValueError('This import was already undone.')
    from django.utils import timezone
    with transaction.atomic():
        deleted = m.School.objects.filter(pk__in=batch.created_ids).delete()[0] and len(batch.created_ids)
        restored = 0
        for sid, info in (batch.updated or {}).items():
            s = m.School.objects.filter(pk=int(sid)).first()
            if not s:
                continue
            for k, v in info.get('fields', {}).items():
                setattr(s, k, v)
            s.save()
            rel = {'class_fees': s.class_fees, 'results': s.result_rows, 'videos': s.video_rows, 'resources': s.resources,
                   'facilities': m.Facility.objects.filter(school=s)}
            for kind in info.get('kinds', []):
                if kind in rel:
                    rel[kind].all().delete()
            restored += 1
        batch.undone_at = timezone.now()
        batch.save(update_fields=['undone_at'])
    return deleted, restored