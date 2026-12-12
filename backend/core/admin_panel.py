# """Super-admin panel screens (spec file 04): owners directory + detail, approvals queue, photo moderation,
# home sections manager, settings. Mounted inside the Django admin at /admin/panel/... so the same staff login,
# CSRF and permissions apply. All decisions reuse panel_services (same code as the API) and are audited."""
# from datetime import timedelta

# from django.contrib import admin, messages
# from django.core.paginator import Paginator
# from django.db.models import Count, Q
# from django.shortcuts import get_object_or_404, redirect
# from django.template.response import TemplateResponse
# from django.urls import path, reverse
# from django.utils import timezone

# from . import models as m
# from .auth import revoke_all_sessions
# from .errors import ApiError
# from .panel_services import audit, decide_registration, review_listing, review_photo


# PAGE = 25
# SLA_HOURS = 48
# REJECT_REASONS = ['Blurry', 'Not the school', 'Inappropriate', 'Watermark of another site',
#                   'Contains personal data of children', 'Duplicate', 'Wrong category', 'Other']
# SETTING_DEFAULTS = {'max_schools_per_owner': ('5', 'Schools one owner may create'), 'max_photos_per_school': ('30', 'Photos per school'),
#                     'maintenance_banner': ('', 'Text shown site-wide; empty = off'), 'feature_reviews': ('on', 'on/off')}


# def get_setting(key: str) -> str:
#     row = m.SiteSetting.objects.filter(pk=key).first()
#     return row.value if row else SETTING_DEFAULTS.get(key, ('', ''))[0]


# def _page(request, qs):
#     return Paginator(qs, PAGE).get_page(request.GET.get('page'))


# def _render(request, template, **ctx):
#     base = admin.site.each_context(request)
#     base.update(ctx)
#     return TemplateResponse(request, f'admin/gg/{template}', base)


# def _who(request) -> str:
#     return request.user.get_username()


# def _audit(request, action, target_type, target_id, **meta):
#     audit(None, action, target_type, target_id, {'admin': _who(request), **{k: v for k, v in meta.items() if v not in (None, '')}}, request)


# # ================================================================= 2. OWNERS DIRECTORY
# def owners(request):
#     qs = m.User.objects.filter(role='school_owner').order_by('-created_at')
#     q, status, state, typ = (request.GET.get(k, '').strip() for k in ('q', 'status', 'state', 'type'))
#     if q:
#         qs = qs.filter(Q(email__icontains=q) | Q(first_name__icontains=q) | Q(last_name__icontains=q) | Q(phone__icontains=q) | Q(id=q))
#     if status:
#         qs = qs.filter(status=status)
#     school_filter = {k: v for k, v in (('state', state), ('type', typ)) if v}
#     if school_filter:
#         qs = qs.filter(id__in=m.School.objects.filter(**school_filter).values('owner_id'))
#     if request.GET.get('pending_photos'):
#         qs = qs.filter(id__in=m.Photo.objects.filter(status='pending').values('owner_id'))
#     page = _page(request, qs)
#     ids = [u.pk for u in page]
#     schools = {r['owner_id']: r for r in m.School.objects.filter(owner_id__in=ids).values('owner_id').annotate(
#         n=Count('id'), branches=Count('id', filter=Q(is_main_campus=False)))}
#     pend_p = dict(m.Photo.objects.filter(owner_id__in=ids, status='pending').values_list('owner_id').annotate(n=Count('id')))
#     pend_s = dict(m.School.objects.filter(owner_id__in=ids, status='pending').values_list('owner_id').annotate(n=Count('id')))
#     inst = {i.owner_id: i.name for i in m.Institution.objects.filter(owner_id__in=ids)}
#     level = {}
#     for o, v in m.School.objects.filter(owner_id__in=ids).values_list('owner_id', 'verification'):
#         level.setdefault(o, (v or {}).get('level') or '-')
#     rows = [{'u': u, 'institution': inst.get(u.pk, '-'), 'schools': schools.get(u.pk, {}).get('n', 0), 'branches': schools.get(u.pk, {}).get('branches', 0),
#              'level': level.get(u.pk, '-'), 'pending': pend_p.get(u.pk, 0) + pend_s.get(u.pk, 0)} for u in page]
#     states = m.School.objects.exclude(owner=None).order_by('state').values_list('state', flat=True).distinct()
#     return _render(request, 'owners.html', title='Owners directory', page=page, rows=rows, states=states, f=request.GET,
#                    types=m.SCHOOL_TYPES, statuses=m.USER_STATUSES)


