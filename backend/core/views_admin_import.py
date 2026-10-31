# # # """Import-from-file engine for the Django admin panel (Schools -> "Import from file", super-admin only).

# # # The button, page and URL live in core/admin_import.py (URL: /admin/core/school/import/). That page posts
# # # multipart/form-data to this module's run_import():
# # #     files   one or many: .json .csv .xlsx .zip .jpg .jpeg .png .webp
# # #     mode    "preview" (default) -> parse only, nothing is saved
# # #             "commit"            -> create / update the schools
# # #     select  (commit) JSON list of draft indexes to import. Empty = all
# # #     status  (commit) listing status for NEW schools. Default "draft"

# # # How files are understood
# # #     * Data files (json / csv / xlsx): every row that looks like a school becomes a draft. Rows that look like
# # #       class-fee rows or image-link rows (school + image url + role) are merged into the matching school by name,
# # #       so the scraper's separate files (schools.csv, class_fees.csv, direct_image_links.csv ...) can be uploaded together.
# # #     * Photos (jpg / png / webp, also inside a .zip): the file name (or its folder name inside a zip) is the school name.
# # #       "Doon Valley.jpg", "Doon Valley - cover.jpg", "Doon Valley logo.png", "Doon Valley/2.jpg" all work.
# # #       A photo whose school is not in any data file creates a bare draft school (or is added to an existing school).
# # # """
# # # import base64
# # # import csv
# # # import io
# # # import json
# # # import re
# # # import zipfile

# # # from django.db import transaction

# # # from .errors import ApiError
# # # from .facility_catalog import CATALOG
# # # from .helpers import slug_for
# # # from .models import ClassFee, Facility, Photo, School
# # # from .panel_services import audit, unique_slug
# # # from .photo_service import MAX_GALLERY, add_photo, sniff_mime

# # # IMG_EXT = ('.jpg', '.jpeg', '.png', '.webp')
# # # MAX_FILES_BYTES = 60 * 1024 * 1024
# # # ROLE_WORDS = {'cover': 'cover', 'banner': 'cover', 'hero': 'cover', 'logo': 'logo', 'gallery': 'gallery', 'photo': 'gallery', 'image': 'gallery'}


# # # # ----------------------------------------------------------------------------- small coercions
# # # def _k(s) -> str:
# # #     return re.sub(r'[^a-z0-9]', '', str(s or '').lower())


# # # def _txt(v) -> str:
# # #     return '' if v is None else re.sub(r'\s+', ' ', str(v)).strip()


# # # def _num(v):
# # #     t = re.sub(r'[^0-9.\-]', '', _txt(v))
# # #     if t in ('', '-', '.'):
# # #         return None
# # #     try:
# # #         f = float(t)
# # #     except ValueError:
# # #         return None
# # #     return int(f) if f.is_integer() else f


# # # def _bool(v):
# # #     if isinstance(v, bool):
# # #         return v
# # #     return _txt(v).lower() in ('true', 'yes', 'y', '1', 'available')


# # # def _list(v) -> list:
# # #     if v is None or v == '':
# # #         return []
# # #     if isinstance(v, (list, tuple)):
# # #         return [_txt(x) for x in v if _txt(x)]
# # #     t = str(v).strip()
# # #     if t.startswith('['):
# # #         try:
# # #             return [_txt(x) for x in json.loads(t) if _txt(x)]
# # #         except ValueError:
# # #             pass
# # #     return [x.strip() for x in re.split(r'[\n|;,]+', t) if x.strip()]


# # # def _urls(v) -> list:
# # #     return [u for u in _list(v) if re.match(r'https?://', u)]


# # # def _dict(v) -> dict:
# # #     if isinstance(v, dict):
# # #         return {str(a): _txt(b) for a, b in v.items() if _txt(b)}
# # #     t = _txt(v)
# # #     if t.startswith('{'):
# # #         try:
# # #             return _dict(json.loads(t))
# # #         except ValueError:
# # #             return {}
# # #     return {}


# # # # header (normalised) -> draft key
# # # ALIASES = {
# # #     'name': 'name', 'schoolname': 'name', 'school': 'name',
# # #     'type': 'type', 'schooltype': 'type', 'city': 'city', 'state': 'state', 'area': 'area', 'locality': 'locality',
# # #     'pincode': 'pincode', 'pin': 'pincode', 'zip': 'pincode', 'postalcode': 'pincode',
# # #     'boards': 'boards', 'board': 'boards', 'classes': 'classes', 'gender': 'gender', 'medium': 'medium',
# # #     'academicsession': 'academicSession', 'studentteacherratio': 'studentTeacherRatio', 'founded': 'founded', 'foundedyear': 'founded',
# # #     'feemin': 'feeMin', 'feemax': 'feeMax', 'address': 'address', 'lat': 'lat', 'latitude': 'lat', 'lng': 'lng', 'lon': 'lng', 'longitude': 'lng',
# # #     'phone': 'phone', 'mobile': 'phone', 'email': 'email', 'website': 'website', 'social': 'social',
# # #     'logo': 'logo', 'logourl': 'logo', 'images': 'images', 'gallery': 'images', 'photos': 'images', 'imageurls': 'images', 'image': 'cover', 'cover': 'cover', 'coverimage': 'cover',
# # #     'facilities': 'facilities', 'hostel': 'hostel', 'boardingtype': 'boardingType', 'affiliationno': 'affiliationNo', 'affiliationnumber': 'affiliationNo',
# # #     'schooltiming': 'schoolTiming', 'timing': 'schoolTiming', 'studentcount': 'studentCount', 'students': 'studentCount',
# # #     'teachercount': 'teacherCount', 'teachers': 'teacherCount', 'rating': 'rating', 'reviews': 'reviews',
# # #     'description': 'description', 'about': 'about', 'sourceurl': 'sourceUrl', 'highlights': 'highlights', 'languages': 'languages',
# # # }
# # # FEE_KEYS = {'classname': 'className', 'class': 'className', 'monthlyfee': 'monthly', 'annualfee': 'annual', 'onetimefee': 'oneTime',
# # #             'firstyeartotal': 'firstYear', 'feesession': 'session', 'session': 'session', 'applyby': 'applyBy', 'minage': 'minAge'}
# # # NUM_KEYS = {'founded', 'feeMin', 'feeMax', 'lat', 'lng', 'studentCount', 'teacherCount', 'rating', 'reviews'}
# # # LIST_KEYS = {'boards', 'facilities', 'highlights', 'languages'}


# # # def _school_type(v: str) -> str:
# # #     t = v.lower()
# # #     return 'Boarding School' if 'board' in t else 'Play School' if 'play' in t else 'Day School'


# # # def _gender(v: str) -> str:
# # #     t = v.lower()
# # #     return 'Boys' if t.startswith('boy') or t == 'male' else 'Girls' if t.startswith('girl') or t == 'female' else 'Co-ed'


# # # def _classes(v: str) -> str:
# # #     """'5 - 9' -> 'Class 5 - Class 9' is not needed: the model accepts bare numbers. Just tidy the dash."""
# # #     t = re.sub(r'\s*(?:class(?:es)?)\s*$', '', _txt(v), flags=re.I)
# # #     return re.sub(r'\s*(?:-|–|—|\bto\b)\s*', ' - ', t, count=1) if re.search(r'\d\s*(?:-|–|—|\bto\b)\s*\d', t) else t


# # # def _session(v) -> str:
# # #     m = re.search(r'(20\d\d)\s*[-–/]\s*(20)?(\d\d(?:\d\d)?)', _txt(v))
# # #     if not m:
# # #         return ''
# # #     a = m.group(1)
# # #     b = m.group(3) if len(m.group(3)) == 4 else f'20{m.group(3)}'
# # #     return f'{a}-{b}' if f'{a}-{b}' in ('2026-2027', '2027-2028') else ''


# # # # ----------------------------------------------------------------------------- reading files
# # # def _read_rows(name: str, data: bytes) -> list[dict]:
# # #     low = name.lower()
# # #     if low.endswith('.json'):
# # #         try:
# # #             j = json.loads(data.decode('utf-8-sig'))
# # #         except ValueError as e:
# # #             raise ApiError(422, f'{name}: not valid JSON ({e})')
# # #         if isinstance(j, dict):
# # #             j = next((j[k] for k in ('schools', 'data', 'items', 'results') if isinstance(j.get(k), list)), [j])
# # #         return [r for r in j if isinstance(r, dict)]
# # #     if low.endswith('.csv') or low.endswith('.tsv'):
# # #         text = data.decode('utf-8-sig', errors='replace')
# # #         delim = '\t' if low.endswith('.tsv') else (';' if text.split('\n', 1)[0].count(';') > text.split('\n', 1)[0].count(',') else ',')
# # #         return [dict(r) for r in csv.DictReader(io.StringIO(text), delimiter=delim)]
# # #     if low.endswith('.xlsx') or low.endswith('.xlsm'):
# # #         try:
# # #             from openpyxl import load_workbook
# # #         except ImportError:
# # #             raise ApiError(500, 'Excel import needs the "openpyxl" package (pip install openpyxl).')
# # #         wb = load_workbook(io.BytesIO(data), read_only=True, data_only=True)
# # #         out = []
# # #         for ws in wb.worksheets:
# # #             it = ws.iter_rows(values_only=True)
# # #             head = next(it, None)
# # #             if not head:
# # #                 continue
# # #             head = [_txt(h) for h in head]
# # #             for row in it:
# # #                 if any(c not in (None, '') for c in row):
# # #                     out.append({head[i]: row[i] for i in range(min(len(head), len(row))) if head[i]})
# # #         return out
# # #     if low.endswith('.xls'):
# # #         raise ApiError(422, f'{name}: old .xls files are not supported. Save it as .xlsx or .csv and upload again.')
# # #     return []


# # # def _image_identity(path: str) -> tuple[str, str]:
# # #     """('School name', role) from 'Folder/School name - cover.jpg'."""
# # #     parts = [p for p in re.split(r'[\\/]+', path) if p]
# # #     stem = re.sub(r'\.[A-Za-z0-9]+$', '', parts[-1])
# # #     role = 'gallery'
# # #     m = re.search(r'[\s_\-]*\b(cover|banner|hero|logo|gallery|photo|image)\b[\s_\-]*\d*$', stem, flags=re.I)
# # #     if m:
# # #         role = ROLE_WORDS[m.group(1).lower()]
# # #         stem = stem[:m.start()]
# # #     stem = re.sub(r'[\s_\-]*\(?\d+\)?$', '', stem)  # "Doon School 2" / "Doon School (3)"
# # #     if len(parts) > 1 and (not stem.strip() or re.fullmatch(r'(?i)(cover|banner|hero|logo|gallery|photo|image|img)?[\s_\-]*\d*', stem.strip())):
# # #         stem = parts[-2]  # file is just "cover.jpg" or "3.jpg" inside a folder named after the school
# # #     name = re.sub(r'[_]+', ' ', stem).strip(' -_')
# # #     return name, role


# # # # ----------------------------------------------------------------------------- building drafts
# # # def _blank(name: str) -> dict:
# # #     return {'name': name, 'classFees': [], 'images': [], 'warnings': [], '_files': []}


# # # def _fee_from(row: dict) -> dict | None:
# # #     f = {}
# # #     for k, v in row.items():
# # #         t = FEE_KEYS.get(_k(k))
# # #         if t:
# # #             f[t] = v
# # #     if not f.get('className'):
# # #         return None
# # #     ann, mon, one, fy = _num(f.get('annual')) or 0, _num(f.get('monthly')) or 0, _num(f.get('oneTime')) or 0, _num(f.get('firstYear')) or 0
# # #     return {'className': _txt(f['className']), 'session': _session(f.get('session')), 'annualFee': ann, 'monthlyFee': mon, 'oneTimeFee': one,
# # #             'firstYearTotal': fy, 'applyBy': _txt(f.get('applyBy')), 'minAge': _txt(f.get('minAge')), 'open': True, 'ageAsOn': ''}


# # # def _fee_from_line(row: dict) -> dict | None:
# # #     """fee_lines.csv: one row per fee item (class, fee_type, frequency, amount)."""
# # #     cls, amt = _txt(row.get('class') or row.get('class_name')), _num(row.get('amount'))
# # #     if not cls or amt is None:
# # #         return None
# # #     freq = _txt(row.get('frequency')).lower()
# # #     f = {'className': cls, 'session': _session(row.get('fee_session')), 'annualFee': 0, 'monthlyFee': 0, 'oneTimeFee': 0, 'firstYearTotal': 0,
# # #          'applyBy': '', 'minAge': '', 'open': True, 'ageAsOn': ''}
# # #     if 'month' in freq:
# # #         f['monthlyFee'] = amt
# # #     elif 'one' in freq:
# # #         f['oneTimeFee'] = amt
# # #     else:
# # #         f['annualFee'] = amt
# # #     return f


# # # def _fees_from_columns(row: dict) -> list[dict]:
# # #     """'Class 5 - annual', 'Class 5 - monthly', 'Class 5 - one-time', 'Class 5 - first year' columns of the scraper CSV."""
# # #     by: dict[str, dict] = {}
# # #     for k, v in row.items():
# # #         m = re.fullmatch(r'\s*(.+?)\s*[-:]\s*(monthly|annual|one[- ]?time|first[- ]?year)\s*', str(k), flags=re.I)
# # #         if not m or _num(v) is None:
# # #             continue
# # #         kind = m.group(2).lower().replace('-', '').replace(' ', '')
# # #         d = by.setdefault(m.group(1), {'className': m.group(1), 'session': '', 'annualFee': 0, 'monthlyFee': 0, 'oneTimeFee': 0,
# # #                                        'firstYearTotal': 0, 'applyBy': '', 'minAge': '', 'open': True, 'ageAsOn': ''})
# # #         d[{'monthly': 'monthlyFee', 'annual': 'annualFee', 'onetime': 'oneTimeFee', 'firstyear': 'firstYearTotal'}[kind]] = _num(v)
# # #     return list(by.values())


# # # def _row_name(row: dict) -> str:
# # #     for k, v in row.items():
# # #         if _k(k) in ('name', 'schoolname', 'school') and _txt(v):
# # #             return _txt(v)
# # #     return ''


# # # def _school_from(row: dict) -> dict:
# # #     d = _blank(_row_name(row))
# # #     for k, v in row.items():
# # #         key = ALIASES.get(_k(k))
# # #         if not key or v is None or v == '':
# # #             continue
# # #         if key == 'name':
# # #             continue
# # #         if key in NUM_KEYS:
# # #             n = _num(v)
# # #             if n is not None:
# # #                 d[key] = n
# # #         elif key in LIST_KEYS:
# # #             d[key] = _list(v)
# # #         elif key == 'hostel':
# # #             d[key] = _bool(v)
# # #         elif key == 'social':
# # #             d[key] = _dict(v)
# # #         elif key == 'images':
# # #             d['images'] += [{'role': 'gallery', 'url': u} for u in _urls(v)]
# # #         elif key == 'cover':
# # #             d['images'] += [{'role': 'cover', 'url': u} for u in _urls(v)]
# # #         elif key == 'logo':
# # #             d['images'] += [{'role': 'logo', 'url': u} for u in _urls(v)]
# # #         else:
# # #             d[key] = _txt(v)
# # #     ex = row.get('mongo_extra')
# # #     if isinstance(ex, dict):
# # #         d.setdefault('boardingType', _txt(ex.get('boarding_type')))
# # #     nested = row.get('class_fees')
# # #     if isinstance(nested, list):
# # #         for r in nested:
# # #             if isinstance(r, dict):
# # #                 f = _fee_from({'class_name': r.get('class_name'), 'annual_fee': r.get('annual_fee'), 'monthly_fee': r.get('monthly_fee'),
# # #                                'one_time_fee': r.get('one_time_fee'), 'first_year_total': r.get('first_year_total'), 'fee_session': r.get('fee_session')})
# # #                 if f:
# # #                     d['classFees'].append(f)
# # #     d['classFees'] += _fees_from_columns(row)
# # #     if isinstance(row.get('about'), str) and row.get('about') and not d.get('description'):
# # #         d['description'] = _txt(row['about'])[:3000]
# # #     if d.get('about') and not d.get('description'):
# # #         d['description'] = _txt(d['about'])[:3000]
# # #     if 'type' in d:
# # #         d['type'] = _school_type(d['type'])
# # #     if 'gender' in d:
# # #         d['gender'] = _gender(d['gender'])
# # #     if 'classes' in d:
# # #         d['classes'] = _classes(d['classes'])
# # #     if d.get('boardingType') and 'type' not in d and 'board' in d['boardingType'].lower():
# # #         d['type'] = 'Boarding School'
# # #     return d


# # # def _image_row(row: dict):
# # #     """A row that is only 'school + image url (+ role)'."""
# # #     keys = {_k(k): v for k, v in row.items()}
# # #     url = next((keys[x] for x in ('directimageurl', 'imageurl', 'url', 'link') if keys.get(x)), None)
# # #     name = _txt(keys.get('school') or keys.get('schoolname') or keys.get('name'))
# # #     if not (url and name and re.match(r'https?://', _txt(url))):
# # #         return None
# # #     if any(keys.get(x) for x in ('city', 'classes', 'address', 'phone')) and 'role' not in keys:
# # #         return None
# # #     role = _txt(keys.get('role')).lower()
# # #     return name, {'role': role if role in ('cover', 'logo', 'gallery') else 'gallery', 'url': _txt(url)}


# # # def build_drafts(files: list[tuple[str, bytes]]) -> list[dict]:
# # #     expanded: list[tuple[str, bytes]] = []
# # #     for name, data in files:
# # #         if name.lower().endswith('.zip'):
# # #             try:
# # #                 with zipfile.ZipFile(io.BytesIO(data)) as z:
# # #                     for i in z.infolist():
# # #                         if i.is_dir() or i.filename.startswith('__MACOSX') or i.file_size > 8 * 1024 * 1024 * 4:
# # #                             continue
# # #                         if i.filename.lower().endswith(IMG_EXT + ('.json', '.csv', '.xlsx')):
# # #                             expanded.append((i.filename, z.read(i)))
# # #             except zipfile.BadZipFile:
# # #                 raise ApiError(422, f'{name}: not a valid zip file')
# # #         else:
# # #             expanded.append((name, data))

# # #     drafts: dict[str, dict] = {}
# # #     pending_fees: list[tuple[str, dict]] = []
# # #     pending_imgs: list[tuple[str, dict]] = []
# # #     skipped: list[str] = []

# # #     for name, data in expanded:
# # #         low = name.lower()
# # #         if low.endswith(IMG_EXT):
# # #             mime = sniff_mime(data)
# # #             if not mime:
# # #                 skipped.append(f'{name} (not a real JPG / PNG / WebP image)')
# # #                 continue
# # #             if len(data) > 4 * 1024 * 1024:
# # #                 skipped.append(f'{name} (larger than 4 MB)')
# # #                 continue
# # #             school, role = _image_identity(name)
# # #             if not school:
# # #                 skipped.append(f'{name} (could not read a school name from the file name)')
# # #                 continue
# # #             pending_imgs.append((school, {'role': role, 'file': name, 'mime': mime, 'data': data}))
# # #             continue
# # #         rows = _read_rows(name, data)
# # #         if not rows and not low.endswith(('.json', '.csv', '.tsv', '.xlsx', '.xlsm')):
# # #             skipped.append(f'{name} (unsupported file type)')
# # #             continue
# # #         for row in rows:
# # #             ir = _image_row(row)
# # #             if ir:
# # #                 pending_imgs.append(ir)
# # #                 continue
# # #             keys = {_k(k) for k in row}
# # #             if ('feetype' in keys and 'amount' in keys):
# # #                 f = _fee_from_line(row)
# # #                 if f:
# # #                     pending_fees.append((_row_name(row), f))
# # #                 continue
# # #             if (keys & {'classname', 'class'}) and (keys & {'annualfee', 'monthlyfee'}) and (keys & {'school', 'schoolname', 'name'}) and 'classes' not in keys:
# # #                 f = _fee_from(row)
# # #                 if f:
# # #                     pending_fees.append((_row_name(row), f))
# # #                 continue
# # #             d = _school_from(row)
# # #             if not d['name']:
# # #                 continue
# # #             key = _k(d['name'])
# # #             if key in drafts:  # same school twice: later row only fills the gaps
# # #                 old = drafts[key]
# # #                 for kk, vv in d.items():
# # #                     if kk in ('images', 'classFees', 'warnings', '_files'):
# # #                         old[kk] += vv
# # #                     elif vv not in (None, '', [], {}) and old.get(kk) in (None, '', [], {}):
# # #                         old[kk] = vv
# # #             else:
# # #                 drafts[key] = d

# # #     for school, f in pending_fees:
# # #         d = drafts.setdefault(_k(school), _blank(school))
# # #         mine = next((x for x in d['classFees'] if x['className'].lower() == f['className'].lower() and (not x['session'] or not f['session'] or x['session'] == f['session'])), None)
# # #         if mine:
# # #             mine['session'] = mine['session'] or f['session']
# # #             for kk in ('annualFee', 'monthlyFee', 'oneTimeFee', 'firstYearTotal'):
# # #                 if not mine[kk] and f[kk]:
# # #                     mine[kk] = f[kk]
# # #         else:
# # #             d['classFees'].append(f)
# # #     for school, im in pending_imgs:
# # #         d = drafts.setdefault(_k(school), _blank(school))
# # #         if 'data' in im:
# # #             d['_files'].append(im)
# # #         else:
# # #             d['images'].append(im)

# # #     out = []
# # #     for d in drafts.values():
# # #         seen, imgs = set(), []
# # #         for im in d['images']:
# # #             if im['url'] not in seen:
# # #                 seen.add(im['url'])
# # #                 imgs.append(im)
# # #         d['images'] = imgs
# # #         # keep one cover and one logo, rest gallery
# # #         for role in ('cover', 'logo'):
# # #             ones = [i for i in d['images'] if i['role'] == role]
# # #             for extra in ones[1:]:
# # #                 extra['role'] = 'gallery'
# # #         fees = d['classFees']
# # #         for f in fees:
# # #             f['session'] = f['session'] or '2027-2028'
# # #         if fees:
# # #             ann = [f['annualFee'] for f in fees if f['annualFee'] > 0]
# # #             if ann and not d.get('feeMin'):
# # #                 d['feeMin'], d['feeMax'] = min(ann), max(ann)
# # #         if not d.get('feeMax') and d.get('feeMin'):
# # #             d['feeMax'] = d['feeMin']
# # #         for field, label in (('city', 'city'), ('state', 'state')):
# # #             if not d.get(field):
# # #                 d['warnings'].append(f'No {label} in the files - the school will be saved as a draft; fill it in on the next screen.')
# # #         out.append(d)
# # #     out.sort(key=lambda x: x['name'].lower())
# # #     d_skipped = skipped
# # #     if out:
# # #         out[0]['_skipped'] = d_skipped
# # #     return out


# # # def _summary(i: int, d: dict, existing: School | None) -> dict:
# # #     return {
# # #         'index': i, 'name': d['name'], 'city': d.get('city', ''), 'state': d.get('state', ''), 'type': d.get('type', ''),
# # #         'classes': d.get('classes', ''), 'feeMin': d.get('feeMin'), 'feeMax': d.get('feeMax'),
# # #         'classFees': len(d['classFees']), 'facilities': len(d.get('facilities', [])),
# # #         'photos': len(d['images']) + len(d['_files']),
# # #         'fields': sorted(k for k, v in d.items() if not k.startswith('_') and k not in ('images', 'classFees', 'warnings') and v not in (None, '', [], {})),
# # #         'exists': {'id': existing.pk, 'slug': existing.slug, 'name': existing.name} if existing else None,
# # #         'warnings': d['warnings'],
# # #     }


# # # def _find_existing(d: dict) -> School | None:
# # #     qs = School.objects.filter(name__iexact=d['name'])
# # #     if d.get('city'):
# # #         qs = qs.filter(city__iexact=d['city'])
# # #     return qs.first()


