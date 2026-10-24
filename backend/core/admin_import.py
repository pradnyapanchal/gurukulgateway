
# # import json

# # from django import forms
# # from django.contrib import admin
# # from django.core.exceptions import ValidationError


# # # Editable columns shown for each alumni record and FAQ record.
# # ALUMNI_COLS = (
# #     ("name", "Name"),
# #     ("batch", "Batch"),
# #     ("achievement", "Achievement"),
# # )

# # FAQ_COLS = (
# #     ("question", "Question"),
# #     ("answer", "Answer"),
# # )


# # class JsonRowsWidget(forms.Textarea):
# #     """Textarea widget that displays JSON row data in readable form."""

# #     def __init__(self, columns=None, attrs=None):
# #         self.columns = columns or ()
# #         default_attrs = {"rows": 8, "class": "vLargeTextField"}
# #         if attrs:
# #             default_attrs.update(attrs)
# #         super().__init__(attrs=default_attrs)

# #     def format_value(self, value):
# #         if value is None or value == "":
# #             return "[]"

# #         if isinstance(value, str):
# #             try:
# #                 value = json.loads(value)
# #             except (json.JSONDecodeError, TypeError):
# #                 return value

# #         return json.dumps(value, ensure_ascii=False, indent=2)


# # class LinesField(forms.CharField):
# #     """Convert a multiline input into a list of non-empty strings."""

# #     def to_python(self, value):
# #         value = super().to_python(value)
# #         if value is None:
# #             return []

# #         return [
# #             line.strip()
# #             for line in value.splitlines()
# #             if line.strip()
# #         ]


# # class SchoolImportMixin:
# #     """
# #     Compatibility mixin for SchoolAdmin.

# #     Import-related admin actions should be implemented here if your
# #     project requires bulk school import functionality.
# #     """
# #     pass



# """Admin views for the bulk school import + the field guide / profile preview helpers.
# Plugged into SchoolAdmin through SchoolImportMixin (see admin.py)."""
# import json

# from django import forms
# from django.contrib import messages
# import csv
# from django.http import Http404, HttpResponse
# from django.shortcuts import redirect, render
# from django.urls import path, reverse

# from . import models as m
# from . import school_import as imp
# from .field_guide import GUIDE, INLINE_GUIDE

# SESSION_KEY = 'gg_import_records'


# class LinesField(forms.CharField):
#     """One item per line (so commas inside a sentence are safe). Used for highlights, awards, documents, admission steps."""
#     widget = forms.Textarea(attrs={'rows': 4})

#     def prepare_value(self, value):
#         return '\n'.join(value) if isinstance(value, (list, tuple)) else value or ''

#     def to_python(self, value):
#         return [x.strip() for x in str(value or '').splitlines() if x.strip()]

#     def has_changed(self, initial, data):
#         return list(initial or []) != self.to_python(data)


# class JsonRowsWidget(forms.Textarea):
#     """A friendly add-row table instead of raw JSON. data-cols = 'name:Name,batch:Batch,...' (see static/gg/school_guide.js)."""
#     def __init__(self, cols, **kw):
#         super().__init__(attrs={'class': 'gg-jsonrows', 'data-cols': ','.join(f'{k}:{v}' for k, v in cols), 'rows': 3}, **kw)

#     def format_value(self, value):
#         if isinstance(value, str):
#             return value
#         return json.dumps(value or [], ensure_ascii=False)


# ALUMNI_COLS = [('name', 'Name'), ('batch', 'Batch (e.g. 2024)'), ('rank', 'Rank / score'), ('wentTo', 'Went on to'), ('photo', 'Photo link')]
# FAQ_COLS = [('q', 'Question'), ('a', 'Answer')]


# class ImportUploadForm(forms.Form):
#     files = forms.FileField(widget=forms.ClearableFileInput(attrs={'multiple': True, 'accept': '.xlsx,.xlsm,.csv,.json,.zip'}), label='File(s)')
#     status = forms.ChoiceField(choices=[('pending', 'Pending (hidden until you approve) - recommended'), ('approved', 'Approved (live immediately)'), ('draft', 'Draft')],
#                                initial='pending', label='Status of imported schools')
#     likely = forms.ChoiceField(choices=[('add', 'Add anyway'), ('skip', 'Skip'), ('update', 'Update existing (fills empty fields only)')], initial='add',
#                                label='Likely duplicates (same phone / email / website)')
#     exact = forms.ChoiceField(choices=[('skip', 'Skip (recommended)'), ('update', 'Update existing (fills empty fields only)'), ('add', 'Add anyway')], initial='skip',
#                               label='Exact duplicates (same name + city)')


