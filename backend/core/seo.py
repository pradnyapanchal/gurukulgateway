# # """Dynamic SEO metadata engine: variables, template validation + rendering, school selection, bulk operations, history.
# # Pure helpers (top half) have no database access, so they can be unit-tested on their own."""
# # import difflib
# # import json
# # import logging
# # import os
# # import re
# # import urllib.request
# # import uuid
# # from collections import Counter
# # from dataclasses import asdict, dataclass, fields, replace
# # from types import SimpleNamespace

# # log = logging.getLogger('core')

# # # ----------------------------------------------------------------------------- variables + limits
# # VARIABLES = {  # name -> (label shown in the editor, getter)
# #     'school_name': ('School name', lambda s: s.name),
# #     'school_branch_name': ('Branch name', lambda s: s.branch_name),
# #     'city': ('City', lambda s: s.city),
# #     'state': ('State', lambda s: s.state),
# #     'school_type': ('School type (Day / Boarding / Play)', lambda s: s.type),
# #     'school_board': ('Board(s), e.g. CBSE, ICSE', lambda s: ', '.join(s.boards or [])),
# #     'classes_offered': ('Classes offered, e.g. Nursery - 12', lambda s: s.classes),
# #     'admission_session': ('Admission session, e.g. 2027-28', lambda s: getattr(s, 'academic_session', None) or getattr(s, 'session', None)),
# # }
# # FALLBACKS = {'school_name': 'School', 'school_type': 'School'}  # every other missing value becomes empty and the sentence is tidied
# # TITLE_WARN, TITLE_MAX = 60, 120
# # DESC_WARN, DESC_MAX = 160, 320
# # TEMPLATE_MAX = 600
# # BUILTIN = SimpleNamespace(
# #     pk=None, name='Built-in default', is_default=True, active=True, scope={}, priority=0,
# #     title_template='{school_name} in {city}, {state} | GurukulGateway',
# #     description_template='Explore {school_name} in {city}, {state}, including school facilities, classes, and admission information.')
# # _PLACEHOLDER = re.compile(r'\{([^{}]*)\}')
# # SCOPE_KEYS = ('state', 'city', 'type', 'board')


# # def validate_template(text: str, label: str = 'Template') -> list[str]:
# #     """Empty list = valid. Unknown variables and broken braces are errors, so a placeholder can never reach a public page."""
# #     errors: list[str] = []
# #     text = text or ''
# #     if not text.strip():
# #         return [f'{label} is empty.']
# #     if len(text) > TEMPLATE_MAX:
# #         errors.append(f'{label} is longer than {TEMPLATE_MAX} characters.')
# #     for name in _PLACEHOLDER.findall(text):
# #         if name not in VARIABLES:
# #             close = difflib.get_close_matches(name, VARIABLES, n=1)
# #             errors.append(f'{label}: unknown variable {{{name}}}' + (f' (did you mean {{{close[0]}}}?)' if close else '.'))
# #     if '{' in _PLACEHOLDER.sub('', text) or '}' in _PLACEHOLDER.sub('', text):
# #         errors.append(f'{label}: a curly brace is not closed. Variables look like {{city}}.')
# #     return errors


# # def tidy(text: str, had_fallback: bool) -> str:
# #     s = re.sub(r'\s+', ' ', text)
# #     if had_fallback:  # a value was missing: remove the words/punctuation that depended on it
# #         s = re.sub(r'\b(?:in|at|of|from)\s*(?=[,.|]|$)', '', s, flags=re.I)
# #         s = re.sub(r'([,;])\s*(?=[,;])', '', s)
# #         s = re.sub(r'[,;]\s*(?=\|)', ' ', s)
# #         s = re.sub(r'(\|\s*)(?=\|)', '', s)
# #     s = re.sub(r'\s+([,.;:])', r'\1', s)
# #     s = re.sub(r'^[\s,;|:\-–]+|[\s,;|:\-–]+$', '', s)
# #     return re.sub(r'\s+', ' ', s).strip()


# # def render_template(text: str, school) -> tuple[str, list[str]]:
# #     """Fills {variables} from the school record. Returns (text, names of variables that were empty)."""
# #     used: list[str] = []

# #     def sub(m):
# #         name = m.group(1)
# #         if name not in VARIABLES:
# #             return ''  # never leak an unknown placeholder
# #         value = str(VARIABLES[name][1](school) or '').strip()
# #         if not value:
# #             used.append(name)
# #             return FALLBACKS.get(name, '')
# #         return value
# #     return tidy(_PLACEHOLDER.sub(sub, text or ''), bool(used)), used


# # def truncate(text: str, limit: int) -> str:
# #     if len(text) <= limit:
# #         return text
# #     cut = text[:limit - 1].rsplit(' ', 1)[0].rstrip(' ,.;:|-')
# #     return cut + '…'


# # def length_notes(title: str, desc: str) -> tuple[list[str], list[str]]:
# #     warns, errs = [], []
# #     if not title:
# #         errs.append('The title is empty.')
# #     elif len(title) > TITLE_MAX:
# #         errs.append(f'The title is {len(title)} characters (maximum {TITLE_MAX}).')
# #     elif len(title) > TITLE_WARN:
# #         warns.append(f'Title is {len(title)} characters; Google usually shows about {TITLE_WARN}.')
# #     if not desc:
# #         errs.append('The description is empty.')
# #     elif len(desc) > DESC_MAX:
# #         errs.append(f'The description is {len(desc)} characters (maximum {DESC_MAX}).')
# #     elif len(desc) > DESC_WARN:
# #         warns.append(f'Description is {len(desc)} characters; Google usually shows about {DESC_WARN}.')
# #     return warns, errs


# # def validate_override(kind: str, enabled: bool, text: str) -> list[str]:
# #     text = (text or '').strip()
# #     errs = []
# #     if '{' in text or '}' in text:
# #         errs.append(f'The custom {kind} cannot contain {{ }}. It is shown exactly as typed; use a template for variables.')
# #     if len(text) > (TITLE_MAX if kind == 'title' else DESC_MAX):
# #         errs.append(f'The custom {kind} is {len(text)} characters (maximum {TITLE_MAX if kind == "title" else DESC_MAX}).')
# #     if enabled and not text:
# #         errs.append(f'Type the custom {kind}, or turn its override off.')
# #     return errs


# # def validate_canonical(value: str, site: str) -> tuple[list[str], str]:
# #     """Canonical overrides must be on this website (no pointing the page at someone else's domain)."""
# #     from urllib.parse import urlparse
# #     v = (value or '').strip()
# #     if not v:
# #         return [], ''
# #     if v.startswith('/') and not v.startswith('//'):
# #         v = site.rstrip('/') + v
# #     u, base = urlparse(v), urlparse(site)
# #     if u.scheme not in ('http', 'https') or not u.netloc or re.search(r'[\s<>"\']', v):
# #         return ['The canonical URL must be a full web address such as https://yourdomain/schools/name.'], ''
# #     if u.netloc.lower() != base.netloc.lower():
# #         return [f'The canonical URL must stay on {base.netloc}.'], ''
# #     if len(v) > 500:
# #         return ['The canonical URL is too long (500 characters maximum).'], ''
# #     return [], v


# # def validate_image_url(value: str) -> list[str]:
# #     v = (value or '').strip()
# #     if not v:
# #         return []
# #     if len(v) > 500 or re.search(r'[\s<>"\']', v) or not (v.startswith('https://') or v.startswith('http://') or (v.startswith('/') and not v.startswith('//'))):
# #         return ['The social image must be a web address starting with https:// (or a path starting with /), without spaces.']
# #     return []


# # @dataclass
# # class State:
# #     """Everything stored per school (mirrors SeoSetting). Compared / saved / restored as a unit."""
# #     title_template_id: int | None = None
# #     description_template_id: int | None = None
# #     title_override_enabled: bool = False
# #     title_override: str = ''
# #     description_override_enabled: bool = False
# #     description_override: str = ''
# #     noindex: bool = False
# #     canonical_override: str = ''
# #     og_image_override: str = ''


# # STATE_FIELDS = [f.name for f in fields(State)]


# # def state_from_dict(d: dict | None) -> State:
# #     d = d or {}
# #     return State(**{k: d[k] for k in STATE_FIELDS if k in d})


# # def _match(key, want, school) -> bool:
# #     want = str(want).strip().lower()
# #     if key == 'state':
# #         return (school.state or '').lower() == want
# #     if key == 'city':
# #         return (school.city or '').lower() == want
# #     if key == 'type':
# #         return (school.type or '').lower() == want
# #     if key == 'board':
# #         return want in [b.lower() for b in (school.boards or [])]
# #     return False


# # def best_template(school, templates):
# #     """Most specific active scoped template; else the default template; else the built-in default."""
# #     scored = []
# #     for t in templates:
# #         keys = [k for k in SCOPE_KEYS if (t.scope or {}).get(k)]
# #         if keys and all(_match(k, t.scope[k], school) for k in keys):
# #             scored.append(((len(keys), t.priority, t.pk), t))
# #     if scored:
# #         return max(scored, key=lambda x: x[0])[1]
# #     for t in templates:
# #         if t.is_default and not any((t.scope or {}).get(k) for k in SCOPE_KEYS):
# #             return t
# #     return BUILTIN


# # def effective(school, state: State | None, templates) -> dict:
# #     """The metadata the public page uses. Override (when ON) beats templates."""
# #     state = state or State()
# #     by_id = {t.pk: t for t in templates}
# #     auto = best_template(school, templates)

# #     def pick(tid):
# #         return by_id.get(tid) or auto
# #     used: list[str] = []
# #     tt, dt = pick(state.title_template_id), pick(state.description_template_id)
# #     if state.title_override_enabled and state.title_override.strip():
# #         title, tsrc = state.title_override.strip(), 'override'
# #     else:
# #         title, u = render_template(tt.title_template, school)
# #         used += u
# #         tsrc = f'template: {tt.name}'
# #     if state.description_override_enabled and state.description_override.strip():
# #         desc, dsrc = state.description_override.strip(), 'override'
# #     else:
# #         desc, u = render_template(dt.description_template, school)
# #         used += u
# #         dsrc = f'template: {dt.name}'
# #     if not title:  # never an empty <title>
# #         title, _ = render_template(BUILTIN.title_template, school)
# #     if not desc:
# #         desc, _ = render_template(BUILTIN.description_template, school)
# #     return {'title': title, 'description': desc, 'title_source': tsrc, 'description_source': dsrc,
# #             'fallbacks': sorted(set(used))}


# # # ----------------------------------------------------------------------------- database helpers
# # def active_templates():
# #     from .models import SeoTemplate
# #     return list(SeoTemplate.objects.filter(active=True, page_type='school_profile'))


# # def get_setting(school):
# #     from django.core.exceptions import ObjectDoesNotExist
# #     try:
# #         return school.seo
# #     except ObjectDoesNotExist:
# #         return None


# # def state_of(setting) -> State:
# #     if setting is None:
# #         return State()
# #     return State(**{k: getattr(setting, k) for k in STATE_FIELDS})


# # def canonical_url(school) -> str:
# #     from .conf import FRONTEND_URL
# #     return f'{FRONTEND_URL.rstrip("/")}/schools/{school.slug}'