# # # # ----------------------------------------------------------------------------- saving
# # # FACILITY_ALIASES = {
# # #     'wifi': ('Infrastructure', 'Wi-Fi Campus'), 'smartclasses': ('Infrastructure', 'Smart Classrooms'), 'smartclassroom': ('Infrastructure', 'Smart Classrooms'),
# # #     'transportation': ('Infrastructure', 'Transport / Bus Service'), 'transport': ('Infrastructure', 'Transport / Bus Service'),
# # #     'cafeteriacanteen': ('Infrastructure', 'Cafeteria'), 'canteen': ('Infrastructure', 'Cafeteria'), 'libraryreadingroom': ('Infrastructure', 'Library'),
# # #     'auditoriummediaroom': ('Infrastructure', 'Auditorium'), 'boyshostel': ('Boarding', 'Hostel'), 'girlshostel': ('Boarding', 'Hostel'),
# # #     'cctv': ('Safety and Security', 'CCTV Surveillance'), 'medicalroom': ('Safety and Security', 'In-campus Medical Facility'),
# # #     'dramatheatre': ('Extra Curricular', 'Drama / Theatre'), 'drama': ('Extra Curricular', 'Drama / Theatre'), 'debate': ('Extra Curricular', 'Debate and Public Speaking'),
# # #     'studenttrackingapp': ('Safety and Security', 'GPS Tracked Buses'), 'gpsbustrackingapp': ('Safety and Security', 'GPS Tracked Buses'),
# # # }
# # # EXTRA_GROUPS = {'daycare': 'Other', 'meals': 'Boarding', 'picnicsandexcursion': 'Extra Curricular', 'gardening': 'Extra Curricular'}


# # # def _facility_rows(names: list[str]) -> list[tuple[str, str]]:
# # #     cat = {_k(n): (g, n) for g, ns in CATALOG.items() for n in ns}
# # #     rows, seen = [], set()
# # #     for raw in names:
# # #         k = _k(raw)
# # #         hit = cat.get(k) or FACILITY_ALIASES.get(k)
# # #         if not hit:
# # #             hit = (EXTRA_GROUPS.get(k, 'Other'), raw[:120])
# # #         if hit not in seen:
# # #             seen.add(hit)
# # #             rows.append(hit)
# # #     return rows


# # # FILL_KEYS = {  # draft key -> School attribute
# # #     'type': 'type', 'city': 'city', 'state': 'state', 'area': 'area', 'locality': 'locality', 'pincode': 'pincode', 'classes': 'classes', 'gender': 'gender',
# # #     'medium': 'medium', 'academicSession': 'academic_session', 'studentTeacherRatio': 'student_teacher_ratio', 'founded': 'founded',
# # #     'feeMin': 'fee_min', 'feeMax': 'fee_max', 'address': 'address', 'lat': 'lat', 'lng': 'lng', 'phone': 'phone', 'email': 'email', 'website': 'website',
# # #     'boardingType': 'boarding_type', 'affiliationNo': 'affiliation_no', 'schoolTiming': 'school_timing', 'studentCount': 'student_count',
# # #     'teacherCount': 'teacher_count', 'description': 'description', 'about': 'about', 'sourceUrl': 'source_url', 'social': 'social',
# # #     'boards': 'boards', 'highlights': 'highlights', 'languages': 'languages', 'hostel': 'hostel',
# # # }


# # # def _empty(v) -> bool:
# # #     return v in (None, '', [], {}, 0)


# # # def _save_draft(d: dict, status: str, existing: School | None, request) -> tuple[School, str]:
# # #     created = existing is None
# # #     s = existing or School(name=d['name'], status=status, type='Day School', classes='Nursery - 12', city='', state='')
# # #     for key, attr in FILL_KEYS.items():
# # #         v = d.get(key)
# # #         if v is None or v == '' or v == [] or v == {}:
# # #             continue
# # #         if created or _empty(getattr(s, attr, None)) or (attr == 'classes' and s.classes == 'Nursery - 12'):
# # #             setattr(s, attr, v)
# # #     if created:
# # #         if not s.city or not s.state:
# # #             s.status = 'draft'
# # #         if d.get('type') == 'Boarding School' and 'hostel' not in d:
# # #             s.hostel = True
# # #         s.slug = unique_slug(s.name, s.area or '', s.city or 'india')
# # #     s.save()

# # #     # class fees: add classes the school does not have yet
# # #     have = {(f.class_name.lower(), f.session) for f in s.class_fees.all()}
# # #     n = s.class_fees.count()
# # #     for f in d['classFees']:
# # #         if (f['className'].lower(), f['session']) in have:
# # #             continue
# # #         ClassFee.objects.create(school=s, class_name=f['className'], session=f['session'], annual_fee=f['annualFee'], monthly_fee=f['monthlyFee'],
# # #                                 one_time_fee=f['oneTimeFee'], first_year_total=f['firstYearTotal'], apply_by=f['applyBy'], min_age=f['minAge'],
# # #                                 admissions_open=True, sort_order=n)
# # #         n += 1

# # #     # facilities
# # #     names = d.get('facilities', [])
# # #     if names:
# # #         for n_, (g, name) in enumerate(_facility_rows(names)):
# # #             if not Facility.objects.filter(school=s, group=g, name=name).exists():
# # #                 Facility.objects.create(school=s, group=g, name=name, available=True, sort_order=n_)
# # #         s.facilities = sorted({*s.facilities, *[nm for _, nm in _facility_rows(names)]})
# # #         s.save()

# # #     # photos from links (kept as links - nothing is downloaded) and uploaded files
# # #     gal = Photo.objects.filter(school=s, role='gallery').exclude(status='rejected').count()
# # #     for im in d['images']:
# # #         url, role = im['url'], im['role']
# # #         if Photo.objects.filter(school=s, url=url).exists():
# # #             continue
# # #         if role == 'gallery':
# # #             if gal >= MAX_GALLERY:
# # #                 continue
# # #             gal += 1
# # #         Photo.objects.create(school=s, url=url, role=role, status='approved', is_cover=role == 'cover', category='Cover' if role == 'cover' else 'Other')
# # #         if role == 'cover' and not s.image:
# # #             s.image = url
# # #         elif role == 'logo' and not s.logo:
# # #             s.logo = url
# # #         elif role == 'gallery' and url not in s.gallery:
# # #             s.gallery = [*s.gallery, url]
# # #     if not s.image and s.gallery:
# # #         s.image = s.gallery[0]
# # #     s.save()
# # #     for f in d['_files']:
# # #         role = f['role']
# # #         if role == 'gallery' and Photo.objects.filter(school=s, role='gallery').exclude(status='rejected').count() >= MAX_GALLERY:
# # #             continue
# # #         data_url = f'data:{f["mime"]};base64,' + base64.b64encode(f['data']).decode()
# # #         add_photo(s.pk, request.me.pk, {'role': role, 'fileName': f['file'].split('/')[-1], 'data': data_url}, auto=True)
# # #         if role == 'gallery' and not School.objects.get(pk=s.pk).image:
# # #             first = Photo.objects.filter(school=s, role='gallery').order_by('id').first()
# # #             if first:
# # #                 School.objects.filter(pk=s.pk).update(image=first.url)
# # #     return School.objects.get(pk=s.pk), 'created' if created else 'updated'


# # # def run_import(request) -> tuple[list[dict], list[str]]:
# # #     """Reads request.FILES['files'] / request.POST and returns (rows, skipped).
# # #     `request.me` must be the (core) admin user performing the import - the Django admin view sets it.
# # #     preview -> one summary row per school found; commit -> one result row per school saved."""
# # #     uploads = request.FILES.getlist('files')
# # #     if not uploads:
# # #         raise ApiError(400, 'Choose at least one file (JSON, CSV, Excel, ZIP or a photo).')
# # #     if sum(f.size for f in uploads) > MAX_FILES_BYTES:
# # #         raise ApiError(413, 'Files are too large (60 MB in total at most).')
# # #     drafts = build_drafts([(f.name, f.read()) for f in uploads])
# # #     if not drafts:
# # #         raise ApiError(422, 'No school data or school photos were found in these files.')
# # #     skipped = drafts[0].pop('_skipped', [])
# # #     existing = [_find_existing(d) for d in drafts]
# # #     if (request.POST.get('mode') or 'preview') != 'commit':
# # #         return [_summary(i, d, existing[i]) for i, d in enumerate(drafts)], skipped
# # #     try:
# # #         pick = json.loads(request.POST.get('select') or '[]')
# # #     except ValueError:
# # #         pick = []
# # #     status = request.POST.get('status') if request.POST.get('status') in ('draft', 'approved', 'pending') else 'draft'
# # #     results = []
# # #     for i, d in enumerate(drafts):
# # #         if pick and i not in pick:
# # #             continue
# # #         try:
# # #             with transaction.atomic():
# # #                 s, what = _save_draft(d, status, existing[i], request)
# # #             results.append({'index': i, 'name': s.name, 'id': s.pk, 'slug': s.slug, 'result': what, 'status': s.status, 'photos': len(d['images']) + len(d['_files'])})
# # #         except ApiError as e:
# # #             results.append({'index': i, 'name': d['name'], 'result': 'failed', 'error': str(e.message if hasattr(e, 'message') else e)})
# # #         except Exception as e:  # one bad row must not stop the others
# # #             results.append({'index': i, 'name': d['name'], 'result': 'failed', 'error': str(e)[:300]})
# # #     audit(request.me, 'admin.school.import', 'School', 0, {'files': [f.name for f in uploads], 'results': [(x['name'], x['result']) for x in results]}, request)
# # #     return results, skipped

















# # """Import-from-file engine for the Django admin panel (Schools -> "Import from file", super-admin only).

# # The button, page and URL live in core/admin_import.py (URL: /admin/core/school/import/). That page posts
# # multipart/form-data to this module's run_import():
# #     files   one or many: .json .csv .xlsx .zip .jpg .jpeg .png .webp
# #     mode    "preview" (default) -> parse only, nothing is saved
# #             "commit"            -> create / update the schools
# #     select  (commit) JSON list of draft indexes to import. Empty = all
# #     status  (commit) listing status for NEW schools. Default "draft"

# # How files are understood
# #     * Data files (json / csv / xlsx): every row that looks like a school becomes a draft. Rows that look like
# #       class-fee rows or image-link rows (school + image url + role) are merged into the matching school by name,
# #       so the scraper's separate files (schools.csv, class_fees.csv, direct_image_links.csv ...) can be uploaded together.
# #     * Photos (jpg / png / webp, also inside a .zip): the file name (or its folder name inside a zip) is the school name.
# #       "Doon Valley.jpg", "Doon Valley - cover.jpg", "Doon Valley logo.png", "Doon Valley/2.jpg" all work.
# #       A photo whose school is not in any data file creates a bare draft school (or is added to an existing school).
# # """
# # import base64
# # import csv
# # import io
# # import json
# # import re
# # import zipfile

# # from django.db import transaction

# # from .errors import ApiError
# # from .facility_catalog import CATALOG
# # from .helpers import slug_for
# # from .models import ClassFee, Facility, Photo, School
# # from .panel_services import audit, unique_slug
# # from .photo_service import MAX_GALLERY, add_photo, sniff_mime

# # IMG_EXT = ('.jpg', '.jpeg', '.png', '.webp')
# # MAX_FILES_BYTES = 60 * 1024 * 1024
# # ROLE_WORDS = {'cover': 'cover', 'banner': 'cover', 'hero': 'cover', 'logo': 'logo', 'gallery': 'gallery', 'photo': 'gallery', 'image': 'gallery'}


# # # ----------------------------------------------------------------------------- small coercions
# # def _k(s) -> str:
# #     return re.sub(r'[^a-z0-9]', '', str(s or '').lower())


# # def _txt(v) -> str:
# #     return '' if v is None else re.sub(r'\s+', ' ', str(v)).strip()


# # def _num(v):
# #     t = re.sub(r'[^0-9.\-]', '', _txt(v))
# #     if t in ('', '-', '.'):
# #         return None
# #     try:
# #         f = float(t)
# #     except ValueError:
# #         return None
# #     return int(f) if f.is_integer() else f


# # def _bool(v):
# #     if isinstance(v, bool):
# #         return v
# #     return _txt(v).lower() in ('true', 'yes', 'y', '1', 'available')


# # def _list(v) -> list:
# #     if v is None or v == '':
# #         return []
# #     if isinstance(v, (list, tuple)):
# #         return [_txt(x) for x in v if _txt(x)]
# #     t = str(v).strip()
# #     if t.startswith('['):
# #         try:
# #             return [_txt(x) for x in json.loads(t) if _txt(x)]
# #         except ValueError:
# #             pass
# #     return [x.strip() for x in re.split(r'[\n|;,]+', t) if x.strip()]


# # def _urls(v) -> list:
# #     return [u for u in _list(v) if re.match(r'https?://', u)]


# # def _dict(v) -> dict:
# #     if isinstance(v, dict):
# #         return {str(a): _txt(b) for a, b in v.items() if _txt(b)}
# #     t = _txt(v)
# #     if t.startswith('{'):
# #         try:
# #             return _dict(json.loads(t))
# #         except ValueError:
# #             return {}
# #     return {}


# # # header (normalised) -> draft key
# # ALIASES = {
# #     'name': 'name', 'schoolname': 'name', 'school': 'name',
# #     'type': 'type', 'schooltype': 'type', 'city': 'city', 'state': 'state', 'area': 'area', 'locality': 'locality',
# #     'pincode': 'pincode', 'pin': 'pincode', 'zip': 'pincode', 'postalcode': 'pincode',
# #     'boards': 'boards', 'board': 'boards', 'classes': 'classes', 'gender': 'gender', 'medium': 'medium',
# #     'academicsession': 'academicSession', 'studentteacherratio': 'studentTeacherRatio', 'founded': 'founded', 'foundedyear': 'founded',
# #     'feemin': 'feeMin', 'feemax': 'feeMax', 'address': 'address', 'lat': 'lat', 'latitude': 'lat', 'lng': 'lng', 'lon': 'lng', 'longitude': 'lng',
# #     'phone': 'phone', 'mobile': 'phone', 'email': 'email', 'website': 'website', 'social': 'social',
# #     'logo': 'logo', 'logourl': 'logo', 'images': 'images', 'gallery': 'images', 'photos': 'images', 'imageurls': 'images', 'image': 'cover', 'cover': 'cover', 'coverimage': 'cover',
# #     'facilities': 'facilities', 'hostel': 'hostel', 'boardingtype': 'boardingType', 'affiliationno': 'affiliationNo', 'affiliationnumber': 'affiliationNo',
# #     'schooltiming': 'schoolTiming', 'timing': 'schoolTiming', 'studentcount': 'studentCount', 'students': 'studentCount',
# #     'teachercount': 'teacherCount', 'teachers': 'teacherCount', 'rating': 'rating', 'reviews': 'reviews',
# #     'description': 'description', 'about': 'about', 'sourceurl': 'sourceUrl', 'highlights': 'highlights', 'languages': 'languages',
# # }
# # FEE_KEYS = {'classname': 'className', 'class': 'className', 'monthlyfee': 'monthly', 'annualfee': 'annual', 'onetimefee': 'oneTime',
# #             'firstyeartotal': 'firstYear', 'feesession': 'session', 'session': 'session', 'applyby': 'applyBy', 'minage': 'minAge'}
# # NUM_KEYS = {'founded', 'feeMin', 'feeMax', 'lat', 'lng', 'studentCount', 'teacherCount', 'rating', 'reviews'}
# # LIST_KEYS = {'boards', 'facilities', 'highlights', 'languages'}


# # def _school_type(v: str) -> str:
# #     t = v.lower()
# #     return 'Boarding School' if 'board' in t else 'Play School' if 'play' in t else 'Day School'


# # def _gender(v: str) -> str:
# #     t = v.lower()
# #     return 'Boys' if t.startswith('boy') or t == 'male' else 'Girls' if t.startswith('girl') or t == 'female' else 'Co-ed'


# # def _classes(v: str) -> str:
# #     """'5 - 9' -> 'Class 5 - Class 9' is not needed: the model accepts bare numbers. Just tidy the dash."""
# #     t = re.sub(r'\s*(?:class(?:es)?)\s*$', '', _txt(v), flags=re.I)
# #     return re.sub(r'\s*(?:-|–|—|\bto\b)\s*', ' - ', t, count=1) if re.search(r'\d\s*(?:-|–|—|\bto\b)\s*\d', t) else t


# # def _session(v) -> str:
# #     m = re.search(r'(20\d\d)\s*[-–/]\s*(20)?(\d\d(?:\d\d)?)', _txt(v))
# #     if not m:
# #         return ''
# #     a = m.group(1)
# #     b = m.group(3) if len(m.group(3)) == 4 else f'20{m.group(3)}'
# #     return f'{a}-{b}' if f'{a}-{b}' in ('2026-2027', '2027-2028') else ''


# # # ----------------------------------------------------------------------------- reading files
# # def _read_rows(name: str, data: bytes) -> list[dict]:
# #     low = name.lower()
# #     if low.endswith('.json'):
# #         try:
# #             j = json.loads(data.decode('utf-8-sig'))
# #         except ValueError as e:
# #             raise ApiError(422, f'{name}: not valid JSON ({e})')
# #         if isinstance(j, dict):
# #             j = next((j[k] for k in ('schools', 'data', 'items', 'results') if isinstance(j.get(k), list)), [j])
# #         return [r for r in j if isinstance(r, dict)]
# #     if low.endswith('.csv') or low.endswith('.tsv'):
# #         text = data.decode('utf-8-sig', errors='replace')
# #         delim = '\t' if low.endswith('.tsv') else (';' if text.split('\n', 1)[0].count(';') > text.split('\n', 1)[0].count(',') else ',')
# #         return [dict(r) for r in csv.DictReader(io.StringIO(text), delimiter=delim)]
# #     if low.endswith('.xlsx') or low.endswith('.xlsm'):
# #         try:
# #             from openpyxl import load_workbook
# #         except ImportError:
# #             raise ApiError(500, 'Excel import needs the "openpyxl" package (pip install openpyxl).')
# #         wb = load_workbook(io.BytesIO(data), read_only=True, data_only=True)
# #         out = []
# #         for ws in wb.worksheets:
# #             it = ws.iter_rows(values_only=True)
# #             head = next(it, None)
# #             if not head:
# #                 continue
# #             head = [_txt(h) for h in head]
# #             for row in it:
# #                 if any(c not in (None, '') for c in row):
# #                     out.append({head[i]: row[i] for i in range(min(len(head), len(row))) if head[i]})
# #         return out
# #     if low.endswith('.xls'):
# #         raise ApiError(422, f'{name}: old .xls files are not supported. Save it as .xlsx or .csv and upload again.')
# #     return []


# # def _image_identity(path: str) -> tuple[str, str]:
# #     """('School name', role) from 'Folder/School name - cover.jpg'."""
# #     parts = [p for p in re.split(r'[\\/]+', path) if p]
# #     stem = re.sub(r'\.[A-Za-z0-9]+$', '', parts[-1])
# #     role = 'gallery'
# #     m = re.search(r'[\s_\-]*\b(cover|banner|hero|logo|gallery|photo|image)\b[\s_\-]*\d*$', stem, flags=re.I)
# #     if m:
# #         role = ROLE_WORDS[m.group(1).lower()]
# #         stem = stem[:m.start()]
# #     stem = re.sub(r'[\s_\-]*\(?\d+\)?$', '', stem)  # "Doon School 2" / "Doon School (3)"
# #     if len(parts) > 1 and (not stem.strip() or re.fullmatch(r'(?i)(cover|banner|hero|logo|gallery|photo|image|img)?[\s_\-]*\d*', stem.strip())):
# #         stem = parts[-2]  # file is just "cover.jpg" or "3.jpg" inside a folder named after the school
# #     name = re.sub(r'[_]+', ' ', stem).strip(' -_')
# #     return name, role


# # # ----------------------------------------------------------------------------- building drafts
# # def _blank(name: str) -> dict:
# #     return {'name': name, 'classFees': [], 'images': [], 'warnings': [], '_files': []}


# # def _fee_from(row: dict) -> dict | None:
# #     f = {}
# #     for k, v in row.items():
# #         t = FEE_KEYS.get(_k(k))
# #         if t:
# #             f[t] = v
# #     if not f.get('className'):
# #         return None
# #     ann, mon, one, fy = _num(f.get('annual')) or 0, _num(f.get('monthly')) or 0, _num(f.get('oneTime')) or 0, _num(f.get('firstYear')) or 0
# #     return {'className': _txt(f['className']), 'session': _session(f.get('session')), 'annualFee': ann, 'monthlyFee': mon, 'oneTimeFee': one,
# #             'firstYearTotal': fy, 'applyBy': _txt(f.get('applyBy')), 'minAge': _txt(f.get('minAge')), 'open': True, 'ageAsOn': ''}


# # def _fee_from_line(row: dict) -> dict | None:
# #     """fee_lines.csv: one row per fee item (class, fee_type, frequency, amount)."""
# #     cls, amt = _txt(row.get('class') or row.get('class_name')), _num(row.get('amount'))
# #     if not cls or amt is None:
# #         return None
# #     freq = _txt(row.get('frequency')).lower()
# #     f = {'className': cls, 'session': _session(row.get('fee_session')), 'annualFee': 0, 'monthlyFee': 0, 'oneTimeFee': 0, 'firstYearTotal': 0,
# #          'applyBy': '', 'minAge': '', 'open': True, 'ageAsOn': ''}
# #     if 'month' in freq:
# #         f['monthlyFee'] = amt
# #     elif 'one' in freq:
# #         f['oneTimeFee'] = amt
# #     else:
# #         f['annualFee'] = amt
# #     return f


# # def _fees_from_columns(row: dict) -> list[dict]:
# #     """'Class 5 - annual', 'Class 5 - monthly', 'Class 5 - one-time', 'Class 5 - first year' columns of the scraper CSV."""
# #     by: dict[str, dict] = {}
# #     for k, v in row.items():
# #         m = re.fullmatch(r'\s*(.+?)\s*[-:]\s*(monthly|annual|one[- ]?time|first[- ]?year)\s*', str(k), flags=re.I)
# #         if not m or _num(v) is None:
# #             continue
# #         kind = m.group(2).lower().replace('-', '').replace(' ', '')
# #         d = by.setdefault(m.group(1), {'className': m.group(1), 'session': '', 'annualFee': 0, 'monthlyFee': 0, 'oneTimeFee': 0,
# #                                        'firstYearTotal': 0, 'applyBy': '', 'minAge': '', 'open': True, 'ageAsOn': ''})
# #         d[{'monthly': 'monthlyFee', 'annual': 'annualFee', 'onetime': 'oneTimeFee', 'firstyear': 'firstYearTotal'}[kind]] = _num(v)
# #     return list(by.values())


# # def _row_name(row: dict) -> str:
# #     for k, v in row.items():
# #         if _k(k) in ('name', 'schoolname', 'school') and _txt(v):
# #             return _txt(v)
# #     return ''