# class SchoolImportMixin:
#     def get_urls(self):
#         w = self.admin_site.admin_view
#         return [
#             path('import/', w(self.import_view), name='core_school_import'),
#             path('import/confirm/', w(self.import_confirm_view), name='core_school_import_confirm'),
#             path('import/template.xlsx', w(self.template_xlsx), name='core_school_import_template'),
#             path('import/template.json', w(self.template_json), name='core_school_import_template_json'),
#             path('export/', w(self.export_view), name='core_school_export'),
#             path('import/history/', w(self.history_view), name='core_school_import_history'),
#             path('import/<int:batch_id>/undo/', w(self.undo_view), name='core_school_import_undo'),
#             path('import/<int:batch_id>/skipped.csv', w(self.skipped_csv), name='core_school_import_skipped'),
#         ] + super().get_urls()

#     def _ctx(self, request, **kw):
#         return {**self.admin_site.each_context(request), 'opts': self.model._meta, 'title': 'Import schools', 'gg_list_url': reverse('admin:core_school_changelist'), **kw}

#     def _single_mode(self, request):
#         return request.GET.get('mode') == 'one' or request.POST.get('mode') == 'one'

#     def import_view(self, request):
#         if not self.has_add_permission(request):
#             raise Http404
#         form = ImportUploadForm(request.POST or None, request.FILES or None)
#         single = self._single_mode(request)
#         if request.method == 'POST' and form.is_valid():
#             files = [(f.name, f.read()) for f in request.FILES.getlist('files')]
#             records, errors = imp.parse_files(files)
#             if single and len(records) > 1:
#                 errors.append(f'"One school" mode: the file has {len(records)} schools, only the first is used.')
#                 records = records[:1]
#             if not records:
#                 errors.append('No schools were found in the file. Check that the first sheet is named "Schools" and has a header row.')
#             records = imp.analyse(records) if records else []
#             request.session[SESSION_KEY] = {'filename': ', '.join(n for n, _ in files)[:300], 'records': records, 'status': form.cleaned_data['status'], 'likely': form.cleaned_data['likely'],
#                                             'exact': form.cleaned_data['exact']}
#             counts = {s: sum(1 for r in records if r['state'] == s) for s in ('ok', 'warn', 'error')}
#             return render(request, 'admin/core/school/import.html', self._ctx(request, form=form, records=records, errors=errors, counts=counts,
#                                                                               preview=True, single=single, opts_form=form.cleaned_data))
#         return render(request, 'admin/core/school/import.html', self._ctx(request, form=form, preview=False, single=single, guide_types=imp.m.SCHOOL_TYPES))

#     def import_confirm_view(self, request):
#         if request.method != 'POST' or not self.has_add_permission(request):
#             raise Http404
#         data = request.session.pop(SESSION_KEY, None)
#         if not data:
#             messages.error(request, 'The preview expired. Please upload the file again.')
#             return redirect('admin:core_school_import')
#         decisions = {}
#         for r in data['records']:
#             v = request.POST.get(f'action_{r["row"]}')
#             if v in ('skip', 'update', 'add'):
#                 decisions[str(r['row'])] = v
#             elif r.get('dup'):
#                 decisions[str(r['row'])] = data['exact'] if r['dup']['kind'] == 'exact' else data['likely'] if r['dup']['kind'] == 'likely' else 'skip'
#         recommended_ok = request.POST.get('accept_warnings') == '1'
#         if any(r['warnings'] for r in data['records'] if not r['errors']) and not recommended_ok:
#             request.session[SESSION_KEY] = data
#             messages.error(request, 'Please tick "I understand some sections will be empty" to continue, or fix the file.')
#             return redirect('admin:core_school_import')
#         try:
#             summary = imp.commit(data['records'], decisions, status=data['status'])
#         except Exception as e:  # whole import rolled back
#             messages.error(request, f'Import failed and NOTHING was saved: {e}')
#             return redirect('admin:core_school_import')
#         batch = m.ImportBatch.objects.create(by=request.user.get_username(), filename=data.get('filename', ''), status_used=data['status'],
#                                              created=summary['created'], updated_count=summary['updated'], skipped=summary['skipped'],
#                                              created_ids=summary['created_ids'], updated=summary['updated_log'],
#                                              skipped_rows=[list(r) for r in summary['skipped_rows']])
#         summary['batch'] = batch
#         messages.success(request, f'{summary["created"]} created, {summary["updated"]} updated, {summary["skipped"]} skipped.')
#         try:
#             m.AuditLog.objects.create(action='school.bulk_import', target_type='import_batch', target_id=str(batch.pk),
#                                       meta={'created': batch.created, 'updated': batch.updated_count, 'skipped': batch.skipped, 'by': batch.by,
#                                             'file': batch.filename}, ip=request.META.get('REMOTE_ADDR'))
#         except Exception:
#             pass  # the audit log must never block an import
#         return render(request, 'admin/core/school/import.html', self._ctx(request, done=True, summary=summary, preview=False))