# # def public_meta(school, templates=None) -> dict:
# #     """Used by the public API. Always non-empty, no placeholders, length-capped. Includes robots + canonical + social image."""
# #     from .conf import FRONTEND_URL
# #     st = state_of(get_setting(school))
# #     eff = effective(school, st, templates if templates is not None else active_templates())
# #     image = (st.og_image_override or getattr(school, 'image', '') or getattr(school, 'logo', '') or '').strip()
# #     if image.startswith('/') and not image.startswith('//'):
# #         image = FRONTEND_URL.rstrip('/') + image
# #     if not image.startswith(('http://', 'https://')):
# #         image = ''  # never emit data: URLs or junk as a social image
# #     return {'title': truncate(eff['title'], TITLE_MAX), 'description': truncate(eff['description'], DESC_MAX),
# #             'canonical': st.canonical_override.strip() or canonical_url(school), 'noindex': bool(st.noindex), 'image': image}


# # def filter_schools(p: dict):
# #     from django.db.models import Q
# #     from .models import SCHOOL_STATUSES, SCHOOL_TYPES, School
# #     qs = School.objects.all().select_related('seo')
# #     q = (p.get('q') or '').strip()
# #     if q:
# #         qs = qs.filter(Q(name__icontains=q) | Q(city__icontains=q) | Q(slug__icontains=q) | Q(branch_name__icontains=q))
# #     if p.get('state'):
# #         qs = qs.filter(state__iexact=p['state'])
# #     if p.get('city'):
# #         qs = qs.filter(city__iexact=p['city'])
# #     if p.get('type') in SCHOOL_TYPES:
# #         qs = qs.filter(type=p['type'])
# #     if p.get('board'):
# #         qs = qs.extra(where=['EXISTS (SELECT 1 FROM unnest("schools"."boards") b WHERE lower(b) = lower(%s))'], params=[p['board']])
# #     if p.get('status') in SCHOOL_STATUSES:
# #         qs = qs.filter(status=p['status'])
# #     t, d = Q(seo__title_override_enabled=True), Q(seo__description_override_enabled=True)
# #     ov = p.get('override')
# #     if ov == 'none':
# #         qs = qs.exclude(t).exclude(d)
# #     elif ov == 'title':
# #         qs = qs.filter(t)
# #     elif ov == 'description':
# #         qs = qs.filter(d)
# #     elif ov == 'both':
# #         qs = qs.filter(t & d)
# #     elif ov == 'any':
# #         qs = qs.filter(t | d)
# #     return qs.order_by('name', 'id')


# # def resolve_selection(sel: dict):
# #     """{"mode":"ids","ids":[..]} or {"mode":"all","filters":{..},"exclude":[..]}: 'all' covers every page of the filtered list."""
# #     from .models import School
# #     if (sel or {}).get('mode') == 'all':
# #         qs = filter_schools(sel.get('filters') or {})
# #         ex = [int(i) for i in sel.get('exclude') or [] if str(i).isdigit()]
# #         return qs.exclude(id__in=ex) if ex else qs
# #     ids = [int(i) for i in (sel or {}).get('ids') or [] if str(i).isdigit()][:20000]
# #     return School.objects.filter(id__in=ids).select_related('seo').order_by('name', 'id')


# # def notify_frontend(slugs: list[str], everything: bool = False) -> None:
# #     """Asks the Next.js site to drop its cached metadata (best effort; it also refreshes itself every 60 seconds)."""
# #     secret = os.environ.get('SEO_REVALIDATE_SECRET')
# #     if not secret:
# #         return
# #     from .conf import FRONTEND_URL
# #     body = json.dumps({'all': True} if everything or len(slugs) > 50 else {'slugs': slugs}).encode()
# #     req = urllib.request.Request(FRONTEND_URL.rstrip('/') + '/seo-revalidate', data=body, method='POST',
# #                                  headers={'Content-Type': 'application/json', 'X-Revalidate-Secret': secret})
# #     try:
# #         urllib.request.urlopen(req, timeout=4).read()
# #     except Exception as e:  # noqa: BLE001
# #         log.warning('SEO revalidate call failed: %s', e)


# # def _on_commit_notify(slugs, everything=False):
# #     from django.db import transaction
# #     transaction.on_commit(lambda: notify_frontend(slugs, everything))


# # def write_state(obj, st: State, actor: str):
# #     from django.utils import timezone
# #     for k in STATE_FIELDS:
# #         setattr(obj, k, getattr(st, k))
# #     obj.updated_by, obj.updated_at = actor, timezone.now()


# # def _row(school, before, after, status, reason, conflict):
# #     return {'id': school.id, 'name': school.name, 'branch': school.branch_name or '', 'city': school.city, 'state': school.state, 'slug': school.slug,
# #             'before': {'title': before['title'], 'description': before['description']},
# #             'after': {'title': after['title'], 'description': after['description']}, 'status': status, 'reason': reason, 'conflict': conflict}


# # PARTS = {'title': ('title',), 'description': ('description',), 'both': ('title', 'description')}


# # def plan_one(st: State, action: str, opts: dict, tpl_by_id: dict, confirm: bool):
# #     """-> (new_state, status 'apply'|'skipped', reason, conflict). A 'conflict' = a manual override would be replaced."""
# #     new = replace(st)
# #     parts = PARTS.get(opts.get('parts') or 'both', PARTS['both'])
# #     conflict = False
# #     if action in ('apply_template', 'restore_default'):
# #         t = tpl_by_id.get(int(opts['template_id'])) if action == 'apply_template' else None
# #         for p in parts:
# #             if getattr(st, f'{p}_override_enabled'):
# #                 conflict = True
# #             setattr(new, f'{p}_template_id', t.pk if t else None)
# #             setattr(new, f'{p}_override_enabled', False)
# #         if conflict and not confirm:
# #             return st, 'skipped', 'Has a custom value that would be replaced (needs your confirmation)', True
# #     elif action in ('noindex_on', 'noindex_off'):
# #         new.noindex = action == 'noindex_on'
# #     elif action == 'enable_override':
# #         for p in parts:
# #             if not getattr(st, f'{p}_override').strip():
# #                 return st, 'skipped', f'No custom {p} saved yet for this school', False
# #             setattr(new, f'{p}_override_enabled', True)
# #     elif action == 'disable_override':
# #         for p in parts:
# #             setattr(new, f'{p}_override_enabled', False)
# #     else:
# #         raise ValueError(f'Unknown action: {action}')
# #     if new == st:
# #         return st, 'skipped', 'Nothing to change (already like this)', False
# #     return new, 'apply', '', conflict


# # ACTIONS = ('apply_template', 'enable_override', 'disable_override', 'restore_default', 'noindex_on', 'noindex_off')
# # MASS_NOINDEX = 20  # hiding more schools than this from Google needs an explicit confirmation


# # def run_bulk(actor: str, action: str, selection: dict, opts: dict, dry_run: bool, confirm: bool) -> dict:
# #     """Preview (dry_run) or apply. Applies in chunks of 500, each chunk in its own transaction."""
# #     from django.db import transaction
# #     from .models import School, SeoSetting, SeoTemplate, SeoVersion
# #     if action not in ACTIONS:
# #         raise ValueError('Choose an action.')
# #     templates = active_templates()
# #     tpl_by_id = {t.pk: t for t in templates}
# #     if action == 'apply_template':
# #         try:
# #             if int(opts.get('template_id') or 0) not in tpl_by_id:
# #                 raise ValueError
# #         except (TypeError, ValueError):
# #             raise ValueError('Choose an active template to apply.')
# #     ids = list(resolve_selection(selection).values_list('id', flat=True))
# #     mass = action == 'noindex_on' and len(ids) > MASS_NOINDEX
# #     if mass and not dry_run and not confirm:
# #         raise ValueError(f'Hiding {len(ids)} schools from Google needs your confirmation (tick the box in the preview).')
# #     batch = uuid.uuid4().hex
# #     counts = Counter()
# #     reasons: Counter = Counter()
# #     rows, title_seen, desc_seen, slugs = [], Counter(), Counter(), []
# #     for i in range(0, len(ids), 500):
# #         chunk_ids = ids[i:i + 500]
# #         schools = {s.id: s for s in School.objects.filter(id__in=chunk_ids).select_related('seo')}
# #         todo = []
# #         for sid in chunk_ids:
# #             s = schools.get(sid)
# #             if s is None:
# #                 continue
# #             st = state_of(get_setting(s))
# #             new, status, reason, conflict = plan_one(st, action, opts, tpl_by_id, confirm)
# #             before = effective(s, st, templates)
# #             after = effective(s, new, templates) if status == 'apply' else before
# #             if status == 'apply':
# #                 _, errs = length_notes(after['title'], after['description'])
# #                 if errs:
# #                     status, reason = 'failed', errs[0]
# #             counts['conflicts'] += 1 if conflict else 0
# #             if status == 'apply':
# #                 title_seen[after['title']] += 1
# #                 desc_seen[after['description']] += 1
# #                 todo.append((s, st, new))
# #             else:
# #                 counts[status] += 1
# #                 reasons[reason] += 1
# #             if len(rows) < 100 or status == 'failed':
# #                 if len(rows) < 150:
# #                     rows.append(_row(s, before, after, status, reason, conflict))
# #         if dry_run:
# #             counts['will_update'] += len(todo)
# #             continue
# #         try:
# #             with transaction.atomic():
# #                 existing = {x.school_id: x for x in SeoSetting.objects.filter(school_id__in=[t[0].id for t in todo])}
# #                 creates, updates, versions = [], [], []
# #                 for s, old, new in todo:
# #                     obj = existing.get(s.id)
# #                     if obj is None:
# #                         obj = SeoSetting(school_id=s.id)
# #                         creates.append(obj)
# #                     else:
# #                         updates.append(obj)
# #                     write_state(obj, new, actor)
# #                     versions.append(SeoVersion(kind='school', school_id=s.id, batch_id=batch, action=action, old_values=asdict(old),
# #                                                new_values=asdict(new), actor=actor, meta={'opts': opts}))
# #                 SeoSetting.objects.bulk_create(creates)
# #                 if updates:
# #                     SeoSetting.objects.bulk_update(updates, STATE_FIELDS + ['updated_by', 'updated_at'])
# #                 SeoVersion.objects.bulk_create(versions)
# #             counts['updated'] += len(todo)
# #             slugs += [t[0].slug for t in todo]
# #         except Exception as e:  # noqa: BLE001
# #             log.exception('SEO bulk chunk failed')
# #             counts['failed'] += len(todo)
# #             reasons[f'Database error: {str(e)[:120]}'] += len(todo)
# #     if not dry_run and slugs:
# #         _on_commit_notify(slugs)
# #     return {'batch_id': batch if not dry_run else None, 'dry_run': dry_run, 'mass_noindex': mass, 'total': len(ids), 'updated': counts['updated'], 'will_update': counts['will_update'],
# #             'skipped': counts['skipped'], 'failed': counts['failed'], 'conflicts': counts['conflicts'],
# #             'duplicate_titles': sum(1 for v in title_seen.values() if v > 1), 'duplicate_descriptions': sum(1 for v in desc_seen.values() if v > 1),
# #             'reasons': [{'reason': r, 'count': c} for r, c in reasons.most_common(10)], 'rows': rows}