# # def _school_from(row: dict) -> dict:
# #     d = _blank(_row_name(row))
# #     for k, v in row.items():
# #         key = ALIASES.get(_k(k))
# #         if not key or v is None or v == '':
# #             continue
# #         if key == 'name':
# #             continue
# #         if key in NUM_KEYS:
# #             n = _num(v)
# #             if n is not None:
# #                 d[key] = n
# #         elif key in LIST_KEYS:
# #             d[key] = _list(v)
# #         elif key == 'hostel':
# #             d[key] = _bool(v)
# #         elif key == 'social':
# #             d[key] = _dict(v)
# #         elif key == 'images':
# #             d['images'] += [{'role': 'gallery', 'url': u} for u in _urls(v)]
# #         elif key == 'cover':
# #             d['images'] += [{'role': 'cover', 'url': u} for u in _urls(v)]
# #         elif key == 'logo':
# #             d['images'] += [{'role': 'logo', 'url': u} for u in _urls(v)]
# #         else:
# #             d[key] = _txt(v)
# #     ex = row.get('mongo_extra')
# #     if isinstance(ex, dict):
# #         d.setdefault('boardingType', _txt(ex.get('boarding_type')))
# #     nested = row.get('class_fees')
# #     if isinstance(nested, list):
# #         for r in nested:
# #             if isinstance(r, dict):
# #                 f = _fee_from({'class_name': r.get('class_name'), 'annual_fee': r.get('annual_fee'), 'monthly_fee': r.get('monthly_fee'),
# #                                'one_time_fee': r.get('one_time_fee'), 'first_year_total': r.get('first_year_total'), 'fee_session': r.get('fee_session')})
# #                 if f:
# #                     d['classFees'].append(f)
# #     d['classFees'] += _fees_from_columns(row)
# #     if isinstance(row.get('about'), str) and row.get('about') and not d.get('description'):
# #         d['description'] = _txt(row['about'])[:3000]
# #     if d.get('about') and not d.get('description'):
# #         d['description'] = _txt(d['about'])[:3000]
# #     if 'type' in d:
# #         d['type'] = _school_type(d['type'])
# #     if 'gender' in d:
# #         d['gender'] = _gender(d['gender'])
# #     if 'classes' in d:
# #         d['classes'] = _classes(d['classes'])
# #     if d.get('boardingType') and 'type' not in d and 'board' in d['boardingType'].lower():
# #         d['type'] = 'Boarding School'
# #     return d


# # def _image_row(row: dict):
# #     """A row that is only 'school + image url (+ role)'."""
# #     keys = {_k(k): v for k, v in row.items()}
# #     url = next((keys[x] for x in ('directimageurl', 'imageurl', 'url', 'link') if keys.get(x)), None)
# #     name = _txt(keys.get('school') or keys.get('schoolname') or keys.get('name'))
# #     if not (url and name and re.match(r'https?://', _txt(url))):
# #         return None
# #     if any(keys.get(x) for x in ('city', 'classes', 'address', 'phone')) and 'role' not in keys:
# #         return None
# #     role = _txt(keys.get('role')).lower()
# #     return name, {'role': role if role in ('cover', 'logo', 'gallery') else 'gallery', 'url': _txt(url)}


# # def build_drafts(files: list[tuple[str, bytes]]) -> list[dict]:
# #     expanded: list[tuple[str, bytes]] = []
# #     for name, data in files:
# #         if name.lower().endswith('.zip'):
# #             try:
# #                 with zipfile.ZipFile(io.BytesIO(data)) as z:
# #                     for i in z.infolist():
# #                         if i.is_dir() or i.filename.startswith('__MACOSX') or i.file_size > 8 * 1024 * 1024 * 4:
# #                             continue
# #                         if i.filename.lower().endswith(IMG_EXT + ('.json', '.csv', '.xlsx')):
# #                             expanded.append((i.filename, z.read(i)))
# #             except zipfile.BadZipFile:
# #                 raise ApiError(422, f'{name}: not a valid zip file')
# #         else:
# #             expanded.append((name, data))

# #     drafts: dict[str, dict] = {}
# #     pending_fees: list[tuple[str, dict]] = []
# #     pending_imgs: list[tuple[str, dict]] = []
# #     skipped: list[str] = []

# #     for name, data in expanded:
# #         low = name.lower()
# #         if low.endswith(IMG_EXT):
# #             mime = sniff_mime(data)
# #             if not mime:
# #                 skipped.append(f'{name} (not a real JPG / PNG / WebP image)')
# #                 continue
# #             if len(data) > 4 * 1024 * 1024:
# #                 skipped.append(f'{name} (larger than 4 MB)')
# #                 continue
# #             school, role = _image_identity(name)
# #             if not school:
# #                 skipped.append(f'{name} (could not read a school name from the file name)')
# #                 continue
# #             pending_imgs.append((school, {'role': role, 'file': name, 'mime': mime, 'data': data}))
# #             continue
# #         rows = _read_rows(name, data)
# #         if not rows and not low.endswith(('.json', '.csv', '.tsv', '.xlsx', '.xlsm')):
# #             skipped.append(f'{name} (unsupported file type)')
# #             continue
# #         for row in rows:
# #             ir = _image_row(row)
# #             if ir:
# #                 pending_imgs.append(ir)
# #                 continue
# #             keys = {_k(k) for k in row}
# #             if ('feetype' in keys and 'amount' in keys):
# #                 f = _fee_from_line(row)
# #                 if f:
# #                     pending_fees.append((_row_name(row), f))
# #                 continue
# #             if (keys & {'classname', 'class'}) and (keys & {'annualfee', 'monthlyfee'}) and (keys & {'school', 'schoolname', 'name'}) and 'classes' not in keys:
# #                 f = _fee_from(row)
# #                 if f:
# #                     pending_fees.append((_row_name(row), f))
# #                 continue
# #             d = _school_from(row)
# #             if not d['name']:
# #                 continue
# #             key = _k(d['name'])
# #             if key in drafts:  # same school twice: later row only fills the gaps
# #                 old = drafts[key]
# #                 for kk, vv in d.items():
# #                     if kk in ('images', 'classFees', 'warnings', '_files'):
# #                         old[kk] += vv
# #                     elif vv not in (None, '', [], {}) and old.get(kk) in (None, '', [], {}):
# #                         old[kk] = vv
# #             else:
# #                 drafts[key] = d

# #     for school, f in pending_fees:
# #         d = drafts.setdefault(_k(school), _blank(school))
# #         mine = next((x for x in d['classFees'] if x['className'].lower() == f['className'].lower() and (not x['session'] or not f['session'] or x['session'] == f['session'])), None)
# #         if mine:
# #             mine['session'] = mine['session'] or f['session']
# #             for kk in ('annualFee', 'monthlyFee', 'oneTimeFee', 'firstYearTotal'):
# #                 if not mine[kk] and f[kk]:
# #                     mine[kk] = f[kk]
# #         else:
# #             d['classFees'].append(f)
# #     for school, im in pending_imgs:
# #         d = drafts.setdefault(_k(school), _blank(school))
# #         if 'data' in im:
# #             d['_files'].append(im)
# #         else:
# #             d['images'].append(im)

# #     out = []
# #     for d in drafts.values():
# #         seen, imgs = set(), []
# #         for im in d['images']:
# #             if im['url'] not in seen:
# #                 seen.add(im['url'])
# #                 imgs.append(im)
# #         d['images'] = imgs
# #         # keep one cover and one logo, rest gallery
# #         for role in ('cover', 'logo'):
# #             ones = [i for i in d['images'] if i['role'] == role]
# #             for extra in ones[1:]:
# #                 extra['role'] = 'gallery'
# #         fees = d['classFees']
# #         for f in fees:
# #             f['session'] = f['session'] or '2027-2028'
# #         if fees:
# #             ann = [f['annualFee'] for f in fees if f['annualFee'] > 0]
# #             if ann and not d.get('feeMin'):
# #                 d['feeMin'], d['feeMax'] = min(ann), max(ann)
# #         if not d.get('feeMax') and d.get('feeMin'):
# #             d['feeMax'] = d['feeMin']
# #         for field, label in (('city', 'city'), ('state', 'state')):
# #             if not d.get(field):
# #                 d['warnings'].append(f'No {label} in the files - the school will be saved as a draft; fill it in on the next screen.')
# #         if d.get('state'):
# #             from .states import normalize_state
# #             good = normalize_state(d['state'])
# #             if good:
# #                 d['state'] = good
# #             else:
# #                 d['warnings'].append(f'"{d["state"]}" is not a recognised state - it will be saved as a draft; pick the right state on the next screen.')
# #                 d['state'] = ''
# #         out.append(d)
# #     out.sort(key=lambda x: x['name'].lower())
# #     d_skipped = skipped
# #     if out:
# #         out[0]['_skipped'] = d_skipped
# #     return out


# # def _summary(i: int, d: dict, existing: School | None) -> dict:
# #     return {
# #         'index': i, 'name': d['name'], 'city': d.get('city', ''), 'state': d.get('state', ''), 'type': d.get('type', ''),
# #         'classes': d.get('classes', ''), 'feeMin': d.get('feeMin'), 'feeMax': d.get('feeMax'),
# #         'classFees': len(d['classFees']), 'facilities': len(d.get('facilities', [])),
# #         'photos': len(d['images']) + len(d['_files']),
# #         'fields': sorted(k for k, v in d.items() if not k.startswith('_') and k not in ('images', 'classFees', 'warnings') and v not in (None, '', [], {})),
# #         'exists': {'id': existing.pk, 'slug': existing.slug, 'name': existing.name} if existing else None,
# #         'warnings': d['warnings'],
# #     }


# # def _find_existing(d: dict) -> School | None:
# #     qs = School.objects.filter(name__iexact=d['name'])
# #     if d.get('city'):
# #         qs = qs.filter(city__iexact=d['city'])
# #     return qs.first()


# # # ----------------------------------------------------------------------------- saving
# # FACILITY_ALIASES = {
# #     'wifi': ('Infrastructure', 'Wi-Fi Campus'), 'smartclasses': ('Infrastructure', 'Smart Classrooms'), 'smartclassroom': ('Infrastructure', 'Smart Classrooms'),
# #     'transportation': ('Infrastructure', 'Transport / Bus Service'), 'transport': ('Infrastructure', 'Transport / Bus Service'),
# #     'cafeteriacanteen': ('Infrastructure', 'Cafeteria'), 'canteen': ('Infrastructure', 'Cafeteria'), 'libraryreadingroom': ('Infrastructure', 'Library'),
# #     'auditoriummediaroom': ('Infrastructure', 'Auditorium'), 'boyshostel': ('Boarding', 'Hostel'), 'girlshostel': ('Boarding', 'Hostel'),
# #     'cctv': ('Safety and Security', 'CCTV Surveillance'), 'medicalroom': ('Safety and Security', 'In-campus Medical Facility'),
# #     'dramatheatre': ('Extra Curricular', 'Drama / Theatre'), 'drama': ('Extra Curricular', 'Drama / Theatre'), 'debate': ('Extra Curricular', 'Debate and Public Speaking'),
# #     'studenttrackingapp': ('Safety and Security', 'GPS Tracked Buses'), 'gpsbustrackingapp': ('Safety and Security', 'GPS Tracked Buses'),
# # }
# # EXTRA_GROUPS = {'daycare': 'Other', 'meals': 'Boarding', 'picnicsandexcursion': 'Extra Curricular', 'gardening': 'Extra Curricular'}


# # def _facility_rows(names: list[str]) -> list[tuple[str, str]]:
# #     cat = {_k(n): (g, n) for g, ns in CATALOG.items() for n in ns}
# #     rows, seen = [], set()
# #     for raw in names:
# #         k = _k(raw)
# #         hit = cat.get(k) or FACILITY_ALIASES.get(k)
# #         if not hit:
# #             hit = (EXTRA_GROUPS.get(k, 'Other'), raw[:120])
# #         if hit not in seen:
# #             seen.add(hit)
# #             rows.append(hit)
# #     return rows


# # FILL_KEYS = {  # draft key -> School attribute
# #     'type': 'type', 'city': 'city', 'state': 'state', 'area': 'area', 'locality': 'locality', 'pincode': 'pincode', 'classes': 'classes', 'gender': 'gender',
# #     'medium': 'medium', 'academicSession': 'academic_session', 'studentTeacherRatio': 'student_teacher_ratio', 'founded': 'founded',
# #     'feeMin': 'fee_min', 'feeMax': 'fee_max', 'address': 'address', 'lat': 'lat', 'lng': 'lng', 'phone': 'phone', 'email': 'email', 'website': 'website',
# #     'boardingType': 'boarding_type', 'affiliationNo': 'affiliation_no', 'schoolTiming': 'school_timing', 'studentCount': 'student_count',
# #     'teacherCount': 'teacher_count', 'description': 'description', 'about': 'about', 'sourceUrl': 'source_url', 'social': 'social',
# #     'boards': 'boards', 'highlights': 'highlights', 'languages': 'languages', 'hostel': 'hostel',
# # }


# # def _empty(v) -> bool:
# #     return v in (None, '', [], {}, 0)


# # def _save_draft(d: dict, status: str, existing: School | None, request) -> tuple[School, str]:
# #     created = existing is None
# #     s = existing or School(name=d['name'], status=status, type='Day School', classes='Nursery - 12', city='', state='')
# #     for key, attr in FILL_KEYS.items():
# #         v = d.get(key)
# #         if v is None or v == '' or v == [] or v == {}:
# #             continue
# #         if created or _empty(getattr(s, attr, None)) or (attr == 'classes' and s.classes == 'Nursery - 12'):
# #             setattr(s, attr, v)
# #     if created:
# #         if not s.city or not s.state:
# #             s.status = 'draft'
# #         if d.get('type') == 'Boarding School' and 'hostel' not in d:
# #             s.hostel = True
# #         s.slug = unique_slug(s.name, s.area or '', s.city or 'india')
# #     s.save()

# #     # class fees: add classes the school does not have yet
# #     have = {(f.class_name.lower(), f.session) for f in s.class_fees.all()}
# #     n = s.class_fees.count()
# #     for f in d['classFees']:
# #         if (f['className'].lower(), f['session']) in have:
# #             continue
# #         ClassFee.objects.create(school=s, class_name=f['className'], session=f['session'], annual_fee=f['annualFee'], monthly_fee=f['monthlyFee'],
# #                                 one_time_fee=f['oneTimeFee'], first_year_total=f['firstYearTotal'], apply_by=f['applyBy'], min_age=f['minAge'],
# #                                 admissions_open=True, sort_order=n)
# #         n += 1

# #     # facilities
# #     names = d.get('facilities', [])
# #     if names:
# #         for n_, (g, name) in enumerate(_facility_rows(names)):
# #             if not Facility.objects.filter(school=s, group=g, name=name).exists():
# #                 Facility.objects.create(school=s, group=g, name=name, available=True, sort_order=n_)
# #         s.facilities = sorted({*s.facilities, *[nm for _, nm in _facility_rows(names)]})
# #         s.save()

# #     # photos from links (kept as links - nothing is downloaded) and uploaded files
# #     gal = Photo.objects.filter(school=s, role='gallery').exclude(status='rejected').count()
# #     for im in d['images']:
# #         url, role = im['url'], im['role']
# #         if Photo.objects.filter(school=s, url=url).exists():
# #             continue
# #         if role == 'gallery':
# #             if gal >= MAX_GALLERY:
# #                 continue
# #             gal += 1
# #         Photo.objects.create(school=s, url=url, role=role, status='approved', is_cover=role == 'cover', category='Cover' if role == 'cover' else 'Other')
# #         if role == 'cover' and not s.image:
# #             s.image = url
# #         elif role == 'logo' and not s.logo:
# #             s.logo = url
# #         elif role == 'gallery' and url not in s.gallery:
# #             s.gallery = [*s.gallery, url]
# #     if not s.image and s.gallery:
# #         s.image = s.gallery[0]
# #     s.save()
# #     for f in d['_files']:
# #         role = f['role']
# #         if role == 'gallery' and Photo.objects.filter(school=s, role='gallery').exclude(status='rejected').count() >= MAX_GALLERY:
# #             continue
# #         data_url = f'data:{f["mime"]};base64,' + base64.b64encode(f['data']).decode()
# #         add_photo(s.pk, request.me.pk, {'role': role, 'fileName': f['file'].split('/')[-1], 'data': data_url}, auto=True)
# #         if role == 'gallery' and not School.objects.get(pk=s.pk).image:
# #             first = Photo.objects.filter(school=s, role='gallery').order_by('id').first()
# #             if first:
# #                 School.objects.filter(pk=s.pk).update(image=first.url)
# #     return School.objects.get(pk=s.pk), 'created' if created else 'updated'


# # def run_import(request) -> tuple[list[dict], list[str]]:
# #     """Reads request.FILES['files'] / request.POST and returns (rows, skipped).
# #     `request.me` must be the (core) admin user performing the import - the Django admin view sets it.
# #     preview -> one summary row per school found; commit -> one result row per school saved."""
# #     uploads = request.FILES.getlist('files')
# #     if not uploads:
# #         raise ApiError(400, 'Choose at least one file (JSON, CSV, Excel, ZIP or a photo).')
# #     if sum(f.size for f in uploads) > MAX_FILES_BYTES:
# #         raise ApiError(413, 'Files are too large (60 MB in total at most).')
# #     drafts = build_drafts([(f.name, f.read()) for f in uploads])
# #     if not drafts:
# #         raise ApiError(422, 'No school data or school photos were found in these files.')
# #     skipped = drafts[0].pop('_skipped', [])
# #     existing = [_find_existing(d) for d in drafts]
# #     if (request.POST.get('mode') or 'preview') != 'commit':
# #         return [_summary(i, d, existing[i]) for i, d in enumerate(drafts)], skipped
# #     try:
# #         pick = json.loads(request.POST.get('select') or '[]')
# #     except ValueError:
# #         pick = []
# #     status = request.POST.get('status') if request.POST.get('status') in ('draft', 'approved', 'pending') else 'draft'
# #     results = []
# #     for i, d in enumerate(drafts):
# #         if pick and i not in pick:
# #             continue
# #         try:
# #             with transaction.atomic():
# #                 s, what = _save_draft(d, status, existing[i], request)
# #             results.append({'index': i, 'name': s.name, 'id': s.pk, 'slug': s.slug, 'result': what, 'status': s.status, 'photos': len(d['images']) + len(d['_files'])})
# #         except ApiError as e:
# #             results.append({'index': i, 'name': d['name'], 'result': 'failed', 'error': str(e.message if hasattr(e, 'message') else e)})
# #         except Exception as e:  # one bad row must not stop the others
# #             results.append({'index': i, 'name': d['name'], 'result': 'failed', 'error': str(e)[:300]})
# #     audit(request.me, 'admin.school.import', 'School', 0, {'files': [f.name for f in uploads], 'results': [(x['name'], x['result']) for x in results]}, request)
# #     return results, skipped









































# """Import-from-file engine for the Django admin panel (Schools -> "Import from file", super-admin only).

# The button, page and URL live in core/admin_import.py (URL: /admin/core/school/import/). That page posts
# multipart/form-data to this module's run_import():
#     files   one or many: .json .csv .xlsx .zip .jpg .jpeg .png .webp
#     mode    "preview" (default) -> parse only, nothing is saved
#             "commit"            -> create / update the schools
#     select  (commit) JSON list of draft indexes to import. Empty = all
#     status  (commit) listing status for NEW schools. Default "draft"

# How files are understood
#     * Data files (json / csv / xlsx): every row that looks like a school becomes a draft. Rows that look like
#       class-fee rows or image-link rows (school + image url + role) are merged into the matching school by name,
#       so the scraper's separate files (schools.csv, class_fees.csv, direct_image_links.csv ...) can be uploaded together.
#     * Photos (jpg / png / webp, also inside a .zip): the file name (or its folder name inside a zip) is the school name.
#       "Doon Valley.jpg", "Doon Valley - cover.jpg", "Doon Valley logo.png", "Doon Valley/2.jpg" all work.
#       A photo whose school is not in any data file creates a bare draft school (or is added to an existing school).
# """
# import base64
# import csv
# import io
# import json
# import re
# import zipfile

# from django.db import transaction

# from .errors import ApiError
# from .facility_catalog import CATALOG
# from .helpers import slug_for
# from .models import ClassFee, Facility, Photo, School
# from .panel_services import audit, unique_slug
# from .photo_service import MAX_GALLERY, add_photo, sniff_mime

# IMG_EXT = ('.jpg', '.jpeg', '.png', '.webp')
# MAX_FILES_BYTES = 60 * 1024 * 1024
# ROLE_WORDS = {'cover': 'cover', 'banner': 'cover', 'hero': 'cover', 'logo': 'logo', 'gallery': 'gallery', 'photo': 'gallery', 'image': 'gallery'}


# # ----------------------------------------------------------------------------- small coercions
# def _k(s) -> str:
#     return re.sub(r'[^a-z0-9]', '', str(s or '').lower())


# def _txt(v) -> str:
#     return '' if v is None else re.sub(r'\s+', ' ', str(v)).strip()


# def _num(v):
#     t = re.sub(r'[^0-9.\-]', '', _txt(v))
#     if t in ('', '-', '.'):
#         return None
#     try:
#         f = float(t)
#     except ValueError:
#         return None
#     return int(f) if f.is_integer() else f


# def _bool(v):
#     if isinstance(v, bool):
#         return v
#     return _txt(v).lower() in ('true', 'yes', 'y', '1', 'available')


# def _list(v) -> list:
#     if v is None or v == '':
#         return []
#     if isinstance(v, (list, tuple)):
#         return [_txt(x) for x in v if _txt(x)]
#     t = str(v).strip()
#     if t.startswith('['):
#         try:
#             return [_txt(x) for x in json.loads(t) if _txt(x)]
#         except ValueError:
#             pass
#     return [x.strip() for x in re.split(r'[\n|;,]+', t) if x.strip()]


# def _urls(v) -> list:
#     return [u for u in _list(v) if re.match(r'https?://', u)]


# def _dict(v) -> dict:
#     if isinstance(v, dict):
#         return {str(a): _txt(b) for a, b in v.items() if _txt(b)}
#     t = _txt(v)
#     if t.startswith('{'):
#         try:
#             return _dict(json.loads(t))
#         except ValueError:
#             return {}
#     return {}


# # header (normalised) -> draft key
# ALIASES = {
#     'name': 'name', 'schoolname': 'name', 'school': 'name',
#     'type': 'type', 'schooltype': 'type', 'city': 'city', 'state': 'state', 'area': 'area', 'locality': 'locality',
#     'pincode': 'pincode', 'pin': 'pincode', 'zip': 'pincode', 'postalcode': 'pincode',
#     'boards': 'boards', 'board': 'boards', 'classes': 'classes', 'gender': 'gender', 'medium': 'medium',
#     'academicsession': 'academicSession', 'studentteacherratio': 'studentTeacherRatio', 'founded': 'founded', 'foundedyear': 'founded',
#     'feemin': 'feeMin', 'feemax': 'feeMax', 'address': 'address', 'lat': 'lat', 'latitude': 'lat', 'lng': 'lng', 'lon': 'lng', 'longitude': 'lng',
#     'phone': 'phone', 'mobile': 'phone', 'email': 'email', 'website': 'website', 'social': 'social',
#     'logo': 'logo', 'logourl': 'logo', 'images': 'images', 'gallery': 'images', 'photos': 'images', 'imageurls': 'images', 'image': 'cover', 'cover': 'cover', 'coverimage': 'cover',
#     'facilities': 'facilities', 'hostel': 'hostel', 'boardingtype': 'boardingType', 'affiliationno': 'affiliationNo', 'affiliationnumber': 'affiliationNo',
#     'schooltiming': 'schoolTiming', 'timing': 'schoolTiming', 'studentcount': 'studentCount', 'students': 'studentCount',
#     'teachercount': 'teacherCount', 'teachers': 'teacherCount', 'rating': 'rating', 'reviews': 'reviews',
#     'description': 'description', 'about': 'about', 'sourceurl': 'sourceUrl', 'highlights': 'highlights', 'languages': 'languages',
# }
# FEE_KEYS = {'classname': 'className', 'class': 'className', 'monthlyfee': 'monthly', 'annualfee': 'annual', 'onetimefee': 'oneTime',
#             'firstyeartotal': 'firstYear', 'feesession': 'session', 'session': 'session', 'applyby': 'applyBy', 'minage': 'minAge'}
# NUM_KEYS = {'founded', 'feeMin', 'feeMax', 'lat', 'lng', 'studentCount', 'teacherCount', 'rating', 'reviews'}
# LIST_KEYS = {'boards', 'facilities', 'highlights', 'languages'}


# def _school_type(v: str) -> str:
#     t = v.lower()
#     return 'Boarding School' if 'board' in t else 'Play School' if 'play' in t else 'Day School'