# def owner_detail(request, pk):
#     owner = get_object_or_404(m.User, pk=pk, role='school_owner')
#     if request.method == 'POST':
#         return _owner_action(request, owner)
#     schools = list(m.School.objects.filter(owner=owner).order_by('id'))
#     sids = [s.pk for s in schools]
#     photos = list(m.Photo.objects.filter(school_id__in=sids).order_by('status', '-created_at')[:200])
#     enq = dict(m.Enquiry.objects.filter(school_id__in=sids).values_list('school_id').annotate(n=Count('id')))
#     for s in schools:
#         s.enquiry_count = enq.get(s.pk, 0)
#     history = m.AuditLog.objects.filter(Q(actor=owner) | Q(target_type='User', target_id=owner.pk) | Q(target_type='School', target_id__in=[str(i) for i in sids])
#                                         ).select_related('actor').order_by('-created_at')[:100]
#     return _render(request, 'owner_detail.html', title=owner.email, owner=owner, schools=schools, photos=photos,
#                    institution=m.Institution.objects.filter(owner=owner).first(),
#                    registrations=m.SchoolRegistration.objects.filter(owner=owner).order_by('-created_at'),
#                    history=history, enquiries_total=sum(enq.values()), reasons=REJECT_REASONS)


# def _owner_action(request, owner):
#     act, reason = request.POST.get('action', ''), request.POST.get('reason', '').strip()
#     back = redirect('admin:gg_owner', pk=owner.pk)
#     try:
#         if act == 'suspend':
#             if not reason:
#                 raise ApiError(400, 'A reason is required to suspend an owner.')
#             owner.status = 'suspended'; owner.save(); revoke_all_sessions(owner.pk)
#             _audit(request, 'owner.suspend', 'User', owner.pk, reason=reason); messages.success(request, 'Owner suspended and signed out.')
#         elif act == 'reactivate':
#             owner.status = 'active'; owner.save()
#             _audit(request, 'owner.reactivate', 'User', owner.pk, reason=reason); messages.success(request, 'Owner reactivated.')
#         elif act == 'signout':
#             revoke_all_sessions(owner.pk)
#             _audit(request, 'owner.force_signout', 'User', owner.pk); messages.success(request, 'Signed out everywhere.')
#         elif act == 'delete':  # soft delete: needs the owner's e-mail typed as confirmation + a reason
#             if request.POST.get('confirm', '').strip().lower() != owner.email.lower() or not reason:
#                 raise ApiError(400, 'Type the owner e-mail to confirm and give a reason.')
#             owner.status = 'deleted'; owner.save(); revoke_all_sessions(owner.pk)
#             _audit(request, 'owner.soft_delete', 'User', owner.pk, reason=reason); messages.success(request, 'Owner soft-deleted (record kept).')
#         elif act == 'transfer':
#             school = get_object_or_404(m.School, pk=request.POST.get('school_id'), owner=owner)
#             new = m.User.objects.filter(email__iexact=request.POST.get('new_owner_email', '').strip(), role='school_owner', status='active').first()
#             if not new:
#                 raise ApiError(404, 'No active owner with that e-mail.')
#             school.owner = new; school.save()
#             _audit(request, 'school.transfer', 'School', school.pk, from_owner=owner.pk, to_owner=new.pk, reason=reason)
#             messages.success(request, f'{school.name} moved to {new.email}.')
#             return back
#         else:
#             raise ApiError(400, 'Unknown action.')
#     except ApiError as e:
#         messages.error(request, e.message)
#     return back


# # ================================================================= 4. APPROVALS QUEUE
# TABS = [('schools', 'New schools'), ('registrations', 'Registrations'), ('pending', 'Pending changes'),
#         ('verification', 'Verification cases'), ('claims', 'Claims'), ('facilities', 'Facility requests')]


# def approvals(request):
#     tab = request.GET.get('tab', 'schools')
#     if request.method == 'POST':
#         return _approval_decide(request)
#     qs = None
#     if tab == 'schools':
#         qs = m.School.objects.filter(status='pending').order_by('submitted_at', 'created_at')
#     elif tab == 'registrations':
#         qs = m.SchoolRegistration.objects.filter(status__in=['pending', 'info_requested']).order_by('created_at')
#     counts = {'schools': m.School.objects.filter(status='pending').count(),
#               'registrations': m.SchoolRegistration.objects.filter(status__in=['pending', 'info_requested']).count()}
#     page = _page(request, qs) if qs is not None else None
#     return _render(request, 'approvals.html', title='Approvals queue', tab=tab, tabs=TABS, counts=counts, page=page,
#                    sla=timezone.now() - timedelta(hours=SLA_HOURS))