# # def save_school(actor: str, school, data: dict) -> dict:
# #     """Individual controls: title / description override ON-OFF + text, and the template for each part."""
# #     from django.db import transaction
# #     from .models import SeoSetting, SeoTemplate, SeoVersion
# #     old = state_of(get_setting(school))
# #     new = replace(old)
# #     errors: list[str] = []
# #     for kind in ('title', 'description'):
# #         if f'{kind}_override_enabled' in data or f'{kind}_override' in data:
# #             en = bool(data.get(f'{kind}_override_enabled', getattr(old, f'{kind}_override_enabled')))
# #             tx = str(data.get(f'{kind}_override', getattr(old, f'{kind}_override')) or '').strip()
# #             errors += validate_override(kind, en, tx)
# #             setattr(new, f'{kind}_override_enabled', en)
# #             setattr(new, f'{kind}_override', tx)
# #         if f'{kind}_template_id' in data:
# #             tid = data[f'{kind}_template_id'] or None
# #             if tid is not None and not SeoTemplate.objects.filter(pk=tid, active=True).exists():
# #                 errors.append(f'The chosen {kind} template does not exist or is switched off.')
# #             setattr(new, f'{kind}_template_id', int(tid) if tid else None)
# #     from .conf import FRONTEND_URL
# #     if 'noindex' in data:
# #         new.noindex = bool(data['noindex'])
# #     if 'canonical_override' in data:
# #         e, v = validate_canonical(data['canonical_override'], FRONTEND_URL)
# #         errors += e
# #         new.canonical_override = v
# #     if 'og_image_override' in data:
# #         errors += validate_image_url(data['og_image_override'])
# #         new.og_image_override = str(data['og_image_override'] or '').strip()
# #     templates = active_templates()
# #     eff = effective(school, new, templates)
# #     warns, errs = length_notes(eff['title'], eff['description'])
# #     errors += errs
# #     if errors:
# #         raise ValueError('\n'.join(dict.fromkeys(errors)))
# #     if new != old:
# #         with transaction.atomic():
# #             obj = SeoSetting.objects.filter(school_id=school.id).first() or SeoSetting(school_id=school.id)
# #             write_state(obj, new, actor)
# #             obj.save()
# #             SeoVersion.objects.create(kind='school', school_id=school.id, batch_id=uuid.uuid4().hex, action='edit',
# #                                       old_values=asdict(old), new_values=asdict(new), actor=actor)
# #         _on_commit_notify([school.slug])
# #     return {**eff, 'warnings': warns, 'state': asdict(new), 'changed': new != old}


# # def save_template(actor: str, data: dict, pk=None) -> dict:
# #     from django.db import transaction
# #     from django.utils import timezone
# #     from .models import SCHOOL_TYPES, SeoTemplate, SeoVersion, School
# #     name = str(data.get('name') or '').strip()
# #     tt, dt = str(data.get('title_template') or '').strip(), str(data.get('description_template') or '').strip()
# #     errors = []
# #     if not name:
# #         errors.append('Give the template a name.')
# #     errors += validate_template(tt, 'Title template') + validate_template(dt, 'Description template')
# #     scope = {k: str(v).strip() for k, v in (data.get('scope') or {}).items() if k in SCOPE_KEYS and str(v or '').strip()}
# #     if scope.get('type') and scope['type'] not in SCHOOL_TYPES:
# #         errors.append('School type must be one of: ' + ', '.join(SCHOOL_TYPES))
# #     is_default = bool(data.get('is_default'))
# #     if is_default and scope:
# #         errors.append('The default template applies to every school, so it cannot have a state / city / type / board scope.')
# #     try:
# #         priority = int(data.get('priority') or 0)
# #     except (TypeError, ValueError):
# #         priority = 0
# #         errors.append('Priority must be a whole number.')
# #     if not errors:  # sanity-render against a real school it would apply to
# #         sample = filter_schools({k: scope.get(k) for k in SCOPE_KEYS}).first()
# #         if sample:
# #             _, errs = length_notes(render_template(tt, sample)[0], render_template(dt, sample)[0])
# #             errors += [f'Example school "{sample.name}": {e}' for e in errs]
# #     if errors:
# #         raise ValueError('\n'.join(errors))
# #     keys = ('name', 'title_template', 'description_template', 'scope', 'priority', 'is_default', 'active')
# #     with transaction.atomic():
# #         obj = SeoTemplate.objects.select_for_update().get(pk=pk) if pk else SeoTemplate(created_by=actor)
# #         old = {k: getattr(obj, k) for k in keys} if pk else {}
# #         obj.name, obj.title_template, obj.description_template, obj.scope = name, tt, dt, scope
# #         obj.priority, obj.is_default, obj.active, obj.updated_by, obj.updated_at = priority, is_default, bool(data.get('active', True)), actor, timezone.now()
# #         obj.save()
# #         if obj.is_default:
# #             SeoTemplate.objects.filter(page_type=obj.page_type, is_default=True).exclude(pk=obj.pk).update(is_default=False)
# #         new = {k: getattr(obj, k) for k in keys}
# #         affected = filter_schools({k: scope.get(k) for k in SCOPE_KEYS}).count()
# #         SeoVersion.objects.create(kind='template', template=obj, batch_id=uuid.uuid4().hex, action='template_update' if pk else 'template_create',
# #                                   old_values=old, new_values=new, actor=actor, meta={'affected_schools': affected})
# #     _on_commit_notify([], everything=True)
# #     return {'id': obj.pk, 'affected_schools': affected}


# # def restore_versions(actor: str, version_id=None, batch_id=None) -> dict:
# #     """Puts back the 'before' values of one version, or of every version in a bulk batch."""
# #     from django.db import transaction
# #     from .models import SeoSetting, SeoTemplate, SeoVersion
# #     qs = SeoVersion.objects.filter(batch_id=batch_id) if batch_id else SeoVersion.objects.filter(pk=version_id)
# #     versions = list(qs.exclude(action__startswith='restore'))
# #     if not versions:
# #         raise ValueError('Nothing to restore.')
# #     new_batch, restored, slugs = uuid.uuid4().hex, 0, []
# #     with transaction.atomic():
# #         for v in versions:
# #             if v.kind == 'school' and v.school_id:
# #                 obj = SeoSetting.objects.filter(school_id=v.school_id).first() or SeoSetting(school_id=v.school_id)
# #                 cur = state_of(obj if obj.pk else None)
# #                 target = state_from_dict(v.old_values)
# #                 if target.title_template_id and not SeoTemplate.objects.filter(pk=target.title_template_id).exists():
# #                     target.title_template_id = None
# #                 if target.description_template_id and not SeoTemplate.objects.filter(pk=target.description_template_id).exists():
# #                     target.description_template_id = None
# #                 write_state(obj, target, actor)
# #                 obj.save()
# #                 SeoVersion.objects.create(kind='school', school_id=v.school_id, batch_id=new_batch, action='restore_version',
# #                                           old_values=asdict(cur), new_values=asdict(target), actor=actor, meta={'restored_from': v.pk})
# #                 slugs.append(obj.school.slug)
# #                 restored += 1
# #             elif v.kind == 'template' and v.template_id and v.old_values:
# #                 t = SeoTemplate.objects.get(pk=v.template_id)
# #                 cur = {k: getattr(t, k) for k in v.old_values}
# #                 for k, val in v.old_values.items():
# #                     setattr(t, k, val)
# #                 t.updated_by = actor
# #                 t.save()
# #                 SeoVersion.objects.create(kind='template', template=t, batch_id=new_batch, action='restore_version', old_values=cur,
# #                                           new_values=v.old_values, actor=actor, meta={'restored_from': v.pk})
# #                 restored += 1
# #             elif v.kind == 'template':
# #                 raise ValueError('This is the version that created the template; switch the template off instead of restoring it.')
# #     _on_commit_notify(slugs, everything=not slugs)
# #     return {'restored': restored}






















































# """Dynamic SEO metadata engine: variables, template validation + rendering, school selection, bulk operations, history.
# Pure helpers (top half) have no database access, so they can be unit-tested on their own."""
# import difflib
# import json
# import logging
# import os
# import re
# import threading
# import urllib.request
# import uuid
# from collections import Counter
# from dataclasses import asdict, dataclass, fields, replace
# from types import SimpleNamespace

# log = logging.getLogger('core')

# # ----------------------------------------------------------------------------- variables + limits
# VARIABLES = {  # name -> (label shown in the editor, getter)
#     'school_name': ('School name', lambda s: s.name),
#     'school_branch_name': ('Branch name', lambda s: s.branch_name),
#     'city': ('City', lambda s: s.city),
#     'state': ('State', lambda s: s.state),
#     'school_type': ('School type (Day / Boarding / Play)', lambda s: s.type),
#     'school_board': ('Board(s), e.g. CBSE, ICSE', lambda s: ', '.join(s.boards or [])),
#     'classes_offered': ('Classes offered, e.g. Nursery - 12', lambda s: s.classes),
#     'admission_session': ('Admission session, e.g. 2027-28', lambda s: getattr(s, 'academic_session', None) or getattr(s, 'session', None)),
# }
# FALLBACKS = {'school_name': 'School', 'school_type': 'School'}  # every other missing value becomes empty and the sentence is tidied
# TITLE_WARN, TITLE_MAX = 60, 120
# DESC_WARN, DESC_MAX = 160, 320
# TEMPLATE_MAX = 600
# BUILTIN = SimpleNamespace(
#     pk=None, name='Built-in default', is_default=True, active=True, scope={}, priority=0,
#     title_template='{school_name} in {city}, {state} | GurukulGateway',
#     description_template='Explore {school_name} in {city}, {state}, including school facilities, classes, and admission information.')
# _PLACEHOLDER = re.compile(r'\{([^{}]*)\}')
# SCOPE_KEYS = ('state', 'city', 'type', 'board')


# def validate_template(text: str, label: str = 'Template') -> list[str]:
#     """Empty list = valid. Unknown variables and broken braces are errors, so a placeholder can never reach a public page."""
#     errors: list[str] = []
#     text = text or ''
#     if not text.strip():
#         return [f'{label} is empty.']
#     if len(text) > TEMPLATE_MAX:
#         errors.append(f'{label} is longer than {TEMPLATE_MAX} characters.')
#     for name in _PLACEHOLDER.findall(text):
#         if name not in VARIABLES:
#             close = difflib.get_close_matches(name, VARIABLES, n=1)
#             errors.append(f'{label}: unknown variable {{{name}}}' + (f' (did you mean {{{close[0]}}}?)' if close else '.'))
#     if '{' in _PLACEHOLDER.sub('', text) or '}' in _PLACEHOLDER.sub('', text):
#         errors.append(f'{label}: a curly brace is not closed. Variables look like {{city}}.')
#     return errors