# def _gender(v: str) -> str:
#     t = v.lower()
#     return 'Boys' if t.startswith('boy') or t == 'male' else 'Girls' if t.startswith('girl') or t == 'female' else 'Co-ed'


# def _classes(v: str) -> str:
#     """'5 - 9' -> 'Class 5 - Class 9' is not needed: the model accepts bare numbers. Just tidy the dash."""
#     t = re.sub(r'\s*(?:class(?:es)?)\s*$', '', _txt(v), flags=re.I)
#     return re.sub(r'\s*(?:-|–|—|\bto\b)\s*', ' - ', t, count=1) if re.search(r'\d\s*(?:-|–|—|\bto\b)\s*\d', t) else t


# def _session(v) -> str:
#     m = re.search(r'(20\d\d)\s*[-–/]\s*(20)?(\d\d(?:\d\d)?)', _txt(v))
#     if not m:
#         return ''
#     a = m.group(1)
#     b = m.group(3) if len(m.group(3)) == 4 else f'20{m.group(3)}'
#     return f'{a}-{b}' if f'{a}-{b}' in ('2026-2027', '2027-2028') else ''


# # ----------------------------------------------------------------------------- reading files
# def _read_rows(name: str, data: bytes) -> list[dict]:
#     low = name.lower()
#     if low.endswith('.json'):
#         try:
#             j = json.loads(data.decode('utf-8-sig'))
#         except ValueError as e:
#             raise ApiError(422, f'{name}: not valid JSON ({e})')
#         if isinstance(j, dict):
#             j = next((j[k] for k in ('schools', 'data', 'items', 'results') if isinstance(j.get(k), list)), [j])
#         return [r for r in j if isinstance(r, dict)]
#     if low.endswith('.csv') or low.endswith('.tsv'):
#         text = data.decode('utf-8-sig', errors='replace')
#         delim = '\t' if low.endswith('.tsv') else (';' if text.split('\n', 1)[0].count(';') > text.split('\n', 1)[0].count(',') else ',')
#         return [dict(r) for r in csv.DictReader(io.StringIO(text), delimiter=delim)]
#     if low.endswith('.xlsx') or low.endswith('.xlsm'):
#         try:
#             from openpyxl import load_workbook
#         except ImportError:
#             raise ApiError(500, 'Excel import needs the "openpyxl" package (pip install openpyxl).')
#         wb = load_workbook(io.BytesIO(data), read_only=True, data_only=True)
#         out = []
#         for ws in wb.worksheets:
#             it = ws.iter_rows(values_only=True)
#             head = next(it, None)
#             if not head:
#                 continue
#             head = [_txt(h) for h in head]
#             for row in it:
#                 if any(c not in (None, '') for c in row):
#                     out.append({head[i]: row[i] for i in range(min(len(head), len(row))) if head[i]})
#         return out
#     if low.endswith('.xls'):
#         raise ApiError(422, f'{name}: old .xls files are not supported. Save it as .xlsx or .csv and upload again.')
#     return []


# def _image_identity(path: str) -> tuple[str, str]:
#     """('School name', role) from 'Folder/School name - cover.jpg'."""
#     parts = [p for p in re.split(r'[\\/]+', path) if p]
#     stem = re.sub(r'\.[A-Za-z0-9]+$', '', parts[-1])
#     role = 'gallery'
#     m = re.search(r'[\s_\-]*\b(cover|banner|hero|logo|gallery|photo|image)\b[\s_\-]*\d*$', stem, flags=re.I)
#     if m:
#         role = ROLE_WORDS[m.group(1).lower()]
#         stem = stem[:m.start()]
#     stem = re.sub(r'[\s_\-]*\(?\d+\)?$', '', stem)  # "Doon School 2" / "Doon School (3)"
#     if len(parts) > 1 and (not stem.strip() or re.fullmatch(r'(?i)(cover|banner|hero|logo|gallery|photo|image|img)?[\s_\-]*\d*', stem.strip())):
#         stem = parts[-2]  # file is just "cover.jpg" or "3.jpg" inside a folder named after the school
#     name = re.sub(r'[_]+', ' ', stem).strip(' -_')
#     return name, role


# # ----------------------------------------------------------------------------- building drafts
# def _blank(name: str) -> dict:
#     return {'name': name, 'classFees': [], 'images': [], 'warnings': [], '_files': []}


# def _fee_from(row: dict) -> dict | None:
#     f = {}
#     for k, v in row.items():
#         t = FEE_KEYS.get(_k(k))
#         if t:
#             f[t] = v
#     if not f.get('className'):
#         return None
#     ann, mon, one, fy = _num(f.get('annual')) or 0, _num(f.get('monthly')) or 0, _num(f.get('oneTime')) or 0, _num(f.get('firstYear')) or 0
#     return {'className': _txt(f['className']), 'session': _session(f.get('session')), 'annualFee': ann, 'monthlyFee': mon, 'oneTimeFee': one,
#             'firstYearTotal': fy, 'applyBy': _txt(f.get('applyBy')), 'minAge': _txt(f.get('minAge')), 'open': True, 'ageAsOn': ''}


# def _fee_from_line(row: dict) -> dict | None:
#     """fee_lines.csv: one row per fee item (class, fee_type, frequency, amount)."""
#     cls, amt = _txt(row.get('class') or row.get('class_name')), _num(row.get('amount'))
#     if not cls or amt is None:
#         return None
#     freq = _txt(row.get('frequency')).lower()
#     f = {'className': cls, 'session': _session(row.get('fee_session')), 'annualFee': 0, 'monthlyFee': 0, 'oneTimeFee': 0, 'firstYearTotal': 0,
#          'applyBy': '', 'minAge': '', 'open': True, 'ageAsOn': ''}
#     if 'month' in freq:
#         f['monthlyFee'] = amt
#     elif 'one' in freq:
#         f['oneTimeFee'] = amt
#     else:
#         f['annualFee'] = amt
#     return f


# def _fees_from_columns(row: dict) -> list[dict]:
#     """'Class 5 - annual', 'Class 5 - monthly', 'Class 5 - one-time', 'Class 5 - first year' columns of the scraper CSV."""
#     by: dict[str, dict] = {}
#     for k, v in row.items():
#         m = re.fullmatch(r'\s*(.+?)\s*[-:]\s*(monthly|annual|one[- ]?time|first[- ]?year)\s*', str(k), flags=re.I)
#         if not m or _num(v) is None:
#             continue
#         kind = m.group(2).lower().replace('-', '').replace(' ', '')
#         d = by.setdefault(m.group(1), {'className': m.group(1), 'session': '', 'annualFee': 0, 'monthlyFee': 0, 'oneTimeFee': 0,
#                                        'firstYearTotal': 0, 'applyBy': '', 'minAge': '', 'open': True, 'ageAsOn': ''})
#         d[{'monthly': 'monthlyFee', 'annual': 'annualFee', 'onetime': 'oneTimeFee', 'firstyear': 'firstYearTotal'}[kind]] = _num(v)
#     return list(by.values())


# def _row_name(row: dict) -> str:
#     for k, v in row.items():
#         if _k(k) in ('name', 'schoolname', 'school') and _txt(v):
#             return _txt(v)
#     return ''


# def _school_from(row: dict) -> dict:
#     d = _blank(_row_name(row))
#     for k, v in row.items():
#         key = ALIASES.get(_k(k))
#         if not key or v is None or v == '':
#             continue
#         if key == 'name':
#             continue
#         if key in NUM_KEYS:
#             n = _num(v)
#             if n is not None:
#                 d[key] = n
#         elif key in LIST_KEYS:
#             d[key] = _list(v)
#         elif key == 'hostel':
#             d[key] = _bool(v)
#         elif key == 'social':
#             d[key] = _dict(v)
#         elif key == 'images':
#             d['images'] += [{'role': 'gallery', 'url': u} for u in _urls(v)]
#         elif key == 'cover':
#             d['images'] += [{'role': 'cover', 'url': u} for u in _urls(v)]
#         elif key == 'logo':
#             d['images'] += [{'role': 'logo', 'url': u} for u in _urls(v)]
#         else:
#             d[key] = _txt(v)
#     ex = row.get('mongo_extra')
#     if isinstance(ex, dict):
#         d.setdefault('boardingType', _txt(ex.get('boarding_type')))
#     nested = row.get('class_fees')
#     if isinstance(nested, list):
#         for r in nested:
#             if isinstance(r, dict):
#                 f = _fee_from({'class_name': r.get('class_name'), 'annual_fee': r.get('annual_fee'), 'monthly_fee': r.get('monthly_fee'),
#                                'one_time_fee': r.get('one_time_fee'), 'first_year_total': r.get('first_year_total'), 'fee_session': r.get('fee_session')})
#                 if f:
#                     d['classFees'].append(f)
#     d['classFees'] += _fees_from_columns(row)
#     if isinstance(row.get('about'), str) and row.get('about') and not d.get('description'):
#         d['description'] = _txt(row['about'])[:3000]
#     if d.get('about') and not d.get('description'):
#         d['description'] = _txt(d['about'])[:3000]
#     if 'type' in d:
#         d['type'] = _school_type(d['type'])
#     if 'gender' in d:
#         d['gender'] = _gender(d['gender'])
#     if 'classes' in d:
#         d['classes'] = _classes(d['classes'])
#     if d.get('boardingType') and 'type' not in d and 'board' in d['boardingType'].lower():
#         d['type'] = 'Boarding School'
#     return d


# def _image_row(row: dict):
#     """A row that is only 'school + image url (+ role)'."""
#     keys = {_k(k): v for k, v in row.items()}
#     url = next((keys[x] for x in ('directimageurl', 'imageurl', 'url', 'link') if keys.get(x)), None)
#     name = _txt(keys.get('school') or keys.get('schoolname') or keys.get('name'))
#     if not (url and name and re.match(r'https?://', _txt(url))):
#         return None
#     if any(keys.get(x) for x in ('city', 'classes', 'address', 'phone')) and 'role' not in keys:
#         return None
#     role = _txt(keys.get('role')).lower()
#     return name, {'role': role if role in ('cover', 'logo', 'gallery') else 'gallery', 'url': _txt(url)}


# def build_drafts(files: list[tuple[str, bytes]]) -> list[dict]:
#     expanded: list[tuple[str, bytes]] = []
#     for name, data in files:
#         if name.lower().endswith('.zip'):
#             try:
#                 with zipfile.ZipFile(io.BytesIO(data)) as z:
#                     for i in z.infolist():
#                         if i.is_dir() or i.filename.startswith('__MACOSX') or i.file_size > 8 * 1024 * 1024 * 4:
#                             continue
#                         if i.filename.lower().endswith(IMG_EXT + ('.json', '.csv', '.xlsx')):
#                             expanded.append((i.filename, z.read(i)))
#             except zipfile.BadZipFile:
#                 raise ApiError(422, f'{name}: not a valid zip file')
#         else:
#             expanded.append((name, data))

#     drafts: dict[str, dict] = {}
#     pending_fees: list[tuple[str, dict]] = []
#     pending_imgs: list[tuple[str, dict]] = []
#     skipped: list[str] = []

#     for name, data in expanded:
#         low = name.lower()
#         if low.endswith(IMG_EXT):
#             mime = sniff_mime(data)
#             if not mime:
#                 skipped.append(f'{name} (not a real JPG / PNG / WebP image)')
#                 continue
#             if len(data) > 4 * 1024 * 1024:
#                 skipped.append(f'{name} (larger than 4 MB)')
#                 continue
#             school, role = _image_identity(name)
#             if not school:
#                 skipped.append(f'{name} (could not read a school name from the file name)')
#                 continue
#             pending_imgs.append((school, {'role': role, 'file': name, 'mime': mime, 'data': data}))
#             continue
#         rows = _read_rows(name, data)
#         if not rows and not low.endswith(('.json', '.csv', '.tsv', '.xlsx', '.xlsm')):
#             skipped.append(f'{name} (unsupported file type)')
#             continue
#         for row in rows:
#             ir = _image_row(row)
#             if ir:
#                 pending_imgs.append(ir)
#                 continue
#             keys = {_k(k) for k in row}
#             if ('feetype' in keys and 'amount' in keys):
#                 f = _fee_from_line(row)
#                 if f:
#                     pending_fees.append((_row_name(row), f))
#                 continue
#             if (keys & {'classname', 'class'}) and (keys & {'annualfee', 'monthlyfee'}) and (keys & {'school', 'schoolname', 'name'}) and 'classes' not in keys:
#                 f = _fee_from(row)
#                 if f:
#                     pending_fees.append((_row_name(row), f))
#                 continue
#             d = _school_from(row)
#             if not d['name']:
#                 continue
#             key = _k(d['name'])
#             if key in drafts:  # same school twice: later row only fills the gaps
#                 old = drafts[key]
#                 for kk, vv in d.items():
#                     if kk in ('images', 'classFees', 'warnings', '_files'):
#                         old[kk] += vv
#                     elif vv not in (None, '', [], {}) and old.get(kk) in (None, '', [], {}):
#                         old[kk] = vv
#             else:
#                 drafts[key] = d

#     for school, f in pending_fees:
#         d = drafts.setdefault(_k(school), _blank(school))
#         mine = next((x for x in d['classFees'] if x['className'].lower() == f['className'].lower() and (not x['session'] or not f['session'] or x['session'] == f['session'])), None)
#         if mine:
#             mine['session'] = mine['session'] or f['session']
#             for kk in ('annualFee', 'monthlyFee', 'oneTimeFee', 'firstYearTotal'):
#                 if not mine[kk] and f[kk]:
#                     mine[kk] = f[kk]
#         else:
#             d['classFees'].append(f)
#     for school, im in pending_imgs:
#         d = drafts.setdefault(_k(school), _blank(school))
#         if 'data' in im:
#             d['_files'].append(im)
#         else:
#             d['images'].append(im)

#     out = []
#     for d in drafts.values():
#         seen, imgs = set(), []
#         for im in d['images']:
#             if im['url'] not in seen:
#                 seen.add(im['url'])
#                 imgs.append(im)
#         d['images'] = imgs
#         # keep one cover and one logo, rest gallery
#         for role in ('cover', 'logo'):
#             ones = [i for i in d['images'] if i['role'] == role]
#             for extra in ones[1:]:
#                 extra['role'] = 'gallery'
#         fees = d['classFees']
#         for f in fees:
#             f['session'] = f['session'] or '2027-2028'
#         if fees:
#             ann = [f['annualFee'] for f in fees if f['annualFee'] > 0]
#             if ann and not d.get('feeMin'):
#                 d['feeMin'], d['feeMax'] = min(ann), max(ann)
#         if not d.get('feeMax') and d.get('feeMin'):
#             d['feeMax'] = d['feeMin']
#         for field, label in (('city', 'city'), ('state', 'state')):
#             if not d.get(field):
#                 d['warnings'].append(f'No {label} in the files - the school will be saved as a draft; fill it in on the next screen.')
#         if d.get('state'):
#             from .states import normalize_state
#             good = normalize_state(d['state'])
#             if good:
#                 d['state'] = good
#             else:
#                 d['warnings'].append(f'"{d["state"]}" is not a recognised state - it will be saved as a draft; pick the right state on the next screen.')
#                 d['state'] = ''
#         out.append(d)
#     out.sort(key=lambda x: x['name'].lower())
#     d_skipped = skipped
#     if out:
#         out[0]['_skipped'] = d_skipped
#     return out


# def _summary(i: int, d: dict, existing: School | None) -> dict:
#     return {
#         'index': i, 'name': d['name'], 'city': d.get('city', ''), 'state': d.get('state', ''), 'type': d.get('type', ''),
#         'classes': d.get('classes', ''), 'feeMin': d.get('feeMin'), 'feeMax': d.get('feeMax'),
#         'classFees': len(d['classFees']), 'facilities': len(d.get('facilities', [])),
#         'photos': len(d['images']) + len(d['_files']),
#         'fields': sorted(k for k, v in d.items() if not k.startswith('_') and k not in ('images', 'classFees', 'warnings') and v not in (None, '', [], {})),
#         'exists': {'id': existing.pk, 'slug': existing.slug, 'name': existing.name} if existing else None,
#         'warnings': d['warnings'],
#     }


# def _find_existing(d: dict) -> School | None:
#     qs = School.objects.filter(name__iexact=d['name'])
#     if d.get('city'):
#         qs = qs.filter(city__iexact=d['city'])
#     return qs.first()


# # ----------------------------------------------------------------------------- saving
# FACILITY_ALIASES = {
#     'wifi': ('Infrastructure', 'Wi-Fi Campus'), 'smartclasses': ('Infrastructure', 'Smart Classrooms'), 'smartclassroom': ('Infrastructure', 'Smart Classrooms'),
#     'transportation': ('Infrastructure', 'Transport / Bus Service'), 'transport': ('Infrastructure', 'Transport / Bus Service'),
#     'cafeteriacanteen': ('Infrastructure', 'Cafeteria'), 'canteen': ('Infrastructure', 'Cafeteria'), 'libraryreadingroom': ('Infrastructure', 'Library'),
#     'auditoriummediaroom': ('Infrastructure', 'Auditorium'), 'boyshostel': ('Boarding', 'Hostel'), 'girlshostel': ('Boarding', 'Hostel'),
#     'cctv': ('Safety and Security', 'CCTV Surveillance'), 'medicalroom': ('Safety and Security', 'In-campus Medical Facility'),
#     'dramatheatre': ('Extra Curricular', 'Drama / Theatre'), 'drama': ('Extra Curricular', 'Drama / Theatre'), 'debate': ('Extra Curricular', 'Debate and Public Speaking'),
#     'studenttrackingapp': ('Safety and Security', 'GPS Tracked Buses'), 'gpsbustrackingapp': ('Safety and Security', 'GPS Tracked Buses'),
# }
# EXTRA_GROUPS = {'daycare': 'Other', 'meals': 'Boarding', 'picnicsandexcursion': 'Extra Curricular', 'gardening': 'Extra Curricular'}


# def _facility_rows(names: list[str]) -> list[tuple[str, str]]:
#     cat = {_k(n): (g, n) for g, ns in CATALOG.items() for n in ns}
#     rows, seen = [], set()
#     for raw in names:
#         k = _k(raw)
#         hit = cat.get(k) or FACILITY_ALIASES.get(k)
#         if not hit:
#             hit = (EXTRA_GROUPS.get(k, 'Other'), raw[:120])
#         if hit not in seen:
#             seen.add(hit)
#             rows.append(hit)
#     return rows


# FILL_KEYS = {  # draft key -> School attribute
#     'type': 'type', 'city': 'city', 'state': 'state', 'area': 'area', 'locality': 'locality', 'pincode': 'pincode', 'classes': 'classes', 'gender': 'gender',
#     'medium': 'medium', 'academicSession': 'academic_session', 'studentTeacherRatio': 'student_teacher_ratio', 'founded': 'founded',
#     'feeMin': 'fee_min', 'feeMax': 'fee_max', 'address': 'address', 'lat': 'lat', 'lng': 'lng', 'phone': 'phone', 'email': 'email', 'website': 'website',
#     'boardingType': 'boarding_type', 'affiliationNo': 'affiliation_no', 'schoolTiming': 'school_timing', 'studentCount': 'student_count',
#     'teacherCount': 'teacher_count', 'description': 'description', 'about': 'about', 'sourceUrl': 'source_url', 'social': 'social',
#     'boards': 'boards', 'highlights': 'highlights', 'languages': 'languages', 'hostel': 'hostel',
# }


# def _empty(v) -> bool:
#     return v in (None, '', [], {}, 0)


# def _save_draft(d: dict, status: str, existing: School | None, request) -> tuple[School, str]:
#     created = existing is None
#     s = existing or School(name=d['name'], status=status, type='Day School', classes='Nursery - 12', city='', state='')
#     for key, attr in FILL_KEYS.items():
#         v = d.get(key)
#         if v is None or v == '' or v == [] or v == {}:
#             continue
#         if created or _empty(getattr(s, attr, None)) or (attr == 'classes' and s.classes == 'Nursery - 12'):
#             setattr(s, attr, v)
#     if created:
#         if not s.city or not s.state:
#             s.status = 'draft'
#         if d.get('type') == 'Boarding School' and 'hostel' not in d:
#             s.hostel = True
#         s.slug = unique_slug(s.name, s.area or '', s.city or 'india')
#     s.save()

#     # class fees: add classes the school does not have yet
#     have = {(f.class_name.lower(), f.session) for f in s.class_fees.all()}
#     n = s.class_fees.count()
#     for f in d['classFees']:
#         if (f['className'].lower(), f['session']) in have:
#             continue
#         ClassFee.objects.create(school=s, class_name=f['className'], session=f['session'], annual_fee=f['annualFee'], monthly_fee=f['monthlyFee'],
#                                 one_time_fee=f['oneTimeFee'], first_year_total=f['firstYearTotal'], apply_by=f['applyBy'], min_age=f['minAge'],
#                                 admissions_open=True, sort_order=n)
#         n += 1

#     # facilities
#     names = d.get('facilities', [])
#     if names:
#         for n_, (g, name) in enumerate(_facility_rows(names)):
#             if not Facility.objects.filter(school=s, group=g, name=name).exists():
#                 Facility.objects.create(school=s, group=g, name=name, available=True, sort_order=n_)
#         s.facilities = sorted({*s.facilities, *[nm for _, nm in _facility_rows(names)]})
#         s.save()

#     # photos from links (kept as links - nothing is downloaded) and uploaded files
#     gal = Photo.objects.filter(school=s, role='gallery').exclude(status='rejected').count()
#     for im in d['images']:
#         url, role = im['url'], im['role']
#         if Photo.objects.filter(school=s, url=url).exists():
#             continue
#         if role == 'gallery':
#             if gal >= MAX_GALLERY:
#                 continue
#             gal += 1
#         Photo.objects.create(school=s, url=url, role=role, status='approved', is_cover=role == 'cover', category='Cover' if role == 'cover' else 'Other')
#         if role == 'cover' and not s.image:
#             s.image = url
#         elif role == 'logo' and not s.logo:
#             s.logo = url
#         elif role == 'gallery' and url not in s.gallery:
#             s.gallery = [*s.gallery, url]
#     if not s.image and s.gallery:
#         s.image = s.gallery[0]
#     s.save()
#     for f in d['_files']:
#         role = f['role']
#         if role == 'gallery' and Photo.objects.filter(school=s, role='gallery').exclude(status='rejected').count() >= MAX_GALLERY:
#             continue
#         data_url = f'data:{f["mime"]};base64,' + base64.b64encode(f['data']).decode()
#         add_photo(s.pk, request.me.pk, {'role': role, 'fileName': f['file'].split('/')[-1], 'data': data_url}, auto=True)
#         if role == 'gallery' and not School.objects.get(pk=s.pk).image:
#             first = Photo.objects.filter(school=s, role='gallery').order_by('id').first()
#             if first:
#                 School.objects.filter(pk=s.pk).update(image=first.url)
#     return School.objects.get(pk=s.pk), 'created' if created else 'updated'


