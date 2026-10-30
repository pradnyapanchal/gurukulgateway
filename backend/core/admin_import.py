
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


# # # class SchoolImportMixin:
# # #     """
# # #     Compatibility mixin for SchoolAdmin.

# # #     Import-related admin actions should be implemented here if your
# # #     project requires bulk school import functionality.
# # #     """
# # #     pass




# # class SchoolImportMixin:
# #     """Helpers used by SchoolAdmin."""

# #     def guide_context(self):
# #         """Provide context for the school admin guide."""
# #         return {}













# import json

# from django import forms
# from django.contrib import admin
# from django.core.exceptions import PermissionDenied, ValidationError
# from django.http import JsonResponse
# from django.template.response import TemplateResponse
# from django.urls import path, reverse

# from .errors import ApiError
# from .models import User
# from .views_admin_import import run_import


# # Editable columns shown for each alumni record and FAQ record.
# ALUMNI_COLS = (
#     ("name", "Name"),
#     ("batch", "Batch"),
#     ("achievement", "Achievement"),
# )

# FAQ_COLS = (
#     ("question", "Question"),
#     ("answer", "Answer"),
# )


# class JsonRowsWidget(forms.Textarea):
#     """Textarea widget that displays JSON row data in readable form."""

#     def __init__(self, columns=None, attrs=None):
#         self.columns = columns or ()
#         default_attrs = {"rows": 8, "class": "vLargeTextField"}
#         if attrs:
#             default_attrs.update(attrs)
#         super().__init__(attrs=default_attrs)

#     def format_value(self, value):
#         if value is None or value == "":
#             return "[]"

#         if isinstance(value, str):
#             try:
#                 value = json.loads(value)
#             except (json.JSONDecodeError, TypeError):
#                 return value

#         return json.dumps(value, ensure_ascii=False, indent=2)


# class LinesField(forms.CharField):
#     """Convert a multiline input into a list of non-empty strings."""

#     def to_python(self, value):
#         value = super().to_python(value)
#         if value is None:
#             return []

#         return [
#             line.strip()
#             for line in value.splitlines()
#             if line.strip()
#         ]


# def _core_admin_for(request):
#     """The Gurukul `User` (role=admin) that acts for the signed-in Django admin account (matched by e-mail, else the first active admin).
#     Used for the audit log and as the owner of uploaded photos."""
#     email = (getattr(request.user, 'email', '') or '').strip()
#     qs = User.objects.filter(role='admin', status='active')
#     return (qs.filter(email__iexact=email).first() if email else None) or qs.order_by('created_at').first()


# class SchoolImportMixin:
#     """SchoolAdmin helpers + the super-admin "Import from file" feature.

#     Button: Schools > Add school (header bar) and the Schools list.   Page: /admin/core/school/import/
#     Engine: core/views_admin_import.py (run_import)."""

#     def guide_context(self):
#         """Provide context for the school admin guide."""
#         return {}

#     def _import_ctx(self, request):
#         ok = request.user.is_active and request.user.is_superuser
#         return {'can_import_schools': ok, 'gg_import_url': reverse('admin:core_school_import') if ok else ''}

#     def get_urls(self):
#         return [path('import/', self.admin_site.admin_view(self.import_view), name='core_school_import')] + super().get_urls()

#     def add_view(self, request, form_url='', extra_context=None):
#         return super().add_view(request, form_url, {**self._import_ctx(request), **(extra_context or {})})

#     def changelist_view(self, request, extra_context=None):
#         return super().changelist_view(request, {**self._import_ctx(request), **(extra_context or {})})

#     def import_view(self, request):
#         if not (request.user.is_active and request.user.is_superuser):
#             raise PermissionDenied('Only a super admin can import schools.')
#         if request.method == 'POST':
#             return self._import_post(request)
#         ctx = {**self.admin_site.each_context(request), 'opts': self.model._meta, 'title': 'Import schools from file',
#                'post_url': request.path, 'list_url': reverse('admin:core_school_changelist'), 'add_url': reverse('admin:core_school_add')}
#         return TemplateResponse(request, 'admin/core/school/import.html', ctx)

#     def _import_post(self, request):
#         actor = _core_admin_for(request)
#         if actor is None:
#             return JsonResponse({'success': False, 'message': 'No active Gurukul admin user (role "admin") exists. Create one before importing.'}, status=400)
#         request.me = actor  # run_import(), audit() and add_photo() read request.me
#         try:
#             rows, skipped = run_import(request)
#         except ApiError as e:
#             return JsonResponse({'success': False, 'message': e.message}, status=e.status)
#         except Exception as e:
#             return JsonResponse({'success': False, 'message': f'Import failed: {str(e)[:300]}'}, status=500)
#         return JsonResponse({'success': True, 'data': rows, 'skipped': skipped})










# import json

# from django import forms
# from django.contrib import admin
# from django.core.exceptions import ValidationError


# # Editable columns shown for each alumni record and FAQ record.
# ALUMNI_COLS = (
#     ("name", "Name"),
#     ("batch", "Batch"),
#     ("achievement", "Achievement"),
# )

# FAQ_COLS = (
#     ("question", "Question"),
#     ("answer", "Answer"),
# )


# class JsonRowsWidget(forms.Textarea):
#     """Textarea widget that displays JSON row data in readable form."""

#     def __init__(self, columns=None, attrs=None):
#         self.columns = columns or ()
#         default_attrs = {"rows": 8, "class": "vLargeTextField"}
#         if attrs:
#             default_attrs.update(attrs)
#         super().__init__(attrs=default_attrs)