# def tidy(text: str, had_fallback: bool) -> str:
#     s = re.sub(r'\s+', ' ', text)
#     if had_fallback:  # a value was missing: remove the words/punctuation that depended on it
#         s = re.sub(r'\b(?:in|at|of|from)\s*(?=[,.|]|$)', '', s, flags=re.I)
#         s = re.sub(r'([,;])\s*(?=[,;])', '', s)
#         s = re.sub(r'[,;]\s*(?=\|)', ' ', s)
#         s = re.sub(r'(\|\s*)(?=\|)', '', s)
#     s = re.sub(r'\s+([,.;:])', r'\1', s)
#     s = re.sub(r'^[\s,;|:\-–]+|[\s,;|:\-–]+$', '', s)
#     return re.sub(r'\s+', ' ', s).strip()


# def render_template(text: str, school) -> tuple[str, list[str]]:
#     """Fills {variables} from the school record. Returns (text, names of variables that were empty)."""
#     used: list[str] = []

#     def sub(m):
#         name = m.group(1)
#         if name not in VARIABLES:
#             return ''  # never leak an unknown placeholder
#         value = str(VARIABLES[name][1](school) or '').strip()
#         if not value:
#             used.append(name)
#             return FALLBACKS.get(name, '')
#         return value
#     return tidy(_PLACEHOLDER.sub(sub, text or ''), bool(used)), used


# def truncate(text: str, limit: int) -> str:
#     if len(text) <= limit:
#         return text
#     cut = text[:limit - 1].rsplit(' ', 1)[0].rstrip(' ,.;:|-')
#     return cut + '…'


# def length_notes(title: str, desc: str) -> tuple[list[str], list[str]]:
#     warns, errs = [], []
#     if not title:
#         errs.append('The title is empty.')
#     elif len(title) > TITLE_MAX:
#         errs.append(f'The title is {len(title)} characters (maximum {TITLE_MAX}).')
#     elif len(title) > TITLE_WARN:
#         warns.append(f'Title is {len(title)} characters; Google usually shows about {TITLE_WARN}.')
#     if not desc:
#         errs.append('The description is empty.')
#     elif len(desc) > DESC_MAX:
#         errs.append(f'The description is {len(desc)} characters (maximum {DESC_MAX}).')
#     elif len(desc) > DESC_WARN:
#         warns.append(f'Description is {len(desc)} characters; Google usually shows about {DESC_WARN}.')
#     return warns, errs


# def validate_override(kind: str, enabled: bool, text: str) -> list[str]:
#     text = (text or '').strip()
#     errs = []
#     if '{' in text or '}' in text:
#         errs.append(f'The custom {kind} cannot contain {{ }}. It is shown exactly as typed; use a template for variables.')
#     if len(text) > (TITLE_MAX if kind == 'title' else DESC_MAX):
#         errs.append(f'The custom {kind} is {len(text)} characters (maximum {TITLE_MAX if kind == "title" else DESC_MAX}).')
#     if enabled and not text:
#         errs.append(f'Type the custom {kind}, or turn its override off.')
#     return errs


# def validate_canonical(value: str, site: str) -> tuple[list[str], str]:
#     """Canonical overrides must be on this website (no pointing the page at someone else's domain)."""
#     from urllib.parse import urlparse
#     v = (value or '').strip()
#     if not v:
#         return [], ''
#     if v.startswith('/') and not v.startswith('//'):
#         v = site.rstrip('/') + v
#     u, base = urlparse(v), urlparse(site)
#     if u.scheme not in ('http', 'https') or not u.netloc or re.search(r'[\s<>"\']', v):
#         return ['The canonical URL must be a full web address such as https://yourdomain/schools/name.'], ''
#     if u.netloc.lower() != base.netloc.lower():
#         return [f'The canonical URL must stay on {base.netloc}.'], ''
#     if len(v) > 500:
#         return ['The canonical URL is too long (500 characters maximum).'], ''
#     return [], v


# def validate_image_url(value: str) -> list[str]:
#     v = (value or '').strip()
#     if not v:
#         return []
#     if len(v) > 500 or re.search(r'[\s<>"\']', v) or not (v.startswith('https://') or v.startswith('http://') or (v.startswith('/') and not v.startswith('//'))):
#         return ['The social image must be a web address starting with https:// (or a path starting with /), without spaces.']
#     return []


# @dataclass
# class State:
#     """Everything stored per school (mirrors SeoSetting). Compared / saved / restored as a unit."""
#     title_template_id: int | None = None
#     description_template_id: int | None = None
#     title_override_enabled: bool = False
#     title_override: str = ''
#     description_override_enabled: bool = False
#     description_override: str = ''
#     noindex: bool = False
#     canonical_override: str = ''
#     og_image_override: str = ''


# STATE_FIELDS = [f.name for f in fields(State)]


# def state_from_dict(d: dict | None) -> State:
#     d = d or {}
#     return State(**{k: d[k] for k in STATE_FIELDS if k in d})


# def _match(key, want, school) -> bool:
#     want = str(want).strip().lower()
#     if key == 'state':
#         return (school.state or '').lower() == want
#     if key == 'city':
#         return (school.city or '').lower() == want
#     if key == 'type':
#         return (school.type or '').lower() == want
#     if key == 'board':
#         return want in [b.lower() for b in (school.boards or [])]
#     return False


# def best_template(school, templates):
#     """Most specific active scoped template; else the default template; else the built-in default."""
#     scored = []
#     for t in templates:
#         keys = [k for k in SCOPE_KEYS if (t.scope or {}).get(k)]
#         if keys and all(_match(k, t.scope[k], school) for k in keys):
#             scored.append(((len(keys), t.priority, t.pk), t))
#     if scored:
#         return max(scored, key=lambda x: x[0])[1]
#     for t in templates:
#         if t.is_default and not any((t.scope or {}).get(k) for k in SCOPE_KEYS):
#             return t
#     return BUILTIN


# def effective(school, state: State | None, templates) -> dict:
#     """The metadata the public page uses. Override (when ON) beats templates."""
#     state = state or State()
#     by_id = {t.pk: t for t in templates}
#     auto = best_template(school, templates)

#     def pick(tid):
#         return by_id.get(tid) or auto
#     used: list[str] = []
#     tt, dt = pick(state.title_template_id), pick(state.description_template_id)
#     if state.title_override_enabled and state.title_override.strip():
#         title, tsrc = state.title_override.strip(), 'override'
#     else:
#         title, u = render_template(tt.title_template, school)
#         used += u
#         tsrc = f'template: {tt.name}'
#     if state.description_override_enabled and state.description_override.strip():
#         desc, dsrc = state.description_override.strip(), 'override'
#     else:
#         desc, u = render_template(dt.description_template, school)
#         used += u
#         dsrc = f'template: {dt.name}'
#     if not title:  # never an empty <title>
#         title, _ = render_template(BUILTIN.title_template, school)
#     if not desc:
#         desc, _ = render_template(BUILTIN.description_template, school)
#     return {'title': title, 'description': desc, 'title_source': tsrc, 'description_source': dsrc,
#             'fallbacks': sorted(set(used))}


# # ----------------------------------------------------------------------------- database helpers
# def active_templates():
#     from .models import SeoTemplate
#     return list(SeoTemplate.objects.filter(active=True, page_type='school_profile'))


# def get_setting(school):
#     from django.core.exceptions import ObjectDoesNotExist
#     try:
#         return school.seo
#     except ObjectDoesNotExist:
#         return None


# def state_of(setting) -> State:
#     if setting is None:
#         return State()
#     return State(**{k: getattr(setting, k) for k in STATE_FIELDS})


# def canonical_url(school) -> str:
#     from .conf import FRONTEND_URL
#     return f'{FRONTEND_URL.rstrip("/")}/schools/{school.slug}'


# def public_meta(school, templates=None) -> dict:
#     """Used by the public API. Always non-empty, no placeholders, length-capped. Includes robots + canonical + social image."""
#     from .conf import FRONTEND_URL
#     st = state_of(get_setting(school))
#     eff = effective(school, st, templates if templates is not None else active_templates())
#     image = (st.og_image_override or getattr(school, 'image', '') or getattr(school, 'logo', '') or '').strip()
#     if image.startswith('/') and not image.startswith('//'):
#         image = FRONTEND_URL.rstrip('/') + image
#     if not image.startswith(('http://', 'https://')):
#         image = ''  # never emit data: URLs or junk as a social image
#     return {'title': truncate(eff['title'], TITLE_MAX), 'description': truncate(eff['description'], DESC_MAX),
#             'canonical': st.canonical_override.strip() or canonical_url(school), 'noindex': bool(st.noindex), 'image': image}


# def filter_schools(p: dict):
#     from django.db.models import Q
#     from .models import SCHOOL_STATUSES, SCHOOL_TYPES, School
#     qs = School.objects.all().select_related('seo')
#     q = (p.get('q') or '').strip()
#     if q:
#         qs = qs.filter(Q(name__icontains=q) | Q(city__icontains=q) | Q(slug__icontains=q) | Q(branch_name__icontains=q))
#     if p.get('state'):
#         qs = qs.filter(state__iexact=p['state'])
#     if p.get('city'):
#         qs = qs.filter(city__iexact=p['city'])
#     if p.get('type') in SCHOOL_TYPES:
#         qs = qs.filter(type=p['type'])
#     if p.get('board'):
#         qs = qs.extra(where=['EXISTS (SELECT 1 FROM unnest("schools"."boards") b WHERE lower(b) = lower(%s))'], params=[p['board']])
#     if p.get('status') in SCHOOL_STATUSES:
#         qs = qs.filter(status=p['status'])
#     t, d = Q(seo__title_override_enabled=True), Q(seo__description_override_enabled=True)
#     ov = p.get('override')
#     if ov == 'none':
#         qs = qs.exclude(t).exclude(d)
#     elif ov == 'title':
#         qs = qs.filter(t)
#     elif ov == 'description':
#         qs = qs.filter(d)
#     elif ov == 'both':
#         qs = qs.filter(t & d)
#     elif ov == 'any':
#         qs = qs.filter(t | d)
#     return qs.order_by('name', 'id')


# def resolve_selection(sel: dict):
#     """{"mode":"ids","ids":[..]} or {"mode":"all","filters":{..},"exclude":[..]}: 'all' covers every page of the filtered list."""
#     from .models import School
#     if (sel or {}).get('mode') == 'all':
#         qs = filter_schools(sel.get('filters') or {})
#         ex = [int(i) for i in sel.get('exclude') or [] if str(i).isdigit()]
#         return qs.exclude(id__in=ex) if ex else qs
#     ids = [int(i) for i in (sel or {}).get('ids') or [] if str(i).isdigit()][:20000]
#     return School.objects.filter(id__in=ids).select_related('seo').order_by('name', 'id')


# # def notify_frontend(slugs: list[str], everything: bool = False) -> None:
# #     """Asks the Next.js site to drop its cached metadata (best effort; it also refreshes itself every 60 seconds)."""
# #     secret = os.environ.get('SEO_REVALIDATE_SECRET')
# #     if not secret:
# #         return
# #     from .conf import FRONTEND_URL
# #     body = json.dumps({'all': True} if everything or len(slugs) > 50 else {'slugs': slugs}).encode()
# #     req = urllib.request.Request(FRONTEND_URL.rstrip('/') + '/seo-revalidate', data=body, method='POST',
# #                                  headers={'Content-Type': 'application/json', 'X-Revalidate-Secret': secret})
# #     try:
# #         urllib.request.urlopen(req, timeout=4).read()
# #     except Exception as e:  # noqa: BLE001
# #         log.warning('SEO revalidate call failed: %s', e)



























