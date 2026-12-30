"""JSON API for the React admin page /admin/seo (SEO title + description templates, per-school overrides, bulk edits).

Auth: the same admin cookie login as every other /api/admin/* route (@admin_view). Writes also need the X-Requested-With header
(CsrfHeaderMiddleware). All rules (variables, validation, history, cache purge) live in core/seo.py and are shared with the
Django-admin "Dynamic Metadata" page, so both screens always agree.

  GET   /api/admin/seo/meta                  variables, limits, filters, templates, default template
  GET   /api/admin/seo/schools               list (filters: q, state, city, type, board, status, override, page, limit)
  GET   /api/admin/seo/schools/<id>          one school
  PATCH /api/admin/seo/schools/<id>          save overrides / template choice / noindex   (body carries `version` for conflict detection)
  POST  /api/admin/seo/schools/<id>/reset    back to the template defaults
  GET   /api/admin/seo/default-template      the default title + description template
  PUT   /api/admin/seo/default-template      save it (body carries `version`)
  POST  /api/admin/seo/preview               authoritative render + validation of unsaved text
  POST  /api/admin/seo/bulk                  dry run / apply on many schools
"""
from django.db import transaction

from . import models as m
from . import seo
from .errors import ApiError
from .validators import json_body
from .views_panel import admin_view, by_method, done, meta, paging


def _actor(request) -> str:
    me = request.me
    return getattr(me, 'email', None) or str(getattr(me, 'id', 'admin'))


def _value_errors(exc: ValueError) -> ApiError:
    errors = [x for x in str(exc).split('\n') if x]
    return ApiError(400, errors[0] if errors else 'Invalid SEO data', {'seo': errors})


def _version(obj) -> str:
    return obj.updated_at.isoformat() if obj is not None and getattr(obj, 'updated_at', None) else ''


def _variables_of(s) -> dict:
    return {k: str(getter(s) or '').strip() for k, (_label, getter) in seo.VARIABLES.items()}


def school_row(s, templates) -> dict:
    """Everything the page needs to render one school instantly in the browser (variables + the template text that applies)."""
    setting = seo.get_setting(s)
    st = seo.state_of(setting)
    eff = seo.effective(s, st, templates)
    by_id = {t.pk: t for t in templates}
    auto = seo.best_template(s, templates)
    tt, dt = by_id.get(st.title_template_id) or auto, by_id.get(st.description_template_id) or auto
    return {
        'id': s.id, 'name': s.name, 'branchName': s.branch_name or '', 'city': s.city or '', 'state': s.state or '', 'slug': s.slug,
        'type': s.type, 'status': s.status, 'url': seo.canonical_url(s),
        'title': eff['title'], 'description': eff['description'], 'titleSource': eff['title_source'], 'descriptionSource': eff['description_source'],
        'fallbacks': eff['fallbacks'], 'variables': _variables_of(s),
        'titleTemplate': tt.title_template, 'descriptionTemplate': dt.description_template,
        'titleOverrideEnabled': st.title_override_enabled, 'titleOverride': st.title_override,
        'descriptionOverrideEnabled': st.description_override_enabled, 'descriptionOverride': st.description_override,
        'noindex': st.noindex, 'version': _version(setting),
    }


def _default_template():
    return m.SeoTemplate.objects.filter(page_type='school_profile', is_default=True).order_by('-updated_at').first()


def _default_json() -> dict:
    t = _default_template()
    return {'id': t.pk if t else None, 'titleTemplate': t.title_template if t else seo.BUILTIN.title_template,
            'descriptionTemplate': t.description_template if t else seo.BUILTIN.description_template,
            'isBuiltin': t is None, 'version': _version(t), 'updatedBy': t.updated_by if t else ''}


def _filters(request) -> dict:
    return {k: request.GET.get(k, '') for k in ('q', 'state', 'city', 'type', 'board', 'status', 'override')}


@admin_view
def seo_meta(request):
    def get(request):
        sch = m.School.objects.all()
        boards = sorted({b for bs in sch.values_list('boards', flat=True) for b in (bs or []) if b})
        by_state: dict[str, set] = {}
        for st, ct in sch.values_list('state', 'city').distinct():
            if st and ct:
                by_state.setdefault(st, set()).add(ct)
        return done({
            'variables': [{'name': k, 'label': v[0]} for k, v in seo.VARIABLES.items()],
            'limits': {'titleWarn': seo.TITLE_WARN, 'titleMax': seo.TITLE_MAX, 'descWarn': seo.DESC_WARN, 'descMax': seo.DESC_MAX, 'templateMax': seo.TEMPLATE_MAX},
            'fallbacks': seo.FALLBACKS,
            'types': m.SCHOOL_TYPES, 'boards': boards, 'statuses': m.SCHOOL_STATUSES,
            'states': sorted(by_state), 'cities': {k: sorted(v) for k, v in by_state.items()},
            'templates': [{'id': t.pk, 'name': t.name, 'titleTemplate': t.title_template, 'descriptionTemplate': t.description_template,
                           'scope': t.scope or {}, 'isDefault': t.is_default} for t in seo.active_templates()],
            'defaultTemplate': _default_json(),
        })
    return by_method(request, GET=get)