#     def history_view(self, request):
#         return render(request, 'admin/core/school/import_history.html', self._ctx(request, title='Import history', batches=m.ImportBatch.objects.all()[:200]))

#     def undo_view(self, request, batch_id):
#         if not self.has_delete_permission(request):
#             raise Http404
#         batch = m.ImportBatch.objects.filter(pk=batch_id).first()
#         if not batch:
#             raise Http404
#         if request.method == 'POST':
#             try:
#                 deleted, restored = imp.undo_batch(batch)
#                 messages.success(request, f'Import #{batch.pk} undone: {deleted} school(s) removed, {restored} school(s) restored to their earlier values.')
#                 m.AuditLog.objects.create(action='school.bulk_import_undo', target_type='import_batch', target_id=str(batch.pk),
#                                           meta={'removed': deleted, 'restored': restored, 'by': request.user.get_username()}, ip=request.META.get('REMOTE_ADDR'))
#             except ValueError as e:
#                 messages.error(request, str(e))
#             except Exception as e:
#                 messages.error(request, f'Undo failed and nothing was changed: {e}')
#             return redirect('admin:core_school_import_history')
#         return render(request, 'admin/core/school/import_undo.html', self._ctx(request, title='Undo import', batch=batch))

#     def skipped_csv(self, request, batch_id):
#         batch = m.ImportBatch.objects.filter(pk=batch_id).first()
#         if not batch:
#             raise Http404
#         r = HttpResponse(content_type='text/csv; charset=utf-8')
#         r['Content-Disposition'] = f'attachment; filename="import_{batch.pk}_skipped_rows.csv"'
#         w = csv.writer(r)
#         w.writerow(['row', 'school', 'reason'])
#         w.writerows(batch.skipped_rows or [])
#         return r

#     def template_xlsx(self, request):
#         r = HttpResponse(imp.template_workbook(), content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
#         r['Content-Disposition'] = 'attachment; filename="gurukul_schools_template.xlsx"'
#         return r

#     def template_json(self, request):
#         r = HttpResponse(imp.sample_json(), content_type='application/json')
#         r['Content-Disposition'] = 'attachment; filename="gurukul_schools_sample.json"'
#         return r

#     def export_view(self, request):
#         """Same workbook layout as the template, filled with the existing schools, so you can edit in Excel and re-import."""
#         import io
#         import openpyxl
#         wb = openpyxl.load_workbook(io.BytesIO(imp.template_workbook()))
#         for ws in wb.worksheets:
#             if ws.title != 'Instructions':
#                 ws.delete_rows(2, ws.max_row)
#         S, F, R, V, RES = wb['Schools'], wb['Class fees'], wb['Results'], wb['Videos'], wb['Resources']
#         cols = [c.value for c in S[1]]
#         for s in m.School.objects.all().order_by('id')[:2000]:
#             key = s.slug
#             row = []
#             for c in cols:
#                 v = key if c == 'school_key' else getattr(s, c, '')
#                 row.append('; '.join(v) if isinstance(v, list) else ('Yes' if v is True else 'No' if v is False else '' if v is None else v))
#             S.append(row)
#             for f in s.class_fees.all():
#                 F.append([key, f.session, f.class_name, f.annual_fee, f.monthly_fee, f.apply_by, 'Yes' if f.admissions_open else 'No', f.min_age, f.age_as_on])
#             for r in s.result_rows.all():
#                 R.append([key, r.year, r.board, r.level, r.pass_percent, r.distinction, r.top_score])
#             for v in s.video_rows.all():
#                 V.append([key, v.title, v.youtube_id])
#             for r in s.resources.all():
#                 RES.append([key, r.title, r.description, r.url])
#         out = io.BytesIO()
#         wb.save(out)
#         r = HttpResponse(out.getvalue(), content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
#         r['Content-Disposition'] = 'attachment; filename="gurukul_schools_export.xlsx"'
#         return r