# _notify_state = threading.local()


# def reset_notify() -> None:
#     """Call before a save; last_notify_ok() then tells whether the purge call that followed succeeded."""
#     _notify_state.ok = None


# def last_notify_ok():
#     """True = the website confirmed the cache purge, False = the call failed or was skipped (secret missing), None = no call yet."""
#     return getattr(_notify_state, 'ok', None)


# def notify_frontend(slugs: list[str], everything: bool = False) -> None:
#     """Asks the Next.js site to drop its cached metadata (best effort; it also refreshes itself every 60 seconds)."""
#     secret = os.environ.get('SEO_REVALIDATE_SECRET')
#     if not secret:
#         _notify_state.ok = False
#         log.warning('SEO_REVALIDATE_SECRET is not set: saved SEO text will reach the live site only after its 60 s cache expires.')
#         return
#     from .conf import FRONTEND_URL
#     body = json.dumps({'all': True} if everything or len(slugs) > 50 else {'slugs': slugs}).encode()
#     req = urllib.request.Request(FRONTEND_URL.rstrip('/') + '/seo-revalidate', data=body, method='POST',
#                                  headers={'Content-Type': 'application/json', 'X-Revalidate-Secret': secret})
#     try:
#         urllib.request.urlopen(req, timeout=4).read()
#         _notify_state.ok = True
#     except Exception as e:  # noqa: BLE001
#         _notify_state.ok = False
#         log.warning('SEO revalidate call failed: %s', e)










# def _on_commit_notify(slugs, everything=False):
#     from django.db import transaction
#     transaction.on_commit(lambda: notify_frontend(slugs, everything))


# def write_state(obj, st: State, actor: str):
#     from django.utils import timezone
#     for k in STATE_FIELDS:
#         setattr(obj, k, getattr(st, k))
#     obj.updated_by, obj.updated_at = actor, timezone.now()


# def _row(school, before, after, status, reason, conflict):
#     return {'id': school.id, 'name': school.name, 'branch': school.branch_name or '', 'city': school.city, 'state': school.state, 'slug': school.slug,
#             'before': {'title': before['title'], 'description': before['description']},
#             'after': {'title': after['title'], 'description': after['description']}, 'status': status, 'reason': reason, 'conflict': conflict}


# PARTS = {'title': ('title',), 'description': ('description',), 'both': ('title', 'description')}


# def plan_one(st: State, action: str, opts: dict, tpl_by_id: dict, confirm: bool):
#     """-> (new_state, status 'apply'|'skipped', reason, conflict). A 'conflict' = a manual override would be replaced."""
#     new = replace(st)
#     parts = PARTS.get(opts.get('parts') or 'both', PARTS['both'])
#     conflict = False
#     if action in ('apply_template', 'restore_default'):
#         t = tpl_by_id.get(int(opts['template_id'])) if action == 'apply_template' else None
#         for p in parts:
#             if getattr(st, f'{p}_override_enabled'):
#                 conflict = True
#             setattr(new, f'{p}_template_id', t.pk if t else None)
#             setattr(new, f'{p}_override_enabled', False)
#         if conflict and not confirm:
#             return st, 'skipped', 'Has a custom value that would be replaced (needs your confirmation)', True
#     elif action in ('noindex_on', 'noindex_off'):
#         new.noindex = action == 'noindex_on'
#     elif action == 'enable_override':
#         for p in parts:
#             if not getattr(st, f'{p}_override').strip():
#                 return st, 'skipped', f'No custom {p} saved yet for this school', False
#             setattr(new, f'{p}_override_enabled', True)
#     elif action == 'disable_override':
#         for p in parts:
#             setattr(new, f'{p}_override_enabled', False)
#     else:
#         raise ValueError(f'Unknown action: {action}')
#     if new == st:
#         return st, 'skipped', 'Nothing to change (already like this)', False
#     return new, 'apply', '', conflict


# ACTIONS = ('apply_template', 'enable_override', 'disable_override', 'restore_default', 'noindex_on', 'noindex_off')
# MASS_NOINDEX = 20  # hiding more schools than this from Google needs an explicit confirmation


# def run_bulk(actor: str, action: str, selection: dict, opts: dict, dry_run: bool, confirm: bool) -> dict:
#     """Preview (dry_run) or apply. Applies in chunks of 500, each chunk in its own transaction."""
#     from django.db import transaction
#     from .models import School, SeoSetting, SeoTemplate, SeoVersion
#     if action not in ACTIONS:
#         raise ValueError('Choose an action.')
#     templates = active_templates()
#     tpl_by_id = {t.pk: t for t in templates}
#     if action == 'apply_template':
#         try:
#             if int(opts.get('template_id') or 0) not in tpl_by_id:
#                 raise ValueError
#         except (TypeError, ValueError):
#             raise ValueError('Choose an active template to apply.')
#     ids = list(resolve_selection(selection).values_list('id', flat=True))
#     mass = action == 'noindex_on' and len(ids) > MASS_NOINDEX
#     if mass and not dry_run and not confirm:
#         raise ValueError(f'Hiding {len(ids)} schools from Google needs your confirmation (tick the box in the preview).')
#     batch = uuid.uuid4().hex
#     counts = Counter()
#     reasons: Counter = Counter()
#     rows, title_seen, desc_seen, slugs = [], Counter(), Counter(), []
#     for i in range(0, len(ids), 500):
#         chunk_ids = ids[i:i + 500]
#         schools = {s.id: s for s in School.objects.filter(id__in=chunk_ids).select_related('seo')}
#         todo = []
#         for sid in chunk_ids:
#             s = schools.get(sid)
#             if s is None:
#                 continue
#             st = state_of(get_setting(s))
#             new, status, reason, conflict = plan_one(st, action, opts, tpl_by_id, confirm)
#             before = effective(s, st, templates)
#             after = effective(s, new, templates) if status == 'apply' else before
#             if status == 'apply':
#                 _, errs = length_notes(after['title'], after['description'])
#                 if errs:
#                     status, reason = 'failed', errs[0]
#             counts['conflicts'] += 1 if conflict else 0
#             if status == 'apply':
#                 title_seen[after['title']] += 1
#                 desc_seen[after['description']] += 1
#                 todo.append((s, st, new))
#             else:
#                 counts[status] += 1
#                 reasons[reason] += 1
#             if len(rows) < 100 or status == 'failed':
#                 if len(rows) < 150:
#                     rows.append(_row(s, before, after, status, reason, conflict))
#         if dry_run:
#             counts['will_update'] += len(todo)
#             continue
#         try:
#             with transaction.atomic():
#                 existing = {x.school_id: x for x in SeoSetting.objects.filter(school_id__in=[t[0].id for t in todo])}
#                 creates, updates, versions = [], [], []
#                 for s, old, new in todo:
#                     obj = existing.get(s.id)
#                     if obj is None:
#                         obj = SeoSetting(school_id=s.id)
#                         creates.append(obj)
#                     else:
#                         updates.append(obj)
#                     write_state(obj, new, actor)
#                     versions.append(SeoVersion(kind='school', school_id=s.id, batch_id=batch, action=action, old_values=asdict(old),
#                                                new_values=asdict(new), actor=actor, meta={'opts': opts}))
#                 SeoSetting.objects.bulk_create(creates)
#                 if updates:
#                     SeoSetting.objects.bulk_update(updates, STATE_FIELDS + ['updated_by', 'updated_at'])
#                 SeoVersion.objects.bulk_create(versions)
#             counts['updated'] += len(todo)
#             slugs += [t[0].slug for t in todo]
#         except Exception as e:  # noqa: BLE001
#             log.exception('SEO bulk chunk failed')
#             counts['failed'] += len(todo)
#             reasons[f'Database error: {str(e)[:120]}'] += len(todo)
#     if not dry_run and slugs:
#         _on_commit_notify(slugs)
#     return {'batch_id': batch if not dry_run else None, 'dry_run': dry_run, 'mass_noindex': mass, 'total': len(ids), 'updated': counts['updated'], 'will_update': counts['will_update'],
#             'skipped': counts['skipped'], 'failed': counts['failed'], 'conflicts': counts['conflicts'],
#             'duplicate_titles': sum(1 for v in title_seen.values() if v > 1), 'duplicate_descriptions': sum(1 for v in desc_seen.values() if v > 1),
#             'reasons': [{'reason': r, 'count': c} for r, c in reasons.most_common(10)], 'rows': rows}


# def save_school(actor: str, school, data: dict) -> dict:
#     """Individual controls: title / description override ON-OFF + text, and the template for each part."""
#     from django.db import transaction
#     from .models import SeoSetting, SeoTemplate, SeoVersion
#     old = state_of(SeoSetting.objects.filter(school_id=school.id).first())
#     new = replace(old)
#     errors: list[str] = []
#     for kind in ('title', 'description'):
#         if f'{kind}_override_enabled' in data or f'{kind}_override' in data:
#             en = bool(data.get(f'{kind}_override_enabled', getattr(old, f'{kind}_override_enabled')))
#             tx = str(data.get(f'{kind}_override', getattr(old, f'{kind}_override')) or '').strip()
#             errors += validate_override(kind, en, tx)
#             setattr(new, f'{kind}_override_enabled', en)
#             setattr(new, f'{kind}_override', tx)
#         if f'{kind}_template_id' in data:
#             tid = data[f'{kind}_template_id'] or None
#             if tid is not None and not SeoTemplate.objects.filter(pk=tid, active=True).exists():
#                 errors.append(f'The chosen {kind} template does not exist or is switched off.')
#             setattr(new, f'{kind}_template_id', int(tid) if tid else None)
#     from .conf import FRONTEND_URL
#     if 'noindex' in data:
#         new.noindex = bool(data['noindex'])
#     if 'canonical_override' in data:
#         e, v = validate_canonical(data['canonical_override'], FRONTEND_URL)
#         errors += e
#         new.canonical_override = v
#     if 'og_image_override' in data:
#         errors += validate_image_url(data['og_image_override'])
#         new.og_image_override = str(data['og_image_override'] or '').strip()
#     templates = active_templates()
#     eff = effective(school, new, templates)
#     warns, errs = length_notes(eff['title'], eff['description'])
#     errors += errs
#     if errors:
#         raise ValueError('\n'.join(dict.fromkeys(errors)))
#     if new != old:
#         with transaction.atomic():
#             obj = SeoSetting.objects.filter(school_id=school.id).first() or SeoSetting(school_id=school.id)
#             write_state(obj, new, actor)
#             obj.save()
#             SeoVersion.objects.create(kind='school', school_id=school.id, batch_id=uuid.uuid4().hex, action='edit',
#                                       old_values=asdict(old), new_values=asdict(new), actor=actor)
#         _on_commit_notify([school.slug])
#     return {**eff, 'warnings': warns, 'state': asdict(new), 'changed': new != old}