# def _approval_decide(request):
#     kind, pk, decision = request.POST.get('kind'), request.POST.get('id'), request.POST.get('decision')
#     reason = request.POST.get('reason', '').strip()
#     back = redirect(f"{reverse('admin:gg_approvals')}?tab={'registrations' if kind == 'registration' else 'schools'}")
#     try:
#         if decision in ('rejected', 'info_requested') and not reason:
#             raise ApiError(400, 'A reason / message is required.')
#         if decision == 'pending':
#             messages.info(request, 'Kept pending.'); return back
#         if kind == 'registration':
#             decide_registration(get_object_or_404(m.SchoolRegistration, pk=pk), decision, None, reason or None, request)
#         elif kind == 'school':
#             review_listing(get_object_or_404(m.School, pk=pk), decision, None, reason, request)
#         else:
#             raise ApiError(400, 'Unknown item.')
#         _audit(request, f'admin.{kind}.{decision}', kind, pk, reason=reason)
#         messages.success(request, f'{decision.replace("_", " ").capitalize()}. The owner is notified.')
#     except ApiError as e:
#         messages.error(request, e.message)
#     return back


# # ================================================================= 5. PHOTO MODERATION QUEUE
# def photo_queue(request):
#     if request.method == 'POST':
#         return _photo_decide(request)
#     qs = m.Photo.objects.filter(status='pending').select_related('school', 'owner').order_by('created_at')
#     if request.GET.get('school'):
#         qs = qs.filter(school_id=request.GET['school'])
#     page = Paginator(qs, 12).get_page(request.GET.get('page'))
#     return _render(request, 'photos.html', title='Photo moderation', page=page, reasons=REJECT_REASONS, f=request.GET,
#                    sla=timezone.now() - timedelta(hours=SLA_HOURS), total=m.Photo.objects.filter(status='pending').count())


# def _photo_decide(request):
#     act, reason = request.POST.get('action'), request.POST.get('reason', '').strip()
#     pick, note = request.POST.get('reason_pick', '').strip(), request.POST.get('reason', '').strip()
#     back = redirect(request.POST.get('next') or reverse('admin:gg_photos'))
#     try:
#         if act == 'approve_school':  # bulk approve for one school
#             n = 0
#             for p in m.Photo.objects.filter(status='pending', school_id=request.POST.get('school_id')):
#                 review_photo(p, 'approved', None, '', request); n += 1
#             messages.success(request, f'Approved {n} photo(s).')
#         elif act == 'approve':
#             review_photo(get_object_or_404(m.Photo, pk=request.POST.get('id')), 'approved', None, '', request)
#             messages.success(request, 'Photo approved.')
#         elif act == 'reject':
#             if not pick:
#                 raise ApiError(400, 'Choose a rejection reason.')
#             full = pick + (f': {note}' if note else '')
#             review_photo(get_object_or_404(m.Photo, pk=request.POST.get('id')), 'rejected', None, full, request)
#             messages.success(request, 'Photo rejected, owner notified.')
#     except ApiError as e:
#         messages.error(request, e.message)
#     return back


# # ================================================================= 12. SETTINGS
# def settings_view(request):
#     if request.method == 'POST':
#         for key, (default, note) in SETTING_DEFAULTS.items():
#             if key in request.POST:
#                 m.SiteSetting.objects.update_or_create(key=key, defaults={'value': request.POST[key].strip(), 'note': note})
#         _audit(request, 'settings.update', 'SiteSetting', 'all')
#         messages.success(request, 'Settings saved.')
#         return redirect('admin:gg_settings')
#     rows = [{'key': k, 'note': n, 'value': get_setting(k)} for k, (d, n) in SETTING_DEFAULTS.items()]
#     return _render(request, 'settings.html', title='Settings', rows=rows)


# def install(site=admin.site):
#     orig = site.get_urls

#     def get_urls():
#         w = site.admin_view
#         return [path('panel/owners/', w(owners), name='gg_owners'), path('panel/owners/<str:pk>/', w(owner_detail), name='gg_owner'),
#                 path('panel/approvals/', w(approvals), name='gg_approvals'), path('panel/photos/', w(photo_queue), name='gg_photos'),
#                 path('panel/settings/', w(settings_view), name='gg_settings')] + orig()