#     def guide_context(self):
#         return {'gg_guide': json.dumps({k: list(v) for k, v in GUIDE.items()}), 'gg_inline_guide': json.dumps({k: list(v) for k, v in INLINE_GUIDE.items()}),
#                 'gg_import_url': reverse('admin:core_school_import'), 'gg_import_one_url': reverse('admin:core_school_import') + '?mode=one',
#                 'gg_template_url': reverse('admin:core_school_import_template'), 'gg_history_url': reverse('admin:core_school_import_history'), 'gg_export_url': reverse('admin:core_school_export')}





































"""Admin views for the bulk school import + the field guide / profile preview helpers.
Plugged into SchoolAdmin through SchoolImportMixin (see admin.py)."""
import json

from django import forms
from django.contrib import messages
import csv
from django.http import Http404, HttpResponse
from django.shortcuts import redirect, render
from django.urls import path, reverse

from . import models as m
from . import school_import as imp
from .field_guide import GUIDE, INLINE_GUIDE

SESSION_KEY = 'gg_import_records'


class LinesField(forms.CharField):
    """One item per line (so commas inside a sentence are safe). Used for highlights, awards, documents, admission steps."""
    widget = forms.Textarea(attrs={'rows': 4})

    def prepare_value(self, value):
        return '\n'.join(value) if isinstance(value, (list, tuple)) else value or ''

    def to_python(self, value):
        return [x.strip() for x in str(value or '').splitlines() if x.strip()]

    def has_changed(self, initial, data):
        return list(initial or []) != self.to_python(data)


class JsonRowsWidget(forms.Textarea):
    """A friendly add-row table instead of raw JSON. data-cols = 'name:Name,batch:Batch,...' (see static/gg/school_guide.js)."""
    def __init__(self, cols, **kw):
        super().__init__(attrs={'class': 'gg-jsonrows', 'data-cols': ','.join(f'{k}:{v}' for k, v in cols), 'rows': 3}, **kw)

    def format_value(self, value):
        if isinstance(value, str):
            return value
        return json.dumps(value or [], ensure_ascii=False)


ALUMNI_COLS = [('name', 'Name'), ('batch', 'Batch (e.g. 2024)'), ('rank', 'Rank / score'), ('wentTo', 'Went on to'), ('photo', 'Photo link')]
FAQ_COLS = [('q', 'Question'), ('a', 'Answer')]


class MultipleFileInput(forms.FileInput):
    allow_multiple_selected = True  # Django 5+ refuses 'multiple' on ClearableFileInput; this is the supported way


class MultipleFileField(forms.FileField):
    """Accepts several uploaded files at once (the view reads them with request.FILES.getlist('files'))."""
    def __init__(self, *args, **kwargs):
        kwargs.setdefault('widget', MultipleFileInput())
        super().__init__(*args, **kwargs)

    def clean(self, data, initial=None):
        one = super().clean
        files = data if isinstance(data, (list, tuple)) else [data]
        return [f for f in (one(d, initial) for d in files) if f]


class ImportUploadForm(forms.Form):
    files = MultipleFileField(widget=MultipleFileInput(attrs={'accept': '.xlsx,.xlsm,.csv,.json,.zip'}), label='File(s)')
    status = forms.ChoiceField(choices=[('pending', 'Pending (hidden until you approve) - recommended'), ('approved', 'Approved (live immediately)'), ('draft', 'Draft')],
                               initial='pending', label='Status of imported schools')
    likely = forms.ChoiceField(choices=[('add', 'Add anyway'), ('skip', 'Skip'), ('update', 'Update existing (fills empty fields only)')], initial='add',
                               label='Likely duplicates (same phone / email / website)')
    exact = forms.ChoiceField(choices=[('skip', 'Skip (recommended)'), ('update', 'Update existing (fills empty fields only)'), ('add', 'Add anyway')], initial='skip',
                              label='Exact duplicates (same name + city)')