# def save_template(actor: str, data: dict, pk=None) -> dict:
#     from django.db import transaction
#     from django.utils import timezone
#     from .models import SCHOOL_TYPES, SeoTemplate, SeoVersion, School
#     name = str(data.get('name') or '').strip()
#     tt, dt = str(data.get('title_template') or '').strip(), str(data.get('description_template') or '').strip()
#     errors = []
#     if not name:
#         errors.append('Give the template a name.')
#     errors += validate_template(tt, 'Title template') + validate_template(dt, 'Description template')
#     scope = {k: str(v).strip() for k, v in (data.get('scope') or {}).items() if k in SCOPE_KEYS and str(v or '').strip()}
#     if scope.get('type') and scope['type'] not in SCHOOL_TYPES:
#         errors.append('School type must be one of: ' + ', '.join(SCHOOL_TYPES))
#     is_default = bool(data.get('is_default'))
#     if is_default and scope:
#         errors.append('The default template applies to every school, so it cannot have a state / city / type / board scope.')
#     try:
#         priority = int(data.get('priority') or 0)
#     except (TypeError, ValueError):
#         priority = 0
#         errors.append('Priority must be a whole number.')
#     if not errors:  # sanity-render against a real school it would apply to
#         sample = filter_schools({k: scope.get(k) for k in SCOPE_KEYS}).first()
#         if sample:
#             _, errs = length_notes(render_template(tt, sample)[0], render_template(dt, sample)[0])
#             errors += [f'Example school "{sample.name}": {e}' for e in errs]
#     if errors:
#         raise ValueError('\n'.join(errors))
#     keys = ('name', 'title_template', 'description_template', 'scope', 'priority', 'is_default', 'active')
#     with transaction.atomic():
#         obj = SeoTemplate.objects.select_for_update().get(pk=pk) if pk else SeoTemplate(created_by=actor)
#         old = {k: getattr(obj, k) for k in keys} if pk else {}
#         obj.name, obj.title_template, obj.description_template, obj.scope = name, tt, dt, scope
#         obj.priority, obj.is_default, obj.active, obj.updated_by, obj.updated_at = priority, is_default, bool(data.get('active', True)), actor, timezone.now()
#         obj.save()
#         if obj.is_default:
#             SeoTemplate.objects.filter(page_type=obj.page_type, is_default=True).exclude(pk=obj.pk).update(is_default=False)
#         new = {k: getattr(obj, k) for k in keys}
#         affected = filter_schools({k: scope.get(k) for k in SCOPE_KEYS}).count()
#         SeoVersion.objects.create(kind='template', template=obj, batch_id=uuid.uuid4().hex, action='template_update' if pk else 'template_create',
#                                   old_values=old, new_values=new, actor=actor, meta={'affected_schools': affected})
#     _on_commit_notify([], everything=True)
#     return {'id': obj.pk, 'affected_schools': affected}


# def restore_versions(actor: str, version_id=None, batch_id=None) -> dict:
#     """Puts back the 'before' values of one version, or of every version in a bulk batch."""
#     from django.db import transaction
#     from .models import SeoSetting, SeoTemplate, SeoVersion
#     qs = SeoVersion.objects.filter(batch_id=batch_id) if batch_id else SeoVersion.objects.filter(pk=version_id)
#     versions = list(qs.exclude(action__startswith='restore'))
#     if not versions:
#         raise ValueError('Nothing to restore.')
#     new_batch, restored, slugs = uuid.uuid4().hex, 0, []
#     with transaction.atomic():
#         for v in versions:
#             if v.kind == 'school' and v.school_id:
#                 obj = SeoSetting.objects.filter(school_id=v.school_id).first() or SeoSetting(school_id=v.school_id)
#                 cur = state_of(obj if obj.pk else None)
#                 target = state_from_dict(v.old_values)
#                 if target.title_template_id and not SeoTemplate.objects.filter(pk=target.title_template_id).exists():
#                     target.title_template_id = None
#                 if target.description_template_id and not SeoTemplate.objects.filter(pk=target.description_template_id).exists():
#                     target.description_template_id = None
#                 write_state(obj, target, actor)
#                 obj.save()
#                 SeoVersion.objects.create(kind='school', school_id=v.school_id, batch_id=new_batch, action='restore_version',
#                                           old_values=asdict(cur), new_values=asdict(target), actor=actor, meta={'restored_from': v.pk})
#                 slugs.append(obj.school.slug)
#                 restored += 1
#             elif v.kind == 'template' and v.template_id and v.old_values:
#                 t = SeoTemplate.objects.get(pk=v.template_id)
#                 cur = {k: getattr(t, k) for k in v.old_values}
#                 for k, val in v.old_values.items():
#                     setattr(t, k, val)
#                 t.updated_by = actor
#                 t.save()
#                 SeoVersion.objects.create(kind='template', template=t, batch_id=new_batch, action='restore_version', old_values=cur,
#                                           new_values=v.old_values, actor=actor, meta={'restored_from': v.pk})
#                 restored += 1
#             elif v.kind == 'template':
#                 raise ValueError('This is the version that created the template; switch the template off instead of restoring it.')
#     _on_commit_notify(slugs, everything=not slugs)
#     return {'restored': restored}
































"""Dynamic SEO metadata engine: variables, template validation + rendering, school selection, bulk operations, history.
Pure helpers (top half) have no database access, so they can be unit-tested on their own."""
import difflib
import json
import logging
import os
import re
import threading
import urllib.request
import uuid
from collections import Counter
from dataclasses import asdict, dataclass, fields, replace
from types import SimpleNamespace

log = logging.getLogger('core')

# ----------------------------------------------------------------------------- variables + limits
VARIABLES = {  # name -> (label shown in the editor, getter)
    'school_name': ('School name', lambda s: s.name),
    'school_branch_name': ('Branch name', lambda s: s.branch_name),
    'city': ('City', lambda s: s.city),
    'state': ('State', lambda s: s.state),
    'school_type': ('School type (Day / Boarding / Play)', lambda s: s.type),
    'school_board': ('Board(s), e.g. CBSE, ICSE', lambda s: ', '.join(s.boards or [])),
    'classes_offered': ('Classes offered, e.g. Nursery - 12', lambda s: s.classes),
    'admission_session': ('Admission session, e.g. 2027-28', lambda s: getattr(s, 'academic_session', None) or getattr(s, 'session', None)),
}
FALLBACKS = {'school_name': 'School', 'school_type': 'School'}  # every other missing value becomes empty and the sentence is tidied
TITLE_WARN, TITLE_MAX = 60, 120
DESC_WARN, DESC_MAX = 160, 320
TEMPLATE_MAX = 600
BUILTIN = SimpleNamespace(
    pk=None, name='Built-in default', is_default=True, active=True, scope={}, priority=0,
    title_template='{school_name} in {city}, {state} | GurukulGateway',
    description_template='Explore {school_name} in {city}, {state}, including school facilities, classes, and admission information.')
_PLACEHOLDER = re.compile(r'\{([^{}]*)\}')
SCOPE_KEYS = ('state', 'city', 'type', 'board')


def validate_template(text: str, label: str = 'Template') -> list[str]:
    """Empty list = valid. Unknown variables and broken braces are errors, so a placeholder can never reach a public page."""
    errors: list[str] = []
    text = text or ''
    if not text.strip():
        return [f'{label} is empty.']
    if len(text) > TEMPLATE_MAX:
        errors.append(f'{label} is longer than {TEMPLATE_MAX} characters.')
    for name in _PLACEHOLDER.findall(text):
        if name not in VARIABLES:
            close = difflib.get_close_matches(name, VARIABLES, n=1)
            errors.append(f'{label}: unknown variable {{{name}}}' + (f' (did you mean {{{close[0]}}}?)' if close else '.'))
    if '{' in _PLACEHOLDER.sub('', text) or '}' in _PLACEHOLDER.sub('', text):
        errors.append(f'{label}: a curly brace is not closed. Variables look like {{city}}.')
    return errors


def tidy(text: str, had_fallback: bool) -> str:
    s = re.sub(r'\s+', ' ', text)
    if had_fallback:  # a value was missing: remove the words/punctuation that depended on it
        s = re.sub(r'\b(?:in|at|of|from)\s*(?=[,.|]|$)', '', s, flags=re.I)
        s = re.sub(r'([,;])\s*(?=[,;])', '', s)
        s = re.sub(r'[,;]\s*(?=\|)', ' ', s)
        s = re.sub(r'(\|\s*)(?=\|)', '', s)
    s = re.sub(r'\s+([,.;:])', r'\1', s)
    s = re.sub(r'^[\s,;|:\-–]+|[\s,;|:\-–]+$', '', s)
    return re.sub(r'\s+', ' ', s).strip()


def render_template(text: str, school) -> tuple[str, list[str]]:
    """Fills {variables} from the school record. Returns (text, names of variables that were empty)."""
    used: list[str] = []

    def sub(m):
        name = m.group(1)
        if name not in VARIABLES:
            return ''  # never leak an unknown placeholder
        value = str(VARIABLES[name][1](school) or '').strip()
        if not value:
            used.append(name)
            return FALLBACKS.get(name, '')
        return value
    return tidy(_PLACEHOLDER.sub(sub, text or ''), bool(used)), used


def truncate(text: str, limit: int) -> str:
    if len(text) <= limit:
        return text
    cut = text[:limit - 1].rsplit(' ', 1)[0].rstrip(' ,.;:|-')
    return cut + '…'


def length_notes(title: str, desc: str) -> tuple[list[str], list[str]]:
    warns, errs = [], []
    if not title:
        errs.append('The title is empty.')
    elif len(title) > TITLE_MAX:
        errs.append(f'The title is {len(title)} characters (maximum {TITLE_MAX}).')
    elif len(title) > TITLE_WARN:
        warns.append(f'Title is {len(title)} characters; Google usually shows about {TITLE_WARN}.')
    if not desc:
        errs.append('The description is empty.')
    elif len(desc) > DESC_MAX:
        errs.append(f'The description is {len(desc)} characters (maximum {DESC_MAX}).')
    elif len(desc) > DESC_WARN:
        warns.append(f'Description is {len(desc)} characters; Google usually shows about {DESC_WARN}.')
    return warns, errs


def validate_override(kind: str, enabled: bool, text: str) -> list[str]:
    text = (text or '').strip()
    errs = []
    if '{' in text or '}' in text:
        errs.append(f'The custom {kind} cannot contain {{ }}. It is shown exactly as typed; use a template for variables.')
    if len(text) > (TITLE_MAX if kind == 'title' else DESC_MAX):
        errs.append(f'The custom {kind} is {len(text)} characters (maximum {TITLE_MAX if kind == "title" else DESC_MAX}).')
    if enabled and not text:
        errs.append(f'Type the custom {kind}, or turn its override off.')
    return errs


