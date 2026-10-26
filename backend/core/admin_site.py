# # """Look-and-feel layer for the Django admin: sidebar navigation (with pending counts) and dashboard data.
# # Nothing here changes the models or the CRUD behaviour of the admin; it only feeds the templates in backend/templates/admin/."""
# # from datetime import timedelta

# # from django.contrib import admin
# # from django.db.models import Avg
# # from django.urls import NoReverseMatch, reverse
# # from django.utils import timezone

# # from . import models as m

# # _I = {  # tiny inline icons (stroke SVG)
# #     'grid': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
# #     'check': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/></svg>',
# #     'cap': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/></svg>',
# #     'img': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/></svg>',
# #     'mail': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
# #     'star': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>',
# #     'bld': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="3" width="14" height="18" rx="1"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M10 21v-4h4v4"/></svg>',
# #     'users': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-6 7-6s7 2.5 7 6"/><path d="M17 4.5a3.5 3.5 0 0 1 0 7M22 20c0-2.8-1.8-4.8-4.5-5.6"/></svg>',
# #     'bell': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10 21a2 2 0 0 0 4 0"/></svg>',
# #     'doc': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/></svg>',
# #     'key': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M16 7l3 3"/></svg>',
# #     'shield': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/></svg>',
# # }


# # def _count(qs):
# #     try:
# #         return qs.count()
# #     except Exception:  # never let a sidebar badge break a page
# #         return 0


# # def _url(name):
# #     try:
# #         return reverse(name)
# #     except NoReverseMatch:
# #         return '#'


# # def pending_counts():
# #     return {
# #         'registrations': _count(m.SchoolRegistration.objects.filter(status='pending')),
# #         'submissions': _count(m.School.objects.filter(status='pending')),
# #         'photos': _count(m.Photo.objects.filter(status='pending')),
# #         'enquiries': _count(m.Enquiry.objects.filter(status='new')),
# #         'admissions_unpaid': _count(m.Admission.objects.filter(payment_status='unpaid')),
# #         'enquiries_today': _count(m.Enquiry.objects.filter(created_at__date=timezone.localdate())),
# #         'owners_pending': _count(m.User.objects.filter(role='school_owner', status='suspended')),
# #     }


# # def nav(request):
# #     c = pending_counts()
# #     path = request.path
# #     spec = [
# #         ('Overview', [('Dashboard', 'grid', 'admin:index', 0)]),
# #         ('Schools', [('All schools: edit / hide / delete', 'bld', 'admin:core_school_changelist', 0), ('Add a new school', 'cap', 'admin:core_school_add', 0)]),
# #         ('Moderation', [('Approvals queue', 'check', 'admin:gg_approvals', c['registrations'] + c['submissions']),
# #                         ('Photo moderation', 'img', 'admin:gg_photos', c['photos']),
# #                         ('Owners directory', 'users', 'admin:gg_owners', 0),
# #                         ('Registration approvals', 'check', 'admin:core_schoolregistration_changelist', c['registrations']),
# #                         ('School submissions', 'cap', 'admin:core_school_changelist', c['submissions']),
# #                         ('Photo approvals', 'img', 'admin:core_photo_changelist', c['photos']),
# #                         ('Parent enquiries', 'mail', 'admin:core_enquiry_changelist', c['enquiries']),
# #                         ('Admissions (who applied where)', 'cap', 'admin:core_admission_changelist', c['admissions_unpaid']),
# #                         ('Admission payments', 'doc', 'admin:core_payment_changelist', 0),
# #                         ('Reviews', 'star', 'admin:core_review_changelist', 0)]),
# #         ('Catalogue', [('Home sections', 'star', 'admin:core_homesection_changelist', 0), ('Facilities', 'grid', 'admin:core_facility_changelist', 0),
# #                        ('Institutions', 'bld', 'admin:core_institution_changelist', 0)]),
# #         ('Accounts', [('Users & parents', 'users', 'admin:core_user_changelist', 0), ('Notifications', 'bell', 'admin:core_notification_changelist', 0)]),
# #         ('Security', [('Audit log', 'doc', 'admin:core_auditlog_changelist', 0), ('Refresh sessions', 'key', 'admin:core_refreshsession_changelist', 0),
# #                       ('Sign-up verifications', 'shield', 'admin:core_signupverification_changelist', 0),
# #                       ('Settings', 'key', 'admin:gg_settings', 0)]),
# #     ]
# #     groups, seen_active = [], False
# #     for title, items in spec:
# #         row = []
# #         for label, icon, name, badge in items:
# #             url = _url(name)
# #             active = (path == url) if name == 'admin:index' else path.startswith(url)
# #             # "School submissions" and "Schools" share a URL; highlight only the first match.
# #             active = active and not seen_active
# #             seen_active = seen_active or active
# #             row.append({'label': label, 'icon': _I[icon], 'url': url + ('?status__exact=pending' if label == 'School submissions' else '')
# #                         if label in ('School submissions',) else url, 'badge': badge, 'active': active})
# #         groups.append({'title': title, 'items': row})
# #     return groups