#     def format_value(self, value):
#         if value is None or value == "":
#             return "[]"

#         if isinstance(value, str):
#             try:
#                 value = json.loads(value)
#             except (json.JSONDecodeError, TypeError):
#                 return value

#         return json.dumps(value, ensure_ascii=False, indent=2)


# class LinesField(forms.CharField):
#     """Convert a multiline input into a list of non-empty strings."""

#     def to_python(self, value):
#         value = super().to_python(value)
#         if value is None:
#             return []

#         return [
#             line.strip()
#             for line in value.splitlines()
#             if line.strip()
#         ]


# # class SchoolImportMixin:
# #     """
# #     Compatibility mixin for SchoolAdmin.

# #     Import-related admin actions should be implemented here if your
# #     project requires bulk school import functionality.
# #     """
# #     pass




# class SchoolImportMixin:
#     """Helpers used by SchoolAdmin."""

#     def guide_context(self):
#         """Provide context for the school admin guide."""
#         return {}













import json
import logging

from django import forms
from django.contrib import admin
from django.core.exceptions import PermissionDenied, ValidationError
from django.http import JsonResponse
from django.template.response import TemplateResponse
from django.urls import path, reverse

from .errors import ApiError
from .models import User
from .views_admin_import import run_import


# Editable columns shown for each alumni record and FAQ record.
ALUMNI_COLS = (
    ("name", "Name"),
    ("batch", "Batch"),
    ("achievement", "Achievement"),
)

FAQ_COLS = (
    ("question", "Question"),
    ("answer", "Answer"),
)


class JsonRowsWidget(forms.Textarea):
    """Textarea widget that displays JSON row data in readable form."""

    def __init__(self, columns=None, attrs=None):
        self.columns = columns or ()
        default_attrs = {"rows": 8, "class": "vLargeTextField"}
        if attrs:
            default_attrs.update(attrs)
        super().__init__(attrs=default_attrs)

    def format_value(self, value):
        if value is None or value == "":
            return "[]"

        if isinstance(value, str):
            try:
                value = json.loads(value)
            except (json.JSONDecodeError, TypeError):
                return value

        return json.dumps(value, ensure_ascii=False, indent=2)


class LinesField(forms.CharField):
    """Convert a multiline input into a list of non-empty strings."""

    def to_python(self, value):
        value = super().to_python(value)
        if value is None:
            return []

        return [
            line.strip()
            for line in value.splitlines()
            if line.strip()
        ]


def _core_admin_for(request):
    """The Gurukul `User` (role=admin) that acts for the signed-in Django admin account (matched by e-mail, else the first active admin).
    Used for the audit log and as the owner of uploaded photos."""
    email = (getattr(request.user, 'email', '') or '').strip()
    qs = User.objects.filter(role='admin', status='active')
    return (qs.filter(email__iexact=email).first() if email else None) or qs.order_by('created_at').first()


class SchoolImportMixin:
    """SchoolAdmin helpers + the super-admin "Import from file" feature.

    Button: Schools > Add school (header bar) and the Schools list.   Page: /admin/core/school/import/
    Engine: core/views_admin_import.py (run_import)."""

    def guide_context(self):
        """Provide context for the school admin guide."""
        return {}

    def _import_ctx(self, request):
        ok = request.user.is_active and request.user.is_superuser
        return {'can_import_schools': ok, 'gg_import_url': reverse('admin:core_school_import') if ok else ''}

    def get_urls(self):
        return [path('import/', self.admin_site.admin_view(self.import_view), name='core_school_import')] + super().get_urls()

    def add_view(self, request, form_url='', extra_context=None):
        return super().add_view(request, form_url, {**self._import_ctx(request), **(extra_context or {})})

    def changelist_view(self, request, extra_context=None):
        return super().changelist_view(request, {**self._import_ctx(request), **(extra_context or {})})

    def import_view(self, request):
        if not (request.user.is_active and request.user.is_superuser):
            raise PermissionDenied('Only a super admin can import schools.')
        if request.method == 'POST':
            return self._import_post(request)
        ctx = {**self.admin_site.each_context(request), 'opts': self.model._meta, 'title': 'Import schools from file',
               'post_url': request.path, 'list_url': reverse('admin:core_school_changelist'), 'add_url': reverse('admin:core_school_add')}
        return TemplateResponse(request, 'admin/core/school/import.html', ctx)

    def _import_post(self, request):
        # Everything is inside one try so any failure comes back as a readable JSON message
        # (and a full traceback in the Render logs) instead of Django's blank "Internal Server Error" page.
        try:
            actor = _core_admin_for(request)
            if actor is None:
                return JsonResponse({'success': False, 'message': 'No active Gurukul admin user (role "admin") exists. Create one before importing.'}, status=400)
            request.me = actor  # run_import(), audit() and add_photo() read request.me
            rows, skipped = run_import(request)
            # default=str: never fail on a value JSON cannot encode (dates, decimals ...)
            return JsonResponse({'success': True, 'data': rows, 'skipped': skipped}, json_dumps_params={'default': str})
        except ApiError as e:
            return JsonResponse({'success': False, 'message': e.message}, status=e.status)
        except Exception as e:
            logging.getLogger(__name__).exception('School import failed')
            return JsonResponse({'success': False, 'message': f'Import failed: {type(e).__name__}: {str(e)[:300]}'}, status=500)