#     site.get_urls = get_urls













































"""Super-admin panel screens (spec file 04): owners directory + detail, approvals queue, photo moderation,
home sections manager, settings. Mounted inside the Django admin at /admin/panel/... so the same staff login,
CSRF and permissions apply. All decisions reuse panel_services (same code as the API) and are audited."""
from datetime import timedelta

from django.contrib import admin, messages
from django.core.paginator import Paginator
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404, redirect
from django.template.response import TemplateResponse
from django.urls import path, reverse
from django.utils import timezone

from . import imagekit
from . import models as m
from .auth import revoke_all_sessions
from .errors import ApiError
from .panel_services import audit, decide_registration, review_listing, review_photo

PAGE = 25
SLA_HOURS = 48
REJECT_REASONS = ['Blurry', 'Not the school', 'Inappropriate', 'Watermark of another site',
                  'Contains personal data of children', 'Duplicate', 'Wrong category', 'Other']
SETTING_DEFAULTS = {'max_schools_per_owner': ('5', 'Schools one owner may create'), 'max_photos_per_school': ('30', 'Photos per school'),
                    'maintenance_banner': ('', 'Text shown site-wide; empty = off'), 'feature_reviews': ('on', 'on/off'),
                    'image_optimize': ('on', 'Shrink new photos to max 1600 px and save as WebP (on/off)')}
SETTING_CHOICES = {'image_optimize': ['on', 'off']}





def get_setting(key: str) -> str:
    row = m.SiteSetting.objects.filter(pk=key).first()
    return row.value if row else SETTING_DEFAULTS.get(key, ('', ''))[0]


def _page(request, qs):
    return Paginator(qs, PAGE).get_page(request.GET.get('page'))


def _render(request, template, **ctx):
    base = admin.site.each_context(request)
    base.update(ctx)
    return TemplateResponse(request, f'admin/gg/{template}', base)


def _who(request) -> str:
    return request.user.get_username()


def _audit(request, action, target_type, target_id, **meta):
    audit(None, action, target_type, target_id, {'admin': _who(request), **{k: v for k, v in meta.items() if v not in (None, '')}}, request)


# ================================================================= 2. OWNERS DIRECTORY
def owners(request):
    qs = m.User.objects.filter(role='school_owner').order_by('-created_at')
    q, status, state, typ = (request.GET.get(k, '').strip() for k in ('q', 'status', 'state', 'type'))
    if q:
        qs = qs.filter(Q(email__icontains=q) | Q(first_name__icontains=q) | Q(last_name__icontains=q) | Q(phone__icontains=q) | Q(id=q))
    if status:
        qs = qs.filter(status=status)
    school_filter = {k: v for k, v in (('state', state), ('type', typ)) if v}
    if school_filter:
        qs = qs.filter(id__in=m.School.objects.filter(**school_filter).values('owner_id'))
    if request.GET.get('pending_photos'):
        qs = qs.filter(id__in=m.Photo.objects.filter(status='pending').values('owner_id'))
    page = _page(request, qs)
    ids = [u.pk for u in page]
    schools = {r['owner_id']: r for r in m.School.objects.filter(owner_id__in=ids).values('owner_id').annotate(
        n=Count('id'), branches=Count('id', filter=Q(is_main_campus=False)))}
    pend_p = dict(m.Photo.objects.filter(owner_id__in=ids, status='pending').values_list('owner_id').annotate(n=Count('id')))
    pend_s = dict(m.School.objects.filter(owner_id__in=ids, status='pending').values_list('owner_id').annotate(n=Count('id')))
    inst = {i.owner_id: i.name for i in m.Institution.objects.filter(owner_id__in=ids)}
    level = {}
    for o, v in m.School.objects.filter(owner_id__in=ids).values_list('owner_id', 'verification'):
        level.setdefault(o, (v or {}).get('level') or '-')
    rows = [{'u': u, 'institution': inst.get(u.pk, '-'), 'schools': schools.get(u.pk, {}).get('n', 0), 'branches': schools.get(u.pk, {}).get('branches', 0),
             'level': level.get(u.pk, '-'), 'pending': pend_p.get(u.pk, 0) + pend_s.get(u.pk, 0)} for u in page]
    states = m.School.objects.exclude(owner=None).order_by('state').values_list('state', flat=True).distinct()
    return _render(request, 'owners.html', title='Owners directory', page=page, rows=rows, states=states, f=request.GET,
                   types=m.SCHOOL_TYPES, statuses=m.USER_STATUSES)