class SchoolImportMixin:
    def get_urls(self):
        w = self.admin_site.admin_view
        return [
            path('import/', w(self.import_view), name='core_school_import'),
            path('import/confirm/', w(self.import_confirm_view), name='core_school_import_confirm'),
            path('import/template.xlsx', w(self.template_xlsx), name='core_school_import_template'),
            path('import/template.json', w(self.template_json), name='core_school_import_template_json'),
            path('export/', w(self.export_view), name='core_school_export'),
            path('import/history/', w(self.history_view), name='core_school_import_history'),
            path('import/<int:batch_id>/undo/', w(self.undo_view), name='core_school_import_undo'),
            path('import/<int:batch_id>/skipped.csv', w(self.skipped_csv), name='core_school_import_skipped'),
        ] + super().get_urls()

    def _ctx(self, request, **kw):
        return {**self.admin_site.each_context(request), 'opts': self.model._meta, 'title': 'Import schools', 'gg_list_url': reverse('admin:core_school_changelist'), **kw}

    def _single_mode(self, request):
        return request.GET.get('mode') == 'one' or request.POST.get('mode') == 'one'

    def import_view(self, request):
        if not self.has_add_permission(request):
            raise Http404
        form = ImportUploadForm(request.POST or None, request.FILES or None)
        single = self._single_mode(request)
        if request.method == 'POST' and form.is_valid():
            files = [(f.name, f.read()) for f in request.FILES.getlist('files')]
            records, errors = imp.parse_files(files)
            if single and len(records) > 1:
                errors.append(f'"One school" mode: the file has {len(records)} schools, only the first is used.')
                records = records[:1]
            if not records:
                errors.append('No schools were found in the file. Check that the first sheet is named "Schools" and has a header row.')
            records = imp.analyse(records) if records else []
            request.session[SESSION_KEY] = {'filename': ', '.join(n for n, _ in files)[:300], 'records': records, 'status': form.cleaned_data['status'], 'likely': form.cleaned_data['likely'],
                                            'exact': form.cleaned_data['exact']}
            counts = {s: sum(1 for r in records if r['state'] == s) for s in ('ok', 'warn', 'error')}
            return render(request, 'admin/core/school/import.html', self._ctx(request, form=form, records=records, errors=errors, counts=counts,
                                                                              preview=True, single=single, opts_form=form.cleaned_data))
        return render(request, 'admin/core/school/import.html', self._ctx(request, form=form, preview=False, single=single, guide_types=imp.m.SCHOOL_TYPES))

    def import_confirm_view(self, request):
        if request.method != 'POST' or not self.has_add_permission(request):
            raise Http404
        data = request.session.pop(SESSION_KEY, None)
        if not data:
            messages.error(request, 'The preview expired. Please upload the file again.')
            return redirect('admin:core_school_import')
        decisions = {}
        for r in data['records']:
            v = request.POST.get(f'action_{r["row"]}')
            if v in ('skip', 'update', 'add'):
                decisions[str(r['row'])] = v
            elif r.get('dup'):
                decisions[str(r['row'])] = data['exact'] if r['dup']['kind'] == 'exact' else data['likely'] if r['dup']['kind'] == 'likely' else 'skip'
        recommended_ok = request.POST.get('accept_warnings') == '1'
        if any(r['warnings'] for r in data['records'] if not r['errors']) and not recommended_ok:
            request.session[SESSION_KEY] = data
            messages.error(request, 'Please tick "I understand some sections will be empty" to continue, or fix the file.')
            return redirect('admin:core_school_import')
        try:
            summary = imp.commit(data['records'], decisions, status=data['status'])
        except Exception as e:  # whole import rolled back
            messages.error(request, f'Import failed and NOTHING was saved: {e}')
            return redirect('admin:core_school_import')
        batch = m.ImportBatch.objects.create(by=request.user.get_username(), filename=data.get('filename', ''), status_used=data['status'],
                                             created=summary['created'], updated_count=summary['updated'], skipped=summary['skipped'],
                                             created_ids=summary['created_ids'], updated=summary['updated_log'],
                                             skipped_rows=[list(r) for r in summary['skipped_rows']])
        summary['batch'] = batch
        messages.success(request, f'{summary["created"]} created, {summary["updated"]} updated, {summary["skipped"]} skipped.')
        try:
            m.AuditLog.objects.create(action='school.bulk_import', target_type='import_batch', target_id=str(batch.pk),
                                      meta={'created': batch.created, 'updated': batch.updated_count, 'skipped': batch.skipped, 'by': batch.by,
                                            'file': batch.filename}, ip=request.META.get('REMOTE_ADDR'))
        except Exception:
            pass  # the audit log must never block an import
        return render(request, 'admin/core/school/import.html', self._ctx(request, done=True, summary=summary, preview=False))

    def history_view(self, request):
        return render(request, 'admin/core/school/import_history.html', self._ctx(request, title='Import history', batches=m.ImportBatch.objects.all()[:200]))

    def undo_view(self, request, batch_id):
        if not self.has_delete_permission(request):
            raise Http404
        batch = m.ImportBatch.objects.filter(pk=batch_id).first()
        if not batch:
            raise Http404
        if request.method == 'POST':
            try:
                deleted, restored = imp.undo_batch(batch)
                messages.success(request, f'Import #{batch.pk} undone: {deleted} school(s) removed, {restored} school(s) restored to their earlier values.')
                m.AuditLog.objects.create(action='school.bulk_import_undo', target_type='import_batch', target_id=str(batch.pk),
                                          meta={'removed': deleted, 'restored': restored, 'by': request.user.get_username()}, ip=request.META.get('REMOTE_ADDR'))
            except ValueError as e:
                messages.error(request, str(e))
            except Exception as e:
                messages.error(request, f'Undo failed and nothing was changed: {e}')
            return redirect('admin:core_school_import_history')
        return render(request, 'admin/core/school/import_undo.html', self._ctx(request, title='Undo import', batch=batch))

    def skipped_csv(self, request, batch_id):
        batch = m.ImportBatch.objects.filter(pk=batch_id).first()
        if not batch:
            raise Http404
        r = HttpResponse(content_type='text/csv; charset=utf-8')
        r['Content-Disposition'] = f'attachment; filename="import_{batch.pk}_skipped_rows.csv"'
        w = csv.writer(r)
        w.writerow(['row', 'school', 'reason'])
        w.writerows(batch.skipped_rows or [])
        return r

    def template_xlsx(self, request):
        r = HttpResponse(imp.template_workbook(), content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
        r['Content-Disposition'] = 'attachment; filename="gurukul_schools_template.xlsx"'
        return r

    def template_json(self, request):
        r = HttpResponse(imp.sample_json(), content_type='application/json')
        r['Content-Disposition'] = 'attachment; filename="gurukul_schools_sample.json"'
        return r

    def export_view(self, request):
        """Same workbook layout as the template, filled with the existing schools, so you can edit in Excel and re-import."""
        import io
        import openpyxl
        wb = openpyxl.load_workbook(io.BytesIO(imp.template_workbook()))
        for ws in wb.worksheets:
            if ws.title != 'Instructions':
                ws.delete_rows(2, ws.max_row)
        S, F, R, V, RES = wb['Schools'], wb['Class fees'], wb['Results'], wb['Videos'], wb['Resources']
        cols = [c.value for c in S[1]]
        for s in m.School.objects.all().order_by('id')[:2000]:
            key = s.slug
            row = []
            for c in cols:
                v = key if c == 'school_key' else getattr(s, c, '')
                row.append('; '.join(v) if isinstance(v, list) else ('Yes' if v is True else 'No' if v is False else '' if v is None else v))
            S.append(row)
            for f in s.class_fees.all():
                F.append([key, f.session, f.class_name, f.annual_fee, f.monthly_fee, f.apply_by, 'Yes' if f.admissions_open else 'No', f.min_age, f.age_as_on])
            for r in s.result_rows.all():
                R.append([key, r.year, r.board, r.level, r.pass_percent, r.distinction, r.top_score])
            for v in s.video_rows.all():
                V.append([key, v.title, v.youtube_id])
            for r in s.resources.all():
                RES.append([key, r.title, r.description, r.url])
        out = io.BytesIO()
        wb.save(out)
        r = HttpResponse(out.getvalue(), content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
        r['Content-Disposition'] = 'attachment; filename="gurukul_schools_export.xlsx"'
        return r

    def guide_context(self):
        return {'gg_guide': json.dumps({k: list(v) for k, v in GUIDE.items()}), 'gg_inline_guide': json.dumps({k: list(v) for k, v in INLINE_GUIDE.items()}),
                'gg_import_url': reverse('admin:core_school_import'), 'gg_import_one_url': reverse('admin:core_school_import') + '?mode=one',
                'gg_template_url': reverse('admin:core_school_import_template'), 'gg_history_url': reverse('admin:core_school_import_history'), 'gg_export_url': reverse('admin:core_school_export')}