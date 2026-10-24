"""Admin > SEO Management > Dynamic Metadata: page + JSON API (session login, Django permissions, CSRF token required on every POST)."""
import json

from django.contrib import admin
from django.http import Http404, JsonResponse
from django.shortcuts import render
from django.urls import path, reverse

from . import models as m
from . import seo
from .conf import FRONTEND_URL

PAGE = 25


def err(msg, status=400):
    return JsonResponse({'ok': False, 'error': msg, 'errors': [x for x in str(msg).split('\n') if x]}, status=status)


def body_of(request) -> dict:
    try:
        b = json.loads(request.body or b'{}')
    except json.JSONDecodeError:
        raise ValueError('The request was not valid JSON.')
    if not isinstance(b, dict):
        raise ValueError('The request must be a JSON object.')
    return b


def school_json(s, templates):
    st = seo.state_of(seo.get_setting(s))
    eff = seo.effective(s, st, templates)
    return {'id': s.id, 'name': s.name, 'branch': s.branch_name or '', 'city': s.city, 'state': s.state, 'slug': s.slug, 'type': s.type, 'status': s.status,
            'url': seo.canonical_url(s), 'title': eff['title'], 'description': eff['description'], 'title_source': eff['title_source'],
            'description_source': eff['description_source'], 'fallbacks': eff['fallbacks'],
            'title_override_enabled': st.title_override_enabled, 'description_override_enabled': st.description_override_enabled, 'noindex': st.noindex}


def template_json(t):
    return {'id': t.pk, 'name': t.name, 'page_type': t.page_type, 'title_template': t.title_template, 'description_template': t.description_template,
            'scope': t.scope or {}, 'priority': t.priority, 'is_default': t.is_default, 'active': t.active, 'updated_by': t.updated_by,
            'updated_at': t.updated_at.isoformat()}