# def run_import(request) -> tuple[list[dict], list[str]]:
#     """Reads request.FILES['files'] / request.POST and returns (rows, skipped).
#     `request.me` must be the (core) admin user performing the import - the Django admin view sets it.
#     preview -> one summary row per school found; commit -> one result row per school saved."""
#     uploads = request.FILES.getlist('files')
#     if not uploads:
#         raise ApiError(400, 'Choose at least one file (JSON, CSV, Excel, ZIP or a photo).')
#     if sum(f.size for f in uploads) > MAX_FILES_BYTES:
#         raise ApiError(413, 'Files are too large (60 MB in total at most).')
#     drafts = build_drafts([(f.name, f.read()) for f in uploads])
#     if not drafts:
#         raise ApiError(422, 'No school data or school photos were found in these files.')
#     skipped = drafts[0].pop('_skipped', [])
#     existing = [_find_existing(d) for d in drafts]
#     if (request.POST.get('mode') or 'preview') != 'commit':
#         return [_summary(i, d, existing[i]) for i, d in enumerate(drafts)], skipped
#     try:
#         pick = json.loads(request.POST.get('select') or '[]')
#     except ValueError:
#         pick = []
#     status = request.POST.get('status') if request.POST.get('status') in ('draft', 'approved', 'pending') else 'draft'
#     results = []
#     for i, d in enumerate(drafts):
#         if pick and i not in pick:
#             continue
#         try:
#             with transaction.atomic():
#                 s, what = _save_draft(d, status, existing[i], request)
#             results.append({'index': i, 'name': s.name, 'id': s.pk, 'slug': s.slug, 'result': what, 'status': s.status, 'photos': len(d['images']) + len(d['_files'])})
#         except ApiError as e:
#             results.append({'index': i, 'name': d['name'], 'result': 'failed', 'error': str(e.message if hasattr(e, 'message') else e)})
#         except Exception as e:  # one bad row must not stop the others
#             results.append({'index': i, 'name': d['name'], 'result': 'failed', 'error': str(e)[:300]})
#     audit(request.me, 'admin.school.import', 'School', 0, {'files': [f.name for f in uploads], 'results': [(x['name'], x['result']) for x in results]}, request)
#     return results, skipped












# # """Import-from-file engine for the Django admin panel (Schools -> "Import from file", super-admin only).

# # The button, page and URL live in core/admin_import.py (URL: /admin/core/school/import/). That page posts
# # multipart/form-data to this module's run_import():
# #     files   one or many: .json .csv .xlsx .zip .jpg .jpeg .png .webp
# #     mode    "preview" (default) -> parse only, nothing is saved
# #             "commit"            -> create / update the schools
# #     select  (commit) JSON list of draft indexes to import. Empty = all
# #     status  (commit) listing status for NEW schools. Default "draft"

# # How files are understood
# #     * Data files (json / csv / xlsx): every row that looks like a school becomes a draft. Rows that look like
# #       class-fee rows or image-link rows (school + image url + role) are merged into the matching school by name,
# #       so the scraper's separate files (schools.csv, class_fees.csv, direct_image_links.csv ...) can be uploaded together.
# #     * Photos (jpg / png / webp, also inside a .zip): the file name (or its folder name inside a zip) is the school name.
# #       "Doon Valley.jpg", "Doon Valley - cover.jpg", "Doon Valley logo.png", "Doon Valley/2.jpg" all work.
# #       A photo whose school is not in any data file creates a bare draft school (or is added to an existing school).
# # """
# # import base64
# # import csv
# # import io
# # import json
# # import re
# # import zipfile

# # from django.db import transaction

# # from .errors import ApiError
# # from .facility_catalog import CATALOG
# # from .helpers import slug_for
# # from .models import ClassFee, Facility, Photo, School
# # from .panel_services import audit, unique_slug
# # from .photo_service import MAX_GALLERY, add_photo, sniff_mime

# # IMG_EXT = ('.jpg', '.jpeg', '.png', '.webp')
# # MAX_FILES_BYTES = 60 * 1024 * 1024
# # ROLE_WORDS = {'cover': 'cover', 'banner': 'cover', 'hero': 'cover', 'logo': 'logo', 'gallery': 'gallery', 'photo': 'gallery', 'image': 'gallery'}


# # # ----------------------------------------------------------------------------- small coercions
# # def _k(s) -> str:
# #     return re.sub(r'[^a-z0-9]', '', str(s or '').lower())


# # def _txt(v) -> str:
# #     return '' if v is None else re.sub(r'\s+', ' ', str(v)).strip()


# # def _num(v):
# #     t = re.sub(r'[^0-9.\-]', '', _txt(v))
# #     if t in ('', '-', '.'):
# #         return None
# #     try:
# #         f = float(t)
# #     except ValueError:
# #         return None
# #     return int(f) if f.is_integer() else f


# # def _bool(v):
# #     if isinstance(v, bool):
# #         return v
# #     return _txt(v).lower() in ('true', 'yes', 'y', '1', 'available')


# # def _list(v) -> list:
# #     if v is None or v == '':
# #         return []
# #     if isinstance(v, (list, tuple)):
# #         return [_txt(x) for x in v if _txt(x)]
# #     t = str(v).strip()
# #     if t.startswith('['):
# #         try:
# #             return [_txt(x) for x in json.loads(t) if _txt(x)]
# #         except ValueError:
# #             pass
# #     return [x.strip() for x in re.split(r'[\n|;,]+', t) if x.strip()]


# # def _urls(v) -> list:
# #     return [u for u in _list(v) if re.match(r'https?://', u)]


# # def _dict(v) -> dict:
# #     if isinstance(v, dict):
# #         return {str(a): _txt(b) for a, b in v.items() if _txt(b)}
# #     t = _txt(v)
# #     if t.startswith('{'):
# #         try:
# #             return _dict(json.loads(t))
# #         except ValueError:
# #             return {}
# #     return {}


# # # header (normalised) -> draft key
# # ALIASES = {
# #     'name': 'name', 'schoolname': 'name', 'school': 'name',
# #     'type': 'type', 'schooltype': 'type', 'city': 'city', 'state': 'state', 'area': 'area', 'locality': 'locality',
# #     'pincode': 'pincode', 'pin': 'pincode', 'zip': 'pincode', 'postalcode': 'pincode',
# #     'boards': 'boards', 'board': 'boards', 'classes': 'classes', 'gender': 'gender', 'medium': 'medium',
# #     'academicsession': 'academicSession', 'studentteacherratio': 'studentTeacherRatio', 'founded': 'founded', 'foundedyear': 'founded',
# #     'feemin': 'feeMin', 'feemax': 'feeMax', 'address': 'address', 'lat': 'lat', 'latitude': 'lat', 'lng': 'lng', 'lon': 'lng', 'longitude': 'lng',
# #     'phone': 'phone', 'mobile': 'phone', 'email': 'email', 'website': 'website', 'social': 'social',
# #     'logo': 'logo', 'logourl': 'logo', 'images': 'images', 'gallery': 'images', 'photos': 'images', 'imageurls': 'images', 'image': 'cover', 'cover': 'cover', 'coverimage': 'cover',
# #     'facilities': 'facilities', 'hostel': 'hostel', 'boardingtype': 'boardingType', 'affiliationno': 'affiliationNo', 'affiliationnumber': 'affiliationNo',
# #     'schooltiming': 'schoolTiming', 'timing': 'schoolTiming', 'studentcount': 'studentCount', 'students': 'studentCount',
# #     'teachercount': 'teacherCount', 'teachers': 'teacherCount', 'rating': 'rating', 'reviews': 'reviews',
# #     'description': 'description', 'about': 'about', 'sourceurl': 'sourceUrl', 'highlights': 'highlights', 'languages': 'languages',
# # }
# # FEE_KEYS = {'classname': 'className', 'class': 'className', 'monthlyfee': 'monthly', 'annualfee': 'annual', 'onetimefee': 'oneTime',
# #             'firstyeartotal': 'firstYear', 'feesession': 'session', 'session': 'session', 'applyby': 'applyBy', 'minage': 'minAge'}
# # NUM_KEYS = {'founded', 'feeMin', 'feeMax', 'lat', 'lng', 'studentCount', 'teacherCount', 'rating', 'reviews'}
# # LIST_KEYS = {'boards', 'facilities', 'highlights', 'languages'}


# # def _school_type(v: str) -> str:
# #     t = v.lower()
# #     return 'Boarding School' if 'board' in t else 'Play School' if 'play' in t else 'Day School'


# # def _gender(v: str) -> str:
# #     t = v.lower()
# #     return 'Boys' if t.startswith('boy') or t == 'male' else 'Girls' if t.startswith('girl') or t == 'female' else 'Co-ed'


# # def _classes(v: str) -> str:
# #     """'5 - 9' -> 'Class 5 - Class 9' is not needed: the model accepts bare numbers. Just tidy the dash."""
# #     t = re.sub(r'\s*(?:class(?:es)?)\s*$', '', _txt(v), flags=re.I)
# #     return re.sub(r'\s*(?:-|–|—|\bto\b)\s*', ' - ', t, count=1) if re.search(r'\d\s*(?:-|–|—|\bto\b)\s*\d', t) else t


# # def _session(v) -> str:
# #     m = re.search(r'(20\d\d)\s*[-–/]\s*(20)?(\d\d(?:\d\d)?)', _txt(v))
# #     if not m:
# #         return ''
# #     a = m.group(1)
# #     b = m.group(3) if len(m.group(3)) == 4 else f'20{m.group(3)}'
# #     return f'{a}-{b}' if f'{a}-{b}' in ('2026-2027', '2027-2028') else ''


# # # ----------------------------------------------------------------------------- reading files
# # def _read_rows(name: str, data: bytes) -> list[dict]:
# #     low = name.lower()
# #     if low.endswith('.json'):
# #         try:
# #             j = json.loads(data.decode('utf-8-sig'))
# #         except ValueError as e:
# #             raise ApiError(422, f'{name}: not valid JSON ({e})')
# #         if isinstance(j, dict):
# #             j = next((j[k] for k in ('schools', 'data', 'items', 'results') if isinstance(j.get(k), list)), [j])
# #         return [r for r in j if isinstance(r, dict)]
# #     if low.endswith('.csv') or low.endswith('.tsv'):
# #         text = data.decode('utf-8-sig', errors='replace')
# #         delim = '\t' if low.endswith('.tsv') else (';' if text.split('\n', 1)[0].count(';') > text.split('\n', 1)[0].count(',') else ',')
# #         return [dict(r) for r in csv.DictReader(io.StringIO(text), delimiter=delim)]
# #     if low.endswith('.xlsx') or low.endswith('.xlsm'):
# #         try:
# #             from openpyxl import load_workbook
# #         except ImportError:
# #             raise ApiError(500, 'Excel import needs the "openpyxl" package (pip install openpyxl).')
# #         wb = load_workbook(io.BytesIO(data), read_only=True, data_only=True)
# #         out = []
# #         for ws in wb.worksheets:
# #             it = ws.iter_rows(values_only=True)
# #             head = next(it, None)
# #             if not head:
# #                 continue
# #             head = [_txt(h) for h in head]
# #             for row in it:
# #                 if any(c not in (None, '') for c in row):
# #                     out.append({head[i]: row[i] for i in range(min(len(head), len(row))) if head[i]})
# #         return out
# #     if low.endswith('.xls'):
# #         raise ApiError(422, f'{name}: old .xls files are not supported. Save it as .xlsx or .csv and upload again.')
# #     return []


# # def _image_identity(path: str) -> tuple[str, str]:
# #     """('School name', role) from 'Folder/School name - cover.jpg'."""
# #     parts = [p for p in re.split(r'[\\/]+', path) if p]
# #     stem = re.sub(r'\.[A-Za-z0-9]+$', '', parts[-1])
# #     role = 'gallery'
# #     m = re.search(r'[\s_\-]*\b(cover|banner|hero|logo|gallery|photo|image)\b[\s_\-]*\d*$', stem, flags=re.I)
# #     if m:
# #         role = ROLE_WORDS[m.group(1).lower()]
# #         stem = stem[:m.start()]
# #     stem = re.sub(r'[\s_\-]*\(?\d+\)?$', '', stem)  # "Doon School 2" / "Doon School (3)"
# #     if len(parts) > 1 and (not stem.strip() or re.fullmatch(r'(?i)(cover|banner|hero|logo|gallery|photo|image|img)?[\s_\-]*\d*', stem.strip())):
# #         stem = parts[-2]  # file is just "cover.jpg" or "3.jpg" inside a folder named after the school
# #     name = re.sub(r'[_]+', ' ', stem).strip(' -_')
# #     return name, role


# # # ----------------------------------------------------------------------------- building drafts
# # def _blank(name: str) -> dict:
# #     return {'name': name, 'classFees': [], 'images': [], 'warnings': [], '_files': []}


# # def _fee_from(row: dict) -> dict | None:
# #     f = {}
# #     for k, v in row.items():
# #         t = FEE_KEYS.get(_k(k))
# #         if t:
# #             f[t] = v
# #     if not f.get('className'):
# #         return None
# #     ann, mon, one, fy = _num(f.get('annual')) or 0, _num(f.get('monthly')) or 0, _num(f.get('oneTime')) or 0, _num(f.get('firstYear')) or 0
# #     return {'className': _txt(f['className']), 'session': _session(f.get('session')), 'annualFee': ann, 'monthlyFee': mon, 'oneTimeFee': one,
# #             'firstYearTotal': fy, 'applyBy': _txt(f.get('applyBy')), 'minAge': _txt(f.get('minAge')), 'open': True, 'ageAsOn': ''}


# # def _fee_from_line(row: dict) -> dict | None:
# #     """fee_lines.csv: one row per fee item (class, fee_type, frequency, amount)."""
# #     cls, amt = _txt(row.get('class') or row.get('class_name')), _num(row.get('amount'))
# #     if not cls or amt is None:
# #         return None
# #     freq = _txt(row.get('frequency')).lower()
# #     f = {'className': cls, 'session': _session(row.get('fee_session')), 'annualFee': 0, 'monthlyFee': 0, 'oneTimeFee': 0, 'firstYearTotal': 0,
# #          'applyBy': '', 'minAge': '', 'open': True, 'ageAsOn': ''}
# #     if 'month' in freq:
# #         f['monthlyFee'] = amt
# #     elif 'one' in freq:
# #         f['oneTimeFee'] = amt
# #     else:
# #         f['annualFee'] = amt
# #     return f


# # def _fees_from_columns(row: dict) -> list[dict]:
# #     """'Class 5 - annual', 'Class 5 - monthly', 'Class 5 - one-time', 'Class 5 - first year' columns of the scraper CSV."""
# #     by: dict[str, dict] = {}
# #     for k, v in row.items():
# #         m = re.fullmatch(r'\s*(.+?)\s*[-:]\s*(monthly|annual|one[- ]?time|first[- ]?year)\s*', str(k), flags=re.I)
# #         if not m or _num(v) is None:
# #             continue
# #         kind = m.group(2).lower().replace('-', '').replace(' ', '')
# #         d = by.setdefault(m.group(1), {'className': m.group(1), 'session': '', 'annualFee': 0, 'monthlyFee': 0, 'oneTimeFee': 0,
# #                                        'firstYearTotal': 0, 'applyBy': '', 'minAge': '', 'open': True, 'ageAsOn': ''})
# #         d[{'monthly': 'monthlyFee', 'annual': 'annualFee', 'onetime': 'oneTimeFee', 'firstyear': 'firstYearTotal'}[kind]] = _num(v)
# #     return list(by.values())


# # def _row_name(row: dict) -> str:
# #     for k, v in row.items():
# #         if _k(k) in ('name', 'schoolname', 'school') and _txt(v):
# #             return _txt(v)
# #     return ''


# # def _school_from(row: dict) -> dict:
# #     d = _blank(_row_name(row))
# #     for k, v in row.items():
# #         key = ALIASES.get(_k(k))
# #         if not key or v is None or v == '':
# #             continue
# #         if key == 'name':
# #             continue
# #         if key in NUM_KEYS:
# #             n = _num(v)
# #             if n is not None:
# #                 d[key] = n
# #         elif key in LIST_KEYS:
# #             d[key] = _list(v)
# #         elif key == 'hostel':
# #             d[key] = _bool(v)
# #         elif key == 'social':
# #             d[key] = _dict(v)
# #         elif key == 'images':
# #             d['images'] += [{'role': 'gallery', 'url': u} for u in _urls(v)]
# #         elif key == 'cover':
# #             d['images'] += [{'role': 'cover', 'url': u} for u in _urls(v)]
# #         elif key == 'logo':
# #             d['images'] += [{'role': 'logo', 'url': u} for u in _urls(v)]
# #         else:
# #             d[key] = _txt(v)
# #     ex = row.get('mongo_extra')
# #     if isinstance(ex, dict):
# #         d.setdefault('boardingType', _txt(ex.get('boarding_type')))
# #     nested = row.get('class_fees')
# #     if isinstance(nested, list):
# #         for r in nested:
# #             if isinstance(r, dict):
# #                 f = _fee_from({'class_name': r.get('class_name'), 'annual_fee': r.get('annual_fee'), 'monthly_fee': r.get('monthly_fee'),
# #                                'one_time_fee': r.get('one_time_fee'), 'first_year_total': r.get('first_year_total'), 'fee_session': r.get('fee_session')})
# #                 if f:
# #                     d['classFees'].append(f)
# #     d['classFees'] += _fees_from_columns(row)
# #     if isinstance(row.get('about'), str) and row.get('about') and not d.get('description'):
# #         d['description'] = _txt(row['about'])[:3000]
# #     if d.get('about') and not d.get('description'):
# #         d['description'] = _txt(d['about'])[:3000]
# #     if 'type' in d:
# #         d['type'] = _school_type(d['type'])
# #     if 'gender' in d:
# #         d['gender'] = _gender(d['gender'])
# #     if 'classes' in d:
# #         d['classes'] = _classes(d['classes'])
# #     if d.get('boardingType') and 'type' not in d and 'board' in d['boardingType'].lower():
# #         d['type'] = 'Boarding School'
# #     return d


# # def _image_row(row: dict):
# #     """A row that is only 'school + image url (+ role)'."""
# #     keys = {_k(k): v for k, v in row.items()}
# #     url = next((keys[x] for x in ('directimageurl', 'imageurl', 'url', 'link') if keys.get(x)), None)
# #     name = _txt(keys.get('school') or keys.get('schoolname') or keys.get('name'))
# #     if not (url and name and re.match(r'https?://', _txt(url))):
# #         return None
# #     if any(keys.get(x) for x in ('city', 'classes', 'address', 'phone')) and 'role' not in keys:
# #         return None
# #     role = _txt(keys.get('role')).lower()
# #     return name, {'role': role if role in ('cover', 'logo', 'gallery') else 'gallery', 'url': _txt(url)}


# # def build_drafts(files: list[tuple[str, bytes]]) -> list[dict]:
# #     expanded: list[tuple[str, bytes]] = []
# #     for name, data in files:
# #         if name.lower().endswith('.zip'):
# #             try:
# #                 with zipfile.ZipFile(io.BytesIO(data)) as z:
# #                     for i in z.infolist():
# #                         if i.is_dir() or i.filename.startswith('__MACOSX') or i.file_size > 8 * 1024 * 1024 * 4:
# #                             continue
# #                         if i.filename.lower().endswith(IMG_EXT + ('.json', '.csv', '.xlsx')):
# #                             expanded.append((i.filename, z.read(i)))
# #             except zipfile.BadZipFile:
# #                 raise ApiError(422, f'{name}: not a valid zip file')
# #         else:
# #             expanded.append((name, data))

# #     drafts: dict[str, dict] = {}
# #     pending_fees: list[tuple[str, dict]] = []
# #     pending_imgs: list[tuple[str, dict]] = []
# #     skipped: list[str] = []

# #     for name, data in expanded:
# #         low = name.lower()
# #         if low.endswith(IMG_EXT):
# #             mime = sniff_mime(data)
# #             if not mime:
# #                 skipped.append(f'{name} (not a real JPG / PNG / WebP image)')
# #                 continue
# #             if len(data) > 4 * 1024 * 1024:
# #                 skipped.append(f'{name} (larger than 4 MB)')
# #                 continue
# #             school, role = _image_identity(name)
# #             if not school:
# #                 skipped.append(f'{name} (could not read a school name from the file name)')
# #                 continue
# #             pending_imgs.append((school, {'role': role, 'file': name, 'mime': mime, 'data': data}))
# #             continue
# #         rows = _read_rows(name, data)
# #         if not rows and not low.endswith(('.json', '.csv', '.tsv', '.xlsx', '.xlsm')):
# #             skipped.append(f'{name} (unsupported file type)')
# #             continue
# #         for row in rows:
# #             ir = _image_row(row)
# #             if ir:
# #                 pending_imgs.append(ir)
# #                 continue
# #             keys = {_k(k) for k in row}
# #             if ('feetype' in keys and 'amount' in keys):
# #                 f = _fee_from_line(row)
# #                 if f:
# #                     pending_fees.append((_row_name(row), f))
# #                 continue
# #             if (keys & {'classname', 'class'}) and (keys & {'annualfee', 'monthlyfee'}) and (keys & {'school', 'schoolname', 'name'}) and 'classes' not in keys:
# #                 f = _fee_from(row)
# #                 if f:
# #                     pending_fees.append((_row_name(row), f))
# #                 continue
# #             d = _school_from(row)
# #             if not d['name']:
# #                 continue
# #             key = _k(d['name'])
# #             if key in drafts:  # same school twice: later row only fills the gaps
# #                 old = drafts[key]
# #                 for kk, vv in d.items():
# #                     if kk in ('images', 'classFees', 'warnings', '_files'):
# #                         old[kk] += vv
# #                     elif vv not in (None, '', [], {}) and old.get(kk) in (None, '', [], {}):
# #                         old[kk] = vv
# #             else:
# #                 drafts[key] = d

# #     for school, f in pending_fees:
# #         d = drafts.setdefault(_k(school), _blank(school))
# #         mine = next((x for x in d['classFees'] if x['className'].lower() == f['className'].lower() and (not x['session'] or not f['session'] or x['session'] == f['session'])), None)
# #         if mine:
# #             mine['session'] = mine['session'] or f['session']
# #             for kk in ('annualFee', 'monthlyFee', 'oneTimeFee', 'firstYearTotal'):
# #                 if not mine[kk] and f[kk]:
# #                     mine[kk] = f[kk]
# #         else:
# #             d['classFees'].append(f)
# #     for school, im in pending_imgs:
# #         d = drafts.setdefault(_k(school), _blank(school))
# #         if 'data' in im:
# #             d['_files'].append(im)
# #         else:
# #             d['images'].append(im)

# #     out = []
# #     for d in drafts.values():
# #         seen, imgs = set(), []
# #         for im in d['images']:
# #             if im['url'] not in seen:
# #                 seen.add(im['url'])
# #                 imgs.append(im)
# #         d['images'] = imgs
# #         # keep one cover and one logo, rest gallery
# #         for role in ('cover', 'logo'):
# #             ones = [i for i in d['images'] if i['role'] == role]
# #             for extra in ones[1:]:
# #                 extra['role'] = 'gallery'
# #         fees = d['classFees']
# #         for f in fees:
# #             f['session'] = f['session'] or '2027-2028'
# #         if fees:
# #             ann = [f['annualFee'] for f in fees if f['annualFee'] > 0]
# #             if ann and not d.get('feeMin'):
# #                 d['feeMin'], d['feeMax'] = min(ann), max(ann)
# #         if not d.get('feeMax') and d.get('feeMin'):
# #             d['feeMax'] = d['feeMin']
# #         for field, label in (('city', 'city'), ('state', 'state')):
# #             if not d.get(field):
# #                 d['warnings'].append(f'No {label} in the files - the school will be saved as a draft; fill it in on the next screen.')
# #         out.append(d)
# #     out.sort(key=lambda x: x['name'].lower())
# #     d_skipped = skipped
# #     if out:
# #         out[0]['_skipped'] = d_skipped
# #     return out


# # def _summary(i: int, d: dict, existing: School | None) -> dict:
# #     return {
# #         'index': i, 'name': d['name'], 'city': d.get('city', ''), 'state': d.get('state', ''), 'type': d.get('type', ''),
# #         'classes': d.get('classes', ''), 'feeMin': d.get('feeMin'), 'feeMax': d.get('feeMax'),
# #         'classFees': len(d['classFees']), 'facilities': len(d.get('facilities', [])),
# #         'photos': len(d['images']) + len(d['_files']),
# #         'fields': sorted(k for k, v in d.items() if not k.startswith('_') and k not in ('images', 'classFees', 'warnings') and v not in (None, '', [], {})),
# #         'exists': {'id': existing.pk, 'slug': existing.slug, 'name': existing.name} if existing else None,
# #         'warnings': d['warnings'],
# #     }