# # def dashboard():
# #     now = timezone.localtime()
# #     days = [now.date() - timedelta(days=i) for i in range(6, -1, -1)]

# #     def per_day(qs):
# #         return [_count(qs.filter(created_at__date=d)) for d in days]

# #     c = pending_counts()
# #     schools = m.School.objects.filter(status='approved')
# #     avg = m.Review.objects.aggregate(a=Avg('rating'))['a'] or 0
# #     roles = {r: _count(m.User.objects.filter(role=r)) for r in ('admin', 'parent', 'school_owner')}
# #     activity = [{'time': a.created_at.astimezone().strftime('%d %b, %H:%M'), 'action': a.action,
# #                  'actor': getattr(a.actor, 'email', None) or 'system', 'target': f'{a.target_type or ""} {a.target_id or ""}'.strip() or '-'}
# #                 for a in m.AuditLog.objects.select_related('actor').order_by('-created_at')[:6]]
# #     return {
# #         'today': now.strftime('%A, %d %B %Y'),
# #         'add_school_url': _url('admin:core_school_add'),
# #         'stats': [
# #             {'label': 'Listed schools', 'value': _count(schools), 'note': f'{_count(m.School.objects)} total records', 'icon': 'schools'},
# #             {'label': 'Registered users', 'value': _count(m.User.objects), 'note': f'{roles["admin"]} admin · {roles["parent"]} parent · {roles["school_owner"]} owner', 'icon': 'users'},
# #             {'label': 'Photos in library', 'value': _count(m.Photo.objects), 'note': f'{c["photos"]} awaiting approval', 'icon': 'photos'},
# #             {'label': 'Parent reviews', 'value': _count(m.Review.objects), 'note': f'Average rating {avg:.1f} / 5', 'icon': 'reviews'},
# #         ],
# #         'chart': {'labels': [d.strftime('%a') for d in days], 'a': per_day(m.User.objects), 'b': per_day(m.SchoolRegistration.objects)},
# #         'queue': [
# #             {'label': 'Registrations pending', 'count': c['registrations'], 'note': 'awaiting verification', 'url': _url('admin:gg_approvals') + '?tab=registrations'},
# #             {'label': 'Schools pending', 'count': c['submissions'], 'note': 'listings submitted by owners', 'url': _url('admin:gg_approvals') + '?tab=schools'},
# #             {'label': 'Photos pending', 'count': c['photos'], 'note': 'oldest first, 48 h SLA', 'url': _url('admin:gg_photos')},
# #             {'label': 'Enquiries today', 'count': c['enquiries_today'], 'note': f'{c["enquiries"]} new in total', 'url': _url('admin:core_enquiry_changelist') + '?status__exact=new'},
# #         ],
# #         'activity': activity,
# #     }


# # def install(site=admin.site):
# #     """Adds the sidebar to every admin page and the dashboard data to the index page."""
# #     orig_ctx, orig_index = site.each_context, site.index

# #     def each_context(request):
# #         ctx = orig_ctx(request)
# #         if request.user.is_authenticated and request.user.is_staff:
# #             ctx['gg_nav'] = nav(request)
# #         return ctx

# #     def index(request, extra_context=None):
# #         extra = dict(extra_context or {})
# #         extra['gg_dashboard'] = dashboard()
# #         extra.setdefault('title', 'Dashboard')
# #         return orig_index(request, extra)

# #     site.each_context, site.index = each_context, index