def owner_detail(request, pk):
    owner = get_object_or_404(m.User, pk=pk, role='school_owner')
    if request.method == 'POST':
        return _owner_action(request, owner)
    schools = list(m.School.objects.filter(owner=owner).order_by('id'))
    sids = [s.pk for s in schools]
    photos = list(m.Photo.objects.filter(school_id__in=sids).order_by('status', '-created_at')[:200])
    enq = dict(m.Enquiry.objects.filter(school_id__in=sids).values_list('school_id').annotate(n=Count('id')))
    for s in schools:
        s.enquiry_count = enq.get(s.pk, 0)
    history = m.AuditLog.objects.filter(Q(actor=owner) | Q(target_type='User', target_id=owner.pk) | Q(target_type='School', target_id__in=[str(i) for i in sids])
                                        ).select_related('actor').order_by('-created_at')[:100]
    return _render(request, 'owner_detail.html', title=owner.email, owner=owner, schools=schools, photos=photos,
                   institution=m.Institution.objects.filter(owner=owner).first(),
                   registrations=m.SchoolRegistration.objects.filter(owner=owner).order_by('-created_at'),
                   history=history, enquiries_total=sum(enq.values()), reasons=REJECT_REASONS)


def _owner_action(request, owner):
    act, reason = request.POST.get('action', ''), request.POST.get('reason', '').strip()
    back = redirect('admin:gg_owner', pk=owner.pk)
    try:
        if act == 'suspend':
            if not reason:
                raise ApiError(400, 'A reason is required to suspend an owner.')
            owner.status = 'suspended'; owner.save(); revoke_all_sessions(owner.pk)
            _audit(request, 'owner.suspend', 'User', owner.pk, reason=reason); messages.success(request, 'Owner suspended and signed out.')
        elif act == 'reactivate':
            owner.status = 'active'; owner.save()
            _audit(request, 'owner.reactivate', 'User', owner.pk, reason=reason); messages.success(request, 'Owner reactivated.')
        elif act == 'signout':
            revoke_all_sessions(owner.pk)
            _audit(request, 'owner.force_signout', 'User', owner.pk); messages.success(request, 'Signed out everywhere.')
        elif act == 'delete':  # soft delete: needs the owner's e-mail typed as confirmation + a reason
            if request.POST.get('confirm', '').strip().lower() != owner.email.lower() or not reason:
                raise ApiError(400, 'Type the owner e-mail to confirm and give a reason.')
            from .views_panel import _free_deleted_user_identity
            _free_deleted_user_identity(owner)
            revoke_all_sessions(owner.pk)
            _audit(request, 'owner.soft_delete', 'User', owner.pk, reason=reason); messages.success(request, 'Owner soft-deleted (record kept).')
        elif act == 'transfer':
            school = get_object_or_404(m.School, pk=request.POST.get('school_id'), owner=owner)
            new = m.User.objects.filter(email__iexact=request.POST.get('new_owner_email', '').strip(), role='school_owner', status='active').first()
            if not new:
                raise ApiError(404, 'No active owner with that e-mail.')
            school.owner = new; school.save()
            _audit(request, 'school.transfer', 'School', school.pk, from_owner=owner.pk, to_owner=new.pk, reason=reason)
            messages.success(request, f'{school.name} moved to {new.email}.')
            return back
        else:
            raise ApiError(400, 'Unknown action.')
    except ApiError as e:
        messages.error(request, e.message)
    return back


# ================================================================= 4. APPROVALS QUEUE
TABS = [('schools', 'New schools'), ('registrations', 'Registrations'), ('pending', 'Pending changes'),
        ('verification', 'Verification cases'), ('claims', 'Claims'), ('facilities', 'Facility requests')]


def approvals(request):
    tab = request.GET.get('tab', 'schools')
    if request.method == 'POST':
        return _approval_decide(request)
    qs = None
    if tab == 'schools':
        qs = m.School.objects.filter(status='pending').order_by('submitted_at', 'created_at')
    elif tab == 'registrations':
        qs = m.SchoolRegistration.objects.filter(status__in=['pending', 'info_requested']).order_by('created_at')
    counts = {'schools': m.School.objects.filter(status='pending').count(),
              'registrations': m.SchoolRegistration.objects.filter(status__in=['pending', 'info_requested']).count()}
    page = _page(request, qs) if qs is not None else None
    return _render(request, 'approvals.html', title='Approvals queue', tab=tab, tabs=TABS, counts=counts, page=page,
                   sla=timezone.now() - timedelta(hours=SLA_HOURS))