# # def _find_existing(d: dict) -> School | None:
# #     qs = School.objects.filter(name__iexact=d['name'])
# #     if d.get('city'):
# #         qs = qs.filter(city__iexact=d['city'])
# #     return qs.first()


# # # ----------------------------------------------------------------------------- saving
# # FACILITY_ALIASES = {
# #     'wifi': ('Infrastructure', 'Wi-Fi Campus'), 'smartclasses': ('Infrastructure', 'Smart Classrooms'), 'smartclassroom': ('Infrastructure', 'Smart Classrooms'),
# #     'transportation': ('Infrastructure', 'Transport / Bus Service'), 'transport': ('Infrastructure', 'Transport / Bus Service'),
# #     'cafeteriacanteen': ('Infrastructure', 'Cafeteria'), 'canteen': ('Infrastructure', 'Cafeteria'), 'libraryreadingroom': ('Infrastructure', 'Library'),
# #     'auditoriummediaroom': ('Infrastructure', 'Auditorium'), 'boyshostel': ('Boarding', 'Hostel'), 'girlshostel': ('Boarding', 'Hostel'),
# #     'cctv': ('Safety and Security', 'CCTV Surveillance'), 'medicalroom': ('Safety and Security', 'In-campus Medical Facility'),
# #     'dramatheatre': ('Extra Curricular', 'Drama / Theatre'), 'drama': ('Extra Curricular', 'Drama / Theatre'), 'debate': ('Extra Curricular', 'Debate and Public Speaking'),
# #     'studenttrackingapp': ('Safety and Security', 'GPS Tracked Buses'), 'gpsbustrackingapp': ('Safety and Security', 'GPS Tracked Buses'),
# # }
# # EXTRA_GROUPS = {'daycare': 'Other', 'meals': 'Boarding', 'picnicsandexcursion': 'Extra Curricular', 'gardening': 'Extra Curricular'}


# # def _facility_rows(names: list[str]) -> list[tuple[str, str]]:
# #     cat = {_k(n): (g, n) for g, ns in CATALOG.items() for n in ns}
# #     rows, seen = [], set()
# #     for raw in names:
# #         k = _k(raw)
# #         hit = cat.get(k) or FACILITY_ALIASES.get(k)
# #         if not hit:
# #             hit = (EXTRA_GROUPS.get(k, 'Other'), raw[:120])
# #         if hit not in seen:
# #             seen.add(hit)
# #             rows.append(hit)
# #     return rows


# # FILL_KEYS = {  # draft key -> School attribute
# #     'type': 'type', 'city': 'city', 'state': 'state', 'area': 'area', 'locality': 'locality', 'pincode': 'pincode', 'classes': 'classes', 'gender': 'gender',
# #     'medium': 'medium', 'academicSession': 'academic_session', 'studentTeacherRatio': 'student_teacher_ratio', 'founded': 'founded',
# #     'feeMin': 'fee_min', 'feeMax': 'fee_max', 'address': 'address', 'lat': 'lat', 'lng': 'lng', 'phone': 'phone', 'email': 'email', 'website': 'website',
# #     'boardingType': 'boarding_type', 'affiliationNo': 'affiliation_no', 'schoolTiming': 'school_timing', 'studentCount': 'student_count',
# #     'teacherCount': 'teacher_count', 'description': 'description', 'about': 'about', 'sourceUrl': 'source_url', 'social': 'social',
# #     'boards': 'boards', 'highlights': 'highlights', 'languages': 'languages', 'hostel': 'hostel',
# # }


# # def _empty(v) -> bool:
# #     return v in (None, '', [], {}, 0)


# # def _save_draft(d: dict, status: str, existing: School | None, request) -> tuple[School, str]:
# #     created = existing is None
# #     s = existing or School(name=d['name'], status=status, type='Day School', classes='Nursery - 12', city='', state='')
# #     for key, attr in FILL_KEYS.items():
# #         v = d.get(key)
# #         if v is None or v == '' or v == [] or v == {}:
# #             continue
# #         if created or _empty(getattr(s, attr, None)) or (attr == 'classes' and s.classes == 'Nursery - 12'):
# #             setattr(s, attr, v)
# #     if created:
# #         if not s.city or not s.state:
# #             s.status = 'draft'
# #         if d.get('type') == 'Boarding School' and 'hostel' not in d:
# #             s.hostel = True
# #         s.slug = unique_slug(s.name, s.area or '', s.city or 'india')
# #     s.save()

# #     # class fees: add classes the school does not have yet
# #     have = {(f.class_name.lower(), f.session) for f in s.class_fees.all()}
# #     n = s.class_fees.count()
# #     for f in d['classFees']:
# #         if (f['className'].lower(), f['session']) in have:
# #             continue
# #         ClassFee.objects.create(school=s, class_name=f['className'], session=f['session'], annual_fee=f['annualFee'], monthly_fee=f['monthlyFee'],
# #                                 one_time_fee=f['oneTimeFee'], first_year_total=f['firstYearTotal'], apply_by=f['applyBy'], min_age=f['minAge'],
# #                                 admissions_open=True, sort_order=n)
# #         n += 1

# #     # facilities
# #     names = d.get('facilities', [])
# #     if names:
# #         for n_, (g, name) in enumerate(_facility_rows(names)):
# #             if not Facility.objects.filter(school=s, group=g, name=name).exists():
# #                 Facility.objects.create(school=s, group=g, name=name, available=True, sort_order=n_)
# #         s.facilities = sorted({*s.facilities, *[nm for _, nm in _facility_rows(names)]})
# #         s.save()

# #     # photos from links (kept as links - nothing is downloaded) and uploaded files
# #     gal = Photo.objects.filter(school=s, role='gallery').exclude(status='rejected').count()
# #     for im in d['images']:
# #         url, role = im['url'], im['role']
# #         if Photo.objects.filter(school=s, url=url).exists():
# #             continue
# #         if role == 'gallery':
# #             if gal >= MAX_GALLERY:
# #                 continue
# #             gal += 1
# #         Photo.objects.create(school=s, url=url, role=role, status='approved', is_cover=role == 'cover', category='Cover' if role == 'cover' else 'Other')
# #         if role == 'cover' and not s.image:
# #             s.image = url
# #         elif role == 'logo' and not s.logo:
# #             s.logo = url
# #         elif role == 'gallery' and url not in s.gallery:
# #             s.gallery = [*s.gallery, url]
# #     if not s.image and s.gallery:
# #         s.image = s.gallery[0]
# #     s.save()
# #     for f in d['_files']:
# #         role = f['role']
# #         if role == 'gallery' and Photo.objects.filter(school=s, role='gallery').exclude(status='rejected').count() >= MAX_GALLERY:
# #             continue
# #         data_url = f'data:{f["mime"]};base64,' + base64.b64encode(f['data']).decode()
# #         add_photo(s.pk, request.me.pk, {'role': role, 'fileName': f['file'].split('/')[-1], 'data': data_url}, auto=True)
# #         if role == 'gallery' and not School.objects.get(pk=s.pk).image:
# #             first = Photo.objects.filter(school=s, role='gallery').order_by('id').first()
# #             if first:
# #                 School.objects.filter(pk=s.pk).update(image=first.url)
# #     return School.objects.get(pk=s.pk), 'created' if created else 'updated'


# # def run_import(request) -> tuple[list[dict], list[str]]:
# #     """Reads request.FILES['files'] / request.POST and returns (rows, skipped).
# #     `request.me` must be the (core) admin user performing the import - the Django admin view sets it.
# #     preview -> one summary row per school found; commit -> one result row per school saved."""
# #     uploads = request.FILES.getlist('files')
# #     if not uploads:
# #         raise ApiError(400, 'Choose at least one file (JSON, CSV, Excel, ZIP or a photo).')
# #     if sum(f.size for f in uploads) > MAX_FILES_BYTES:
# #         raise ApiError(413, 'Files are too large (60 MB in total at most).')
# #     drafts = build_drafts([(f.name, f.read()) for f in uploads])
# #     if not drafts:
# #         raise ApiError(422, 'No school data or school photos were found in these files.')
# #     skipped = drafts[0].pop('_skipped', [])
# #     existing = [_find_existing(d) for d in drafts]
# #     if (request.POST.get('mode') or 'preview') != 'commit':
# #         return [_summary(i, d, existing[i]) for i, d in enumerate(drafts)], skipped
# #     try:
# #         pick = json.loads(request.POST.get('select') or '[]')
# #     except ValueError:
# #         pick = []
# #     status = request.POST.get('status') if request.POST.get('status') in ('draft', 'approved', 'pending') else 'draft'
# #     results = []
# #     for i, d in enumerate(drafts):
# #         if pick and i not in pick:
# #             continue
# #         try:
# #             with transaction.atomic():
# #                 s, what = _save_draft(d, status, existing[i], request)
# #             results.append({'index': i, 'name': s.name, 'id': s.pk, 'slug': s.slug, 'result': what, 'status': s.status, 'photos': len(d['images']) + len(d['_files'])})
# #         except ApiError as e:
# #             results.append({'index': i, 'name': d['name'], 'result': 'failed', 'error': str(e.message if hasattr(e, 'message') else e)})
# #         except Exception as e:  # one bad row must not stop the others
# #             results.append({'index': i, 'name': d['name'], 'result': 'failed', 'error': str(e)[:300]})
# #     audit(request.me, 'admin.school.import', 'School', 0, {'files': [f.name for f in uploads], 'results': [(x['name'], x['result']) for x in results]}, request)
# #     return results, skipped

















# """Import-from-file engine for the Django admin panel (Schools -> "Import from file", super-admin only).

# The button, page and URL live in core/admin_import.py (URL: /admin/core/school/import/). That page posts
# multipart/form-data to this module's run_import():
#     files   one or many: .json .csv .xlsx .zip .jpg .jpeg .png .webp
#     mode    "preview" (default) -> parse only, nothing is saved
#             "commit"            -> create / update the schools
#     select  (commit) JSON list of draft indexes to import. Empty = all
#     status  (commit) listing status for NEW schools. Default "draft"

# How files are understood
#     * Data files (json / csv / xlsx): every row that looks like a school becomes a draft. Rows that look like
#       class-fee rows or image-link rows (school + image url + role) are merged into the matching school by name,
#       so the scraper's separate files (schools.csv, class_fees.csv, direct_image_links.csv ...) can be uploaded together.
#     * Photos (jpg / png / webp, also inside a .zip): the file name (or its folder name inside a zip) is the school name.
#       "Doon Valley.jpg", "Doon Valley - cover.jpg", "Doon Valley logo.png", "Doon Valley/2.jpg" all work.
#       A photo whose school is not in any data file creates a bare draft school (or is added to an existing school).
# """
# import base64
# import csv
# import io
# import json
# import re
# import zipfile

# from django.db import transaction

# from .errors import ApiError
# from .facility_catalog import CATALOG
# from .helpers import slug_for
# from .models import ClassFee, Facility, Photo, School
# from .panel_services import audit, unique_slug
# from .photo_service import MAX_GALLERY, add_photo, sniff_mime

# IMG_EXT = ('.jpg', '.jpeg', '.png', '.webp')
# MAX_FILES_BYTES = 60 * 1024 * 1024
# ROLE_WORDS = {'cover': 'cover', 'banner': 'cover', 'hero': 'cover', 'logo': 'logo', 'gallery': 'gallery', 'photo': 'gallery', 'image': 'gallery'}


# # ----------------------------------------------------------------------------- small coercions
# def _k(s) -> str:
#     return re.sub(r'[^a-z0-9]', '', str(s or '').lower())


# def _txt(v) -> str:
#     return '' if v is None else re.sub(r'\s+', ' ', str(v)).strip()


# def _num(v):
#     t = re.sub(r'[^0-9.\-]', '', _txt(v))
#     if t in ('', '-', '.'):
#         return None
#     try:
#         f = float(t)
#     except ValueError:
#         return None
#     return int(f) if f.is_integer() else f


# def _bool(v):
#     if isinstance(v, bool):
#         return v
#     return _txt(v).lower() in ('true', 'yes', 'y', '1', 'available')


# def _list(v) -> list:
#     if v is None or v == '':
#         return []
#     if isinstance(v, (list, tuple)):
#         return [_txt(x) for x in v if _txt(x)]
#     t = str(v).strip()
#     if t.startswith('['):
#         try:
#             return [_txt(x) for x in json.loads(t) if _txt(x)]
#         except ValueError:
#             pass
#     return [x.strip() for x in re.split(r'[\n|;,]+', t) if x.strip()]


# def _urls(v) -> list:
#     return [u for u in _list(v) if re.match(r'https?://', u)]


# def _dict(v) -> dict:
#     if isinstance(v, dict):
#         return {str(a): _txt(b) for a, b in v.items() if _txt(b)}
#     t = _txt(v)
#     if t.startswith('{'):
#         try:
#             return _dict(json.loads(t))
#         except ValueError:
#             return {}
#     return {}


# # header (normalised) -> draft key
# ALIASES = {
#     'name': 'name', 'schoolname': 'name', 'school': 'name',
#     'type': 'type', 'schooltype': 'type', 'city': 'city', 'state': 'state', 'area': 'area', 'locality': 'locality',
#     'pincode': 'pincode', 'pin': 'pincode', 'zip': 'pincode', 'postalcode': 'pincode',
#     'boards': 'boards', 'board': 'boards', 'classes': 'classes', 'gender': 'gender', 'medium': 'medium',
#     'academicsession': 'academicSession', 'studentteacherratio': 'studentTeacherRatio', 'founded': 'founded', 'foundedyear': 'founded',
#     'feemin': 'feeMin', 'feemax': 'feeMax', 'address': 'address', 'lat': 'lat', 'latitude': 'lat', 'lng': 'lng', 'lon': 'lng', 'longitude': 'lng',
#     'phone': 'phone', 'mobile': 'phone', 'email': 'email', 'website': 'website', 'social': 'social',
#     'logo': 'logo', 'logourl': 'logo', 'images': 'images', 'gallery': 'images', 'photos': 'images', 'imageurls': 'images', 'image': 'cover', 'cover': 'cover', 'coverimage': 'cover',
#     'facilities': 'facilities', 'hostel': 'hostel', 'boardingtype': 'boardingType', 'affiliationno': 'affiliationNo', 'affiliationnumber': 'affiliationNo',
#     'schooltiming': 'schoolTiming', 'timing': 'schoolTiming', 'studentcount': 'studentCount', 'students': 'studentCount',
#     'teachercount': 'teacherCount', 'teachers': 'teacherCount', 'rating': 'rating', 'reviews': 'reviews',
#     'description': 'description', 'about': 'about', 'sourceurl': 'sourceUrl', 'highlights': 'highlights', 'languages': 'languages',
# }
# FEE_KEYS = {'classname': 'className', 'class': 'className', 'monthlyfee': 'monthly', 'annualfee': 'annual', 'onetimefee': 'oneTime',
#             'firstyeartotal': 'firstYear', 'feesession': 'session', 'session': 'session', 'applyby': 'applyBy', 'minage': 'minAge'}
# NUM_KEYS = {'founded', 'feeMin', 'feeMax', 'lat', 'lng', 'studentCount', 'teacherCount', 'rating', 'reviews'}
# LIST_KEYS = {'boards', 'facilities', 'highlights', 'languages'}


# def _school_type(v: str) -> str:
#     t = v.lower()
#     return 'Boarding School' if 'board' in t else 'Play School' if 'play' in t else 'Day School'


# def _gender(v: str) -> str:
#     t = v.lower()
#     return 'Boys' if t.startswith('boy') or t == 'male' else 'Girls' if t.startswith('girl') or t == 'female' else 'Co-ed'


# def _classes(v: str) -> str:
#     """'5 - 9' -> 'Class 5 - Class 9' is not needed: the model accepts bare numbers. Just tidy the dash."""
#     t = re.sub(r'\s*(?:class(?:es)?)\s*$', '', _txt(v), flags=re.I)
#     return re.sub(r'\s*(?:-|–|—|\bto\b)\s*', ' - ', t, count=1) if re.search(r'\d\s*(?:-|–|—|\bto\b)\s*\d', t) else t


# def _session(v) -> str:
#     m = re.search(r'(20\d\d)\s*[-–/]\s*(20)?(\d\d(?:\d\d)?)', _txt(v))
#     if not m:
#         return ''
#     a = m.group(1)
#     b = m.group(3) if len(m.group(3)) == 4 else f'20{m.group(3)}'
#     return f'{a}-{b}' if f'{a}-{b}' in ('2026-2027', '2027-2028') else ''


# # ----------------------------------------------------------------------------- reading files
# def _read_rows(name: str, data: bytes) -> list[dict]:
#     low = name.lower()
#     if low.endswith('.json'):
#         try:
#             j = json.loads(data.decode('utf-8-sig'))
#         except ValueError as e:
#             raise ApiError(422, f'{name}: not valid JSON ({e})')
#         if isinstance(j, dict):
#             j = next((j[k] for k in ('schools', 'data', 'items', 'results') if isinstance(j.get(k), list)), [j])
#         return [r for r in j if isinstance(r, dict)]
#     if low.endswith('.csv') or low.endswith('.tsv'):
#         text = data.decode('utf-8-sig', errors='replace')
#         delim = '\t' if low.endswith('.tsv') else (';' if text.split('\n', 1)[0].count(';') > text.split('\n', 1)[0].count(',') else ',')
#         return [dict(r) for r in csv.DictReader(io.StringIO(text), delimiter=delim)]
#     if low.endswith('.xlsx') or low.endswith('.xlsm'):
#         try:
#             from openpyxl import load_workbook
#         except ImportError:
#             raise ApiError(500, 'Excel import needs the "openpyxl" package (pip install openpyxl).')
#         wb = load_workbook(io.BytesIO(data), read_only=True, data_only=True)
#         out = []
#         for ws in wb.worksheets:
#             it = ws.iter_rows(values_only=True)
#             head = next(it, None)
#             if not head:
#                 continue
#             head = [_txt(h) for h in head]
#             for row in it:
#                 if any(c not in (None, '') for c in row):
#                     out.append({head[i]: row[i] for i in range(min(len(head), len(row))) if head[i]})
#         return out
#     if low.endswith('.xls'):
#         raise ApiError(422, f'{name}: old .xls files are not supported. Save it as .xlsx or .csv and upload again.')
#     return []


# def _image_identity(path: str) -> tuple[str, str]:
#     """('School name', role) from 'Folder/School name - cover.jpg'."""
#     parts = [p for p in re.split(r'[\\/]+', path) if p]
#     stem = re.sub(r'\.[A-Za-z0-9]+$', '', parts[-1])
#     role = 'gallery'
#     m = re.search(r'[\s_\-]*\b(cover|banner|hero|logo|gallery|photo|image)\b[\s_\-]*\d*$', stem, flags=re.I)
#     if m:
#         role = ROLE_WORDS[m.group(1).lower()]
#         stem = stem[:m.start()]
#     stem = re.sub(r'[\s_\-]*\(?\d+\)?$', '', stem)  # "Doon School 2" / "Doon School (3)"
#     if len(parts) > 1 and (not stem.strip() or re.fullmatch(r'(?i)(cover|banner|hero|logo|gallery|photo|image|img)?[\s_\-]*\d*', stem.strip())):
#         stem = parts[-2]  # file is just "cover.jpg" or "3.jpg" inside a folder named after the school
#     name = re.sub(r'[_]+', ' ', stem).strip(' -_')
#     return name, role


# # ----------------------------------------------------------------------------- building drafts
# def _blank(name: str) -> dict:
#     return {'name': name, 'classFees': [], 'images': [], 'warnings': [], '_files': []}


# def _fee_from(row: dict) -> dict | None:
#     f = {}
#     for k, v in row.items():
#         t = FEE_KEYS.get(_k(k))
#         if t:
#             f[t] = v
#     if not f.get('className'):
#         return None
#     ann, mon, one, fy = _num(f.get('annual')) or 0, _num(f.get('monthly')) or 0, _num(f.get('oneTime')) or 0, _num(f.get('firstYear')) or 0
#     return {'className': _txt(f['className']), 'session': _session(f.get('session')), 'annualFee': ann, 'monthlyFee': mon, 'oneTimeFee': one,
#             'firstYearTotal': fy, 'applyBy': _txt(f.get('applyBy')), 'minAge': _txt(f.get('minAge')), 'open': True, 'ageAsOn': ''}


# def _fee_from_line(row: dict) -> dict | None:
#     """fee_lines.csv: one row per fee item (class, fee_type, frequency, amount)."""
#     cls, amt = _txt(row.get('class') or row.get('class_name')), _num(row.get('amount'))
#     if not cls or amt is None:
#         return None
#     freq = _txt(row.get('frequency')).lower()
#     f = {'className': cls, 'session': _session(row.get('fee_session')), 'annualFee': 0, 'monthlyFee': 0, 'oneTimeFee': 0, 'firstYearTotal': 0,
#          'applyBy': '', 'minAge': '', 'open': True, 'ageAsOn': ''}
#     if 'month' in freq:
#         f['monthlyFee'] = amt
#     elif 'one' in freq:
#         f['oneTimeFee'] = amt
#     else:
#         f['annualFee'] = amt
#     return f


# def _fees_from_columns(row: dict) -> list[dict]:
#     """'Class 5 - annual', 'Class 5 - monthly', 'Class 5 - one-time', 'Class 5 - first year' columns of the scraper CSV."""
#     by: dict[str, dict] = {}
#     for k, v in row.items():
#         m = re.fullmatch(r'\s*(.+?)\s*[-:]\s*(monthly|annual|one[- ]?time|first[- ]?year)\s*', str(k), flags=re.I)
#         if not m or _num(v) is None:
#             continue
#         kind = m.group(2).lower().replace('-', '').replace(' ', '')
#         d = by.setdefault(m.group(1), {'className': m.group(1), 'session': '', 'annualFee': 0, 'monthlyFee': 0, 'oneTimeFee': 0,
#                                        'firstYearTotal': 0, 'applyBy': '', 'minAge': '', 'open': True, 'ageAsOn': ''})
#         d[{'monthly': 'monthlyFee', 'annual': 'annualFee', 'onetime': 'oneTimeFee', 'firstyear': 'firstYearTotal'}[kind]] = _num(v)
#     return list(by.values())


# def _row_name(row: dict) -> str:
#     for k, v in row.items():
#         if _k(k) in ('name', 'schoolname', 'school') and _txt(v):
#             return _txt(v)
#     return ''


# def _school_from(row: dict) -> dict:
#     d = _blank(_row_name(row))
#     for k, v in row.items():
#         key = ALIASES.get(_k(k))
#         if not key or v is None or v == '':
#             continue
#         if key == 'name':
#             continue
#         if key in NUM_KEYS:
#             n = _num(v)
#             if n is not None:
#                 d[key] = n
#         elif key in LIST_KEYS:
#             d[key] = _list(v)
#         elif key == 'hostel':
#             d[key] = _bool(v)
#         elif key == 'social':
#             d[key] = _dict(v)
#         elif key == 'images':
#             d['images'] += [{'role': 'gallery', 'url': u} for u in _urls(v)]
#         elif key == 'cover':
#             d['images'] += [{'role': 'cover', 'url': u} for u in _urls(v)]
#         elif key == 'logo':
#             d['images'] += [{'role': 'logo', 'url': u} for u in _urls(v)]
#         else:
#             d[key] = _txt(v)
#     ex = row.get('mongo_extra')
#     if isinstance(ex, dict):
#         d.setdefault('boardingType', _txt(ex.get('boarding_type')))
#     nested = row.get('class_fees')
#     if isinstance(nested, list):
#         for r in nested:
#             if isinstance(r, dict):
#                 f = _fee_from({'class_name': r.get('class_name'), 'annual_fee': r.get('annual_fee'), 'monthly_fee': r.get('monthly_fee'),
#                                'one_time_fee': r.get('one_time_fee'), 'first_year_total': r.get('first_year_total'), 'fee_session': r.get('fee_session')})
#                 if f:
#                     d['classFees'].append(f)
#     d['classFees'] += _fees_from_columns(row)
#     if isinstance(row.get('about'), str) and row.get('about') and not d.get('description'):
#         d['description'] = _txt(row['about'])[:3000]
#     if d.get('about') and not d.get('description'):
#         d['description'] = _txt(d['about'])[:3000]
#     if 'type' in d:
#         d['type'] = _school_type(d['type'])
#     if 'gender' in d:
#         d['gender'] = _gender(d['gender'])
#     if 'classes' in d:
#         d['classes'] = _classes(d['classes'])
#     if d.get('boardingType') and 'type' not in d and 'board' in d['boardingType'].lower():
#         d['type'] = 'Boarding School'
#     return d