# """Look-and-feel layer for the Django admin: sidebar navigation (with pending counts) and dashboard data.
# Nothing here changes the models or the CRUD behaviour of the admin; it only feeds the templates in backend/templates/admin/."""
# from datetime import timedelta

# from django.contrib import admin
# from django.db.models import Avg
# from django.urls import NoReverseMatch, reverse
# from django.utils import timezone

# from . import models as m

# _I = {  # tiny inline icons (stroke SVG)
#     'grid': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
#     'check': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/></svg>',
#     'cap': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/></svg>',
#     'img': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/></svg>',
#     'mail': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
#     'star': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>',
#     'bld': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="3" width="14" height="18" rx="1"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M10 21v-4h4v4"/></svg>',
#     'users': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-6 7-6s7 2.5 7 6"/><path d="M17 4.5a3.5 3.5 0 0 1 0 7M22 20c0-2.8-1.8-4.8-4.5-5.6"/></svg>',
#     'bell': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10 21a2 2 0 0 0 4 0"/></svg>',
#     'doc': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/></svg>',
#     'key': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M16 7l3 3"/></svg>',
#     'shield': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/></svg>',
# }


# def _count(qs):
#     try:
#         return qs.count()
#     except Exception:  # never let a sidebar badge break a page
#         return 0


# def _url(name):
#     try:
#         return reverse(name)
#     except NoReverseMatch:
#         return '#'


# def pending_counts():
#     return {
#         'registrations': _count(m.SchoolRegistration.objects.filter(status='pending')),
#         'submissions': _count(m.School.objects.filter(status='pending')),
#         'photos': _count(m.Photo.objects.filter(status='pending')),
#         'enquiries': _count(m.Enquiry.objects.filter(status='new')),
#         'admissions_unpaid': _count(m.Admission.objects.filter(payment_status='unpaid')),
#         'enquiries_today': _count(m.Enquiry.objects.filter(created_at__date=timezone.localdate())),
#         'owners_pending': _count(m.User.objects.filter(role='school_owner', status='suspended')),
#     }


# def nav(request):
#     c = pending_counts()
#     path = request.path
#     spec = [
#         ('Overview', [('Dashboard', 'grid', 'admin:index', 0)]),
#         ('Schools', [('All schools: edit / hide / delete', 'bld', 'admin:core_school_changelist', 0), ('Add a new school', 'cap', 'admin:core_school_add', 0)]),
#         ('School owners (vendors)', [('All school owners', 'users', 'admin:core_schoolowner_changelist', 0), ('Add a new owner', 'key', 'admin:core_schoolowner_add', 0)]),
#         ('Moderation', [('Approvals queue', 'check', 'admin:gg_approvals', c['registrations'] + c['submissions']),
#                         ('Photo moderation', 'img', 'admin:gg_photos', c['photos']),
#                         ('Owners directory', 'users', 'admin:gg_owners', 0),
#                         ('Registration approvals', 'check', 'admin:core_schoolregistration_changelist', c['registrations']),
#                         ('School submissions', 'cap', 'admin:core_school_changelist', c['submissions']),
#                         ('Photo approvals', 'img', 'admin:core_photo_changelist', c['photos']),
#                         ('Parent enquiries', 'mail', 'admin:core_enquiry_changelist', c['enquiries']),
#                         ('Admissions (who applied where)', 'cap', 'admin:core_admission_changelist', c['admissions_unpaid']),
#                         ('Admission payments', 'doc', 'admin:core_payment_changelist', 0),
#                         ('Reviews', 'star', 'admin:core_review_changelist', 0)]),
#         ('Catalogue', [('Home sections', 'star', 'admin:core_homesection_changelist', 0), ('Facilities', 'grid', 'admin:core_facility_changelist', 0),
#                        ('Institutions', 'bld', 'admin:core_institution_changelist', 0)]),
#         ('Accounts', [('Users & parents', 'users', 'admin:core_user_changelist', 0), ('Notifications', 'bell', 'admin:core_notification_changelist', 0)]),
#         ('Security', [('Audit log', 'doc', 'admin:core_auditlog_changelist', 0), ('Refresh sessions', 'key', 'admin:core_refreshsession_changelist', 0),
#                       ('Sign-up verifications', 'shield', 'admin:core_signupverification_changelist', 0),
#                       ('Settings', 'key', 'admin:gg_settings', 0)]),
#     ]
#     groups, seen_active = [], False
#     for title, items in spec:
#         row = []
#         for label, icon, name, badge in items:
#             url = _url(name)
#             active = (path == url) if name == 'admin:index' else path.startswith(url)
#             # "School submissions" and "Schools" share a URL; highlight only the first match.
#             active = active and not seen_active
#             seen_active = seen_active or active
#             row.append({'label': label, 'icon': _I[icon], 'url': url + ('?status__exact=pending' if label == 'School submissions' else '')
#                         if label in ('School submissions',) else url, 'badge': badge, 'active': active})
#         groups.append({'title': title, 'items': row})
#     return groups