def validate_canonical(value: str, site: str) -> tuple[list[str], str]:
    """Canonical overrides must be on this website (no pointing the page at someone else's domain)."""
    from urllib.parse import urlparse
    v = (value or '').strip()
    if not v:
        return [], ''
    if v.startswith('/') and not v.startswith('//'):
        v = site.rstrip('/') + v
    u, base = urlparse(v), urlparse(site)
    if u.scheme not in ('http', 'https') or not u.netloc or re.search(r'[\s<>"\']', v):
        return ['The canonical URL must be a full web address such as https://yourdomain/schools/name.'], ''
    if u.netloc.lower() != base.netloc.lower():
        return [f'The canonical URL must stay on {base.netloc}.'], ''
    if len(v) > 500:
        return ['The canonical URL is too long (500 characters maximum).'], ''
    return [], v


def validate_image_url(value: str) -> list[str]:
    v = (value or '').strip()
    if not v:
        return []
    if len(v) > 500 or re.search(r'[\s<>"\']', v) or not (v.startswith('https://') or v.startswith('http://') or (v.startswith('/') and not v.startswith('//'))):
        return ['The social image must be a web address starting with https:// (or a path starting with /), without spaces.']
    return []


@dataclass
class State:
    """Everything stored per school (mirrors SeoSetting). Compared / saved / restored as a unit."""
    title_template_id: int | None = None
    description_template_id: int | None = None
    title_override_enabled: bool = False
    title_override: str = ''
    description_override_enabled: bool = False
    description_override: str = ''
    noindex: bool = False
    canonical_override: str = ''
    og_image_override: str = ''


STATE_FIELDS = [f.name for f in fields(State)]


def state_from_dict(d: dict | None) -> State:
    d = d or {}
    return State(**{k: d[k] for k in STATE_FIELDS if k in d})


def _match(key, want, school) -> bool:
    want = str(want).strip().lower()
    if key == 'state':
        return (school.state or '').lower() == want
    if key == 'city':
        return (school.city or '').lower() == want
    if key == 'type':
        return (school.type or '').lower() == want
    if key == 'board':
        return want in [b.lower() for b in (school.boards or [])]
    return False


def best_template(school, templates):
    """Most specific active scoped template; else the default template; else the built-in default."""
    scored = []
    for t in templates:
        keys = [k for k in SCOPE_KEYS if (t.scope or {}).get(k)]
        if keys and all(_match(k, t.scope[k], school) for k in keys):
            scored.append(((len(keys), t.priority, t.pk), t))
    if scored:
        return max(scored, key=lambda x: x[0])[1]
    for t in templates:
        if t.is_default and not any((t.scope or {}).get(k) for k in SCOPE_KEYS):
            return t
    return BUILTIN


def effective(school, state: State | None, templates) -> dict:
    """The metadata the public page uses. Override (when ON) beats templates."""
    state = state or State()
    by_id = {t.pk: t for t in templates}
    auto = best_template(school, templates)

    def pick(tid):
        return by_id.get(tid) or auto
    used: list[str] = []
    tt, dt = pick(state.title_template_id), pick(state.description_template_id)
    if state.title_override_enabled and state.title_override.strip():
        title, tsrc = state.title_override.strip(), 'override'
    else:
        title, u = render_template(tt.title_template, school)
        used += u
        tsrc = f'template: {tt.name}'
    if state.description_override_enabled and state.description_override.strip():
        desc, dsrc = state.description_override.strip(), 'override'
    else:
        desc, u = render_template(dt.description_template, school)
        used += u
        dsrc = f'template: {dt.name}'
    if not title:  # never an empty <title>
        title, _ = render_template(BUILTIN.title_template, school)
    if not desc:
        desc, _ = render_template(BUILTIN.description_template, school)
    return {'title': title, 'description': desc, 'title_source': tsrc, 'description_source': dsrc,
            'fallbacks': sorted(set(used))}


# ----------------------------------------------------------------------------- database helpers
def active_templates():
    from .models import SeoTemplate
    return list(SeoTemplate.objects.filter(active=True, page_type='school_profile'))


def get_setting(school):
    from django.core.exceptions import ObjectDoesNotExist
    try:
        return school.seo
    except ObjectDoesNotExist:
        return None


def state_of(setting) -> State:
    if setting is None:
        return State()
    return State(**{k: getattr(setting, k) for k in STATE_FIELDS})


def canonical_url(school) -> str:
    from .conf import FRONTEND_URL
    return f'{FRONTEND_URL.rstrip("/")}/schools/{school.slug}'


def public_meta(school, templates=None) -> dict:
    """Used by the public API. Always non-empty, no placeholders, length-capped. Includes robots + canonical + social image."""
    from .conf import FRONTEND_URL
    st = state_of(get_setting(school))
    eff = effective(school, st, templates if templates is not None else active_templates())
    image = (st.og_image_override or getattr(school, 'image', '') or getattr(school, 'logo', '') or '').strip()
    if image.startswith('/') and not image.startswith('//'):
        image = FRONTEND_URL.rstrip('/') + image
    if not image.startswith(('http://', 'https://')):
        image = ''  # never emit data: URLs or junk as a social image
    return {'title': truncate(eff['title'], TITLE_MAX), 'description': truncate(eff['description'], DESC_MAX),
            'canonical': st.canonical_override.strip() or canonical_url(school), 'noindex': bool(st.noindex), 'image': image}


def filter_schools(p: dict):
    from django.db.models import Q
    from .models import SCHOOL_STATUSES, SCHOOL_TYPES, School
    qs = School.objects.all().select_related('seo')
    q = (p.get('q') or '').strip()
    if q:
        qs = qs.filter(Q(name__icontains=q) | Q(city__icontains=q) | Q(slug__icontains=q) | Q(branch_name__icontains=q))
    if p.get('state'):
        qs = qs.filter(state__iexact=p['state'])
    if p.get('city'):
        qs = qs.filter(city__iexact=p['city'])
    if p.get('type') in SCHOOL_TYPES:
        qs = qs.filter(type=p['type'])
    if p.get('board'):
        qs = qs.extra(where=['EXISTS (SELECT 1 FROM unnest("schools"."boards") b WHERE lower(b) = lower(%s))'], params=[p['board']])
    if p.get('status') in SCHOOL_STATUSES:
        qs = qs.filter(status=p['status'])
    t, d = Q(seo__title_override_enabled=True), Q(seo__description_override_enabled=True)
    ov = p.get('override')
    if ov == 'none':
        qs = qs.exclude(t).exclude(d)
    elif ov == 'title':
        qs = qs.filter(t)
    elif ov == 'description':
        qs = qs.filter(d)
    elif ov == 'both':
        qs = qs.filter(t & d)
    elif ov == 'any':
        qs = qs.filter(t | d)
    return qs.order_by('name', 'id')


def resolve_selection(sel: dict):
    """{"mode":"ids","ids":[..]} or {"mode":"all","filters":{..},"exclude":[..]}: 'all' covers every page of the filtered list."""
    from .models import School
    if (sel or {}).get('mode') == 'all':
        qs = filter_schools(sel.get('filters') or {})
        ex = [int(i) for i in sel.get('exclude') or [] if str(i).isdigit()]
        return qs.exclude(id__in=ex) if ex else qs
    ids = [int(i) for i in (sel or {}).get('ids') or [] if str(i).isdigit()][:20000]
    return School.objects.filter(id__in=ids).select_related('seo').order_by('name', 'id')


_notify_state = threading.local()


def reset_notify() -> None:
    """Call before a save; last_notify_ok() then tells whether the purge call that followed succeeded."""
    _notify_state.ok = None


def last_notify_ok():
    """True = the website confirmed the cache purge, False = the call failed or was skipped (secret missing), None = no call yet."""
    return getattr(_notify_state, 'ok', None)


def notify_frontend(slugs: list[str], everything: bool = False) -> None:
    """Asks the Next.js site to drop its cached metadata (best effort; it also refreshes itself every 60 seconds)."""
    secret = os.environ.get('SEO_REVALIDATE_SECRET')
    if not secret:
        _notify_state.ok = False
        log.warning('SEO_REVALIDATE_SECRET is not set: saved SEO text will reach the live site only after its 60 s cache expires.')
        return
    from .conf import FRONTEND_URL
    body = json.dumps({'all': True} if everything or len(slugs) > 50 else {'slugs': slugs}).encode()
    req = urllib.request.Request(FRONTEND_URL.rstrip('/') + '/seo-revalidate', data=body, method='POST',
                                 headers={'Content-Type': 'application/json', 'X-Revalidate-Secret': secret})
    try:
        urllib.request.urlopen(req, timeout=4).read()
        _notify_state.ok = True
    except Exception as e:  # noqa: BLE001
        _notify_state.ok = False
        log.warning('SEO revalidate call failed: %s', e)


def _on_commit_notify(slugs, everything=False):
    from django.db import transaction
    transaction.on_commit(lambda: notify_frontend(slugs, everything))


def write_state(obj, st: State, actor: str):
    from django.utils import timezone
    for k in STATE_FIELDS:
        setattr(obj, k, getattr(st, k))
    obj.updated_by, obj.updated_at = actor, timezone.now()


def _row(school, before, after, status, reason, conflict):
    return {'id': school.id, 'name': school.name, 'branch': school.branch_name or '', 'city': school.city, 'state': school.state, 'slug': school.slug,
            'before': {'title': before['title'], 'description': before['description']},
            'after': {'title': after['title'], 'description': after['description']}, 'status': status, 'reason': reason, 'conflict': conflict}


PARTS = {'title': ('title',), 'description': ('description',), 'both': ('title', 'description')}


def plan_one(st: State, action: str, opts: dict, tpl_by_id: dict, confirm: bool):
    """-> (new_state, status 'apply'|'skipped', reason, conflict). A 'conflict' = a manual override would be replaced."""
    new = replace(st)
    parts = PARTS.get(opts.get('parts') or 'both', PARTS['both'])
    conflict = False
    if action in ('apply_template', 'restore_default'):
        t = tpl_by_id.get(int(opts['template_id'])) if action == 'apply_template' else None
        for p in parts:
            if getattr(st, f'{p}_override_enabled'):
                conflict = True
            setattr(new, f'{p}_template_id', t.pk if t else None)
            setattr(new, f'{p}_override_enabled', False)
        if conflict and not confirm:
            return st, 'skipped', 'Has a custom value that would be replaced (needs your confirmation)', True
    elif action in ('noindex_on', 'noindex_off'):
        new.noindex = action == 'noindex_on'
    elif action == 'enable_override':
        for p in parts:
            if not getattr(st, f'{p}_override').strip():
                return st, 'skipped', f'No custom {p} saved yet for this school', False
            setattr(new, f'{p}_override_enabled', True)
    elif action == 'disable_override':
        for p in parts:
            setattr(new, f'{p}_override_enabled', False)
    else:
        raise ValueError(f'Unknown action: {action}')
    if new == st:
        return st, 'skipped', 'Nothing to change (already like this)', False
    return new, 'apply', '', conflict


ACTIONS = ('apply_template', 'enable_override', 'disable_override', 'restore_default', 'noindex_on', 'noindex_off')
MASS_NOINDEX = 20  # hiding more schools than this from Google needs an explicit confirmation