# def _image_row(row: dict):
#     """A row that is only 'school + image url (+ role)'."""
#     keys = {_k(k): v for k, v in row.items()}
#     url = next((keys[x] for x in ('directimageurl', 'imageurl', 'url', 'link') if keys.get(x)), None)
#     name = _txt(keys.get('school') or keys.get('schoolname') or keys.get('name'))
#     if not (url and name and re.match(r'https?://', _txt(url))):
#         return None
#     if any(keys.get(x) for x in ('city', 'classes', 'address', 'phone')) and 'role' not in keys:
#         return None
#     role = _txt(keys.get('role')).lower()
#     return name, {'role': role if role in ('cover', 'logo', 'gallery') else 'gallery', 'url': _txt(url)}


# def build_drafts(files: list[tuple[str, bytes]]) -> list[dict]:
#     expanded: list[tuple[str, bytes]] = []
#     for name, data in files:
#         if name.lower().endswith('.zip'):
#             try:
#                 with zipfile.ZipFile(io.BytesIO(data)) as z:
#                     for i in z.infolist():
#                         if i.is_dir() or i.filename.startswith('__MACOSX') or i.file_size > 8 * 1024 * 1024 * 4:
#                             continue
#                         if i.filename.lower().endswith(IMG_EXT + ('.json', '.csv', '.xlsx')):
#                             expanded.append((i.filename, z.read(i)))
#             except zipfile.BadZipFile:
#                 raise ApiError(422, f'{name}: not a valid zip file')
#         else:
#             expanded.append((name, data))

#     drafts: dict[str, dict] = {}
#     pending_fees: list[tuple[str, dict]] = []
#     pending_imgs: list[tuple[str, dict]] = []
#     skipped: list[str] = []

#     for name, data in expanded:
#         low = name.lower()
#         if low.endswith(IMG_EXT):
#             mime = sniff_mime(data)
#             if not mime:
#                 skipped.append(f'{name} (not a real JPG / PNG / WebP image)')
#                 continue
#             if len(data) > 4 * 1024 * 1024:
#                 skipped.append(f'{name} (larger than 4 MB)')
#                 continue
#             school, role = _image_identity(name)
#             if not school:
#                 skipped.append(f'{name} (could not read a school name from the file name)')
#                 continue
#             pending_imgs.append((school, {'role': role, 'file': name, 'mime': mime, 'data': data}))
#             continue
#         rows = _read_rows(name, data)
#         if not rows and not low.endswith(('.json', '.csv', '.tsv', '.xlsx', '.xlsm')):
#             skipped.append(f'{name} (unsupported file type)')
#             continue
#         for row in rows:
#             ir = _image_row(row)
#             if ir:
#                 pending_imgs.append(ir)
#                 continue
#             keys = {_k(k) for k in row}
#             if ('feetype' in keys and 'amount' in keys):
#                 f = _fee_from_line(row)
#                 if f:
#                     pending_fees.append((_row_name(row), f))
#                 continue
#             if (keys & {'classname', 'class'}) and (keys & {'annualfee', 'monthlyfee'}) and (keys & {'school', 'schoolname', 'name'}) and 'classes' not in keys:
#                 f = _fee_from(row)
#                 if f:
#                     pending_fees.append((_row_name(row), f))
#                 continue
#             d = _school_from(row)
#             if not d['name']:
#                 continue
#             key = _k(d['name'])
#             if key in drafts:  # same school twice: later row only fills the gaps
#                 old = drafts[key]
#                 for kk, vv in d.items():
#                     if kk in ('images', 'classFees', 'warnings', '_files'):
#                         old[kk] += vv
#                     elif vv not in (None, '', [], {}) and old.get(kk) in (None, '', [], {}):
#                         old[kk] = vv
#             else:
#                 drafts[key] = d

#     for school, f in pending_fees:
#         d = drafts.setdefault(_k(school), _blank(school))
#         mine = next((x for x in d['classFees'] if x['className'].lower() == f['className'].lower() and (not x['session'] or not f['session'] or x['session'] == f['session'])), None)
#         if mine:
#             mine['session'] = mine['session'] or f['session']
#             for kk in ('annualFee', 'monthlyFee', 'oneTimeFee', 'firstYearTotal'):
#                 if not mine[kk] and f[kk]:
#                     mine[kk] = f[kk]
#         else:
#             d['classFees'].append(f)
#     for school, im in pending_imgs:
#         d = drafts.setdefault(_k(school), _blank(school))
#         if 'data' in im:
#             d['_files'].append(im)
#         else:
#             d['images'].append(im)

#     out = []
#     for d in drafts.values():
#         seen, imgs = set(), []
#         for im in d['images']:
#             if im['url'] not in seen:
#                 seen.add(im['url'])
#                 imgs.append(im)
#         d['images'] = imgs
#         # keep one cover and one logo, rest gallery
#         for role in ('cover', 'logo'):
#             ones = [i for i in d['images'] if i['role'] == role]
#             for extra in ones[1:]:
#                 extra['role'] = 'gallery'
#         fees = d['classFees']
#         for f in fees:
#             f['session'] = f['session'] or '2027-2028'
#         if fees:
#             ann = [f['annualFee'] for f in fees if f['annualFee'] > 0]
#             if ann and not d.get('feeMin'):
#                 d['feeMin'], d['feeMax'] = min(ann), max(ann)
#         if not d.get('feeMax') and d.get('feeMin'):
#             d['feeMax'] = d['feeMin']
#         for field, label in (('city', 'city'), ('state', 'state')):
#             if not d.get(field):
#                 d['warnings'].append(f'No {label} in the files - the school will be saved as a draft; fill it in on the next screen.')
#         if d.get('state'):
#             from .states import normalize_state
#             good = normalize_state(d['state'])
#             if good:
#                 d['state'] = good
#             else:
#                 d['warnings'].append(f'"{d["state"]}" is not a recognised state - it will be saved as a draft; pick the right state on the next screen.')
#                 d['state'] = ''
#         out.append(d)
#     out.sort(key=lambda x: x['name'].lower())
#     d_skipped = skipped
#     if out:
#         out[0]['_skipped'] = d_skipped
#     return out


# def _summary(i: int, d: dict, existing: School | None) -> dict:
#     return {
#         'index': i, 'name': d['name'], 'city': d.get('city', ''), 'state': d.get('state', ''), 'type': d.get('type', ''),
#         'classes': d.get('classes', ''), 'feeMin': d.get('feeMin'), 'feeMax': d.get('feeMax'),
#         'classFees': len(d['classFees']), 'facilities': len(d.get('facilities', [])),
#         'photos': len(d['images']) + len(d['_files']),
#         'fields': sorted(k for k, v in d.items() if not k.startswith('_') and k not in ('images', 'classFees', 'warnings') and v not in (None, '', [], {})),
#         'exists': {'id': existing.pk, 'slug': existing.slug, 'name': existing.name} if existing else None,
#         'warnings': d['warnings'],
#     }


# def _find_existing(d: dict) -> School | None:
#     qs = School.objects.filter(name__iexact=d['name'])
#     if d.get('city'):
#         qs = qs.filter(city__iexact=d['city'])
#     return qs.first()


# # ----------------------------------------------------------------------------- saving
# FACILITY_ALIASES = {
#     'wifi': ('Infrastructure', 'Wi-Fi Campus'), 'smartclasses': ('Infrastructure', 'Smart Classrooms'), 'smartclassroom': ('Infrastructure', 'Smart Classrooms'),
#     'transportation': ('Infrastructure', 'Transport / Bus Service'), 'transport': ('Infrastructure', 'Transport / Bus Service'),
#     'cafeteriacanteen': ('Infrastructure', 'Cafeteria'), 'canteen': ('Infrastructure', 'Cafeteria'), 'libraryreadingroom': ('Infrastructure', 'Library'),
#     'auditoriummediaroom': ('Infrastructure', 'Auditorium'), 'boyshostel': ('Boarding', 'Hostel'), 'girlshostel': ('Boarding', 'Hostel'),
#     'cctv': ('Safety and Security', 'CCTV Surveillance'), 'medicalroom': ('Safety and Security', 'In-campus Medical Facility'),
#     'dramatheatre': ('Extra Curricular', 'Drama / Theatre'), 'drama': ('Extra Curricular', 'Drama / Theatre'), 'debate': ('Extra Curricular', 'Debate and Public Speaking'),
#     'studenttrackingapp': ('Safety and Security', 'GPS Tracked Buses'), 'gpsbustrackingapp': ('Safety and Security', 'GPS Tracked Buses'),
# }
# EXTRA_GROUPS = {'daycare': 'Other', 'meals': 'Boarding', 'picnicsandexcursion': 'Extra Curricular', 'gardening': 'Extra Curricular'}


# def _facility_rows(names: list[str]) -> list[tuple[str, str]]:
#     cat = {_k(n): (g, n) for g, ns in CATALOG.items() for n in ns}
#     rows, seen = [], set()
#     for raw in names:
#         k = _k(raw)
#         hit = cat.get(k) or FACILITY_ALIASES.get(k)
#         if not hit:
#             hit = (EXTRA_GROUPS.get(k, 'Other'), raw[:120])
#         if hit not in seen:
#             seen.add(hit)
#             rows.append(hit)
#     return rows


# FILL_KEYS = {  # draft key -> School attribute
#     'type': 'type', 'city': 'city', 'state': 'state', 'area': 'area', 'locality': 'locality', 'pincode': 'pincode', 'classes': 'classes', 'gender': 'gender',
#     'medium': 'medium', 'academicSession': 'academic_session', 'studentTeacherRatio': 'student_teacher_ratio', 'founded': 'founded',
#     'feeMin': 'fee_min', 'feeMax': 'fee_max', 'address': 'address', 'lat': 'lat', 'lng': 'lng', 'phone': 'phone', 'email': 'email', 'website': 'website',
#     'boardingType': 'boarding_type', 'affiliationNo': 'affiliation_no', 'schoolTiming': 'school_timing', 'studentCount': 'student_count',
#     'teacherCount': 'teacher_count', 'description': 'description', 'about': 'about', 'sourceUrl': 'source_url', 'social': 'social',
#     'boards': 'boards', 'highlights': 'highlights', 'languages': 'languages', 'hostel': 'hostel',
# }


# def _empty(v) -> bool:
#     return v in (None, '', [], {}, 0)


# def _save_draft(d: dict, status: str, existing: School | None, request) -> tuple[School, str]:
#     created = existing is None
#     s = existing or School(name=d['name'], status=status, type='Day School', classes='Nursery - 12', city='', state='')
#     for key, attr in FILL_KEYS.items():
#         v = d.get(key)
#         if v is None or v == '' or v == [] or v == {}:
#             continue
#         if created or _empty(getattr(s, attr, None)) or (attr == 'classes' and s.classes == 'Nursery - 12'):
#             setattr(s, attr, v)
#     if created:
#         if not s.city or not s.state:
#             s.status = 'draft'
#         if d.get('type') == 'Boarding School' and 'hostel' not in d:
#             s.hostel = True
#         s.slug = unique_slug(s.name, s.area or '', s.city or 'india')
#     s.save()

#     # class fees: add classes the school does not have yet
#     have = {(f.class_name.lower(), f.session) for f in s.class_fees.all()}
#     n = s.class_fees.count()
#     for f in d['classFees']:
#         if (f['className'].lower(), f['session']) in have:
#             continue
#         ClassFee.objects.create(school=s, class_name=f['className'], session=f['session'], annual_fee=f['annualFee'], monthly_fee=f['monthlyFee'],
#                                 one_time_fee=f['oneTimeFee'], first_year_total=f['firstYearTotal'], apply_by=f['applyBy'], min_age=f['minAge'],
#                                 admissions_open=True, sort_order=n)
#         n += 1

#     # facilities
#     names = d.get('facilities', [])
#     if names:
#         for n_, (g, name) in enumerate(_facility_rows(names)):
#             if not Facility.objects.filter(school=s, group=g, name=name).exists():
#                 Facility.objects.create(school=s, group=g, name=name, available=True, sort_order=n_)
#         s.facilities = sorted({*s.facilities, *[nm for _, nm in _facility_rows(names)]})
#         s.save()

#     # photos from links (kept as links - nothing is downloaded) and uploaded files
#     gal = Photo.objects.filter(school=s, role='gallery').exclude(status='rejected').count()
#     for im in d['images']:
#         url, role = im['url'], im['role']
#         if Photo.objects.filter(school=s, url=url).exists():
#             continue
#         if role == 'gallery':
#             if gal >= MAX_GALLERY:
#                 continue
#             gal += 1
#         Photo.objects.create(school=s, url=url, role=role, status='approved', is_cover=role == 'cover', category='Cover' if role == 'cover' else 'Other')
#         if role == 'cover' and not s.image:
#             s.image = url
#         elif role == 'logo' and not s.logo:
#             s.logo = url
#         elif role == 'gallery' and url not in s.gallery:
#             s.gallery = [*s.gallery, url]
#     if not s.image and s.gallery:
#         s.image = s.gallery[0]
#     s.save()
#     for f in d['_files']:
#         role = f['role']
#         if role == 'gallery' and Photo.objects.filter(school=s, role='gallery').exclude(status='rejected').count() >= MAX_GALLERY:
#             continue
#         data_url = f'data:{f["mime"]};base64,' + base64.b64encode(f['data']).decode()
#         add_photo(s.pk, request.me.pk, {'role': role, 'fileName': f['file'].split('/')[-1], 'data': data_url}, auto=True)
#         if role == 'gallery' and not School.objects.get(pk=s.pk).image:
#             first = Photo.objects.filter(school=s, role='gallery').order_by('id').first()
#             if first:
#                 School.objects.filter(pk=s.pk).update(image=first.url)
#     return School.objects.get(pk=s.pk), 'created' if created else 'updated'


# def run_import(request) -> tuple[list[dict], list[str]]:
#     """Reads request.FILES['files'] / request.POST and returns (rows, skipped).
#     `request.me` must be the (core) admin user performing the import - the Django admin view sets it.
#     preview -> one summary row per school found; commit -> one result row per school saved."""
#     uploads = request.FILES.getlist('files')
#     if not uploads:
#         raise ApiError(400, 'Choose at least one file (JSON, CSV, Excel, ZIP or a photo).')
#     if sum(f.size for f in uploads) > MAX_FILES_BYTES:
#         raise ApiError(413, 'Files are too large (60 MB in total at most).')
#     drafts = build_drafts([(f.name, f.read()) for f in uploads])
#     if not drafts:
#         raise ApiError(422, 'No school data or school photos were found in these files.')
#     skipped = drafts[0].pop('_skipped', [])
#     existing = [_find_existing(d) for d in drafts]
#     if (request.POST.get('mode') or 'preview') != 'commit':
#         return [_summary(i, d, existing[i]) for i, d in enumerate(drafts)], skipped
#     try:
#         pick = json.loads(request.POST.get('select') or '[]')
#     except ValueError:
#         pick = []
#     status = request.POST.get('status') if request.POST.get('status') in ('draft', 'approved', 'pending') else 'draft'
#     results = []
#     for i, d in enumerate(drafts):
#         if pick and i not in pick:
#             continue
#         try:
#             with transaction.atomic():
#                 s, what = _save_draft(d, status, existing[i], request)
#             results.append({'index': i, 'name': s.name, 'id': s.pk, 'slug': s.slug, 'result': what, 'status': s.status, 'photos': len(d['images']) + len(d['_files'])})
#         except ApiError as e:
#             results.append({'index': i, 'name': d['name'], 'result': 'failed', 'error': str(e.message if hasattr(e, 'message') else e)})
#         except Exception as e:  # one bad row must not stop the others
#             results.append({'index': i, 'name': d['name'], 'result': 'failed', 'error': str(e)[:300]})
#     audit(request.me, 'admin.school.import', 'School', 0, {'files': [f.name for f in uploads], 'results': [(x['name'], x['result']) for x in results]}, request)
#     return results, skipped









































"""Import-from-file engine for the Django admin panel (Schools -> "Import from file", super-admin only).

The button, page and URL live in core/admin_import.py (URL: /admin/core/school/import/). That page posts
multipart/form-data to this module's run_import():
    files   one or many: .json .csv .xlsx .zip .jpg .jpeg .png .webp
    mode    "preview" (default) -> parse only, nothing is saved
            "commit"            -> create / update the schools
    select  (commit) JSON list of draft indexes to import. Empty = all
    status  (commit) listing status for NEW schools. Default "draft"

How files are understood
    * Data files (json / csv / xlsx): every row that looks like a school becomes a draft. Rows that look like
      class-fee rows or image-link rows (school + image url + role) are merged into the matching school by name,
      so the scraper's separate files (schools.csv, class_fees.csv, direct_image_links.csv ...) can be uploaded together.
    * Photos (jpg / png / webp, also inside a .zip): the file name (or its folder name inside a zip) is the school name.
      "Doon Valley.jpg", "Doon Valley - cover.jpg", "Doon Valley logo.png", "Doon Valley/2.jpg" all work.
      A photo whose school is not in any data file creates a bare draft school (or is added to an existing school).
"""
import base64
import csv
import io
import json
import re
import zipfile

from django.db import transaction

from .errors import ApiError
from .facility_catalog import CATALOG
from .helpers import slug_for
from .models import ClassFee, Facility, Photo, School
from .panel_services import audit, unique_slug
from .photo_service import MAX_GALLERY, add_photo, sniff_mime

IMG_EXT = ('.jpg', '.jpeg', '.png', '.webp')
MAX_FILES_BYTES = 60 * 1024 * 1024
ROLE_WORDS = {'cover': 'cover', 'banner': 'cover', 'hero': 'cover', 'logo': 'logo', 'gallery': 'gallery', 'photo': 'gallery', 'image': 'gallery'}


# ----------------------------------------------------------------------------- small coercions
def _k(s) -> str:
    return re.sub(r'[^a-z0-9]', '', str(s or '').lower())


def _txt(v) -> str:
    return '' if v is None else re.sub(r'\s+', ' ', str(v)).strip()


def _num(v):
    t = re.sub(r'[^0-9.\-]', '', _txt(v))
    if t in ('', '-', '.'):
        return None
    try:
        f = float(t)
    except ValueError:
        return None
    return int(f) if f.is_integer() else f


def _bool(v):
    if isinstance(v, bool):
        return v
    return _txt(v).lower() in ('true', 'yes', 'y', '1', 'available')


def _list(v) -> list:
    if v is None or v == '':
        return []
    if isinstance(v, (list, tuple)):
        return [_txt(x) for x in v if _txt(x)]
    t = str(v).strip()
    if t.startswith('['):
        try:
            return [_txt(x) for x in json.loads(t) if _txt(x)]
        except ValueError:
            pass
    return [x.strip() for x in re.split(r'[\n|;,]+', t) if x.strip()]


def _urls(v) -> list:
    return [u for u in _list(v) if re.match(r'https?://', u)]


def _dict(v) -> dict:
    if isinstance(v, dict):
        return {str(a): _txt(b) for a, b in v.items() if _txt(b)}
    t = _txt(v)
    if t.startswith('{'):
        try:
            return _dict(json.loads(t))
        except ValueError:
            return {}
    return {}


# header (normalised) -> draft key
ALIASES = {
    'name': 'name', 'schoolname': 'name', 'school': 'name',
    'type': 'type', 'schooltype': 'type', 'city': 'city', 'state': 'state', 'area': 'area', 'locality': 'locality',
    'pincode': 'pincode', 'pin': 'pincode', 'zip': 'pincode', 'postalcode': 'pincode',
    'boards': 'boards', 'board': 'boards', 'classes': 'classes', 'gender': 'gender', 'medium': 'medium',
    'academicsession': 'academicSession', 'studentteacherratio': 'studentTeacherRatio', 'founded': 'founded', 'foundedyear': 'founded',
    'feemin': 'feeMin', 'feemax': 'feeMax', 'address': 'address', 'lat': 'lat', 'latitude': 'lat', 'lng': 'lng', 'lon': 'lng', 'longitude': 'lng',
    'phone': 'phone', 'mobile': 'phone', 'email': 'email', 'website': 'website', 'social': 'social',
    'logo': 'logo', 'logourl': 'logo', 'images': 'images', 'gallery': 'images', 'photos': 'images', 'imageurls': 'images', 'image': 'cover', 'cover': 'cover', 'coverimage': 'cover',
    'facilities': 'facilities', 'hostel': 'hostel', 'boardingtype': 'boardingType', 'affiliationno': 'affiliationNo', 'affiliationnumber': 'affiliationNo',
    'schooltiming': 'schoolTiming', 'timing': 'schoolTiming', 'studentcount': 'studentCount', 'students': 'studentCount',
    'teachercount': 'teacherCount', 'teachers': 'teacherCount', 'rating': 'rating', 'reviews': 'reviews',
    'description': 'description', 'about': 'about', 'sourceurl': 'sourceUrl', 'highlights': 'highlights', 'languages': 'languages',
}
FEE_KEYS = {'classname': 'className', 'class': 'className', 'monthlyfee': 'monthly', 'annualfee': 'annual', 'onetimefee': 'oneTime',
            'firstyeartotal': 'firstYear', 'feesession': 'session', 'session': 'session', 'applyby': 'applyBy', 'minage': 'minAge'}
NUM_KEYS = {'founded', 'feeMin', 'feeMax', 'lat', 'lng', 'studentCount', 'teacherCount', 'rating', 'reviews'}
LIST_KEYS = {'boards', 'facilities', 'highlights', 'languages'}


def _school_type(v: str) -> str:
    t = v.lower()
    return 'Boarding School' if 'board' in t else 'Play School' if 'play' in t else 'Day School'


def _gender(v: str) -> str:
    t = v.lower()
    return 'Boys' if t.startswith('boy') or t == 'male' else 'Girls' if t.startswith('girl') or t == 'female' else 'Co-ed'


def _classes(v: str) -> str:
    """'5 - 9' -> 'Class 5 - Class 9' is not needed: the model accepts bare numbers. Just tidy the dash."""
    t = re.sub(r'\s*(?:class(?:es)?)\s*$', '', _txt(v), flags=re.I)
    return re.sub(r'\s*(?:-|–|—|\bto\b)\s*', ' - ', t, count=1) if re.search(r'\d\s*(?:-|–|—|\bto\b)\s*\d', t) else t


def _session(v) -> str:
    m = re.search(r'(20\d\d)\s*[-–/]\s*(20)?(\d\d(?:\d\d)?)', _txt(v))
    if not m:
        return ''
    a = m.group(1)
    b = m.group(3) if len(m.group(3)) == 4 else f'20{m.group(3)}'
    return f'{a}-{b}' if f'{a}-{b}' in ('2026-2027', '2027-2028') else ''