# def dashboard():
#     now = timezone.localtime()
#     days = [now.date() - timedelta(days=i) for i in range(6, -1, -1)]

#     def per_day(qs):
#         return [_count(qs.filter(created_at__date=d)) for d in days]

#     c = pending_counts()
#     schools = m.School.objects.filter(status='approved')
#     avg = m.Review.objects.aggregate(a=Avg('rating'))['a'] or 0
#     roles = {r: _count(m.User.objects.filter(role=r)) for r in ('admin', 'parent', 'school_owner')}
#     activity = [{'time': a.created_at.astimezone().strftime('%d %b, %H:%M'), 'action': a.action,
#                  'actor': getattr(a.actor, 'email', None) or 'system', 'target': f'{a.target_type or ""} {a.target_id or ""}'.strip() or '-'}
#                 for a in m.AuditLog.objects.select_related('actor').order_by('-created_at')[:6]]
#     return {
#         'today': now.strftime('%A, %d %B %Y'),
#         'add_school_url': _url('admin:core_school_add'),
#         'stats': [
#             {'label': 'Listed schools', 'value': _count(schools), 'note': f'{_count(m.School.objects)} total records', 'icon': 'schools'},
#             {'label': 'Registered users', 'value': _count(m.User.objects), 'note': f'{roles["admin"]} admin · {roles["parent"]} parent · {roles["school_owner"]} owner', 'icon': 'users'},
#             {'label': 'Photos in library', 'value': _count(m.Photo.objects), 'note': f'{c["photos"]} awaiting approval', 'icon': 'photos'},
#             {'label': 'Parent reviews', 'value': _count(m.Review.objects), 'note': f'Average rating {avg:.1f} / 5', 'icon': 'reviews'},
#         ],
#         'chart': {'labels': [d.strftime('%a') for d in days], 'a': per_day(m.User.objects), 'b': per_day(m.SchoolRegistration.objects)},
#         'queue': [
#             {'label': 'Registrations pending', 'count': c['registrations'], 'note': 'awaiting verification', 'url': _url('admin:gg_approvals') + '?tab=registrations'},
#             {'label': 'Schools pending', 'count': c['submissions'], 'note': 'listings submitted by owners', 'url': _url('admin:gg_approvals') + '?tab=schools'},
#             {'label': 'Photos pending', 'count': c['photos'], 'note': 'oldest first, 48 h SLA', 'url': _url('admin:gg_photos')},
#             {'label': 'Enquiries today', 'count': c['enquiries_today'], 'note': f'{c["enquiries"]} new in total', 'url': _url('admin:core_enquiry_changelist') + '?status__exact=new'},
#         ],
#         'activity': activity,
#     }


# def install(site=admin.site):
#     """Adds the sidebar to every admin page and the dashboard data to the index page."""
#     orig_ctx, orig_index = site.each_context, site.index

#     def each_context(request):
#         ctx = orig_ctx(request)
#         if request.user.is_authenticated and request.user.is_staff:
#             ctx['gg_nav'] = nav(request)
#         return ctx

#     def index(request, extra_context=None):
#         extra = dict(extra_context or {})
#         extra['gg_dashboard'] = dashboard()
#         extra.setdefault('title', 'Dashboard')
#         return orig_index(request, extra)

#     site.each_context, site.index = each_context, index







































































"""Look-and-feel layer for the Django admin: sidebar navigation (with pending counts) and dashboard data.
Nothing here changes the models or the CRUD behaviour of the admin; it only feeds the templates in backend/templates/admin/."""
from datetime import timedelta