def run_bulk(actor: str, action: str, selection: dict, opts: dict, dry_run: bool, confirm: bool) -> dict:
    """Preview (dry_run) or apply. Applies in chunks of 500, each chunk in its own transaction."""
    from django.db import transaction
    from .models import School, SeoSetting, SeoTemplate, SeoVersion
    if action not in ACTIONS:
        raise ValueError('Choose an action.')
    templates = active_templates()
    tpl_by_id = {t.pk: t for t in templates}
    if action == 'apply_template':
        try:
            if int(opts.get('template_id') or 0) not in tpl_by_id:
                raise ValueError
        except (TypeError, ValueError):
            raise ValueError('Choose an active template to apply.')
    ids = list(resolve_selection(selection).values_list('id', flat=True))
    mass = action == 'noindex_on' and len(ids) > MASS_NOINDEX
    if mass and not dry_run and not confirm:
        raise ValueError(f'Hiding {len(ids)} schools from Google needs your confirmation (tick the box in the preview).')
    batch = uuid.uuid4().hex
    counts = Counter()
    reasons: Counter = Counter()
    rows, title_seen, desc_seen, slugs = [], Counter(), Counter(), []
    for i in range(0, len(ids), 500):
        chunk_ids = ids[i:i + 500]
        schools = {s.id: s for s in School.objects.filter(id__in=chunk_ids).select_related('seo')}
        todo = []
        for sid in chunk_ids:
            s = schools.get(sid)
            if s is None:
                continue
            st = state_of(get_setting(s))
            new, status, reason, conflict = plan_one(st, action, opts, tpl_by_id, confirm)
            before = effective(s, st, templates)
            after = effective(s, new, templates) if status == 'apply' else before
            if status == 'apply':
                _, errs = length_notes(after['title'], after['description'])
                if errs:
                    status, reason = 'failed', errs[0]
            counts['conflicts'] += 1 if conflict else 0
            if status == 'apply':
                title_seen[after['title']] += 1
                desc_seen[after['description']] += 1
                todo.append((s, st, new))
            else:
                counts[status] += 1
                reasons[reason] += 1
            if len(rows) < 100 or status == 'failed':
                if len(rows) < 150:
                    rows.append(_row(s, before, after, status, reason, conflict))
        if dry_run:
            counts['will_update'] += len(todo)
            continue
        try:
            with transaction.atomic():
                existing = {x.school_id: x for x in SeoSetting.objects.filter(school_id__in=[t[0].id for t in todo])}
                creates, updates, versions = [], [], []
                for s, old, new in todo:
                    obj = existing.get(s.id)
                    if obj is None:
                        obj = SeoSetting(school_id=s.id)
                        creates.append(obj)
                    else:
                        updates.append(obj)
                    write_state(obj, new, actor)
                    versions.append(SeoVersion(kind='school', school_id=s.id, batch_id=batch, action=action, old_values=asdict(old),
                                               new_values=asdict(new), actor=actor, meta={'opts': opts}))
                SeoSetting.objects.bulk_create(creates)
                if updates:
                    SeoSetting.objects.bulk_update(updates, STATE_FIELDS + ['updated_by', 'updated_at'])
                SeoVersion.objects.bulk_create(versions)
            counts['updated'] += len(todo)
            slugs += [t[0].slug for t in todo]
        except Exception as e:  # noqa: BLE001
            log.exception('SEO bulk chunk failed')
            counts['failed'] += len(todo)
            reasons[f'Database error: {str(e)[:120]}'] += len(todo)
    if not dry_run and slugs:
        _on_commit_notify(slugs)
    return {'batch_id': batch if not dry_run else None, 'dry_run': dry_run, 'mass_noindex': mass, 'total': len(ids), 'updated': counts['updated'], 'will_update': counts['will_update'],
            'skipped': counts['skipped'], 'failed': counts['failed'], 'conflicts': counts['conflicts'],
            'duplicate_titles': sum(1 for v in title_seen.values() if v > 1), 'duplicate_descriptions': sum(1 for v in desc_seen.values() if v > 1),
            'reasons': [{'reason': r, 'count': c} for r, c in reasons.most_common(10)], 'rows': rows}


def save_school(actor: str, school, data: dict) -> dict:
    """Individual controls: title / description override ON-OFF + text, and the template for each part."""
    from django.db import transaction
    from .models import SeoSetting, SeoTemplate, SeoVersion
    # Read the saved row fresh (not school.seo): that attribute is cached on the object and can be stale after an earlier save.
    old = state_of(SeoSetting.objects.filter(school_id=school.id).first())
    new = replace(old)
    errors: list[str] = []
    for kind in ('title', 'description'):
        if f'{kind}_override_enabled' in data or f'{kind}_override' in data:
            en = bool(data.get(f'{kind}_override_enabled', getattr(old, f'{kind}_override_enabled')))
            tx = str(data.get(f'{kind}_override', getattr(old, f'{kind}_override')) or '').strip()
            errors += validate_override(kind, en, tx)
            setattr(new, f'{kind}_override_enabled', en)
            setattr(new, f'{kind}_override', tx)
        if f'{kind}_template_id' in data:
            tid = data[f'{kind}_template_id'] or None
            if tid is not None and not SeoTemplate.objects.filter(pk=tid, active=True).exists():
                errors.append(f'The chosen {kind} template does not exist or is switched off.')
            setattr(new, f'{kind}_template_id', int(tid) if tid else None)
    from .conf import FRONTEND_URL
    if 'noindex' in data:
        new.noindex = bool(data['noindex'])
    if 'canonical_override' in data:
        e, v = validate_canonical(data['canonical_override'], FRONTEND_URL)
        errors += e
        new.canonical_override = v
    if 'og_image_override' in data:
        errors += validate_image_url(data['og_image_override'])
        new.og_image_override = str(data['og_image_override'] or '').strip()
    templates = active_templates()
    eff = effective(school, new, templates)
    warns, errs = length_notes(eff['title'], eff['description'])
    errors += errs
    if errors:
        raise ValueError('\n'.join(dict.fromkeys(errors)))
    if new != old:
        with transaction.atomic():
            obj = SeoSetting.objects.filter(school_id=school.id).first() or SeoSetting(school_id=school.id)
            write_state(obj, new, actor)
            obj.save()
            SeoVersion.objects.create(kind='school', school_id=school.id, batch_id=uuid.uuid4().hex, action='edit',
                                      old_values=asdict(old), new_values=asdict(new), actor=actor)
        _on_commit_notify([school.slug])
    return {**eff, 'warnings': warns, 'state': asdict(new), 'changed': new != old}


def save_template(actor: str, data: dict, pk=None) -> dict:
    from django.db import transaction
    from django.utils import timezone
    from .models import SCHOOL_TYPES, SeoTemplate, SeoVersion, School
    name = str(data.get('name') or '').strip()
    tt, dt = str(data.get('title_template') or '').strip(), str(data.get('description_template') or '').strip()
    errors = []
    if not name:
        errors.append('Give the template a name.')
    errors += validate_template(tt, 'Title template') + validate_template(dt, 'Description template')
    scope = {k: str(v).strip() for k, v in (data.get('scope') or {}).items() if k in SCOPE_KEYS and str(v or '').strip()}
    if scope.get('type') and scope['type'] not in SCHOOL_TYPES:
        errors.append('School type must be one of: ' + ', '.join(SCHOOL_TYPES))
    is_default = bool(data.get('is_default'))
    if is_default and scope:
        errors.append('The default template applies to every school, so it cannot have a state / city / type / board scope.')
    try:
        priority = int(data.get('priority') or 0)
    except (TypeError, ValueError):
        priority = 0
        errors.append('Priority must be a whole number.')
    if not errors:  # sanity-render against a real school it would apply to
        sample = filter_schools({k: scope.get(k) for k in SCOPE_KEYS}).first()
        if sample:
            _, errs = length_notes(render_template(tt, sample)[0], render_template(dt, sample)[0])
            errors += [f'Example school "{sample.name}": {e}' for e in errs]
    if errors:
        raise ValueError('\n'.join(errors))
    keys = ('name', 'title_template', 'description_template', 'scope', 'priority', 'is_default', 'active')
    with transaction.atomic():
        obj = SeoTemplate.objects.select_for_update().get(pk=pk) if pk else SeoTemplate(created_by=actor)
        old = {k: getattr(obj, k) for k in keys} if pk else {}
        obj.name, obj.title_template, obj.description_template, obj.scope = name, tt, dt, scope
        obj.priority, obj.is_default, obj.active, obj.updated_by, obj.updated_at = priority, is_default, bool(data.get('active', True)), actor, timezone.now()
        obj.save()
        if obj.is_default:
            SeoTemplate.objects.filter(page_type=obj.page_type, is_default=True).exclude(pk=obj.pk).update(is_default=False)
        new = {k: getattr(obj, k) for k in keys}
        affected = filter_schools({k: scope.get(k) for k in SCOPE_KEYS}).count()
        SeoVersion.objects.create(kind='template', template=obj, batch_id=uuid.uuid4().hex, action='template_update' if pk else 'template_create',
                                  old_values=old, new_values=new, actor=actor, meta={'affected_schools': affected})
    _on_commit_notify([], everything=True)
    return {'id': obj.pk, 'affected_schools': affected}


def restore_versions(actor: str, version_id=None, batch_id=None) -> dict:
    """Puts back the 'before' values of one version, or of every version in a bulk batch."""
    from django.db import transaction
    from .models import SeoSetting, SeoTemplate, SeoVersion
    qs = SeoVersion.objects.filter(batch_id=batch_id) if batch_id else SeoVersion.objects.filter(pk=version_id)
    versions = list(qs.exclude(action__startswith='restore'))
    if not versions:
        raise ValueError('Nothing to restore.')
    new_batch, restored, slugs = uuid.uuid4().hex, 0, []
    with transaction.atomic():
        for v in versions:
            if v.kind == 'school' and v.school_id:
                obj = SeoSetting.objects.filter(school_id=v.school_id).first() or SeoSetting(school_id=v.school_id)
                cur = state_of(obj if obj.pk else None)
                target = state_from_dict(v.old_values)
                if target.title_template_id and not SeoTemplate.objects.filter(pk=target.title_template_id).exists():
                    target.title_template_id = None
                if target.description_template_id and not SeoTemplate.objects.filter(pk=target.description_template_id).exists():
                    target.description_template_id = None
                write_state(obj, target, actor)
                obj.save()
                SeoVersion.objects.create(kind='school', school_id=v.school_id, batch_id=new_batch, action='restore_version',
                                          old_values=asdict(cur), new_values=asdict(target), actor=actor, meta={'restored_from': v.pk})
                slugs.append(obj.school.slug)
                restored += 1
            elif v.kind == 'template' and v.template_id and v.old_values:
                t = SeoTemplate.objects.get(pk=v.template_id)
                cur = {k: getattr(t, k) for k in v.old_values}
                for k, val in v.old_values.items():
                    setattr(t, k, val)
                t.updated_by = actor
                t.save()
                SeoVersion.objects.create(kind='template', template=t, batch_id=new_batch, action='restore_version', old_values=cur,
                                          new_values=v.old_values, actor=actor, meta={'restored_from': v.pk})
                restored += 1
            elif v.kind == 'template':
                raise ValueError('This is the version that created the template; switch the template off instead of restoring it.')
    _on_commit_notify(slugs, everything=not slugs)
    return {'restored': restored}