# ----------------------------------------------------------------------------- reading files
def _read_rows(name: str, data: bytes) -> list[dict]:
    low = name.lower()
    if low.endswith('.json'):
        try:
            j = json.loads(data.decode('utf-8-sig'))
        except ValueError as e:
            raise ApiError(422, f'{name}: not valid JSON ({e})')
        if isinstance(j, dict):
            j = next((j[k] for k in ('schools', 'data', 'items', 'results') if isinstance(j.get(k), list)), [j])
        return [r for r in j if isinstance(r, dict)]
    if low.endswith('.csv') or low.endswith('.tsv'):
        text = data.decode('utf-8-sig', errors='replace')
        delim = '\t' if low.endswith('.tsv') else (';' if text.split('\n', 1)[0].count(';') > text.split('\n', 1)[0].count(',') else ',')
        return [dict(r) for r in csv.DictReader(io.StringIO(text), delimiter=delim)]
    if low.endswith('.xlsx') or low.endswith('.xlsm'):
        try:
            from openpyxl import load_workbook
        except ImportError:
            raise ApiError(500, 'Excel import needs the "openpyxl" package (pip install openpyxl).')
        wb = load_workbook(io.BytesIO(data), read_only=True, data_only=True)
        out = []
        for ws in wb.worksheets:
            it = ws.iter_rows(values_only=True)
            head = next(it, None)
            if not head:
                continue
            head = [_txt(h) for h in head]
            for row in it:
                if any(c not in (None, '') for c in row):
                    out.append({head[i]: row[i] for i in range(min(len(head), len(row))) if head[i]})
        return out
    if low.endswith('.xls'):
        raise ApiError(422, f'{name}: old .xls files are not supported. Save it as .xlsx or .csv and upload again.')
    return []


def _image_identity(path: str) -> tuple[str, str]:
    """('School name', role) from 'Folder/School name - cover.jpg'."""
    parts = [p for p in re.split(r'[\\/]+', path) if p]
    stem = re.sub(r'\.[A-Za-z0-9]+$', '', parts[-1])
    role = 'gallery'
    m = re.search(r'[\s_\-]*\b(cover|banner|hero|logo|gallery|photo|image)\b[\s_\-]*\d*$', stem, flags=re.I)
    if m:
        role = ROLE_WORDS[m.group(1).lower()]
        stem = stem[:m.start()]
    stem = re.sub(r'[\s_\-]*\(?\d+\)?$', '', stem)  # "Doon School 2" / "Doon School (3)"
    if len(parts) > 1 and (not stem.strip() or re.fullmatch(r'(?i)(cover|banner|hero|logo|gallery|photo|image|img)?[\s_\-]*\d*', stem.strip())):
        stem = parts[-2]  # file is just "cover.jpg" or "3.jpg" inside a folder named after the school
    name = re.sub(r'[_]+', ' ', stem).strip(' -_')
    return name, role


# ----------------------------------------------------------------------------- building drafts
def _blank(name: str) -> dict:
    return {'name': name, 'classFees': [], 'images': [], 'warnings': [], '_files': []}


def _fee_from(row: dict) -> dict | None:
    f = {}
    for k, v in row.items():
        t = FEE_KEYS.get(_k(k))
        if t:
            f[t] = v
    if not f.get('className'):
        return None
    ann, mon, one, fy = _num(f.get('annual')) or 0, _num(f.get('monthly')) or 0, _num(f.get('oneTime')) or 0, _num(f.get('firstYear')) or 0
    return {'className': _txt(f['className']), 'session': _session(f.get('session')), 'annualFee': ann, 'monthlyFee': mon, 'oneTimeFee': one,
            'firstYearTotal': fy, 'applyBy': _txt(f.get('applyBy')), 'minAge': _txt(f.get('minAge')), 'open': True, 'ageAsOn': ''}


def _fee_from_line(row: dict) -> dict | None:
    """fee_lines.csv: one row per fee item (class, fee_type, frequency, amount)."""
    cls, amt = _txt(row.get('class') or row.get('class_name')), _num(row.get('amount'))
    if not cls or amt is None:
        return None
    freq = _txt(row.get('frequency')).lower()
    f = {'className': cls, 'session': _session(row.get('fee_session')), 'annualFee': 0, 'monthlyFee': 0, 'oneTimeFee': 0, 'firstYearTotal': 0,
         'applyBy': '', 'minAge': '', 'open': True, 'ageAsOn': ''}
    if 'month' in freq:
        f['monthlyFee'] = amt
    elif 'one' in freq:
        f['oneTimeFee'] = amt
    else:
        f['annualFee'] = amt
    return f


def _fees_from_columns(row: dict) -> list[dict]:
    """'Class 5 - annual', 'Class 5 - monthly', 'Class 5 - one-time', 'Class 5 - first year' columns of the scraper CSV."""
    by: dict[str, dict] = {}
    for k, v in row.items():
        m = re.fullmatch(r'\s*(.+?)\s*[-:]\s*(monthly|annual|one[- ]?time|first[- ]?year)\s*', str(k), flags=re.I)
        if not m or _num(v) is None:
            continue
        kind = m.group(2).lower().replace('-', '').replace(' ', '')
        d = by.setdefault(m.group(1), {'className': m.group(1), 'session': '', 'annualFee': 0, 'monthlyFee': 0, 'oneTimeFee': 0,
                                       'firstYearTotal': 0, 'applyBy': '', 'minAge': '', 'open': True, 'ageAsOn': ''})
        d[{'monthly': 'monthlyFee', 'annual': 'annualFee', 'onetime': 'oneTimeFee', 'firstyear': 'firstYearTotal'}[kind]] = _num(v)
    return list(by.values())


def _identity(name, city='', pincode='') -> str:
    """Key that tells two schools apart. Name alone is not enough: 'The Indian Public School' exists in several cities."""
    return '|'.join((_k(name), _k(city), _k(pincode)))


def _row_place(row: dict) -> tuple[str, str]:
    """(city, pincode) of a raw row, '' when the file has no such column."""
    city = pin = ''
    for k, v in row.items():
        a = ALIASES.get(_k(k))
        if a == 'city' and _txt(v):
            city = _txt(v)
        elif a == 'pincode' and _txt(v):
            pin = _txt(v)
    return city, pin


def _row_name(row: dict) -> str:
    for k, v in row.items():
        if _k(k) in ('name', 'schoolname', 'school') and _txt(v):
            return _txt(v)
    return ''


def _school_from(row: dict) -> dict:
    d = _blank(_row_name(row))
    for k, v in row.items():
        key = ALIASES.get(_k(k))
        if not key or v is None or v == '':
            continue
        if key == 'name':
            continue
        if key in NUM_KEYS:
            n = _num(v)
            if n is not None:
                d[key] = n
        elif key in LIST_KEYS:
            d[key] = _list(v)
        elif key == 'hostel':
            d[key] = _bool(v)
        elif key == 'social':
            d[key] = _dict(v)
        elif key == 'images':
            d['images'] += [{'role': 'gallery', 'url': u} for u in _urls(v)]
        elif key == 'cover':
            d['images'] += [{'role': 'cover', 'url': u} for u in _urls(v)]
        elif key == 'logo':
            d['images'] += [{'role': 'logo', 'url': u} for u in _urls(v)]
        else:
            d[key] = _txt(v)
    ex = row.get('mongo_extra')
    if isinstance(ex, dict):
        d.setdefault('boardingType', _txt(ex.get('boarding_type')))
    nested = row.get('class_fees')
    if isinstance(nested, list):
        for r in nested:
            if isinstance(r, dict):
                f = _fee_from({'class_name': r.get('class_name'), 'annual_fee': r.get('annual_fee'), 'monthly_fee': r.get('monthly_fee'),
                               'one_time_fee': r.get('one_time_fee'), 'first_year_total': r.get('first_year_total'), 'fee_session': r.get('fee_session')})
                if f:
                    d['classFees'].append(f)
    d['classFees'] += _fees_from_columns(row)
    if isinstance(row.get('about'), str) and row.get('about') and not d.get('description'):
        d['description'] = _txt(row['about'])[:3000]
    if d.get('about') and not d.get('description'):
        d['description'] = _txt(d['about'])[:3000]
    if 'type' in d:
        d['type'] = _school_type(d['type'])
    if 'gender' in d:
        d['gender'] = _gender(d['gender'])
    if 'classes' in d:
        d['classes'] = _classes(d['classes'])
    if d.get('boardingType') and 'type' not in d and 'board' in d['boardingType'].lower():
        d['type'] = 'Boarding School'
    return d


def _image_row(row: dict):
    """A row that is only 'school + image url (+ role)'."""
    keys = {_k(k): v for k, v in row.items()}
    url = next((keys[x] for x in ('directimageurl', 'imageurl', 'url', 'link') if keys.get(x)), None)
    name = _txt(keys.get('school') or keys.get('schoolname') or keys.get('name'))
    if not (url and name and re.match(r'https?://', _txt(url))):
        return None
    if any(keys.get(x) for x in ('city', 'classes', 'address', 'phone')) and 'role' not in keys:
        return None
    role = _txt(keys.get('role')).lower()
    return name, {'role': role if role in ('cover', 'logo', 'gallery') else 'gallery', 'url': _txt(url)}


def build_drafts(files: list[tuple[str, bytes]]) -> list[dict]:
    expanded: list[tuple[str, bytes]] = []
    for name, data in files:
        if name.lower().endswith('.zip'):
            try:
                with zipfile.ZipFile(io.BytesIO(data)) as z:
                    for i in z.infolist():
                        if i.is_dir() or i.filename.startswith('__MACOSX') or i.file_size > 8 * 1024 * 1024 * 4:
                            continue
                        if i.filename.lower().endswith(IMG_EXT + ('.json', '.csv', '.xlsx')):
                            expanded.append((i.filename, z.read(i)))
            except zipfile.BadZipFile:
                raise ApiError(422, f'{name}: not a valid zip file')
        else:
            expanded.append((name, data))

    drafts: dict[str, dict] = {}
    pending_fees: list[tuple[str, dict]] = []
    pending_imgs: list[tuple[str, dict]] = []
    skipped: list[str] = []

    for name, data in expanded:
        low = name.lower()
        if low.endswith(IMG_EXT):
            mime = sniff_mime(data)
            if not mime:
                skipped.append(f'{name} (not a real JPG / PNG / WebP image)')
                continue
            if len(data) > 4 * 1024 * 1024:
                skipped.append(f'{name} (larger than 4 MB)')
                continue
            school, role = _image_identity(name)
            if not school:
                skipped.append(f'{name} (could not read a school name from the file name)')
                continue
            pending_imgs.append((school, {'role': role, 'file': name, 'mime': mime, 'data': data}))
            continue
        rows = _read_rows(name, data)
        if not rows and not low.endswith(('.json', '.csv', '.tsv', '.xlsx', '.xlsm')):
            skipped.append(f'{name} (unsupported file type)')
            continue
        for row in rows:
            ir = _image_row(row)
            if ir:
                pending_imgs.append(ir)
                continue
            keys = {_k(k) for k in row}
            if ('feetype' in keys and 'amount' in keys):
                f = _fee_from_line(row)
                if f:
                    pending_fees.append((_row_name(row), f, *_row_place(row)))
                continue
            if (keys & {'classname', 'class'}) and (keys & {'annualfee', 'monthlyfee'}) and (keys & {'school', 'schoolname', 'name'}) and 'classes' not in keys:
                f = _fee_from(row)
                if f:
                    pending_fees.append((_row_name(row), f, *_row_place(row)))
                continue
            d = _school_from(row)
            if not d['name']:
                continue
            key = _identity(d['name'], d.get('city', ''), d.get('pincode', ''))
            if key in drafts:  # exactly the same school (name + city + pincode) twice: later row only fills the gaps
                old = drafts[key]
                for kk, vv in d.items():
                    if kk in ('images', 'classFees', 'warnings', '_files'):
                        old[kk] += vv
                    elif vv not in (None, '', [], {}) and old.get(kk) in (None, '', [], {}):
                        old[kk] = vv
            else:
                drafts[key] = d

    def _target(school: str, city: str = '', pincode: str = '') -> dict:
        """Draft a fee / photo row belongs to. Several schools can share a name, so use city / pincode when the row has them."""
        same = [x for x in drafts.values() if _k(x['name']) == _k(school)]
        if city:
            same = [x for x in same if _k(x.get('city', '')) == _k(city)] or same
        if pincode:
            same = [x for x in same if _k(x.get('pincode', '')) == _k(pincode)] or same
        if not same:
            d0 = _blank(school)
            drafts[_identity(school, city, pincode)] = d0
            return d0
        if len(same) > 1:
            same[0]['warnings'].append(f'"{school}" matches {len(same)} schools in the files; some fee / photo rows had no city or pincode, so they were added to this one - check it.')
        return same[0]

    for school, f, city, pincode in pending_fees:
        d = _target(school, city, pincode)
        mine = next((x for x in d['classFees'] if x['className'].lower() == f['className'].lower() and (not x['session'] or not f['session'] or x['session'] == f['session'])), None)
        if mine:
            mine['session'] = mine['session'] or f['session']
            for kk in ('annualFee', 'monthlyFee', 'oneTimeFee', 'firstYearTotal'):
                if not mine[kk] and f[kk]:
                    mine[kk] = f[kk]
        else:
            d['classFees'].append(f)
    for school, im in pending_imgs:
        d = _target(school)
        if 'data' in im:
            d['_files'].append(im)
        else:
            d['images'].append(im)

    out = []
    for d in drafts.values():
        seen, imgs = set(), []
        for im in d['images']:
            if im['url'] not in seen:
                seen.add(im['url'])
                imgs.append(im)
        d['images'] = imgs
        # keep one cover and one logo, rest gallery
        for role in ('cover', 'logo'):
            ones = [i for i in d['images'] if i['role'] == role]
            for extra in ones[1:]:
                extra['role'] = 'gallery'
        fees = d['classFees']
        for f in fees:
            f['session'] = f['session'] or '2027-2028'
        if fees:
            ann = [f['annualFee'] for f in fees if f['annualFee'] > 0]
            if ann and not d.get('feeMin'):
                d['feeMin'], d['feeMax'] = min(ann), max(ann)
        if not d.get('feeMax') and d.get('feeMin'):
            d['feeMax'] = d['feeMin']
        for field, label in (('city', 'city'), ('state', 'state')):
            if not d.get(field):
                d['warnings'].append(f'No {label} in the files - the school will be saved as a draft; fill it in on the next screen.')
        if d.get('state'):
            from .states import normalize_state
            good = normalize_state(d['state'])
            if good:
                d['state'] = good
            else:
                d['warnings'].append(f'"{d["state"]}" is not a recognised state - it will be saved as a draft; pick the right state on the next screen.')
                d['state'] = ''
        out.append(d)
    out.sort(key=lambda x: x['name'].lower())
    d_skipped = skipped
    if out:
        out[0]['_skipped'] = d_skipped
    return out


def _summary(i: int, d: dict, existing: School | None) -> dict:
    return {
        'index': i, 'name': d['name'], 'city': d.get('city', ''), 'state': d.get('state', ''), 'type': d.get('type', ''),
        'classes': d.get('classes', ''), 'feeMin': d.get('feeMin'), 'feeMax': d.get('feeMax'),
        'classFees': len(d['classFees']), 'facilities': len(d.get('facilities', [])),
        'photos': len(d['images']) + len(d['_files']),
        'fields': sorted(k for k, v in d.items() if not k.startswith('_') and k not in ('images', 'classFees', 'warnings') and v not in (None, '', [], {})),
        'exists': {'id': existing.pk, 'slug': existing.slug, 'name': existing.name} if existing else None,
        'warnings': d['warnings'],
    }


def _find_existing(d: dict) -> School | None:
    qs = School.objects.filter(name__iexact=d['name'])
    if d.get('city'):
        qs = qs.filter(city__iexact=d['city'])
    if d.get('pincode'):
        # same name + same city can still be two schools (e.g. two 'Tiruchy Public School' branches) - tell them apart by pincode
        exact = qs.filter(pincode=str(d['pincode'])).first()
        return exact or qs.filter(pincode='').first()
    return qs.first()


# ----------------------------------------------------------------------------- saving
FACILITY_ALIASES = {
    'wifi': ('Infrastructure', 'Wi-Fi Campus'), 'smartclasses': ('Infrastructure', 'Smart Classrooms'), 'smartclassroom': ('Infrastructure', 'Smart Classrooms'),
    'transportation': ('Infrastructure', 'Transport / Bus Service'), 'transport': ('Infrastructure', 'Transport / Bus Service'),
    'cafeteriacanteen': ('Infrastructure', 'Cafeteria'), 'canteen': ('Infrastructure', 'Cafeteria'), 'libraryreadingroom': ('Infrastructure', 'Library'),
    'auditoriummediaroom': ('Infrastructure', 'Auditorium'), 'boyshostel': ('Boarding', 'Hostel'), 'girlshostel': ('Boarding', 'Hostel'),
    'cctv': ('Safety and Security', 'CCTV Surveillance'), 'medicalroom': ('Safety and Security', 'In-campus Medical Facility'),
    'dramatheatre': ('Extra Curricular', 'Drama / Theatre'), 'drama': ('Extra Curricular', 'Drama / Theatre'), 'debate': ('Extra Curricular', 'Debate and Public Speaking'),
    'studenttrackingapp': ('Safety and Security', 'GPS Tracked Buses'), 'gpsbustrackingapp': ('Safety and Security', 'GPS Tracked Buses'),
}
EXTRA_GROUPS = {'daycare': 'Other', 'meals': 'Boarding', 'picnicsandexcursion': 'Extra Curricular', 'gardening': 'Extra Curricular'}


def _facility_rows(names: list[str]) -> list[tuple[str, str]]:
    cat = {_k(n): (g, n) for g, ns in CATALOG.items() for n in ns}
    rows, seen = [], set()
    for raw in names:
        k = _k(raw)
        hit = cat.get(k) or FACILITY_ALIASES.get(k)
        if not hit:
            hit = (EXTRA_GROUPS.get(k, 'Other'), raw[:120])
        if hit not in seen:
            seen.add(hit)
            rows.append(hit)
    return rows


FILL_KEYS = {  # draft key -> School attribute
    'type': 'type', 'city': 'city', 'state': 'state', 'area': 'area', 'locality': 'locality', 'pincode': 'pincode', 'classes': 'classes', 'gender': 'gender',
    'medium': 'medium', 'academicSession': 'academic_session', 'studentTeacherRatio': 'student_teacher_ratio', 'founded': 'founded',
    'feeMin': 'fee_min', 'feeMax': 'fee_max', 'address': 'address', 'lat': 'lat', 'lng': 'lng', 'phone': 'phone', 'email': 'email', 'website': 'website',
    'boardingType': 'boarding_type', 'affiliationNo': 'affiliation_no', 'schoolTiming': 'school_timing', 'studentCount': 'student_count',
    'teacherCount': 'teacher_count', 'description': 'description', 'about': 'about', 'sourceUrl': 'source_url', 'social': 'social',
    'boards': 'boards', 'highlights': 'highlights', 'languages': 'languages', 'hostel': 'hostel',
}


def _empty(v) -> bool:
    return v in (None, '', [], {}, 0)


def _save_draft(d: dict, status: str, existing: School | None, request) -> tuple[School, str]:
    created = existing is None
    s = existing or School(name=d['name'], status=status, type='Day School', classes='Nursery - 12', city='', state='')
    for key, attr in FILL_KEYS.items():
        v = d.get(key)
        if v is None or v == '' or v == [] or v == {}:
            continue
        if created or _empty(getattr(s, attr, None)) or (attr == 'classes' and s.classes == 'Nursery - 12'):
            setattr(s, attr, v)
    if created:
        if not s.city or not s.state:
            s.status = 'draft'
        if d.get('type') == 'Boarding School' and 'hostel' not in d:
            s.hostel = True
        s.slug = unique_slug(s.name, s.area or '', s.city or 'india')
    s.save()

    # class fees: add classes the school does not have yet
    have = {(f.class_name.lower(), f.session) for f in s.class_fees.all()}
    n = s.class_fees.count()
    for f in d['classFees']:
        if (f['className'].lower(), f['session']) in have:
            continue
        ClassFee.objects.create(school=s, class_name=f['className'], session=f['session'], annual_fee=f['annualFee'], monthly_fee=f['monthlyFee'],
                                one_time_fee=f['oneTimeFee'], first_year_total=f['firstYearTotal'], apply_by=f['applyBy'], min_age=f['minAge'],
                                admissions_open=True, sort_order=n)
        n += 1

    # facilities
    names = d.get('facilities', [])
    if names:
        for n_, (g, name) in enumerate(_facility_rows(names)):
            if not Facility.objects.filter(school=s, group=g, name=name).exists():
                Facility.objects.create(school=s, group=g, name=name, available=True, sort_order=n_)
        s.facilities = sorted({*s.facilities, *[nm for _, nm in _facility_rows(names)]})
        s.save()

    # photos from links (kept as links - nothing is downloaded) and uploaded files
    gal = Photo.objects.filter(school=s, role='gallery').exclude(status='rejected').count()
    for im in d['images']:
        url, role = im['url'], im['role']
        if Photo.objects.filter(school=s, url=url).exists():
            continue
        if role == 'gallery':
            if gal >= MAX_GALLERY:
                continue
            gal += 1
        Photo.objects.create(school=s, url=url, role=role, status='approved', is_cover=role == 'cover', category='Cover' if role == 'cover' else 'Other')
        if role == 'cover' and not s.image:
            s.image = url
        elif role == 'logo' and not s.logo:
            s.logo = url
        elif role == 'gallery' and url not in s.gallery:
            s.gallery = [*s.gallery, url]
    if not s.image and s.gallery:
        s.image = s.gallery[0]
    s.save()
    for f in d['_files']:
        role = f['role']
        if role == 'gallery' and Photo.objects.filter(school=s, role='gallery').exclude(status='rejected').count() >= MAX_GALLERY:
            continue
        data_url = f'data:{f["mime"]};base64,' + base64.b64encode(f['data']).decode()
        add_photo(s.pk, request.me.pk, {'role': role, 'fileName': f['file'].split('/')[-1], 'data': data_url}, auto=True)
        if role == 'gallery' and not School.objects.get(pk=s.pk).image:
            first = Photo.objects.filter(school=s, role='gallery').order_by('id').first()
            if first:
                School.objects.filter(pk=s.pk).update(image=first.url)
    return School.objects.get(pk=s.pk), 'created' if created else 'updated'


def run_import(request) -> tuple[list[dict], list[str]]:
    """Reads request.FILES['files'] / request.POST and returns (rows, skipped).
    `request.me` must be the (core) admin user performing the import - the Django admin view sets it.
    preview -> one summary row per school found; commit -> one result row per school saved."""
    uploads = request.FILES.getlist('files')
    if not uploads:
        raise ApiError(400, 'Choose at least one file (JSON, CSV, Excel, ZIP or a photo).')
    if sum(f.size for f in uploads) > MAX_FILES_BYTES:
        raise ApiError(413, 'Files are too large (60 MB in total at most).')
    drafts = build_drafts([(f.name, f.read()) for f in uploads])
    if not drafts:
        raise ApiError(422, 'No school data or school photos were found in these files.')
    skipped = drafts[0].pop('_skipped', [])
    existing = [_find_existing(d) for d in drafts]
    if (request.POST.get('mode') or 'preview') != 'commit':
        return [_summary(i, d, existing[i]) for i, d in enumerate(drafts)], skipped
    try:
        pick = json.loads(request.POST.get('select') or '[]')
    except ValueError:
        pick = []
    status = request.POST.get('status') if request.POST.get('status') in ('draft', 'approved', 'pending') else 'draft'
    results = []
    for i, d in enumerate(drafts):
        if pick and i not in pick:
            continue
        try:
            with transaction.atomic():
                s, what = _save_draft(d, status, existing[i], request)
            results.append({'index': i, 'name': s.name, 'id': s.pk, 'slug': s.slug, 'result': what, 'status': s.status, 'photos': len(d['images']) + len(d['_files'])})
        except ApiError as e:
            results.append({'index': i, 'name': d['name'], 'result': 'failed', 'error': str(e.message if hasattr(e, 'message') else e)})
        except Exception as e:  # one bad row must not stop the others
            results.append({'index': i, 'name': d['name'], 'result': 'failed', 'error': str(e)[:300]})
    audit(request.me, 'admin.school.import', 'School', 0, {'files': [f.name for f in uploads], 'results': [(x['name'], x['result']) for x in results]}, request)
    return results, skipped