def _approval_decide(request):
    kind, pk, decision = request.POST.get('kind'), request.POST.get('id'), request.POST.get('decision')
    reason = request.POST.get('reason', '').strip()
    back = redirect(f"{reverse('admin:gg_approvals')}?tab={'registrations' if kind == 'registration' else 'schools'}")
    try:
        if decision in ('rejected', 'info_requested') and not reason:
            raise ApiError(400, 'A reason / message is required.')
        if decision == 'pending':
            messages.info(request, 'Kept pending.'); return back
        if kind == 'registration':
            decide_registration(get_object_or_404(m.SchoolRegistration, pk=pk), decision, None, reason or None, request)
        elif kind == 'school':
            review_listing(get_object_or_404(m.School, pk=pk), decision, None, reason, request)
        else:
            raise ApiError(400, 'Unknown item.')
        _audit(request, f'admin.{kind}.{decision}', kind, pk, reason=reason)
        messages.success(request, f'{decision.replace("_", " ").capitalize()}. The owner is notified.')
    except ApiError as e:
        messages.error(request, e.message)
    return back


# ================================================================= 5. PHOTO MODERATION QUEUE
def photo_queue(request):
    if request.method == 'POST':
        return _photo_decide(request)
    qs = m.Photo.objects.filter(status='pending').select_related('school', 'owner').order_by('created_at')
    if request.GET.get('school'):
        qs = qs.filter(school_id=request.GET['school'])
    page = Paginator(qs, 12).get_page(request.GET.get('page'))
    return _render(request, 'photos.html', title='Photo moderation', page=page, reasons=REJECT_REASONS, f=request.GET,
                   sla=timezone.now() - timedelta(hours=SLA_HOURS), total=m.Photo.objects.filter(status='pending').count())


def _photo_decide(request):
    act, reason = request.POST.get('action'), request.POST.get('reason', '').strip()
    pick, note = request.POST.get('reason_pick', '').strip(), request.POST.get('reason', '').strip()
    back = redirect(request.POST.get('next') or reverse('admin:gg_photos'))
    try:
        if act == 'approve_school':  # bulk approve for one school
            n = 0
            for p in m.Photo.objects.filter(status='pending', school_id=request.POST.get('school_id')):
                review_photo(p, 'approved', None, '', request); n += 1
            messages.success(request, f'Approved {n} photo(s).')
        elif act == 'approve':
            review_photo(get_object_or_404(m.Photo, pk=request.POST.get('id')), 'approved', None, '', request)
            messages.success(request, 'Photo approved.')
        elif act == 'reject':
            if not pick:
                raise ApiError(400, 'Choose a rejection reason.')
            full = pick + (f': {note}' if note else '')
            review_photo(get_object_or_404(m.Photo, pk=request.POST.get('id')), 'rejected', None, full, request)
            messages.success(request, 'Photo rejected, owner notified.')
    except ApiError as e:
        messages.error(request, e.message)
    return back


# ================================================================= 12. SETTINGS
def settings_view(request):
    if request.method == 'POST':
        for key, (default, note) in SETTING_DEFAULTS.items():
            if key in request.POST:
                val = request.POST[key].strip()
                if key in SETTING_CHOICES and val not in SETTING_CHOICES[key]:
                    continue
                m.SiteSetting.objects.update_or_create(key=key, defaults={'value': val, 'note': note})
        _audit(request, 'settings.update', 'SiteSetting', 'all')
        messages.success(request, 'Settings saved.')
        return redirect('admin:gg_settings')
    rows = [{'key': k, 'note': n, 'value': get_setting(k), 'choices': SETTING_CHOICES.get(k)} for k, (d, n) in SETTING_DEFAULTS.items()]
    return _render(request, 'settings.html', title='Settings', rows=rows, storage_status=imagekit.storage_name())


def install(site=admin.site):
    orig = site.get_urls

    def get_urls():
        w = site.admin_view
        return [path('panel/owners/', w(owners), name='gg_owners'), path('panel/owners/<str:pk>/', w(owner_detail), name='gg_owner'),
                path('panel/approvals/', w(approvals), name='gg_approvals'), path('panel/photos/', w(photo_queue), name='gg_photos'),
                path('panel/settings/', w(settings_view), name='gg_settings')] + orig()

    site.get_urls = get_urls