@admin_view
def seo_schools(request):
    def get(request):
        page, limit = paging(request, default=25, maximum=100)
        qs = seo.filter_schools(_filters(request))
        total = qs.count()
        templates = seo.active_templates()
        rows = [school_row(s, templates) for s in qs[(page - 1) * limit: page * limit]]
        return done(rows, meta=meta(total, page, limit))
    return by_method(request, GET=get)


@admin_view
def seo_school(request, id):
    def one():
        try:
            return seo.filter_schools({}).get(pk=int(id))
        except (ValueError, m.School.DoesNotExist):
            raise ApiError(404, 'School not found')

    def get(request):
        return done(school_row(one(), seo.active_templates()))

    def patch(request):
        body = json_body(request)
        school = one()
        seo.reset_notify()
        expected = body.pop('version', None)
        allowed = {k: body[k] for k in ('title_override_enabled', 'title_override', 'description_override_enabled', 'description_override',
                                       'title_template_id', 'description_template_id', 'noindex') if k in body}
        try:
            with transaction.atomic():
                current = m.SeoSetting.objects.select_for_update().filter(school_id=school.id).first()
                if expected is not None and _version(current) != expected:
                    raise ApiError(409, 'Someone else changed this school\'s SEO after you opened it. Reload it to see their version, then apply your edit again.')
                result = seo.save_school(_actor(request), school, allowed)
        except ValueError as e:
            raise _value_errors(e)
        school = one()
        return done(school_row(school, seo.active_templates()), changed=result['changed'], warnings=result['warnings'], revalidated=seo.last_notify_ok())

    return by_method(request, GET=get, PATCH=patch)


@admin_view
def seo_school_reset(request, id):
    def post(request):
        try:
            school = seo.filter_schools({}).get(pk=int(id))
        except (ValueError, m.School.DoesNotExist):
            raise ApiError(404, 'School not found')
        seo.reset_notify()
        try:
            with transaction.atomic():
                result = seo.save_school(_actor(request), school, {'title_override_enabled': False, 'description_override_enabled': False,
                                                                    'title_template_id': None, 'description_template_id': None})
        except ValueError as e:
            raise _value_errors(e)
        school = seo.filter_schools({}).get(pk=school.pk)
        return done(school_row(school, seo.active_templates()), changed=result['changed'], revalidated=seo.last_notify_ok())
    return by_method(request, POST=post)


@admin_view
def seo_default_template(request):
    def get(request):
        return done(_default_json())

    def put(request):
        body = json_body(request)
        tpl = _default_template()
        seo.reset_notify()
        try:
            with transaction.atomic():
                current = m.SeoTemplate.objects.select_for_update().filter(pk=tpl.pk).first() if tpl else None
                if tpl and body.get('version') is not None and _version(current) != body.get('version'):
                    raise ApiError(409, 'The default template was changed by someone else. Reload to see their version, then apply your edit again.')
                seo.save_template(_actor(request), {
                    'name': tpl.name if tpl else 'Default',
                    'title_template': body.get('titleTemplate'), 'description_template': body.get('descriptionTemplate'),
                    'scope': {}, 'priority': tpl.priority if tpl else 0, 'is_default': True, 'active': True,
                }, tpl.pk if tpl else None)
        except ValueError as e:
            raise _value_errors(e)
        return done(_default_json(), revalidated=seo.last_notify_ok())
    return by_method(request, GET=get, PUT=put)


@admin_view
def seo_preview(request):
    """Authoritative render of unsaved text (the browser already shows an instant local preview; this confirms it and adds server-side rules)."""
    def post(request):
        b = json_body(request)
        tt, dt = str(b.get('titleTemplate') or ''), str(b.get('descriptionTemplate') or '')
        school_id = b.get('schoolId')
        errors = seo.validate_template(tt, 'Title template') + seo.validate_template(dt, 'Description template')
        qs = seo.filter_schools({})
        school = qs.filter(pk=int(school_id)).first() if str(school_id or '').isdigit() else qs.first()
        if school is None:
            return done({'title': '', 'description': '', 'errors': errors + ['There is no school to preview with.'], 'warnings': [], 'fallbacks': []})
        title, u1 = seo.render_template(tt, school) if not seo.validate_template(tt) else ('', [])
        desc, u2 = seo.render_template(dt, school) if not seo.validate_template(dt) else ('', [])
        warns, errs = seo.length_notes(title, desc) if (title or desc) else ([], [])
        return done({'school': {'id': school.id, 'name': school.name}, 'title': title, 'description': desc, 'fallbacks': sorted(set(u1 + u2)),
                     'warnings': warns, 'errors': errors + (errs if not errors else []), 'requestId': b.get('requestId')})
    return by_method(request, POST=post)


@admin_view
def seo_bulk(request):
    def post(request):
        b = json_body(request)
        opts = b.get('options') or {}
        seo.reset_notify()
        try:
            result = seo.run_bulk(_actor(request), b.get('action'), b.get('selection') or {}, opts, bool(b.get('dryRun', True)), bool(b.get('confirmReplace')))
        except ValueError as e:
            raise _value_errors(e)
        return done(result, revalidated=seo.last_notify_ok() if not b.get('dryRun', True) else None)
    return by_method(request, POST=post)