from django.contrib import admin
from django.db.models import Avg
from django.urls import NoReverseMatch, reverse
from django.utils import timezone

from . import models as m

_I = {  # tiny inline icons (stroke SVG)
    'grid': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
    'check': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/></svg>',
    'cap': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/></svg>',
    'img': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/></svg>',
    'mail': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
    'star': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>',
    'bld': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="3" width="14" height="18" rx="1"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M10 21v-4h4v4"/></svg>',
    'users': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-6 7-6s7 2.5 7 6"/><path d="M17 4.5a3.5 3.5 0 0 1 0 7M22 20c0-2.8-1.8-4.8-4.5-5.6"/></svg>',
    'bell': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10 21a2 2 0 0 0 4 0"/></svg>',
    'doc': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/></svg>',
    'key': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M16 7l3 3"/></svg>',
    'shield': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/></svg>',
}


def _count(qs):
    try:
        return qs.count()
    except Exception:  # never let a sidebar badge break a page
        return 0


def _url(name):
    try:
        return reverse(name)
    except NoReverseMatch:
        return '#'


def pending_counts():
    return {
        'registrations': _count(m.SchoolRegistration.objects.filter(status='pending')),
        'submissions': _count(m.School.objects.filter(status='pending')),
        'photos': _count(m.Photo.objects.filter(status='pending')),
        'enquiries': _count(m.Enquiry.objects.filter(status='new')),
        'admissions_unpaid': _count(m.Admission.objects.filter(payment_status='unpaid')),
        'enquiries_today': _count(m.Enquiry.objects.filter(created_at__date=timezone.localdate())),
        'owners_pending': _count(m.User.objects.filter(role='school_owner', status='suspended')),
    }


def nav(request):
    c = pending_counts()
    path = request.path
    spec = [
        ('Overview', [('Dashboard', 'grid', 'admin:index', 0)]),
        ('Schools', [('All schools: edit / hide / delete', 'bld', 'admin:core_school_changelist', 0), ('Add a new school', 'cap', 'admin:core_school_add', 0)]),
        ('School owners (vendors)', [('All school owners', 'users', 'admin:core_schoolowner_changelist', 0), ('Add a new owner', 'key', 'admin:core_schoolowner_add', 0)]),
        ('SEO Management', [('Dynamic Metadata', 'star', 'admin:gg_seo_manager', 0), ('SEO change history', 'doc', 'admin:core_seoversion_changelist', 0), ('Old URL redirects', 'key', 'admin:core_slugredirect_changelist', 0)]),
        ('Moderation', [('Approvals queue', 'check', 'admin:gg_approvals', c['registrations'] + c['submissions']),
                        ('Photo moderation', 'img', 'admin:gg_photos', c['photos']),
                        ('Owners directory', 'users', 'admin:gg_owners', 0),
                        ('Registration approvals', 'check', 'admin:core_schoolregistration_changelist', c['registrations']),
                        ('School submissions', 'cap', 'admin:core_school_changelist', c['submissions']),
                        ('Photo approvals', 'img', 'admin:core_photo_changelist', c['photos']),
                        ('Parent enquiries', 'mail', 'admin:core_enquiry_changelist', c['enquiries']),
                        ('Admissions (who applied where)', 'cap', 'admin:core_admission_changelist', c['admissions_unpaid']),
                        ('Admission payments', 'doc', 'admin:core_payment_changelist', 0),
                        ('Reviews', 'star', 'admin:core_review_changelist', 0)]),
        ('Catalogue', [('Home sections', 'star', 'admin:core_homesection_changelist', 0), ('Facilities', 'grid', 'admin:core_facility_changelist', 0),
                       ('Institutions', 'bld', 'admin:core_institution_changelist', 0)]),
        ('Accounts', [('Users & parents', 'users', 'admin:core_user_changelist', 0), ('Notifications', 'bell', 'admin:core_notification_changelist', 0)]),
        ('Security', [('Audit log', 'doc', 'admin:core_auditlog_changelist', 0), ('Refresh sessions', 'key', 'admin:core_refreshsession_changelist', 0),
                      ('Sign-up verifications', 'shield', 'admin:core_signupverification_changelist', 0),
                      ('Settings', 'key', 'admin:gg_settings', 0)]),
    ]
    groups, seen_active = [], False
    for title, items in spec:
        row = []
        for label, icon, name, badge in items:
            url = _url(name)
            active = (path == url) if name == 'admin:index' else path.startswith(url)
            # "School submissions" and "Schools" share a URL; highlight only the first match.
            active = active and not seen_active
            seen_active = seen_active or active
            row.append({'label': label, 'icon': _I[icon], 'url': url + ('?status__exact=pending' if label == 'School submissions' else '')
                        if label in ('School submissions',) else url, 'badge': badge, 'active': active})
        groups.append({'title': title, 'items': row})
    return groups