class SeoManagerMixin:
    """Mixed into SeoSettingAdmin. Reads need 'view', writes need 'change' permission on SEO settings (superusers have both)."""

    def get_urls(self):
        w = self.admin_site.admin_view
        return [
            path('manager/', w(self.page), name='gg_seo_manager'),
            path('manager/api/<str:what>', w(self.api), name='gg_seo_api'),
            path('manager/api/<str:what>/<int:pk>', w(self.api), name='gg_seo_api_pk'),
        ] + super().get_urls()

    def has_add_permission(self, request):
        return False  # created through the manager so every change is versioned

    def page(self, request):
        if not self.has_view_permission(request):
            raise Http404
        ctx = {**self.admin_site.each_context(request), 'title': 'Dynamic Metadata', 'api_base': reverse('admin:gg_seo_manager'), 'can_edit': self.has_change_permission(request)}
        return render(request, 'admin/seo/manager.html', ctx)

    # ---- one dispatcher, explicit routes -------------------------------------------------------------
    def api(self, request, what, pk=None):
        write = request.method == 'POST'
        if not (self.has_change_permission(request) if write else self.has_view_permission(request)):
            return err('You do not have permission to do this.', 403)
        actor = request.user.get_username()
        try:
            handler = getattr(self, f'api_{what.replace("-", "_")}', None)
            if handler is None or (write != getattr(handler, 'is_write', False)):
                return err('Unknown request.', 404)
            return handler(request, actor, pk)
        except ValueError as e:
            return err(e)
        except m.School.DoesNotExist:
            return err('School not found.', 404)

    def api_meta(self, request, actor, pk):
        sch = m.School.objects.all()
        boards = sorted({b for bs in sch.values_list('boards', flat=True) for b in (bs or []) if b})
        by_state: dict[str, set] = {}
        for st, ct in sch.values_list('state', 'city').distinct():
            if st and ct:
                by_state.setdefault(st, set()).add(ct)
        return JsonResponse({'ok': True, 'variables': [{'name': k, 'label': v[0]} for k, v in seo.VARIABLES.items()],
                             'templates': [template_json(t) for t in m.SeoTemplate.objects.all()], 'builtin': {'title_template': seo.BUILTIN.title_template, 'description_template': seo.BUILTIN.description_template},
                             'states': sorted(by_state), 'cities': {k: sorted(v) for k, v in by_state.items()}, 'types': m.SCHOOL_TYPES, 'boards': boards,
                             'statuses': m.SCHOOL_STATUSES, 'limits': {'title_warn': seo.TITLE_WARN, 'title_max': seo.TITLE_MAX, 'desc_warn': seo.DESC_WARN, 'desc_max': seo.DESC_MAX},
                             'site': FRONTEND_URL.rstrip('/'), 'can_edit': self.has_change_permission(request)})

    def api_schools(self, request, actor, pk):
        p = {k: request.GET.get(k, '') for k in ('q', 'state', 'city', 'type', 'board', 'status', 'override')}
        qs = seo.filter_schools(p)
        total = qs.count()
        try:
            page = max(1, int(request.GET.get('page', 1)))
        except ValueError:
            page = 1
        templates = seo.active_templates()
        rows = [school_json(s, templates) for s in qs[(page - 1) * PAGE: page * PAGE]]
        return JsonResponse({'ok': True, 'total': total, 'page': page, 'pages': max(1, -(-total // PAGE)), 'page_size': PAGE, 'rows': rows})

    def api_school(self, request, actor, pk):
        s = seo.filter_schools({}).get(pk=pk)
        st = seo.state_of(seo.get_setting(s))
        d = school_json(s, seo.active_templates())
        from dataclasses import asdict
        return JsonResponse({'ok': True, 'school': d, 'state': asdict(st)})

    def api_duplicates(self, request, actor, pk):
        p = {k: request.GET.get(k, '') for k in ('q', 'state', 'city', 'type', 'board', 'status', 'override')}
        templates = seo.active_templates()
        titles: dict[str, list] = {}
        descs: dict[str, list] = {}
        for s in seo.filter_schools(p)[:5000]:
            e = seo.effective(s, seo.state_of(seo.get_setting(s)), templates)
            titles.setdefault(e['title'], []).append(s.name)
            descs.setdefault(e['description'], []).append(s.name)

        def groups(d):
            return [{'text': k, 'count': len(v), 'schools': v[:5]} for k, v in sorted(d.items(), key=lambda x: -len(x[1])) if len(v) > 1][:30]
        return JsonResponse({'ok': True, 'titles': groups(titles), 'descriptions': groups(descs)})

    def api_history(self, request, actor, pk):
        from django.db.models import Count
        qs = m.SeoVersion.objects.select_related('school', 'template')
        if request.GET.get('kind') in ('school', 'template'):
            qs = qs.filter(kind=request.GET['kind'])
        if request.GET.get('school_id', '').isdigit():
            qs = qs.filter(school_id=int(request.GET['school_id']))
        total = qs.count()
        try:
            page = max(1, int(request.GET.get('page', 1)))
        except ValueError:
            page = 1
        items = list(qs[(page - 1) * 20: page * 20])
        counts = {r['batch_id']: r['n'] for r in m.SeoVersion.objects.filter(batch_id__in={i.batch_id for i in items}).values('batch_id').annotate(n=Count('id'))}
        return JsonResponse({'ok': True, 'total': total, 'page': page, 'pages': max(1, -(-total // 20)), 'rows': [{
            'id': v.pk, 'kind': v.kind, 'action': v.action, 'actor': v.actor, 'at': v.created_at.isoformat(), 'batch_id': v.batch_id, 'batch_size': counts.get(v.batch_id, 1),
            'target': (v.school.name if v.school else (v.template.name if v.template else '(deleted)')), 'old': v.old_values, 'new': v.new_values, 'meta': v.meta,
            'restorable': not v.action.startswith('restore') and not (v.kind == 'template' and not v.old_values)} for v in items]})

    # ---- write endpoints (POST) ---------------------------------------------------------------------
    def api_preview(self, request, actor, pk):
        b = body_of(request)
        tt, dt = str(b.get('title_template') or ''), str(b.get('description_template') or '')
        errors = seo.validate_template(tt, 'Title template') + seo.validate_template(dt, 'Description template')
        school = seo.filter_schools({}).filter(pk=b['school_id']).first() if str(b.get('school_id', '')).isdigit() else seo.filter_schools({}).first()
        if school is None:
            return JsonResponse({'ok': True, 'errors': errors + ['There is no school to preview with.']})
        t, ut = seo.render_template(tt, school) if not seo.validate_template(tt) else ('', [])
        d, ud = seo.render_template(dt, school) if not seo.validate_template(dt) else ('', [])
        warns, errs = seo.length_notes(t, d) if (t or d) else ([], [])
        return JsonResponse({'ok': True, 'school': {'id': school.id, 'name': school.name}, 'title': t, 'description': d, 'fallbacks': sorted(set(ut + ud)),
                             'warnings': warns, 'errors': errors + (errs if not errors else [])})
    api_preview.is_write = True

    def api_school_save(self, request, actor, pk):
        b = body_of(request)
        s = seo.filter_schools({}).get(pk=pk)
        return JsonResponse({'ok': True, **seo.save_school(actor, s, b)})
    api_school_save.is_write = True

    def api_school_restore(self, request, actor, pk):
        s = seo.filter_schools({}).get(pk=pk)
        return JsonResponse({'ok': True, **seo.save_school(actor, s, {'title_override_enabled': False, 'description_override_enabled': False,
                                                                        'title_template_id': None, 'description_template_id': None})})
    api_school_restore.is_write = True

    def api_template_save(self, request, actor, pk):
        b = body_of(request)
        if b.get('id') and not m.SeoTemplate.objects.filter(pk=b['id']).exists():
            raise ValueError('That template no longer exists.')
        return JsonResponse({'ok': True, **seo.save_template(actor, b, b.get('id') or None)})
    api_template_save.is_write = True

    def api_bulk(self, request, actor, pk):
        b = body_of(request)
        action = b.get('action')
        opts = b.get('options') or {}
        if action == 'apply_template' and not m.SeoTemplate.objects.filter(pk=opts.get('template_id') or 0, active=True).exists():
            raise ValueError('Choose an active template to apply.')
        return JsonResponse({'ok': True, **seo.run_bulk(actor, action, b.get('selection') or {}, opts, bool(b.get('dry_run', True)), bool(b.get('confirm_replace')))})
    api_bulk.is_write = True

    def api_history_restore(self, request, actor, pk):
        b = body_of(request)
        if not (b.get('version_id') or b.get('batch_id')):
            raise ValueError('Choose a version to restore.')
        return JsonResponse({'ok': True, **seo.restore_versions(actor, b.get('version_id'), b.get('batch_id'))})
    api_history_restore.is_write = True