def _norm_gg_path(raw: str) -> str:
    from urllib.parse import urlparse
    s = (raw or '').strip()
    if not s:
        return ''
    if s.startswith(('http://', 'https://')):
        p = urlparse(s)
        s = p.path + (f'?{p.query}' if p.query else '')
    if not s.startswith('/'):
        s = '/' + s
    if len(s) > 1 and '?' not in s and s.endswith('/'):
        s = s.rstrip('/')
    return s[:500]


def seo_redirect_map(request):
    from django.http import JsonResponse
    from django.core.cache import cache
    from core.models import SlugRedirect, SiteSetting
    cached = cache.get('gg_redirect_map_v1')
    if cached is not None:
        return JsonResponse(cached)
    mapping = {}
    for sr in SlugRedirect.objects.select_related('school').all():
        if sr.old_slug and sr.school and sr.school.slug:
            mapping[f'/schools/{sr.old_slug}'] = {'new_path': f'/schools/{sr.school.slug}', 'status_code': 301}
    setting = SiteSetting.objects.filter(key='url_redirects_map').first()
    if setting and setting.value:
        try:
            raw_map = json.loads(setting.value) if isinstance(setting.value, str) else setting.value
        except Exception:
            raw_map = {}
        if isinstance(raw_map, dict):
            for k, v in raw_map.items():
                if isinstance(v, dict) and v.get('new_path'):
                    mapping[k] = v
    payload = {'redirects': mapping, 'count': len(mapping)}
    cache.set('gg_redirect_map_v1', payload, timeout=60)
    return JsonResponse(payload)


@admin_view
def seo_redirects_bulk_import(request):
    def post(request):
        import csv, io, json, xml.etree.ElementTree as ET
        from urllib.parse import urlparse
        from django.core.cache import cache
        from core.models import School, SeoSetting, SiteSetting

        rows = []
        uploaded = request.FILES.get('file')
        if uploaded:
            fname = uploaded.name.lower()
            if fname.endswith('.json'):
                data = json.loads(uploaded.read().decode('utf-8'))
                rows = data if isinstance(data, list) else data.get('rows', data.get('redirects', [data]))
            elif fname.endswith('.csv'):
                rows = list(csv.DictReader(io.StringIO(uploaded.read().decode('utf-8-sig'))))
            elif fname.endswith('.xml'):
                root = ET.fromstring(uploaded.read().decode('utf-8-sig'))
                for elem in root.iter():
                    if elem.tag.endswith('url'):
                        loc = next((c.text.strip() for c in elem if c.tag.endswith('loc') and c.text), '')
                        if loc:
                            rows.append({'old_url': loc, 'new_url': urlparse(loc).path or '/'})
        else:
            b = json_body(request)
            rows = b.get('rows') if isinstance(b.get('rows'), list) else []

        setting, _ = SiteSetting.objects.get_or_create(key='url_redirects_map', defaults={'value': '{}'})
        try:
            parsed_existing = json.loads(setting.value) if isinstance(setting.value, str) and setting.value.strip() else setting.value
        except Exception:
            parsed_existing = {}
        mapping = dict(parsed_existing) if isinstance(parsed_existing, dict) else {}
        redirects_saved = 0
        seo_updated = 0
        for raw in rows:
            if not isinstance(raw, dict):
                continue
            r = {str(k).strip().lower().replace(' ', '_'): v for k, v in raw.items() if k is not None}
            old_path = _norm_gg_path(str(r.get('old_url') or r.get('old_path') or r.get('from') or r.get('loc') or ''))
            new_path = _norm_gg_path(str(r.get('new_url') or r.get('new_path') or r.get('to') or r.get('target') or ''))
            code = int(r.get('status_code') or 301) if str(r.get('status_code') or '').isdigit() else 301
            if old_path and new_path and old_path != new_path:
                mapping[old_path] = {'new_path': new_path, 'status_code': code}
                redirects_saved += 1

            seo_title = str(r.get('seo_title') or r.get('title') or r.get('meta_title') or '').strip()
            seo_desc = str(r.get('seo_description') or r.get('description') or r.get('meta_description') or '').strip()
            target_for_seo = new_path or old_path
            if (seo_title or seo_desc) and target_for_seo:
                slug_cand = target_for_seo.split('?', 1)[0].strip('/').split('/')[-1]
                school = School.objects.filter(slug__iexact=slug_cand).first() if slug_cand else None
                if school:
                    seo_obj, _ = SeoSetting.objects.get_or_create(entity_type='school', entity_id=str(school.id))
                    if seo_title:
                        seo_obj.meta_title = seo_title[:255]
                    if seo_desc:
                        seo_obj.meta_description = seo_desc
                    seo_obj.save()
                    seo_updated += 1

        setting.value = json.dumps(mapping)
        setting.save(update_fields=['value'])
        cache.delete('gg_redirect_map_v1')
        return done({'redirects_saved': redirects_saved, 'seo_updated': seo_updated})
    return by_method(request, POST=post)