def dashboard():
    now = timezone.localtime()
    days = [now.date() - timedelta(days=i) for i in range(6, -1, -1)]

    def per_day(qs):
        return [_count(qs.filter(created_at__date=d)) for d in days]

    c = pending_counts()
    schools = m.School.objects.filter(status='approved')
    avg = m.Review.objects.aggregate(a=Avg('rating'))['a'] or 0
    roles = {r: _count(m.User.objects.filter(role=r)) for r in ('admin', 'parent', 'school_owner')}
    activity = [{'time': a.created_at.astimezone().strftime('%d %b, %H:%M'), 'action': a.action,
                 'actor': getattr(a.actor, 'email', None) or 'system', 'target': f'{a.target_type or ""} {a.target_id or ""}'.strip() or '-'}
                for a in m.AuditLog.objects.select_related('actor').order_by('-created_at')[:6]]
    return {
        'today': now.strftime('%A, %d %B %Y'),
        'add_school_url': _url('admin:core_school_add'),
        'stats': [
            {'label': 'Listed schools', 'value': _count(schools), 'note': f'{_count(m.School.objects)} total records', 'icon': 'schools'},
            {'label': 'Registered users', 'value': _count(m.User.objects), 'note': f'{roles["admin"]} admin · {roles["parent"]} parent · {roles["school_owner"]} owner', 'icon': 'users'},
            {'label': 'Photos in library', 'value': _count(m.Photo.objects), 'note': f'{c["photos"]} awaiting approval', 'icon': 'photos'},
            {'label': 'Parent reviews', 'value': _count(m.Review.objects), 'note': f'Average rating {avg:.1f} / 5', 'icon': 'reviews'},
        ],
        'chart': {'labels': [d.strftime('%a') for d in days], 'a': per_day(m.User.objects), 'b': per_day(m.SchoolRegistration.objects)},
        'queue': [
            {'label': 'Registrations pending', 'count': c['registrations'], 'note': 'awaiting verification', 'url': _url('admin:gg_approvals') + '?tab=registrations'},
            {'label': 'Schools pending', 'count': c['submissions'], 'note': 'listings submitted by owners', 'url': _url('admin:gg_approvals') + '?tab=schools'},
            {'label': 'Photos pending', 'count': c['photos'], 'note': 'oldest first, 48 h SLA', 'url': _url('admin:gg_photos')},
            {'label': 'Enquiries today', 'count': c['enquiries_today'], 'note': f'{c["enquiries"]} new in total', 'url': _url('admin:core_enquiry_changelist') + '?status__exact=new'},
        ],
        'activity': activity,
    }



def install(site=admin.site):
    """Adds the sidebar to every admin page and the dashboard data to the index page."""
    orig_ctx, orig_index = site.each_context, site.index

    # def each_context(request):
    #     ctx = orig_ctx(request)
    #     if request.user.is_authenticated and request.user.is_staff:
    #         ctx['gg_nav'] = nav(request)
    #     return ctx
    def each_context(request):
        ctx = orig_ctx(request)
        from .conf import FRONTEND_URL
        ctx['gg_frontend_url'] = (FRONTEND_URL or '').rstrip('/')
        if request.user.is_authenticated and request.user.is_staff:
            ctx['gg_nav'] = nav(request)
        return ctx
    
    
    
    def index(request, extra_context=None):
        extra = dict(extra_context or {})
        extra['gg_dashboard'] = dashboard()
        extra.setdefault('title', 'Dashboard')
        return orig_index(request, extra)

    site.each_context, site.index = each_context, index
