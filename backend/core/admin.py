# # # """Django Admin: every migrated collection is visible and manageable. 50 rows per page, search and filters on each."""
# # # from django import forms
# # # from django.contrib.admin.utils import unquote
# # # from django.http import Http404, HttpResponseRedirect
# # # from django.urls import path, reverse
# # # from django.utils.http import url_has_allowed_host_and_scheme
# # # from django.contrib import admin

# # # from . import models as m

# # # admin.site.site_header = 'GurukulGateway Admin'
# # # admin.site.site_title = 'GurukulGateway'


# # # class Base(admin.ModelAdmin):
# # #     list_per_page = 50
# # #     list_max_show_all = 500
# # #     show_full_result_count = True
# # #     save_on_top = True


# # # from django.contrib import messages
# # # from django.utils import timezone
# # # from django.utils.html import format_html, format_html_join

# # # from . import conf, facility_catalog
# # # from .errors import ApiError
# # # from .helpers import slug_for
# # # from .panel_services import decide_registration, review_listing, review_photo
# # # from .photo_service import MAX_GALLERY, add_photo_file, sniff_mime, sync_facilities, sync_school_images

# # # admin.site.index_title = 'Schools, owners and moderation'

# # # COLORS = {'approved': '#15803d', 'published': '#15803d', 'active': '#15803d', 'contacted': '#15803d', 'pending': '#b45309', 'new': '#1d4ed8',
# # #           'draft': '#64748b', 'info_requested': '#b45309', 'rejected': '#b91c1c', 'suspended': '#b91c1c', 'hidden': '#64748b', 'archived': '#64748b',
# # #           'deleted': '#b91c1c', 'closed': '#64748b'}


# # # def badge(value):
# # #     c = COLORS.get(value, '#334155')
# # #     return format_html('<span style="background:{}1a;color:{};padding:2px 10px;border-radius:999px;font-weight:600;font-size:12px">{}</span>', c, c, value)


# # # def run(modeladmin, request, queryset, fn, ok_msg):
# # #     """Runs fn(obj) on each selected row; one bad row never stops the rest."""
# # #     good = 0
# # #     for obj in queryset:
# # #         try:
# # #             fn(obj)
# # #             good += 1
# # #         except ApiError as e:
# # #             modeladmin.message_user(request, f'{obj}: {e.message}', messages.WARNING)
# # #     if good:
# # #         modeladmin.message_user(request, f'{ok_msg}: {good}', messages.SUCCESS)


# # # class FacilityInline(admin.TabularInline):
# # #     """Edit / remove one facility, add a custom one, or change its description (the check-boxes above add the common ones)."""
# # #     model = m.Facility
# # #     extra = 0
# # #     verbose_name_plural = 'Facility details: edit, add your own, or tick DELETE to remove'
# # #     fields = ('group', 'name', 'description', 'available', 'sort_order')
# # #     show_change_link = True


# # # class PhotoInline(admin.TabularInline):
# # #     """Every uploaded photo of the school. Edit caption / category / order, change status to hide it from the website
# # #     (approved = visible on profile and listing), or tick DELETE. New photos are added with the upload boxes above."""
# # #     model = m.Photo
# # #     extra = 0
# # #     verbose_name_plural = 'Uploaded photos: edit, hide (status) or tick DELETE to remove'
# # #     fields = ('preview', 'caption', 'category', 'role', 'status', 'sort_order')
# # #     readonly_fields = ('preview',)
# # #     show_change_link = True

# # #     def has_add_permission(self, request, obj=None):
# # #         return False

# # #     @admin.display(description='Photo')
# # #     def preview(self, o):
# # #         return format_html('<img src="{}" alt="" style="height:64px;border-radius:8px;border:1px solid #e5e9f2" loading="lazy">', o.url) if o.pk else '-'


# # # class ClassFeeInline(admin.TabularInline):
# # #     """Admissions, Fee Structure and Age criteria on the profile page: ONE ROW PER CLASS.
# # #     Add a row per class (Nursery, LKG ... Class 12). Edit the numbers, or tick DELETE to remove a row."""
# # #     model = m.ClassFee
# # #     extra = 3
# # #     fields = ('session', 'class_name', 'annual_fee', 'monthly_fee', 'apply_by', 'admissions_open', 'min_age', 'age_as_on', 'sort_order')
# # #     verbose_name = 'class fee'
# # #     verbose_name_plural = 'Class fees & admissions'


# # # class SchoolResultInline(admin.TabularInline):
# # #     model = m.SchoolResult
# # #     extra = 1
# # #     fields = ('year', 'board', 'level', 'pass_percent', 'distinction', 'top_score')
# # #     verbose_name_plural = 'School results'


# # # class SchoolVideoInline(admin.TabularInline):
# # #     model = m.SchoolVideo
# # #     extra = 1
# # #     fields = ('title', 'youtube_id', 'sort_order')
# # #     verbose_name_plural = 'Videos'


# # # class SchoolResourceInline(admin.TabularInline):
# # #     model = m.SchoolResource
# # #     extra = 1
# # #     fields = ('title', 'description', 'url', 'sort_order')
# # #     verbose_name_plural = 'Academic resources'


# # # class ReviewInline(admin.TabularInline):
# # #     model = m.Review
# # #     extra = 0
# # #     fields = ('author', 'rating', 'status', 'verified')
# # #     show_change_link = True


# # # @admin.register(m.User)
# # # class UserAdmin(Base):
# # #     list_display = ('email', 'first_name', 'last_name', 'role', 'status_badge', 'email_verified', 'phone_verified', 'last_login_at', 'created_at')
# # #     list_filter = ('role', 'status', 'email_verified', 'phone_verified')
# # #     search_fields = ('email', 'first_name', 'last_name', 'phone', 'id')
# # #     ordering = ('-created_at',)
# # #     exclude = ('password_hash',)  # hashes are never shown or edited here
# # #     readonly_fields = ('id', 'created_at', 'updated_at', 'last_login_at')
# # #     actions = ('suspend', 'activate')

# # #     @admin.display(description='status', ordering='status')
# # #     def status_badge(self, o):
# # #         return badge(o.status)

# # #     @admin.action(description='Suspend selected users (signs them out everywhere)')
# # #     def suspend(self, request, qs):
# # #         from .auth import revoke_all_sessions
# # #         n = 0
# # #         for u in qs.exclude(role='admin'):
# # #             u.status = 'suspended'
# # #             u.save()
# # #             revoke_all_sessions(u.pk)
# # #             n += 1
# # #         self.message_user(request, f'Suspended {n} user(s). Admin accounts are skipped on purpose.')

# # #     @admin.action(description='Activate selected users')
# # #     def activate(self, request, qs):
# # #         self.message_user(request, f'Activated {qs.update(status="active", updated_at=timezone.now())} user(s).')


# # # class MultipleFileInput(forms.FileInput):
# # #     allow_multiple_selected = True


# # # class MultipleFileField(forms.FileField):
# # #     """Lets the admin pick several gallery photos at once."""
# # #     def __init__(self, *args, **kwargs):
# # #         kwargs.setdefault('widget', MultipleFileInput(attrs={'accept': 'image/jpeg,image/png,image/webp'}))
# # #         super().__init__(*args, **kwargs)

# # #     def clean(self, data, initial=None):
# # #         one = super().clean
# # #         files = data if isinstance(data, (list, tuple)) else [data]
# # #         return [f for f in (one(d, initial) for d in files) if f]


# # # def _check_image(f):
# # #     head = f.read(16)
# # #     f.seek(0)
# # #     if not sniff_mime(head.ljust(16, b'\0')):
# # #         raise forms.ValidationError(f'{f.name}: please choose a JPG, PNG or WebP image.')
# # #     if f.size > 4 * 1024 * 1024:
# # #         raise forms.ValidationError(f'{f.name}: each photo must be 4 MB or smaller.')


# # # class SchoolAdminForm(forms.ModelForm):
# # #     logo_file = forms.FileField(required=False, label='School logo', widget=forms.FileInput(attrs={'accept': 'image/jpeg,image/png,image/webp'}),
# # #                                 help_text='Shown on the listing card and profile header. Uploading a new one replaces the old logo.')
# # #     cover_file = forms.FileField(required=False, label='Cover photo', widget=forms.FileInput(attrs={'accept': 'image/jpeg,image/png,image/webp'}),
# # #                                  help_text='The big picture on the listing card and at the top of the profile. Uploading a new one replaces the old cover.')
# # #     gallery_files = MultipleFileField(required=False, label='Gallery photos',
# # #                                       help_text='Select several files at once. JPG / PNG / WebP, 4 MB each, up to 12 per school. Shown in the Photos section of the profile.')
# # #     facility_picks = forms.MultipleChoiceField(required=False, label='Facilities', choices=facility_catalog.choices(), widget=forms.CheckboxSelectMultiple,
# # #                                                help_text='Tick everything the school has. They appear under "Facilities, Activities & Safety" on the profile.')
# # #     extra_facilities = forms.CharField(required=False, label='Other facilities', help_text='Anything not in the list above, separated by commas.')

# # #     class Meta:
# # #         model = m.School
# # #         fields = '__all__'

# # #     def __init__(self, *args, **kwargs):
# # #         super().__init__(*args, **kwargs)
# # #         for f in ('id', 'slug'):  # generated automatically when left empty
# # #             if f in self.fields:
# # #                 self.fields[f].required = False
# # #                 self.fields[f].help_text = 'Leave empty: it is created automatically.'
# # #         if self.instance.pk:
# # #             self.fields['facility_picks'].initial = [f'{g}|{n}' for g, n in m.Facility.objects.filter(school_id=self.instance.pk, available=True).values_list('group', 'name')]

# # #     def clean_logo_file(self):
# # #         f = self.cleaned_data.get('logo_file')
# # #         if f:
# # #             _check_image(f)
# # #         return f

# # #     def clean_cover_file(self):
# # #         f = self.cleaned_data.get('cover_file')
# # #         if f:
# # #             _check_image(f)
# # #         return f

# # #     def clean_gallery_files(self):
# # #         files = self.cleaned_data.get('gallery_files') or []
# # #         for f in files:
# # #             _check_image(f)
# # #         have = m.Photo.objects.filter(school_id=self.instance.pk, role='gallery').exclude(status='rejected').count() if self.instance.pk else 0
# # #         if have + len(files) > MAX_GALLERY:
# # #             raise forms.ValidationError(f'A school can have up to {MAX_GALLERY} gallery photos ({have} already uploaded).')
# # #         return files


# # # @admin.register(m.School)
# # # class SchoolAdmin(Base):
# # #     form = SchoolAdminForm
# # #     change_form_template = 'admin/core/school/change_form.html'  # turns the sections into tabs
# # #     list_display = ('id', 'thumb', 'school_title', 'place', 'type', 'status_badge', 'rating', 'actions_col')
# # #     list_display_links = ('id', 'thumb', 'school_title')
# # #     list_filter = ('status', 'type', 'gender', 'state', 'admissions_open', 'hostel', 'verified', 'partner', 'international', 'pin_recommended')
# # #     search_fields = ('name', 'city', 'area', 'state', 'slug', 'email', 'phone')
# # #     ordering = ('id',)
# # #     raw_id_fields = ('owner', 'institution')
# # #     readonly_fields = ('created_at', 'updated_at', 'current_images')
# # #     inlines = (ClassFeeInline, SchoolResultInline, SchoolVideoInline, SchoolResourceInline, FacilityInline, PhotoInline, ReviewInline)
# # #     actions = ('approve', 'suspend', 'archive', 'feature', 'unfeature', 'pin', 'unpin', 'approve_submission', 'reject_submission')
# # #     fieldsets = (
# # #         ('Basic details', {'fields': ('name', 'branch_name', 'is_main_campus', 'type', 'gender', 'classes', 'boards', 'medium', 'session', 'academic_session',
# # #                                       'categories', 'founded', 'hostel', 'boarding_type', 'admissions_open', 'international', 'status')}),
# # #         ('Location & contact', {'fields': ('state', 'city', 'area', 'address', 'lat', 'lng', 'phone', 'email', 'website')}),
# # #         ('Facilities', {'description': 'Tick the facilities below. Use the table underneath for descriptions, your own items or to remove one.',
# # #                         'fields': ('facility_picks', 'extra_facilities')}),
# # #         ('About & highlights', {'fields': ('description', 'highlights', 'awards', 'languages', 'student_teacher_ratio', 'campus_size')}),
# # #         ('Fees', {'description': 'Class-wise fees are entered in the table below ("Class-wise fees ..."). The range here is filled from that table automatically; type it only if you have no class table.',
# # #                   'fields': ('fee_min', 'fee_max', 'application_fee')}),
# # #         ('Photos', {'description': 'Upload here. Photos added by the admin go live immediately on the listing and profile pages.',
# # #                     'fields': ('current_images', 'logo_file', 'cover_file', 'gallery_files')}),
# # #         ('Videos, alumni & results', {'classes': ('collapse',), 'fields': ('videos', 'alumni', 'results', 'rating_parameters')}),
# # #         ('Admin & advanced', {'fields': ('id', 'slug', 'owner', 'institution', 'verified', 'partner', 'pin_recommended', 'rating', 'reviews', 'parent_rating', 'views',
# # #                                          'source_url', 'verification', 'review_note', 'submitted_at', 'created_at', 'updated_at')}),
# # #     )

# # #     @admin.display(description='School', ordering='name')
# # #     def school_title(self, o):
# # #         return format_html('<b>{}</b>{}', o.name, format_html('<br><small style="color:#64748b">{}</small>', o.branch_name) if o.branch_name else '')

# # #     @admin.display(description='Where', ordering='city')
# # #     def place(self, o):
# # #         return f'{o.city}, {o.state}'

# # #     @admin.display(description='What do you want to do?')
# # #     def actions_col(self, o):
# # #         toggle = ''
# # #         url = reverse('admin:core_school_toggle', args=[o.pk])
# # #         if o.status == 'approved':
# # #             toggle = format_html('<button type="button" class="gg-act hide" data-post="{}" title="Remove from the website without deleting">Hide</button>', url)
# # #         elif o.status in ('archived', 'suspended'):
# # #             toggle = format_html('<button type="button" class="gg-act show" data-post="{}" title="Put back on the website">Show</button>', url)
# # #         return format_html('<span class="gg-rowbtns"><a class="gg-act edit" href="{}">Edit</a>{}<a class="gg-act del" href="{}">Delete</a></span>',
# # #                            reverse('admin:core_school_change', args=[o.pk]), toggle, reverse('admin:core_school_delete', args=[o.pk]))

# # #     def get_urls(self):
# # #         return [path('<path:object_id>/toggle-visibility/', self.admin_site.admin_view(self.toggle_view), name='core_school_toggle')] + super().get_urls()

# # #     def toggle_view(self, request, object_id):
# # #         s = self.get_object(request, unquote(object_id))
# # #         if s is None or not self.has_change_permission(request, s):
# # #             raise Http404
# # #         if request.method == 'POST':
# # #             if s.status == 'approved':
# # #                 s.status = 'archived'
# # #                 self.message_user(request, f'"{s.name}" is now HIDDEN from the website. Nothing was deleted; use Show to bring it back.', messages.SUCCESS)
# # #             elif s.status in ('archived', 'suspended'):
# # #                 s.status = 'approved'
# # #                 self.message_user(request, f'"{s.name}" is now VISIBLE on the website.', messages.SUCCESS)
# # #             else:
# # #                 self.message_user(request, f'A "{s.status}" school is not live yet. Approve it from the Actions menu on the list.', messages.WARNING)
# # #             s.save()
# # #         back = request.META.get('HTTP_REFERER', '')
# # #         if not (back and url_has_allowed_host_and_scheme(back, {request.get_host()})):
# # #             back = reverse('admin:core_school_changelist')
# # #         return HttpResponseRedirect(back)

# # #     def change_view(self, request, object_id, form_url='', extra_context=None):
# # #         extra = dict(extra_context or {})
# # #         extra.update({'gg_list_url': reverse('admin:core_school_changelist'), 'gg_toggle_url': reverse('admin:core_school_toggle', args=[object_id]),
# # #                       'gg_delete_url': reverse('admin:core_school_delete', args=[object_id]), 'gg_site_url': conf.FRONTEND_URL.rstrip('/')})
# # #         return super().change_view(request, object_id, form_url, extra)

# # #     @admin.display(description='')
# # #     def thumb(self, o):
# # #         return format_html('<img src="{}" alt="" style="height:36px;width:54px;object-fit:cover;border-radius:6px" loading="lazy">', o.image or o.logo) if (o.image or o.logo) else '-'

# # #     @admin.display(description='Currently on the website')
# # #     def current_images(self, o):
# # #         if not o.pk:
# # #             return 'Nothing uploaded yet: save the school once, or just choose files below and save.'
# # #         items = [('Logo', o.logo), ('Cover', o.image)] + [(f'Gallery {i + 1}', u) for i, u in enumerate(o.gallery or [])]
# # #         items = [(label, u) for label, u in items if u]
# # #         if not items:
# # #             return 'No photos yet.'
# # #         return format_html('<div class="gg-thumbs">{}</div>', format_html_join('', '<figure><img src="{}" alt="" loading="lazy"><figcaption>{}</figcaption></figure>',
# # #                                                                               ((u, label) for label, u in items)))

# # #     def save_model(self, request, obj, form, change):
# # #         if not change:
# # #             if obj.id is None:
# # #                 obj.id = m.Counter.next('school')
# # #             if not obj.slug:
# # #                 base = slug_for(' '.join(x for x in (obj.name, obj.branch_name) if x), obj.area, obj.city)
# # #                 obj.slug = base if not m.School.objects.filter(slug=base).exists() else f'{base}-{obj.id}'
# # #         super().save_model(request, obj, form, change)

# # #     def save_related(self, request, form, formsets, change):
# # #         super().save_related(request, form, formsets, change)  # facility / photo / review rows (edits and deletes)
# # #         school, d = form.instance, form.cleaned_data
# # #         uploads = [('logo', d.get('logo_file')), ('cover', d.get('cover_file'))] + [('gallery', f) for f in d.get('gallery_files') or []]
# # #         done = 0
# # #         for role, f in uploads:
# # #             if not f:
# # #                 continue
# # #             try:
# # #                 add_photo_file(school.pk, None, role, f)
# # #                 done += 1
# # #             except ApiError as e:
# # #                 self.message_user(request, e.message, messages.ERROR)
# # #         sync_facilities(school.pk, d.get('facility_picks'), d.get('extra_facilities', ''))
# # #         # keep the card / filter fee range in step with the class-wise fee rows
# # #         fees = [f for f in school.class_fees.values_list('annual_fee', flat=True) if f and f > 0]
# # #         if fees:
# # #             school.fee_min, school.fee_max = min(fees), max(fees)
# # #             school.save(update_fields=['fee_min', 'fee_max', 'fee_label'])
# # #         sync_school_images(school.pk)  # picks up edits made in the photos table (hide / order / role) and deletions
# # #         if done:
# # #             self.message_user(request, f'{done} photo(s) uploaded and now visible on the listing and profile pages.', messages.SUCCESS)

# # #     @admin.display(description='status', ordering='status')
# # #     def status_badge(self, o):
# # #         return badge(o.status)

# # #     def _set(self, request, qs, **kw):
# # #         n = 0
# # #         for s in qs:
# # #             for k, v in kw.items():
# # #                 setattr(s, k, v)
# # #             s.save()
# # #             n += 1
# # #         self.message_user(request, f'Updated {n} school(s).')

# # #     @admin.action(description='Set status: approved (live)')
# # #     def approve(self, request, qs): self._set(request, qs, status='approved')

# # #     @admin.action(description='Set status: suspended')
# # #     def suspend(self, request, qs): self._set(request, qs, status='suspended')

# # #     @admin.action(description='Set status: archived')
# # #     def archive(self, request, qs): self._set(request, qs, status='archived')

# # #     @admin.action(description='Show in Featured (home page)')
# # #     def feature(self, request, qs): self._set(request, qs, partner=True)

# # #     @admin.action(description='Remove from Featured')
# # #     def unfeature(self, request, qs): self._set(request, qs, partner=False)

# # #     @admin.action(description='Pin first in Recommended')
# # #     def pin(self, request, qs): self._set(request, qs, pin_recommended=True)

# # #     @admin.action(description='Unpin from Recommended')
# # #     def unpin(self, request, qs): self._set(request, qs, pin_recommended=False)

# # #     @admin.action(description='Review: APPROVE submitted listings (emails the owner)')
# # #     def approve_submission(self, request, qs):
# # #         run(self, request, qs, lambda s: review_listing(s, 'approved', None, '', request), 'Approved')

# # #     @admin.action(description='Review: REJECT submitted listings (emails the owner)')
# # #     def reject_submission(self, request, qs):
# # #         run(self, request, qs, lambda s: review_listing(s, 'rejected', None, 'Rejected by the admin. Please review and resubmit.', request), 'Rejected')


# # # @admin.register(m.Review)
# # # class ReviewAdmin(Base):
# # #     list_display = ('id', 'school', 'author', 'role', 'rating', 'status_badge', 'verified', 'helpful', 'reviewed_on')
# # #     list_filter = ('status', 'verified', 'role', 'rating')
# # #     search_fields = ('author', 'title', 'text', 'school__name')
# # #     date_hierarchy = 'reviewed_on'
# # #     raw_id_fields = ('school',)
# # #     ordering = ('-reviewed_on',)
# # #     actions = ('publish', 'hide', 'delete_selected')

# # #     @admin.display(description='status', ordering='status')
# # #     def status_badge(self, o):
# # #         return badge(o.status)

# # #     @admin.action(description='Publish selected reviews')
# # #     def publish(self, request, qs): self.message_user(request, f'Published {qs.update(status="published")} review(s).')

# # #     @admin.action(description='Hide selected reviews')
# # #     def hide(self, request, qs): self.message_user(request, f'Hidden {qs.update(status="hidden")} review(s).')


# # # @admin.register(m.Facility)
# # # class FacilityAdmin(Base):
# # #     list_display = ('id', 'school', 'group', 'name', 'available', 'sort_order')
# # #     list_filter = ('group', 'available')
# # #     search_fields = ('name', 'description', 'school__name')
# # #     raw_id_fields = ('school',)


# # # @admin.register(m.Photo)
# # # class PhotoAdmin(Base):
# # #     list_display = ('id', 'preview', 'school', 'category', 'role', 'status_badge', 'is_cover', 'sort_order', 'created_at')
# # #     list_filter = ('status', 'category', 'role', 'is_cover')
# # #     search_fields = ('caption', 'url', 'school__name')
# # #     raw_id_fields = ('school', 'owner')
# # #     actions = ('approve', 'reject')

# # #     @admin.display(description='photo')
# # #     def preview(self, o):
# # #         return format_html('<img src="{}" style="height:44px;border-radius:6px" loading="lazy">', o.url)

# # #     def save_model(self, request, obj, form, change):
# # #         super().save_model(request, obj, form, change)
# # #         sync_school_images(obj.school_id)  # approved = visible on profile/listing; other status = hidden

# # #     @admin.display(description='status', ordering='status')
# # #     def status_badge(self, o):
# # #         return badge(o.status)

# # #     @admin.action(description='Approve selected photos (makes them live, notifies owner)')
# # #     def approve(self, request, qs): run(self, request, qs, lambda p: review_photo(p, 'approved', None, '', request), 'Approved')

# # #     @admin.action(description='Reject selected photos (notifies owner)')
# # #     def reject(self, request, qs): run(self, request, qs, lambda p: review_photo(p, 'rejected', None, 'Rejected by the admin.', request), 'Rejected')


# # # @admin.register(m.SchoolRegistration)
# # # class SchoolRegistrationAdmin(Base):
# # #     list_display = ('school_name', 'school_type', 'city', 'state', 'owner_name', 'owner_email', 'status_badge', 'verified', 'created_at')
# # #     list_filter = ('status', 'verified', 'school_type', 'state', 'email_verified', 'phone_verified')
# # #     search_fields = ('school_name', 'owner_name', 'owner_email', 'school_email', 'city')
# # #     date_hierarchy = 'created_at'
# # #     raw_id_fields = ('owner', 'reviewed_by', 'school')
# # #     actions = ('approve', 'reject', 'request_info', 'suspend', 'keep_pending')

# # #     @admin.display(description='status', ordering='status')
# # #     def status_badge(self, o):
# # #         return badge(o.status)

# # #     def _decide(self, request, qs, decision, reason, label):
# # #         run(self, request, qs, lambda r: decide_registration(r, decision, None, reason, request), label)

# # #     @admin.action(description='APPROVE (creates the school, emails the owner who can then sign in)')
# # #     def approve(self, request, qs): self._decide(request, qs, 'approved', None, 'Approved')

# # #     @admin.action(description='REJECT (signs the owner out, emails them)')
# # #     def reject(self, request, qs): self._decide(request, qs, 'rejected', 'Not approved by the admin.', 'Rejected')

# # #     @admin.action(description='Ask for more information')
# # #     def request_info(self, request, qs): self._decide(request, qs, 'info_requested', 'Please send more information about your school.', 'Asked')

# # #     @admin.action(description='SUSPEND (hides the school, signs the owner out)')
# # #     def suspend(self, request, qs): self._decide(request, qs, 'suspended', 'Suspended by the admin.', 'Suspended')

# # #     @admin.action(description='Keep pending')
# # #     def keep_pending(self, request, qs): self._decide(request, qs, 'pending', '', 'Moved to pending')


# # # @admin.register(m.Enquiry)
# # # class EnquiryAdmin(Base):
# # #     list_display = ('parent_name', 'phone', 'school', 'class_applying', 'status_badge', 'created_at')
# # #     list_filter = ('status', 'class_applying')
# # #     search_fields = ('parent_name', 'phone', 'email', 'school__name', 'message')
# # #     date_hierarchy = 'created_at'
# # #     raw_id_fields = ('school',)
# # #     actions = ('contacted', 'closed')

# # #     @admin.display(description='status', ordering='status')
# # #     def status_badge(self, o):
# # #         return badge(o.status)

# # #     @admin.action(description='Mark contacted')
# # #     def contacted(self, request, qs): self.message_user(request, f'{qs.update(status="contacted")} updated.')

# # #     @admin.action(description='Mark closed')
# # #     def closed(self, request, qs): self.message_user(request, f'{qs.update(status="closed")} updated.')


# # # @admin.register(m.Notification)
# # # class NotificationAdmin(Base):
# # #     list_display = ('title', 'user', 'type', 'read_at', 'created_at')
# # #     list_filter = ('type',)
# # #     search_fields = ('title', 'body', 'user__email')
# # #     raw_id_fields = ('user',)


# # # @admin.register(m.Institution)
# # # class InstitutionAdmin(Base):
# # #     list_display = ('name', 'trust_name', 'owner', 'founded_year', 'created_at')
# # #     search_fields = ('name', 'trust_name', 'owner__email')
# # #     raw_id_fields = ('owner',)


# # # @admin.register(m.AuditLog)
# # # class AuditLogAdmin(Base):
# # #     list_display = ('created_at', 'action', 'actor', 'target_type', 'target_id', 'ip')
# # #     list_filter = ('action', 'target_type', 'actor')   # filter by actor, entity, date
# # #     search_fields = ('action', 'target_id', 'actor__email', 'meta')
# # #     raw_id_fields = ('actor',)
# # #     date_hierarchy = 'created_at'


# # # @admin.register(m.RefreshSession)
# # # class RefreshSessionAdmin(Base):
# # #     list_display = ('user', 'family_id', 'expires_at', 'revoked_at', 'ip', 'created_at')
# # #     list_filter = ('revoked_at',)
# # #     search_fields = ('user__email', 'ip', 'family_id')
# # #     raw_id_fields = ('user',)
# # #     exclude = ('token_hash',)


# # # @admin.register(m.SignupVerification)
# # # class SignupVerificationAdmin(Base):
# # #     list_display = ('target', 'channel', 'attempts', 'verified_at', 'consumed_at', 'expires_at', 'created_at')
# # #     list_filter = ('channel',)
# # #     search_fields = ('target', 'ip')
# # #     exclude = ('code_hash',)


# # # @admin.register(m.Captcha)
# # # class CaptchaAdmin(Base):
# # #     list_display = ('cid', 'expires_at', 'used_at', 'created_at')
# # #     search_fields = ('cid',)
# # #     exclude = ('answer_hash',)


# # # @admin.register(m.Counter)
# # # class CounterAdmin(Base):
# # #     list_display = ('key', 'seq')


# # # class HomeSectionItemInline(admin.TabularInline):
# # #     model = m.HomeSectionItem
# # #     extra = 1
# # #     fields = ('school', 'sort_order')
# # #     raw_id_fields = ('school',)
# # #     ordering = ('sort_order',)


# # # @admin.register(m.HomeSection)
# # # class HomeSectionAdmin(Base):
# # #     """Home sections manager: add / remove / reorder schools, schedule start and end dates. Empty or inactive = automatic rules."""
# # #     list_display = ('title', 'key', 'is_active', 'live', 'start_at', 'end_at', 'school_count')
# # #     list_filter = ('is_active',)
# # #     search_fields = ('title', 'key')
# # #     inlines = (HomeSectionItemInline,)

# # #     @admin.display(boolean=True, description='live now')
# # #     def live(self, o): return o.is_live()

# # #     @admin.display(description='schools')
# # #     def school_count(self, o): return o.items.count()


# # # @admin.register(m.SiteSetting)
# # # class SiteSettingAdmin(Base):
# # #     list_display = ('key', 'value', 'note')
# # #     search_fields = ('key',)


# # # # Modern look & feel (Tailwind + React templates in backend/templates/admin/). Must stay last.
# # # from . import admin_site  # noqa: E402
# # # from . import admin_panel  # noqa: E402
# # # admin_panel.install(admin.site)
# # # admin_site.install(admin.site)


# # # class PaymentInline(admin.TabularInline):
# # #     model = m.Payment
# # #     extra = 0
# # #     can_delete = False
# # #     fields = ('receipt_no', 'transaction_id', 'amount', 'method', 'status', 'paid_at')
# # #     readonly_fields = fields


# # # class AdmissionFileInline(admin.TabularInline):
# # #     model = m.AdmissionFile
# # #     extra = 0
# # #     fields = ('kind', 'file_name', 'content_type', 'size', 'preview')
# # #     readonly_fields = ('kind', 'file_name', 'content_type', 'size', 'preview')
# # #     can_delete = True
# # #     show_change_link = False

# # #     def has_add_permission(self, request, obj=None):
# # #         return False

# # #     @admin.display(description='Preview')
# # #     def preview(self, f):
# # #         if not f.pk:
# # #             return '-'
# # #         if f.content_type.startswith('image/'):
# # #             return format_html('<a href="/api/admissions/{}/files/{}" target="_blank">open</a>', f.admission_id, f.pk)
# # #         return format_html('<a href="/api/admissions/{}/files/{}" target="_blank">open PDF</a>', f.admission_id, f.pk)


# # # @admin.register(m.Admission)
# # # class AdmissionAdmin(Base):
# # #     """Super admin: who applied for admission, for which student, in which school, paid or not."""
# # #     list_display = ('reference', 'created_at', 'student_name', 'class_applying', 'parent', 'parent_contact', 'school_name', 'school_city', 'school_owner',
# # #                     'status_badge', 'fee_amount', 'payment_badge')
# # #     list_display_links = ('reference', 'student_name')
# # #     list_filter = ('status', 'payment_status', 'class_applying', 'school__state', 'school__city', 'school__type', 'created_at')
# # #     search_fields = ('reference', 'slug', 'student_name', 'guardian_name', 'phone', 'email', 'applicant__email', 'school__name', 'school__city', 'school__owner__email')
# # #     raw_id_fields = ('school', 'applicant')
# # #     readonly_fields = ('reference', 'slug', 'track_link', 'school_summary', 'parent_account', 'paid_at', 'created_at', 'updated_at')
# # #     date_hierarchy = 'created_at'
# # #     list_select_related = ('school', 'school__owner', 'applicant')
# # #     fieldsets = (
# # #         ('Application', {'fields': ('reference', 'status', 'review_note', 'track_link', 'created_at', 'updated_at')}),
# # #         ('School applied to', {'fields': ('school_summary', 'school', 'class_applying', 'session')}),
# # #         ('Student', {'fields': ('student_name', 'dob', 'gender', 'previous_school')}),
# # #         ('Parent or guardian', {'fields': ('parent_account', 'applicant', 'guardian_name', 'relation', 'phone', 'email', 'address', 'message')}),
# # #         ('Application fee', {'fields': ('fee_amount', 'payment_status', 'paid_at')}),
# # #         ('Technical', {'classes': ('collapse',), 'fields': ('slug',)}),
# # #     )
# # #     inlines = [AdmissionFileInline, PaymentInline]
# # #     actions = ['export_csv', 'resend_details']

# # #     @admin.action(description='Email the full admission + payment details again (student, school and admins)')
# # #     def resend_details(self, request, qs):
# # #         from .admission_mail import send_application_mails, send_payment_mails
# # #         n = 0
# # #         for a in qs.select_related('school', 'applicant'):
# # #             send_application_mails(a)
# # #             p = a.payments.filter(status='success').order_by('-paid_at').first()
# # #             if p:
# # #                 send_payment_mails(a, p)
# # #             n += 1
# # #         self.message_user(request, f'Emails sent for {n} application(s).')

# # #     @admin.display(description='Parent (account)', ordering='applicant__email')
# # #     def parent(self, a):
# # #         return f'{a.applicant.first_name} {a.applicant.last_name} <{a.applicant.email}>'

# # #     @admin.display(description='Phone')
# # #     def parent_contact(self, a):
# # #         return a.phone

# # #     @admin.display(description='School', ordering='school__name')
# # #     def school_name(self, a):
# # #         return f'{a.school.name}{f" ({a.school.branch_name})" if a.school.branch_name else ""}'

# # #     @admin.display(description='City', ordering='school__city')
# # #     def school_city(self, a):
# # #         return f'{a.school.city}, {a.school.state}'

# # #     @admin.display(description='School owner')
# # #     def school_owner(self, a):
# # #         o = a.school.owner
# # #         return o.email if o else '-'

# # #     @admin.display(description='Status', ordering='status')
# # #     def status_badge(self, a):
# # #         return badge(a.status)

# # #     @admin.display(description='Payment', ordering='payment_status')
# # #     def payment_badge(self, a):
# # #         c = {'paid': '#15803d', 'unpaid': '#b45309'}.get(a.payment_status, '#64748b')
# # #         return format_html('<span style="background:{}1a;color:{};padding:2px 10px;border-radius:999px;font-weight:600;font-size:12px">{}</span>', c, c, a.payment_status)

# # #     @admin.display(description='School details')
# # #     def school_summary(self, a):
# # #         s, o = a.school, a.school.owner
# # #         return format_html('<b>{}</b>{}<br>{}, {} · {}<br>Owner: {}', s.name, f' ({s.branch_name})' if s.branch_name else '', s.city, s.state, s.type, o.email if o else 'no owner')

# # #     @admin.display(description='Parent account')
# # #     def parent_account(self, a):
# # #         u = a.applicant
# # #         return format_html('<b>{} {}</b><br>{} · {}', u.first_name, u.last_name, u.email, u.phone or 'no phone')

# # #     @admin.display(description='Public tracking URL')
# # #     def track_link(self, a):
# # #         from . import conf
# # #         return format_html('<a href="{0}/admissions/track/{1}" target="_blank">{0}/admissions/track/{1}</a>', conf.FRONTEND_URL, a.slug) if a.slug else '-'

# # #     @admin.action(description='Download selected as CSV')
# # #     def export_csv(self, request, queryset):
# # #         import csv
# # #         from django.http import HttpResponse
# # #         resp = HttpResponse(content_type='text/csv')
# # #         resp['Content-Disposition'] = 'attachment; filename="admissions.csv"'
# # #         w = csv.writer(resp)
# # #         w.writerow(['Reference', 'Date', 'Student', 'Class', 'Parent', 'Parent email', 'Phone', 'School', 'City', 'State', 'Status', 'Fee', 'Payment'])
# # #         for a in queryset.select_related('school', 'applicant'):
# # #             w.writerow([a.reference, a.created_at.strftime('%Y-%m-%d'), a.student_name, a.class_applying, a.guardian_name, a.applicant.email, a.phone,
# # #                         a.school.name, a.school.city, a.school.state, a.status, a.fee_amount, a.payment_status])
# # #         return resp


# # # @admin.register(m.Payment)
# # # class PaymentAdmin(Base):
# # #     list_display = ('receipt_no', 'paid_at', 'admission', 'amount', 'method', 'status', 'transaction_id')
# # #     list_filter = ('status', 'method', 'paid_at')
# # #     search_fields = ('receipt_no', 'transaction_id', 'admission__reference', 'admission__student_name', 'admission__school__name')
# # #     raw_id_fields = ('admission',)
# # #     date_hierarchy = 'paid_at'


# # # @admin.register(m.AdmissionFile)
# # # class AdmissionFileAdmin(Base):
# # #     list_display = ('file_name', 'kind', 'content_type', 'size', 'admission', 'created_at')
# # #     fieldsets = (('File', {'fields': ('admission', 'kind', 'file_name', 'content_type', 'size')}),)
# # #     list_filter = ('kind', 'content_type')
# # #     search_fields = ('file_name', 'admission__reference', 'admission__student_name')
# # #     raw_id_fields = ('admission',)
# # #     exclude = ('data',)


# # # @admin.register(m.StoredImage)
# # # class StoredImageAdmin(Base):
# # #     list_display = ('file_name', 'content_type', 'size', 'folder', 'created_at')
# # #     search_fields = ('file_name', 'folder')
# # #     exclude = ('data',)























































# # """Django Admin: every migrated collection is visible and manageable. 50 rows per page, search and filters on each."""
# # from django import forms
# # from django.contrib.admin.utils import unquote
# # from django.http import Http404, HttpResponseRedirect
# # from django.urls import path, reverse
# # from django.utils.http import url_has_allowed_host_and_scheme
# # from django.contrib import admin

# # from . import models as m

# # admin.site.site_header = 'GurukulGateway Admin'
# # admin.site.site_title = 'GurukulGateway'


# # class Base(admin.ModelAdmin):
# #     list_per_page = 50
# #     list_max_show_all = 500
# #     show_full_result_count = True
# #     save_on_top = True


# # from django.contrib import messages
# # from django.utils import timezone
# # from django.utils.html import format_html, format_html_join

# # from . import conf, facility_catalog
# # from .admin_import import ALUMNI_COLS, FAQ_COLS, JsonRowsWidget, LinesField, SchoolImportMixin
# # from .errors import ApiError
# # from .helpers import slug_for
# # from .panel_services import decide_registration, review_listing, review_photo
# # from .photo_service import MAX_GALLERY, add_photo_file, sniff_mime, sync_facilities, sync_school_images

# # admin.site.index_title = 'Schools, owners and moderation'



# # # --- Inline rows lost their hidden id (this is what blocked saving a school) ---
# # # Django only prints the hidden "id" input of an inline row when the primary key is an AutoField.
# # # Here the keys are plain integers / text ids, so existing rows were posted as brand-new rows.
# # # Print the hidden id for every inline row whose primary key is not one of the visible fields.
# # from django.contrib.admin import helpers as _helpers

# # _orig_needs_pk = _helpers.InlineAdminForm.needs_explicit_pk_field


# # def _needs_explicit_pk_field(self):
# #     if _orig_needs_pk(self):
# #         return True
# #     fields = self.form._meta.fields
# #     return fields is not None and self.form._meta.model._meta.pk.name not in fields


# # _helpers.InlineAdminForm.needs_explicit_pk_field = _needs_explicit_pk_field







# # COLORS = {'approved': '#15803d', 'published': '#15803d', 'active': '#15803d', 'contacted': '#15803d', 'pending': '#b45309', 'new': '#1d4ed8',
# #           'draft': '#64748b', 'info_requested': '#b45309', 'rejected': '#b91c1c', 'suspended': '#b91c1c', 'hidden': '#64748b', 'archived': '#64748b',
# #           'deleted': '#b91c1c', 'closed': '#64748b'}


# # def badge(value):
# #     c = COLORS.get(value, '#334155')
# #     return format_html('<span style="background:{}1a;color:{};padding:2px 10px;border-radius:999px;font-weight:600;font-size:12px">{}</span>', c, c, value)


# # def run(modeladmin, request, queryset, fn, ok_msg):
# #     """Runs fn(obj) on each selected row; one bad row never stops the rest."""
# #     good = 0
# #     for obj in queryset:
# #         try:
# #             fn(obj)
# #             good += 1
# #         except ApiError as e:
# #             modeladmin.message_user(request, f'{obj}: {e.message}', messages.WARNING)
# #     if good:
# #         modeladmin.message_user(request, f'{ok_msg}: {good}', messages.SUCCESS)


# # class FacilityInline(admin.TabularInline):
# #     """Edit / remove one facility, add a custom one, or change its description (the check-boxes above add the common ones)."""
# #     model = m.Facility
# #     extra = 0
# #     verbose_name_plural = 'Facility details: edit, add your own, or tick DELETE to remove'
# #     fields = ('group', 'name', 'description', 'available', 'sort_order')
# #     show_change_link = True




























# # class PhotoInline(admin.TabularInline):
# #     """Every uploaded photo of the school. Edit caption / category / order, change status to hide it from the website
# #     (approved = visible on profile and listing), or tick DELETE. New photos are added with the upload boxes above."""
# #     model = m.Photo
# #     extra = 0
# #     verbose_name_plural = 'Uploaded photos: edit, hide (status) or tick DELETE to remove'
# #     fields = ('preview', 'caption', 'category', 'role', 'status', 'sort_order')
# #     readonly_fields = ('preview',)
# #     show_change_link = True

# #     def has_add_permission(self, request, obj=None):
# #         return False

# #     @admin.display(description='Photo')
# #     def preview(self, o):
# #         return format_html('<img src="{}" alt="" style="height:64px;border-radius:8px;border:1px solid #e5e9f2" loading="lazy">', o.url) if o.pk else '-'


# # class ClassFeeInline(admin.TabularInline):
# #     """Admissions, Fee Structure and Age criteria on the profile page: ONE ROW PER CLASS.
# #     Add a row per class (Nursery, LKG ... Class 12). Edit the numbers, or tick DELETE to remove a row."""
# #     model = m.ClassFee
# #     extra = 3
# #     fields = ('session', 'class_name', 'annual_fee', 'monthly_fee', 'apply_by', 'admissions_open', 'min_age', 'age_as_on', 'sort_order')
# #     verbose_name = 'class fee'
# #     verbose_name_plural = 'Class fees & admissions'


# # class SchoolResultInline(admin.TabularInline):
# #     model = m.SchoolResult
# #     extra = 1
# #     fields = ('year', 'board', 'level', 'pass_percent', 'distinction', 'top_score')
# #     verbose_name_plural = 'School results'


# # class SchoolVideoInline(admin.TabularInline):
# #     model = m.SchoolVideo
# #     extra = 1
# #     fields = ('title', 'youtube_id', 'sort_order')
# #     verbose_name_plural = 'Videos'


# # class SchoolResourceInline(admin.TabularInline):
# #     model = m.SchoolResource
# #     extra = 1
# #     fields = ('title', 'description', 'url', 'sort_order')
# #     verbose_name_plural = 'Academic resources'


# # class ReviewInline(admin.TabularInline):
# #     model = m.Review
# #     extra = 0
# #     fields = ('author', 'rating', 'status', 'verified')
# #     show_change_link = True


# # @admin.register(m.User)
# # class UserAdmin(Base):
# #     list_display = ('email', 'first_name', 'last_name', 'role', 'status_badge', 'email_verified', 'phone_verified', 'last_login_at', 'created_at')
# #     list_filter = ('role', 'status', 'email_verified', 'phone_verified')
# #     search_fields = ('email', 'first_name', 'last_name', 'phone', 'id')
# #     ordering = ('-created_at',)
# #     exclude = ('password_hash',)  # hashes are never shown or edited here
# #     readonly_fields = ('id', 'created_at', 'updated_at', 'last_login_at')
# #     actions = ('suspend', 'activate')

# #     @admin.display(description='status', ordering='status')
# #     def status_badge(self, o):
# #         return badge(o.status)

# #     @admin.action(description='Suspend selected users (signs them out everywhere)')
# #     def suspend(self, request, qs):
# #         from .auth import revoke_all_sessions
# #         n = 0
# #         for u in qs.exclude(role='admin'):
# #             u.status = 'suspended'
# #             u.save()
# #             revoke_all_sessions(u.pk)
# #             n += 1
# #         self.message_user(request, f'Suspended {n} user(s). Admin accounts are skipped on purpose.')

# #     @admin.action(description='Activate selected users')
# #     def activate(self, request, qs):
# #         self.message_user(request, f'Activated {qs.update(status="active", updated_at=timezone.now())} user(s).')


# # class MultipleFileInput(forms.FileInput):
# #     allow_multiple_selected = True


# # class MultipleFileField(forms.FileField):
# #     """Lets the admin pick several gallery photos at once."""
# #     def __init__(self, *args, **kwargs):
# #         kwargs.setdefault('widget', MultipleFileInput(attrs={'accept': 'image/jpeg,image/png,image/webp'}))
# #         super().__init__(*args, **kwargs)

# #     def clean(self, data, initial=None):
# #         one = super().clean
# #         files = data if isinstance(data, (list, tuple)) else [data]
# #         return [f for f in (one(d, initial) for d in files) if f]


# # def _check_image(f):
# #     head = f.read(16)
# #     f.seek(0)
# #     if not sniff_mime(head.ljust(16, b'\0')):
# #         raise forms.ValidationError(f'{f.name}: please choose a JPG, PNG or WebP image.')
# #     if f.size > 4 * 1024 * 1024:
# #         raise forms.ValidationError(f'{f.name}: each photo must be 4 MB or smaller.')


# # class SchoolAdminForm(forms.ModelForm):
# #     logo_file = forms.FileField(required=False, label='School logo', widget=forms.FileInput(attrs={'accept': 'image/jpeg,image/png,image/webp'}),
# #                                 help_text='Shown on the listing card and profile header. Uploading a new one replaces the old logo.')
# #     cover_file = forms.FileField(required=False, label='Cover photo', widget=forms.FileInput(attrs={'accept': 'image/jpeg,image/png,image/webp'}),
# #                                  help_text='The big picture on the listing card and at the top of the profile. Uploading a new one replaces the old cover.')
# #     gallery_files = MultipleFileField(required=False, label='Gallery photos',
# #                                       help_text='Select several files at once. JPG / PNG / WebP, 4 MB each, up to 12 per school. Shown in the Photos section of the profile.')
# #     facility_picks = forms.MultipleChoiceField(required=False, label='Facilities', choices=facility_catalog.choices(), widget=forms.CheckboxSelectMultiple,
# #                                                help_text='Tick everything the school has. They appear under "Facilities, Activities & Safety" on the profile.')
# #     extra_facilities = forms.CharField(required=False, label='Other facilities', help_text='Anything not in the list above, separated by commas.')

# #     class Meta:
# #         model = m.School
# #         fields = '__all__'
# #         widgets = {'alumni': JsonRowsWidget(ALUMNI_COLS), 'faqs': JsonRowsWidget(FAQ_COLS)}

# #     # one item per line, so a comma inside a sentence never splits it
# #     highlights = LinesField(required=False, help_text='One highlight per line.')
# #     awards = LinesField(required=False, help_text='One award per line.')
# #     documents_required = LinesField(required=False, help_text='One document per line. Empty = the standard list is shown.')
# #     documents_optional = LinesField(required=False, help_text='One document per line. Empty = the standard list is shown.')
# #     admission_steps = LinesField(required=False, help_text='One step per line. Empty = the standard 4 steps are shown.')

# #     def __init__(self, *args, **kwargs):
# #         super().__init__(*args, **kwargs)
# #         for f in ('id', 'slug'):  # generated automatically when left empty
# #             if f in self.fields:
# #                 self.fields[f].required = False
# #                 self.fields[f].help_text = 'Leave empty: it is created automatically.'
# #         if self.instance.pk:
# #             self.fields['facility_picks'].initial = [f'{g}|{n}' for g, n in m.Facility.objects.filter(school_id=self.instance.pk, available=True).values_list('group', 'name')]

# #     def clean_logo_file(self):
# #         f = self.cleaned_data.get('logo_file')
# #         if f:
# #             _check_image(f)
# #         return f

# #     def clean_cover_file(self):
# #         f = self.cleaned_data.get('cover_file')
# #         if f:
# #             _check_image(f)
# #         return f

# #     def clean_gallery_files(self):
# #         files = self.cleaned_data.get('gallery_files') or []
# #         for f in files:
# #             _check_image(f)
# #         have = m.Photo.objects.filter(school_id=self.instance.pk, role='gallery').exclude(status='rejected').count() if self.instance.pk else 0
# #         if have + len(files) > MAX_GALLERY:
# #             raise forms.ValidationError(f'A school can have up to {MAX_GALLERY} gallery photos ({have} already uploaded).')
# #         return files


# # class OwnerSchoolsInline(admin.TabularInline):
# #     """Read-only list of the schools that belong to this owner (open one with the link)."""
# #     model = m.School
# #     fk_name = 'vendor'
# #     extra = 0
# #     can_delete = False
# #     fields = readonly_fields = ('name', 'branch_name', 'city', 'state', 'status')
# #     show_change_link = True
# #     verbose_name_plural = 'Schools of this owner'

# #     def has_add_permission(self, request, obj=None):
# #         return False


# # @admin.register(m.SchoolOwner)
# # class SchoolOwnerAdmin(Base):
# #     """All school owners (vendors) in one place. Admin-only: none of this is exposed on the website."""
# #     list_display = ('name', 'email', 'phone', 'designation', 'vendor_name', 'school_names', 'school_count', 'created_at')
# #     list_display_links = ('name', 'email')
# #     list_filter = ('designation',)
# #     search_fields = ('name', 'email', 'phone', 'vendor_name', 'designation', 'schools__name')
# #     ordering = ('name',)
# #     readonly_fields = ('created_at', 'updated_at')
# #     inlines = (OwnerSchoolsInline,)
# #     fieldsets = (
# #         ('Owner details', {'description': 'Private. Used only inside this admin panel, never on the listing or profile pages.',
# #                            'fields': ('name', 'email', 'phone', 'designation', 'vendor_name')}),
# #         ('Notes', {'fields': ('notes', 'created_at', 'updated_at')}),
# #     )

# #     def get_queryset(self, request):
# #         return super().get_queryset(request).prefetch_related('schools').distinct()

# #     @admin.display(description='Schools')
# #     def school_names(self, o):
# #         names = [s.name for s in o.schools.all()]
# #         if not names:
# #             return '-'
# #         return ', '.join(names[:3]) + (f' +{len(names) - 3} more' if len(names) > 3 else '')

# #     @admin.display(description='No. of schools')
# #     def school_count(self, o):
# #         return len(o.schools.all())


# # @admin.register(m.School)
# # class SchoolAdmin(SchoolImportMixin, Base):
# #     form = SchoolAdminForm
# #     change_form_template = 'admin/core/school/change_form.html'  # turns the sections into tabs
# #     list_display = ('id', 'thumb', 'school_title', 'place', 'type', 'owner_col', 'status_badge', 'rating', 'actions_col')
# #     list_display_links = ('id', 'thumb', 'school_title')
# #     list_filter = ('status', 'type', 'gender', 'state', 'admissions_open', 'hostel', 'verified', 'partner', 'international', 'pin_recommended')
# #     search_fields = ('name', 'city', 'area', 'state', 'slug', 'email', 'phone', 'vendor__name', 'vendor__email', 'vendor__vendor_name')
# #     ordering = ('id',)
# #     raw_id_fields = ('owner', 'institution')

# #     class Media:
# #         js = ('gg/vendor_pick.js',)
# #     readonly_fields = ('created_at', 'updated_at', 'current_images')
# #     inlines = (ClassFeeInline, SchoolResultInline, SchoolVideoInline, SchoolResourceInline, FacilityInline, PhotoInline, ReviewInline)
# #     actions = ('approve', 'suspend', 'archive', 'feature', 'unfeature', 'pin', 'unpin', 'approve_submission', 'reject_submission')
# #     fieldsets = (
# #         ('Basic details', {'fields': ('name', 'branch_name', 'is_main_campus', 'type', 'gender', 'classes', 'boards', 'medium', 'session', 'academic_session',
# #                                       'categories', 'founded', 'hostel', 'boarding_type', 'admissions_open', 'international', 'status')}),
# #         ('School owner (vendor)', {'description': 'Pick the owner of this school. Not in the list? Press the green + to add a new owner without leaving this form. '
# #                                                   'PRIVATE: these details are only visible here in the admin, never on the listing or profile pages.',
# #                                    'fields': ('vendor',)}),
# #         ('Location & contact', {'fields': ('state', 'city', 'area', 'address', 'lat', 'lng', 'phone', 'email', 'website')}),
# #         ('Facilities', {'description': 'Tick the facilities below. Use the table underneath for descriptions, your own items or to remove one.',
# #                         'fields': ('facility_picks', 'extra_facilities')}),
# #         ('About & highlights', {'fields': ('description', 'highlights', 'awards', 'languages', 'student_teacher_ratio', 'campus_size')}),
# #         ('Admissions info', {'description': 'Shown in Admissions > Documents and > How to apply. Leave empty to use the standard lists.',
# #                              'fields': ('documents_required', 'documents_optional', 'admission_steps')}),
# #         ('FAQs & alumni', {'description': 'Your own FAQs appear first in the FAQs section; alumni cards appear in Alumni & Top Achievers.',
# #                            'fields': ('faqs', 'alumni')}),
# #         ('Fees', {'description': 'Class-wise fees are entered in the table below ("Class-wise fees ..."). The range here is filled from that table automatically; type it only if you have no class table.',
# #                   'fields': ('fee_min', 'fee_max', 'application_fee')}),
# #         ('Photos', {'description': 'Upload here. Photos added by the admin go live immediately on the listing and profile pages.',
# #                     'fields': ('current_images', 'logo_file', 'cover_file', 'gallery_files')}),
# #         ('Videos, results & ratings (advanced)', {'classes': ('collapse',), 'fields': ('videos', 'results', 'rating_parameters')}),
# #         ('Admin & advanced', {'fields': ('id', 'slug', 'owner', 'institution', 'verified', 'partner', 'pin_recommended', 'rating', 'reviews', 'parent_rating', 'views',
# #                                          'source_url', 'verification', 'review_note', 'submitted_at', 'created_at', 'updated_at')}),
# #     )

# #     @admin.display(description='School', ordering='name')
# #     def school_title(self, o):
# #         return format_html('<b>{}</b>{}', o.name, format_html('<br><small style="color:#64748b">{}</small>', o.branch_name) if o.branch_name else '')

# #     @admin.display(description='Owner (vendor)', ordering='vendor__name')
# #     def owner_col(self, o):
# #         v = o.vendor
# #         return format_html('{}<br><small style="color:#64748b">{}</small>', v.name, v.email) if v else '-'

# #     def get_queryset(self, request):
# #         return super().get_queryset(request).select_related('vendor')

# #     @admin.display(description='Where', ordering='city')
# #     def place(self, o):
# #         return f'{o.city}, {o.state}'

# #     @admin.display(description='What do you want to do?')
# #     def actions_col(self, o):
# #         toggle = ''
# #         url = reverse('admin:core_school_toggle', args=[o.pk])
# #         if o.status == 'approved':
# #             toggle = format_html('<button type="button" class="gg-act hide" data-post="{}" title="Remove from the website without deleting">Hide</button>', url)
# #         elif o.status in ('archived', 'suspended'):
# #             toggle = format_html('<button type="button" class="gg-act show" data-post="{}" title="Put back on the website">Show</button>', url)
# #         return format_html('<span class="gg-rowbtns"><a class="gg-act edit" href="{}">Edit</a>{}<a class="gg-act del" href="{}">Delete</a></span>',
# #                            reverse('admin:core_school_change', args=[o.pk]), toggle, reverse('admin:core_school_delete', args=[o.pk]))

# #     def get_urls(self):
# #         return [path('<path:object_id>/toggle-visibility/', self.admin_site.admin_view(self.toggle_view), name='core_school_toggle')] + super().get_urls()

# #     def toggle_view(self, request, object_id):
# #         s = self.get_object(request, unquote(object_id))
# #         if s is None or not self.has_change_permission(request, s):
# #             raise Http404
# #         if request.method == 'POST':
# #             if s.status == 'approved':
# #                 s.status = 'archived'
# #                 self.message_user(request, f'"{s.name}" is now HIDDEN from the website. Nothing was deleted; use Show to bring it back.', messages.SUCCESS)
# #             elif s.status in ('archived', 'suspended'):
# #                 s.status = 'approved'
# #                 self.message_user(request, f'"{s.name}" is now VISIBLE on the website.', messages.SUCCESS)
# #             else:
# #                 self.message_user(request, f'A "{s.status}" school is not live yet. Approve it from the Actions menu on the list.', messages.WARNING)
# #             s.save()
# #         back = request.META.get('HTTP_REFERER', '')
# #         if not (back and url_has_allowed_host_and_scheme(back, {request.get_host()})):
# #             back = reverse('admin:core_school_changelist')
# #         return HttpResponseRedirect(back)

# #     def add_view(self, request, form_url='', extra_context=None):
# #         return super().add_view(request, form_url, {**self.guide_context(), **(extra_context or {})})

# #     def changelist_view(self, request, extra_context=None):
# #         return super().changelist_view(request, {**self.guide_context(), **(extra_context or {})})

# #     def change_view(self, request, object_id, form_url='', extra_context=None):
# #         extra = dict(extra_context or {}, **self.guide_context())
# #         extra.update({'gg_list_url': reverse('admin:core_school_changelist'), 'gg_toggle_url': reverse('admin:core_school_toggle', args=[object_id]),
# #                       'gg_delete_url': reverse('admin:core_school_delete', args=[object_id]), 'gg_site_url': conf.FRONTEND_URL.rstrip('/')})
# #         return super().change_view(request, object_id, form_url, extra)

# #     @admin.display(description='')
# #     def thumb(self, o):
# #         return format_html('<img src="{}" alt="" style="height:36px;width:54px;object-fit:cover;border-radius:6px" loading="lazy">', o.image or o.logo) if (o.image or o.logo) else '-'

# #     @admin.display(description='Currently on the website')
# #     def current_images(self, o):
# #         if not o.pk:
# #             return 'Nothing uploaded yet: save the school once, or just choose files below and save.'
# #         items = [('Logo', o.logo), ('Cover', o.image)] + [(f'Gallery {i + 1}', u) for i, u in enumerate(o.gallery or [])]
# #         items = [(label, u) for label, u in items if u]
# #         if not items:
# #             return 'No photos yet.'
# #         return format_html('<div class="gg-thumbs">{}</div>', format_html_join('', '<figure><img src="{}" alt="" loading="lazy"><figcaption>{}</figcaption></figure>',
# #                                                                               ((u, label) for label, u in items)))

# #     def save_model(self, request, obj, form, change):
# #         if not change:
# #             if obj.id is None:
# #                 obj.id = m.Counter.next('school')
# #             if not obj.slug:
# #                 base = slug_for(' '.join(x for x in (obj.name, obj.branch_name) if x), obj.area, obj.city)
# #                 obj.slug = base if not m.School.objects.filter(slug=base).exists() else f'{base}-{obj.id}'
# #         super().save_model(request, obj, form, change)

# #     def save_related(self, request, form, formsets, change):
# #         super().save_related(request, form, formsets, change)  # facility / photo / review rows (edits and deletes)
# #         school, d = form.instance, form.cleaned_data
# #         uploads = [('logo', d.get('logo_file')), ('cover', d.get('cover_file'))] + [('gallery', f) for f in d.get('gallery_files') or []]
# #         done = 0
# #         for role, f in uploads:
# #             if not f:
# #                 continue
# #             try:
# #                 add_photo_file(school.pk, None, role, f)
# #                 done += 1
# #             except ApiError as e:
# #                 self.message_user(request, e.message, messages.ERROR)
# #         sync_facilities(school.pk, d.get('facility_picks'), d.get('extra_facilities', ''))
# #         # keep the card / filter fee range in step with the class-wise fee rows
# #         fees = [f for f in school.class_fees.values_list('annual_fee', flat=True) if f and f > 0]
# #         if fees:
# #             school.fee_min, school.fee_max = min(fees), max(fees)
# #             school.save(update_fields=['fee_min', 'fee_max', 'fee_label'])
# #         sync_school_images(school.pk)  # picks up edits made in the photos table (hide / order / role) and deletions
# #         if done:
# #             self.message_user(request, f'{done} photo(s) uploaded and now visible on the listing and profile pages.', messages.SUCCESS)

# #     @admin.display(description='status', ordering='status')
# #     def status_badge(self, o):
# #         return badge(o.status)

# #     def _set(self, request, qs, **kw):
# #         n = 0
# #         for s in qs:
# #             for k, v in kw.items():
# #                 setattr(s, k, v)
# #             s.save()
# #             n += 1
# #         self.message_user(request, f'Updated {n} school(s).')

# #     @admin.action(description='Set status: approved (live)')
# #     def approve(self, request, qs): self._set(request, qs, status='approved')

# #     @admin.action(description='Set status: suspended')
# #     def suspend(self, request, qs): self._set(request, qs, status='suspended')

# #     @admin.action(description='Set status: archived')
# #     def archive(self, request, qs): self._set(request, qs, status='archived')

# #     @admin.action(description='Show in Featured (home page)')
# #     def feature(self, request, qs): self._set(request, qs, partner=True)

# #     @admin.action(description='Remove from Featured')
# #     def unfeature(self, request, qs): self._set(request, qs, partner=False)

# #     @admin.action(description='Pin first in Recommended')
# #     def pin(self, request, qs): self._set(request, qs, pin_recommended=True)

# #     @admin.action(description='Unpin from Recommended')
# #     def unpin(self, request, qs): self._set(request, qs, pin_recommended=False)

# #     @admin.action(description='Review: APPROVE submitted listings (emails the owner)')
# #     def approve_submission(self, request, qs):
# #         run(self, request, qs, lambda s: review_listing(s, 'approved', None, '', request), 'Approved')

# #     @admin.action(description='Review: REJECT submitted listings (emails the owner)')
# #     def reject_submission(self, request, qs):
# #         run(self, request, qs, lambda s: review_listing(s, 'rejected', None, 'Rejected by the admin. Please review and resubmit.', request), 'Rejected')


# # @admin.register(m.Review)
# # class ReviewAdmin(Base):
# #     list_display = ('id', 'school', 'author', 'role', 'rating', 'status_badge', 'verified', 'helpful', 'reviewed_on')
# #     list_filter = ('status', 'verified', 'role', 'rating')
# #     search_fields = ('author', 'title', 'text', 'school__name')
# #     date_hierarchy = 'reviewed_on'
# #     raw_id_fields = ('school',)
# #     ordering = ('-reviewed_on',)
# #     actions = ('publish', 'hide', 'delete_selected')

# #     @admin.display(description='status', ordering='status')
# #     def status_badge(self, o):
# #         return badge(o.status)

# #     @admin.action(description='Publish selected reviews')
# #     def publish(self, request, qs): self.message_user(request, f'Published {qs.update(status="published")} review(s).')

# #     @admin.action(description='Hide selected reviews')
# #     def hide(self, request, qs): self.message_user(request, f'Hidden {qs.update(status="hidden")} review(s).')


# # @admin.register(m.Facility)
# # class FacilityAdmin(Base):
# #     list_display = ('id', 'school', 'group', 'name', 'available', 'sort_order')
# #     list_filter = ('group', 'available')
# #     search_fields = ('name', 'description', 'school__name')
# #     raw_id_fields = ('school',)


# # @admin.register(m.Photo)
# # class PhotoAdmin(Base):
# #     list_display = ('id', 'preview', 'school', 'category', 'role', 'status_badge', 'is_cover', 'sort_order', 'created_at')
# #     list_filter = ('status', 'category', 'role', 'is_cover')
# #     search_fields = ('caption', 'url', 'school__name')
# #     raw_id_fields = ('school', 'owner')
# #     actions = ('approve', 'reject')

# #     @admin.display(description='photo')
# #     def preview(self, o):
# #         return format_html('<img src="{}" style="height:44px;border-radius:6px" loading="lazy">', o.url)

# #     def save_model(self, request, obj, form, change):
# #         super().save_model(request, obj, form, change)
# #         sync_school_images(obj.school_id)  # approved = visible on profile/listing; other status = hidden

# #     @admin.display(description='status', ordering='status')
# #     def status_badge(self, o):
# #         return badge(o.status)

# #     @admin.action(description='Approve selected photos (makes them live, notifies owner)')
# #     def approve(self, request, qs): run(self, request, qs, lambda p: review_photo(p, 'approved', None, '', request), 'Approved')

# #     @admin.action(description='Reject selected photos (notifies owner)')
# #     def reject(self, request, qs): run(self, request, qs, lambda p: review_photo(p, 'rejected', None, 'Rejected by the admin.', request), 'Rejected')


# # @admin.register(m.SchoolRegistration)
# # class SchoolRegistrationAdmin(Base):
# #     list_display = ('school_name', 'school_type', 'city', 'state', 'owner_name', 'owner_email', 'status_badge', 'verified', 'created_at')
# #     list_filter = ('status', 'verified', 'school_type', 'state', 'email_verified', 'phone_verified')
# #     search_fields = ('school_name', 'owner_name', 'owner_email', 'school_email', 'city')
# #     date_hierarchy = 'created_at'
# #     raw_id_fields = ('owner', 'reviewed_by', 'school')
# #     actions = ('approve', 'reject', 'request_info', 'suspend', 'keep_pending')

# #     @admin.display(description='status', ordering='status')
# #     def status_badge(self, o):
# #         return badge(o.status)

# #     def _decide(self, request, qs, decision, reason, label):
# #         run(self, request, qs, lambda r: decide_registration(r, decision, None, reason, request), label)

# #     @admin.action(description='APPROVE (creates the school, emails the owner who can then sign in)')
# #     def approve(self, request, qs): self._decide(request, qs, 'approved', None, 'Approved')

# #     @admin.action(description='REJECT (signs the owner out, emails them)')
# #     def reject(self, request, qs): self._decide(request, qs, 'rejected', 'Not approved by the admin.', 'Rejected')

# #     @admin.action(description='Ask for more information')
# #     def request_info(self, request, qs): self._decide(request, qs, 'info_requested', 'Please send more information about your school.', 'Asked')

# #     @admin.action(description='SUSPEND (hides the school, signs the owner out)')
# #     def suspend(self, request, qs): self._decide(request, qs, 'suspended', 'Suspended by the admin.', 'Suspended')

# #     @admin.action(description='Keep pending')
# #     def keep_pending(self, request, qs): self._decide(request, qs, 'pending', '', 'Moved to pending')


# # @admin.register(m.Enquiry)
# # class EnquiryAdmin(Base):
# #     list_display = ('parent_name', 'phone', 'school', 'class_applying', 'status_badge', 'created_at')
# #     list_filter = ('status', 'class_applying')
# #     search_fields = ('parent_name', 'phone', 'email', 'school__name', 'message')
# #     date_hierarchy = 'created_at'
# #     raw_id_fields = ('school',)
# #     actions = ('contacted', 'closed')

# #     @admin.display(description='status', ordering='status')
# #     def status_badge(self, o):
# #         return badge(o.status)

# #     @admin.action(description='Mark contacted')
# #     def contacted(self, request, qs): self.message_user(request, f'{qs.update(status="contacted")} updated.')

# #     @admin.action(description='Mark closed')
# #     def closed(self, request, qs): self.message_user(request, f'{qs.update(status="closed")} updated.')


# # @admin.register(m.Notification)
# # class NotificationAdmin(Base):
# #     list_display = ('title', 'user', 'type', 'read_at', 'created_at')
# #     list_filter = ('type',)
# #     search_fields = ('title', 'body', 'user__email')
# #     raw_id_fields = ('user',)


# # @admin.register(m.Institution)
# # class InstitutionAdmin(Base):
# #     list_display = ('name', 'trust_name', 'owner', 'founded_year', 'created_at')
# #     search_fields = ('name', 'trust_name', 'owner__email')
# #     raw_id_fields = ('owner',)


# # @admin.register(m.AuditLog)
# # class AuditLogAdmin(Base):
# #     list_display = ('created_at', 'action', 'actor', 'target_type', 'target_id', 'ip')
# #     list_filter = ('action', 'target_type', 'actor')   # filter by actor, entity, date
# #     search_fields = ('action', 'target_id', 'actor__email', 'meta')
# #     raw_id_fields = ('actor',)
# #     date_hierarchy = 'created_at'


# # @admin.register(m.RefreshSession)
# # class RefreshSessionAdmin(Base):
# #     list_display = ('user', 'family_id', 'expires_at', 'revoked_at', 'ip', 'created_at')
# #     list_filter = ('revoked_at',)
# #     search_fields = ('user__email', 'ip', 'family_id')
# #     raw_id_fields = ('user',)
# #     exclude = ('token_hash',)


# # @admin.register(m.SignupVerification)
# # class SignupVerificationAdmin(Base):
# #     list_display = ('target', 'channel', 'attempts', 'verified_at', 'consumed_at', 'expires_at', 'created_at')
# #     list_filter = ('channel',)
# #     search_fields = ('target', 'ip')
# #     exclude = ('code_hash',)


# # @admin.register(m.Captcha)
# # class CaptchaAdmin(Base):
# #     list_display = ('cid', 'expires_at', 'used_at', 'created_at')
# #     search_fields = ('cid',)
# #     exclude = ('answer_hash',)


# # @admin.register(m.Counter)
# # class CounterAdmin(Base):
# #     list_display = ('key', 'seq')


# # class HomeSectionItemInline(admin.TabularInline):
# #     model = m.HomeSectionItem
# #     extra = 1
# #     fields = ('school', 'sort_order')
# #     raw_id_fields = ('school',)
# #     ordering = ('sort_order',)


# # STANDARD_SECTIONS = [('featured', 'Featured schools', 10), ('recommended', 'Recommended for you', 20), ('rankings', 'Top ranked schools', 30)]


# # @admin.register(m.HomeSection)
# # class HomeSectionAdmin(Base):
# #     """Home sections manager: add / remove / reorder schools, schedule start and end dates, rename, switch on/off.
# #     A section that is off, outside its dates or empty makes the website use its automatic rules instead."""
# #     list_display = ('title', 'key', 'sort_order', 'is_active', 'live', 'start_at', 'end_at', 'school_count')
# #     list_editable = ('sort_order', 'is_active')
# #     list_filter = ('is_active',)
# #     search_fields = ('title', 'key')
# #     inlines = (HomeSectionItemInline,)
# #     change_list_template = 'admin/core/homesection/change_list.html'

# #     def get_urls(self):
# #         return [path('seed/', self.admin_site.admin_view(self.seed_view), name='core_homesection_seed')] + super().get_urls()

# #     def seed_view(self, request):
# #         if request.method == 'POST' and self.has_add_permission(request):
# #             made = 0
# #             for key, title, order in STANDARD_SECTIONS:
# #                 _, c = m.HomeSection.objects.get_or_create(key=key, defaults={'title': title, 'sort_order': order})
# #                 made += c
# #             self.message_user(request, f'{made} standard section(s) created. Open one and add schools; the website updates within a minute.', messages.SUCCESS)
# #         return HttpResponseRedirect(reverse('admin:core_homesection_changelist'))

# #     def changelist_view(self, request, extra_context=None):
# #         return super().changelist_view(request, {'gg_seed_url': reverse('admin:core_homesection_seed'), **(extra_context or {})})

# #     @admin.display(boolean=True, description='live now')
# #     def live(self, o): return o.is_live()

# #     @admin.display(description='schools')
# #     def school_count(self, o): return o.items.count()


# # @admin.register(m.ImportBatch)
# # class ImportBatchAdmin(Base):
# #     list_display = ('id', 'created_at', 'by', 'filename', 'created', 'updated_count', 'skipped', 'undone_at')
# #     readonly_fields = [f.name for f in m.ImportBatch._meta.fields]

# #     def has_add_permission(self, request): return False

# #     def has_change_permission(self, request, obj=None): return False


# # @admin.register(m.SiteSetting)
# # class SiteSettingAdmin(Base):
# #     list_display = ('key', 'value', 'note')
# #     search_fields = ('key',)


# # # Modern look & feel (Tailwind + React templates in backend/templates/admin/). Must stay last.
# # from . import admin_site  # noqa: E402
# # from . import admin_panel  # noqa: E402
# # admin_panel.install(admin.site)
# # admin_site.install(admin.site)


# # class PaymentInline(admin.TabularInline):
# #     model = m.Payment
# #     extra = 0
# #     can_delete = False
# #     fields = ('receipt_no', 'transaction_id', 'amount', 'method', 'status', 'paid_at')
# #     readonly_fields = fields


# # class AdmissionFileInline(admin.TabularInline):
# #     model = m.AdmissionFile
# #     extra = 0
# #     fields = ('kind', 'file_name', 'content_type', 'size', 'preview')
# #     readonly_fields = ('kind', 'file_name', 'content_type', 'size', 'preview')
# #     can_delete = True
# #     show_change_link = False

# #     def has_add_permission(self, request, obj=None):
# #         return False

# #     @admin.display(description='Preview')
# #     def preview(self, f):
# #         if not f.pk:
# #             return '-'
# #         if f.content_type.startswith('image/'):
# #             return format_html('<a href="/api/admissions/{}/files/{}" target="_blank">open</a>', f.admission_id, f.pk)
# #         return format_html('<a href="/api/admissions/{}/files/{}" target="_blank">open PDF</a>', f.admission_id, f.pk)


# # @admin.register(m.Admission)
# # class AdmissionAdmin(Base):
# #     """Super admin: who applied for admission, for which student, in which school, paid or not."""
# #     list_display = ('reference', 'created_at', 'student_name', 'class_applying', 'parent', 'parent_contact', 'school_name', 'school_city', 'school_owner',
# #                     'status_badge', 'fee_amount', 'payment_badge')
# #     list_display_links = ('reference', 'student_name')
# #     list_filter = ('status', 'payment_status', 'class_applying', 'school__state', 'school__city', 'school__type', 'created_at')
# #     search_fields = ('reference', 'slug', 'student_name', 'guardian_name', 'phone', 'email', 'applicant__email', 'school__name', 'school__city', 'school__owner__email')
# #     raw_id_fields = ('school', 'applicant')
# #     readonly_fields = ('reference', 'slug', 'track_link', 'school_summary', 'parent_account', 'paid_at', 'created_at', 'updated_at')
# #     date_hierarchy = 'created_at'
# #     list_select_related = ('school', 'school__owner', 'applicant')
# #     fieldsets = (
# #         ('Application', {'fields': ('reference', 'status', 'review_note', 'track_link', 'created_at', 'updated_at')}),
# #         ('School applied to', {'fields': ('school_summary', 'school', 'class_applying', 'session')}),
# #         ('Student', {'fields': ('student_name', 'dob', 'gender', 'previous_school')}),
# #         ('Parent or guardian', {'fields': ('parent_account', 'applicant', 'guardian_name', 'relation', 'phone', 'email', 'address', 'message')}),
# #         ('Application fee', {'fields': ('fee_amount', 'payment_status', 'paid_at')}),
# #         ('Technical', {'classes': ('collapse',), 'fields': ('slug',)}),
# #     )
# #     inlines = [AdmissionFileInline, PaymentInline]
# #     actions = ['export_csv', 'resend_details']

# #     @admin.action(description='Email the full admission + payment details again (student, school and admins)')
# #     def resend_details(self, request, qs):
# #         from .admission_mail import send_application_mails, send_payment_mails
# #         n = 0
# #         for a in qs.select_related('school', 'applicant'):
# #             send_application_mails(a)
# #             p = a.payments.filter(status='success').order_by('-paid_at').first()
# #             if p:
# #                 send_payment_mails(a, p)
# #             n += 1
# #         self.message_user(request, f'Emails sent for {n} application(s).')

# #     @admin.display(description='Parent (account)', ordering='applicant__email')
# #     def parent(self, a):
# #         return f'{a.applicant.first_name} {a.applicant.last_name} <{a.applicant.email}>'

# #     @admin.display(description='Phone')
# #     def parent_contact(self, a):
# #         return a.phone

# #     @admin.display(description='School', ordering='school__name')
# #     def school_name(self, a):
# #         return f'{a.school.name}{f" ({a.school.branch_name})" if a.school.branch_name else ""}'

# #     @admin.display(description='City', ordering='school__city')
# #     def school_city(self, a):
# #         return f'{a.school.city}, {a.school.state}'

# #     @admin.display(description='School owner')
# #     def school_owner(self, a):
# #         o = a.school.owner
# #         return o.email if o else '-'

# #     @admin.display(description='Status', ordering='status')
# #     def status_badge(self, a):
# #         return badge(a.status)

# #     @admin.display(description='Payment', ordering='payment_status')
# #     def payment_badge(self, a):
# #         c = {'paid': '#15803d', 'unpaid': '#b45309'}.get(a.payment_status, '#64748b')
# #         return format_html('<span style="background:{}1a;color:{};padding:2px 10px;border-radius:999px;font-weight:600;font-size:12px">{}</span>', c, c, a.payment_status)

# #     @admin.display(description='School details')
# #     def school_summary(self, a):
# #         s, o = a.school, a.school.owner
# #         return format_html('<b>{}</b>{}<br>{}, {} · {}<br>Owner: {}', s.name, f' ({s.branch_name})' if s.branch_name else '', s.city, s.state, s.type, o.email if o else 'no owner')

# #     @admin.display(description='Parent account')
# #     def parent_account(self, a):
# #         u = a.applicant
# #         return format_html('<b>{} {}</b><br>{} · {}', u.first_name, u.last_name, u.email, u.phone or 'no phone')

# #     @admin.display(description='Public tracking URL')
# #     def track_link(self, a):
# #         from . import conf
# #         return format_html('<a href="{0}/admissions/track/{1}" target="_blank">{0}/admissions/track/{1}</a>', conf.FRONTEND_URL, a.slug) if a.slug else '-'

# #     @admin.action(description='Download selected as CSV')
# #     def export_csv(self, request, queryset):
# #         import csv
# #         from django.http import HttpResponse
# #         resp = HttpResponse(content_type='text/csv')
# #         resp['Content-Disposition'] = 'attachment; filename="admissions.csv"'
# #         w = csv.writer(resp)
# #         w.writerow(['Reference', 'Date', 'Student', 'Class', 'Parent', 'Parent email', 'Phone', 'School', 'City', 'State', 'Status', 'Fee', 'Payment'])
# #         for a in queryset.select_related('school', 'applicant'):
# #             w.writerow([a.reference, a.created_at.strftime('%Y-%m-%d'), a.student_name, a.class_applying, a.guardian_name, a.applicant.email, a.phone,
# #                         a.school.name, a.school.city, a.school.state, a.status, a.fee_amount, a.payment_status])
# #         return resp


# # @admin.register(m.Payment)
# # class PaymentAdmin(Base):
# #     list_display = ('receipt_no', 'paid_at', 'admission', 'amount', 'method', 'status', 'transaction_id')
# #     list_filter = ('status', 'method', 'paid_at')
# #     search_fields = ('receipt_no', 'transaction_id', 'admission__reference', 'admission__student_name', 'admission__school__name')
# #     raw_id_fields = ('admission',)
# #     date_hierarchy = 'paid_at'


# # @admin.register(m.AdmissionFile)
# # class AdmissionFileAdmin(Base):
# #     list_display = ('file_name', 'kind', 'content_type', 'size', 'admission', 'created_at')
# #     fieldsets = (('File', {'fields': ('admission', 'kind', 'file_name', 'content_type', 'size')}),)
# #     list_filter = ('kind', 'content_type')
# #     search_fields = ('file_name', 'admission__reference', 'admission__student_name')
# #     raw_id_fields = ('admission',)
# #     exclude = ('data',)


# # @admin.register(m.StoredImage)
# # class StoredImageAdmin(Base):
# #     list_display = ('file_name', 'content_type', 'size', 'folder', 'created_at')
# #     search_fields = ('file_name', 'folder')
# #     exclude = ('data',)






# # # ----------------------------------------------------------------------------- SEO management
# # from .admin_seo import SeoManagerMixin  # noqa: E402


# # @admin.register(m.SeoSetting)
# # class SeoSettingAdmin(SeoManagerMixin, Base):
# #     """The page itself lives at manager/ (Admin > SEO Management > Dynamic Metadata). This list is the raw table, read-only."""
# #     list_display = ('school', 'title_override_enabled', 'description_override_enabled', 'updated_by', 'updated_at')
# #     list_filter = ('title_override_enabled', 'description_override_enabled')
# #     search_fields = ('school__name', 'school__slug', 'title_override', 'description_override')
# #     raw_id_fields = ('school',)

# #     def has_change_permission(self, request, obj=None):
# #         return request.user.is_active and request.user.has_perm('core.change_seosetting')

# #     def has_delete_permission(self, request, obj=None):
# #         return False


# # @admin.register(m.SeoTemplate)
# # class SeoTemplateAdmin(Base):
# #     list_display = ('name', 'page_type', 'is_default', 'active', 'priority', 'updated_by', 'updated_at')
# #     list_filter = ('is_default', 'active', 'page_type')
# #     search_fields = ('name', 'title_template', 'description_template')

# #     def has_add_permission(self, request):
# #         return False  # templates are created in the visual editor (it validates variables and records history)

# #     def has_change_permission(self, request, obj=None):
# #         return False

# #     def has_delete_permission(self, request, obj=None):
# #         return False


# # @admin.register(m.SeoVersion)
# # class SeoVersionAdmin(Base):
# #     list_display = ('created_at', 'actor', 'kind', 'action', 'school', 'template', 'batch_id')
# #     list_filter = ('kind', 'action')
# #     search_fields = ('actor', 'school__name', 'template__name', 'batch_id')
# #     date_hierarchy = 'created_at'
# #     raw_id_fields = ('school', 'template')

# #     def has_add_permission(self, request):
# #         return False

# #     def has_change_permission(self, request, obj=None):
# #         return False

# #     def has_delete_permission(self, request, obj=None):
# #         return False


# # @admin.register(m.SlugRedirect)
# # class SlugRedirectAdmin(Base):
# #     """Old school URLs that redirect to the current one (created automatically when a slug changes)."""
# #     list_display = ('old_slug', 'school', 'created_at')
# #     search_fields = ('old_slug', 'school__name', 'school__slug')
# #     raw_id_fields = ('school',)



























# # """Django Admin: every migrated collection is visible and manageable. 50 rows per page, search and filters on each."""
# # from django import forms
# # from django.contrib.admin.utils import unquote
# # from django.http import Http404, HttpResponseRedirect
# # from django.urls import path, reverse
# # from django.utils.http import url_has_allowed_host_and_scheme
# # from django.contrib import admin

# # from . import models as m

# # admin.site.site_header = 'GurukulGateway Admin'
# # admin.site.site_title = 'GurukulGateway'


# # class Base(admin.ModelAdmin):
# #     list_per_page = 50
# #     list_max_show_all = 500
# #     show_full_result_count = True
# #     save_on_top = True


# # from django.contrib import messages
# # from django.utils import timezone
# # from django.utils.html import format_html, format_html_join

# # from . import conf, facility_catalog
# # from .errors import ApiError
# # from .helpers import slug_for
# # from .panel_services import decide_registration, review_listing, review_photo
# # from .photo_service import MAX_GALLERY, add_photo_file, sniff_mime, sync_facilities, sync_school_images

# # admin.site.index_title = 'Schools, owners and moderation'

# # COLORS = {'approved': '#15803d', 'published': '#15803d', 'active': '#15803d', 'contacted': '#15803d', 'pending': '#b45309', 'new': '#1d4ed8',
# #           'draft': '#64748b', 'info_requested': '#b45309', 'rejected': '#b91c1c', 'suspended': '#b91c1c', 'hidden': '#64748b', 'archived': '#64748b',
# #           'deleted': '#b91c1c', 'closed': '#64748b'}


# # def badge(value):
# #     c = COLORS.get(value, '#334155')
# #     return format_html('<span style="background:{}1a;color:{};padding:2px 10px;border-radius:999px;font-weight:600;font-size:12px">{}</span>', c, c, value)


# # def run(modeladmin, request, queryset, fn, ok_msg):
# #     """Runs fn(obj) on each selected row; one bad row never stops the rest."""
# #     good = 0
# #     for obj in queryset:
# #         try:
# #             fn(obj)
# #             good += 1
# #         except ApiError as e:
# #             modeladmin.message_user(request, f'{obj}: {e.message}', messages.WARNING)
# #     if good:
# #         modeladmin.message_user(request, f'{ok_msg}: {good}', messages.SUCCESS)


# # class FacilityInline(admin.TabularInline):
# #     """Edit / remove one facility, add a custom one, or change its description (the check-boxes above add the common ones)."""
# #     model = m.Facility
# #     extra = 0
# #     verbose_name_plural = 'Facility details: edit, add your own, or tick DELETE to remove'
# #     fields = ('group', 'name', 'description', 'available', 'sort_order')
# #     show_change_link = True


# # class PhotoInline(admin.TabularInline):
# #     """Every uploaded photo of the school. Edit caption / category / order, change status to hide it from the website
# #     (approved = visible on profile and listing), or tick DELETE. New photos are added with the upload boxes above."""
# #     model = m.Photo
# #     extra = 0
# #     verbose_name_plural = 'Uploaded photos: edit, hide (status) or tick DELETE to remove'
# #     fields = ('preview', 'caption', 'category', 'role', 'status', 'sort_order')
# #     readonly_fields = ('preview',)
# #     show_change_link = True

# #     def has_add_permission(self, request, obj=None):
# #         return False

# #     @admin.display(description='Photo')
# #     def preview(self, o):
# #         return format_html('<img src="{}" alt="" style="height:64px;border-radius:8px;border:1px solid #e5e9f2" loading="lazy">', o.url) if o.pk else '-'


# # class ClassFeeInline(admin.TabularInline):
# #     """Admissions, Fee Structure and Age criteria on the profile page: ONE ROW PER CLASS.
# #     Add a row per class (Nursery, LKG ... Class 12). Edit the numbers, or tick DELETE to remove a row."""
# #     model = m.ClassFee
# #     extra = 3
# #     fields = ('session', 'class_name', 'annual_fee', 'monthly_fee', 'apply_by', 'admissions_open', 'min_age', 'age_as_on', 'sort_order')
# #     verbose_name = 'class fee'
# #     verbose_name_plural = 'Class fees & admissions'


# # class SchoolResultInline(admin.TabularInline):
# #     model = m.SchoolResult
# #     extra = 1
# #     fields = ('year', 'board', 'level', 'pass_percent', 'distinction', 'top_score')
# #     verbose_name_plural = 'School results'


# # class SchoolVideoInline(admin.TabularInline):
# #     model = m.SchoolVideo
# #     extra = 1
# #     fields = ('title', 'youtube_id', 'sort_order')
# #     verbose_name_plural = 'Videos'


# # class SchoolResourceInline(admin.TabularInline):
# #     model = m.SchoolResource
# #     extra = 1
# #     fields = ('title', 'description', 'url', 'sort_order')
# #     verbose_name_plural = 'Academic resources'


# # class ReviewInline(admin.TabularInline):
# #     model = m.Review
# #     extra = 0
# #     fields = ('author', 'rating', 'status', 'verified')
# #     show_change_link = True


# # @admin.register(m.User)
# # class UserAdmin(Base):
# #     list_display = ('email', 'first_name', 'last_name', 'role', 'status_badge', 'email_verified', 'phone_verified', 'last_login_at', 'created_at')
# #     list_filter = ('role', 'status', 'email_verified', 'phone_verified')
# #     search_fields = ('email', 'first_name', 'last_name', 'phone', 'id')
# #     ordering = ('-created_at',)
# #     exclude = ('password_hash',)  # hashes are never shown or edited here
# #     readonly_fields = ('id', 'created_at', 'updated_at', 'last_login_at')
# #     actions = ('suspend', 'activate')

# #     @admin.display(description='status', ordering='status')
# #     def status_badge(self, o):
# #         return badge(o.status)

# #     @admin.action(description='Suspend selected users (signs them out everywhere)')
# #     def suspend(self, request, qs):
# #         from .auth import revoke_all_sessions
# #         n = 0
# #         for u in qs.exclude(role='admin'):
# #             u.status = 'suspended'
# #             u.save()
# #             revoke_all_sessions(u.pk)
# #             n += 1
# #         self.message_user(request, f'Suspended {n} user(s). Admin accounts are skipped on purpose.')

# #     @admin.action(description='Activate selected users')
# #     def activate(self, request, qs):
# #         self.message_user(request, f'Activated {qs.update(status="active", updated_at=timezone.now())} user(s).')


# # class MultipleFileInput(forms.FileInput):
# #     allow_multiple_selected = True


# # class MultipleFileField(forms.FileField):
# #     """Lets the admin pick several gallery photos at once."""
# #     def __init__(self, *args, **kwargs):
# #         kwargs.setdefault('widget', MultipleFileInput(attrs={'accept': 'image/jpeg,image/png,image/webp'}))
# #         super().__init__(*args, **kwargs)

# #     def clean(self, data, initial=None):
# #         one = super().clean
# #         files = data if isinstance(data, (list, tuple)) else [data]
# #         return [f for f in (one(d, initial) for d in files) if f]


# # def _check_image(f):
# #     head = f.read(16)
# #     f.seek(0)
# #     if not sniff_mime(head.ljust(16, b'\0')):
# #         raise forms.ValidationError(f'{f.name}: please choose a JPG, PNG or WebP image.')
# #     if f.size > 4 * 1024 * 1024:
# #         raise forms.ValidationError(f'{f.name}: each photo must be 4 MB or smaller.')


# # class SchoolAdminForm(forms.ModelForm):
# #     logo_file = forms.FileField(required=False, label='School logo', widget=forms.FileInput(attrs={'accept': 'image/jpeg,image/png,image/webp'}),
# #                                 help_text='Shown on the listing card and profile header. Uploading a new one replaces the old logo.')
# #     cover_file = forms.FileField(required=False, label='Cover photo', widget=forms.FileInput(attrs={'accept': 'image/jpeg,image/png,image/webp'}),
# #                                  help_text='The big picture on the listing card and at the top of the profile. Uploading a new one replaces the old cover.')
# #     gallery_files = MultipleFileField(required=False, label='Gallery photos',
# #                                       help_text='Select several files at once. JPG / PNG / WebP, 4 MB each, up to 12 per school. Shown in the Photos section of the profile.')
# #     facility_picks = forms.MultipleChoiceField(required=False, label='Facilities', choices=facility_catalog.choices(), widget=forms.CheckboxSelectMultiple,
# #                                                help_text='Tick everything the school has. They appear under "Facilities, Activities & Safety" on the profile.')
# #     extra_facilities = forms.CharField(required=False, label='Other facilities', help_text='Anything not in the list above, separated by commas.')

# #     class Meta:
# #         model = m.School
# #         fields = '__all__'

# #     def __init__(self, *args, **kwargs):
# #         super().__init__(*args, **kwargs)
# #         for f in ('id', 'slug'):  # generated automatically when left empty
# #             if f in self.fields:
# #                 self.fields[f].required = False
# #                 self.fields[f].help_text = 'Leave empty: it is created automatically.'
# #         if self.instance.pk:
# #             self.fields['facility_picks'].initial = [f'{g}|{n}' for g, n in m.Facility.objects.filter(school_id=self.instance.pk, available=True).values_list('group', 'name')]

# #     def clean_logo_file(self):
# #         f = self.cleaned_data.get('logo_file')
# #         if f:
# #             _check_image(f)
# #         return f

# #     def clean_cover_file(self):
# #         f = self.cleaned_data.get('cover_file')
# #         if f:
# #             _check_image(f)
# #         return f

# #     def clean_gallery_files(self):
# #         files = self.cleaned_data.get('gallery_files') or []
# #         for f in files:
# #             _check_image(f)
# #         have = m.Photo.objects.filter(school_id=self.instance.pk, role='gallery').exclude(status='rejected').count() if self.instance.pk else 0
# #         if have + len(files) > MAX_GALLERY:
# #             raise forms.ValidationError(f'A school can have up to {MAX_GALLERY} gallery photos ({have} already uploaded).')
# #         return files


# # @admin.register(m.School)
# # class SchoolAdmin(Base):
# #     form = SchoolAdminForm
# #     change_form_template = 'admin/core/school/change_form.html'  # turns the sections into tabs
# #     list_display = ('id', 'thumb', 'school_title', 'place', 'type', 'status_badge', 'rating', 'actions_col')
# #     list_display_links = ('id', 'thumb', 'school_title')
# #     list_filter = ('status', 'type', 'gender', 'state', 'admissions_open', 'hostel', 'verified', 'partner', 'international', 'pin_recommended')
# #     search_fields = ('name', 'city', 'area', 'state', 'slug', 'email', 'phone')
# #     ordering = ('id',)
# #     raw_id_fields = ('owner', 'institution')
# #     readonly_fields = ('created_at', 'updated_at', 'current_images')
# #     inlines = (ClassFeeInline, SchoolResultInline, SchoolVideoInline, SchoolResourceInline, FacilityInline, PhotoInline, ReviewInline)
# #     actions = ('approve', 'suspend', 'archive', 'feature', 'unfeature', 'pin', 'unpin', 'approve_submission', 'reject_submission')
# #     fieldsets = (
# #         ('Basic details', {'fields': ('name', 'branch_name', 'is_main_campus', 'type', 'gender', 'classes', 'boards', 'medium', 'session', 'academic_session',
# #                                       'categories', 'founded', 'hostel', 'boarding_type', 'admissions_open', 'international', 'status')}),
# #         ('Location & contact', {'fields': ('state', 'city', 'area', 'address', 'lat', 'lng', 'phone', 'email', 'website')}),
# #         ('Facilities', {'description': 'Tick the facilities below. Use the table underneath for descriptions, your own items or to remove one.',
# #                         'fields': ('facility_picks', 'extra_facilities')}),
# #         ('About & highlights', {'fields': ('description', 'highlights', 'awards', 'languages', 'student_teacher_ratio', 'campus_size')}),
# #         ('Fees', {'description': 'Class-wise fees are entered in the table below ("Class-wise fees ..."). The range here is filled from that table automatically; type it only if you have no class table.',
# #                   'fields': ('fee_min', 'fee_max', 'application_fee')}),
# #         ('Photos', {'description': 'Upload here. Photos added by the admin go live immediately on the listing and profile pages.',
# #                     'fields': ('current_images', 'logo_file', 'cover_file', 'gallery_files')}),
# #         ('Videos, alumni & results', {'classes': ('collapse',), 'fields': ('videos', 'alumni', 'results', 'rating_parameters')}),
# #         ('Admin & advanced', {'fields': ('id', 'slug', 'owner', 'institution', 'verified', 'partner', 'pin_recommended', 'rating', 'reviews', 'parent_rating', 'views',
# #                                          'source_url', 'verification', 'review_note', 'submitted_at', 'created_at', 'updated_at')}),
# #     )

# #     @admin.display(description='School', ordering='name')
# #     def school_title(self, o):
# #         return format_html('<b>{}</b>{}', o.name, format_html('<br><small style="color:#64748b">{}</small>', o.branch_name) if o.branch_name else '')

# #     @admin.display(description='Where', ordering='city')
# #     def place(self, o):
# #         return f'{o.city}, {o.state}'

# #     @admin.display(description='What do you want to do?')
# #     def actions_col(self, o):
# #         toggle = ''
# #         url = reverse('admin:core_school_toggle', args=[o.pk])
# #         if o.status == 'approved':
# #             toggle = format_html('<button type="button" class="gg-act hide" data-post="{}" title="Remove from the website without deleting">Hide</button>', url)
# #         elif o.status in ('archived', 'suspended'):
# #             toggle = format_html('<button type="button" class="gg-act show" data-post="{}" title="Put back on the website">Show</button>', url)
# #         return format_html('<span class="gg-rowbtns"><a class="gg-act edit" href="{}">Edit</a>{}<a class="gg-act del" href="{}">Delete</a></span>',
# #                            reverse('admin:core_school_change', args=[o.pk]), toggle, reverse('admin:core_school_delete', args=[o.pk]))

# #     def get_urls(self):
# #         return [path('<path:object_id>/toggle-visibility/', self.admin_site.admin_view(self.toggle_view), name='core_school_toggle')] + super().get_urls()

# #     def toggle_view(self, request, object_id):
# #         s = self.get_object(request, unquote(object_id))
# #         if s is None or not self.has_change_permission(request, s):
# #             raise Http404
# #         if request.method == 'POST':
# #             if s.status == 'approved':
# #                 s.status = 'archived'
# #                 self.message_user(request, f'"{s.name}" is now HIDDEN from the website. Nothing was deleted; use Show to bring it back.', messages.SUCCESS)
# #             elif s.status in ('archived', 'suspended'):
# #                 s.status = 'approved'
# #                 self.message_user(request, f'"{s.name}" is now VISIBLE on the website.', messages.SUCCESS)
# #             else:
# #                 self.message_user(request, f'A "{s.status}" school is not live yet. Approve it from the Actions menu on the list.', messages.WARNING)
# #             s.save()
# #         back = request.META.get('HTTP_REFERER', '')
# #         if not (back and url_has_allowed_host_and_scheme(back, {request.get_host()})):
# #             back = reverse('admin:core_school_changelist')
# #         return HttpResponseRedirect(back)

# #     def change_view(self, request, object_id, form_url='', extra_context=None):
# #         extra = dict(extra_context or {})
# #         extra.update({'gg_list_url': reverse('admin:core_school_changelist'), 'gg_toggle_url': reverse('admin:core_school_toggle', args=[object_id]),
# #                       'gg_delete_url': reverse('admin:core_school_delete', args=[object_id]), 'gg_site_url': conf.FRONTEND_URL.rstrip('/')})
# #         return super().change_view(request, object_id, form_url, extra)

# #     @admin.display(description='')
# #     def thumb(self, o):
# #         return format_html('<img src="{}" alt="" style="height:36px;width:54px;object-fit:cover;border-radius:6px" loading="lazy">', o.image or o.logo) if (o.image or o.logo) else '-'

# #     @admin.display(description='Currently on the website')
# #     def current_images(self, o):
# #         if not o.pk:
# #             return 'Nothing uploaded yet: save the school once, or just choose files below and save.'
# #         items = [('Logo', o.logo), ('Cover', o.image)] + [(f'Gallery {i + 1}', u) for i, u in enumerate(o.gallery or [])]
# #         items = [(label, u) for label, u in items if u]
# #         if not items:
# #             return 'No photos yet.'
# #         return format_html('<div class="gg-thumbs">{}</div>', format_html_join('', '<figure><img src="{}" alt="" loading="lazy"><figcaption>{}</figcaption></figure>',
# #                                                                               ((u, label) for label, u in items)))

# #     def save_model(self, request, obj, form, change):
# #         if not change:
# #             if obj.id is None:
# #                 obj.id = m.Counter.next('school')
# #             if not obj.slug:
# #                 base = slug_for(' '.join(x for x in (obj.name, obj.branch_name) if x), obj.area, obj.city)
# #                 obj.slug = base if not m.School.objects.filter(slug=base).exists() else f'{base}-{obj.id}'
# #         super().save_model(request, obj, form, change)

# #     def save_related(self, request, form, formsets, change):
# #         super().save_related(request, form, formsets, change)  # facility / photo / review rows (edits and deletes)
# #         school, d = form.instance, form.cleaned_data
# #         uploads = [('logo', d.get('logo_file')), ('cover', d.get('cover_file'))] + [('gallery', f) for f in d.get('gallery_files') or []]
# #         done = 0
# #         for role, f in uploads:
# #             if not f:
# #                 continue
# #             try:
# #                 add_photo_file(school.pk, None, role, f)
# #                 done += 1
# #             except ApiError as e:
# #                 self.message_user(request, e.message, messages.ERROR)
# #         sync_facilities(school.pk, d.get('facility_picks'), d.get('extra_facilities', ''))
# #         # keep the card / filter fee range in step with the class-wise fee rows
# #         fees = [f for f in school.class_fees.values_list('annual_fee', flat=True) if f and f > 0]
# #         if fees:
# #             school.fee_min, school.fee_max = min(fees), max(fees)
# #             school.save(update_fields=['fee_min', 'fee_max', 'fee_label'])
# #         sync_school_images(school.pk)  # picks up edits made in the photos table (hide / order / role) and deletions
# #         if done:
# #             self.message_user(request, f'{done} photo(s) uploaded and now visible on the listing and profile pages.', messages.SUCCESS)

# #     @admin.display(description='status', ordering='status')
# #     def status_badge(self, o):
# #         return badge(o.status)

# #     def _set(self, request, qs, **kw):
# #         n = 0
# #         for s in qs:
# #             for k, v in kw.items():
# #                 setattr(s, k, v)
# #             s.save()
# #             n += 1
# #         self.message_user(request, f'Updated {n} school(s).')

# #     @admin.action(description='Set status: approved (live)')
# #     def approve(self, request, qs): self._set(request, qs, status='approved')

# #     @admin.action(description='Set status: suspended')
# #     def suspend(self, request, qs): self._set(request, qs, status='suspended')

# #     @admin.action(description='Set status: archived')
# #     def archive(self, request, qs): self._set(request, qs, status='archived')

# #     @admin.action(description='Show in Featured (home page)')
# #     def feature(self, request, qs): self._set(request, qs, partner=True)

# #     @admin.action(description='Remove from Featured')
# #     def unfeature(self, request, qs): self._set(request, qs, partner=False)

# #     @admin.action(description='Pin first in Recommended')
# #     def pin(self, request, qs): self._set(request, qs, pin_recommended=True)

# #     @admin.action(description='Unpin from Recommended')
# #     def unpin(self, request, qs): self._set(request, qs, pin_recommended=False)

# #     @admin.action(description='Review: APPROVE submitted listings (emails the owner)')
# #     def approve_submission(self, request, qs):
# #         run(self, request, qs, lambda s: review_listing(s, 'approved', None, '', request), 'Approved')

# #     @admin.action(description='Review: REJECT submitted listings (emails the owner)')
# #     def reject_submission(self, request, qs):
# #         run(self, request, qs, lambda s: review_listing(s, 'rejected', None, 'Rejected by the admin. Please review and resubmit.', request), 'Rejected')


# # @admin.register(m.Review)
# # class ReviewAdmin(Base):
# #     list_display = ('id', 'school', 'author', 'role', 'rating', 'status_badge', 'verified', 'helpful', 'reviewed_on')
# #     list_filter = ('status', 'verified', 'role', 'rating')
# #     search_fields = ('author', 'title', 'text', 'school__name')
# #     date_hierarchy = 'reviewed_on'
# #     raw_id_fields = ('school',)
# #     ordering = ('-reviewed_on',)
# #     actions = ('publish', 'hide', 'delete_selected')

# #     @admin.display(description='status', ordering='status')
# #     def status_badge(self, o):
# #         return badge(o.status)

# #     @admin.action(description='Publish selected reviews')
# #     def publish(self, request, qs): self.message_user(request, f'Published {qs.update(status="published")} review(s).')

# #     @admin.action(description='Hide selected reviews')
# #     def hide(self, request, qs): self.message_user(request, f'Hidden {qs.update(status="hidden")} review(s).')


# # @admin.register(m.Facility)
# # class FacilityAdmin(Base):
# #     list_display = ('id', 'school', 'group', 'name', 'available', 'sort_order')
# #     list_filter = ('group', 'available')
# #     search_fields = ('name', 'description', 'school__name')
# #     raw_id_fields = ('school',)


# # @admin.register(m.Photo)
# # class PhotoAdmin(Base):
# #     list_display = ('id', 'preview', 'school', 'category', 'role', 'status_badge', 'is_cover', 'sort_order', 'created_at')
# #     list_filter = ('status', 'category', 'role', 'is_cover')
# #     search_fields = ('caption', 'url', 'school__name')
# #     raw_id_fields = ('school', 'owner')
# #     actions = ('approve', 'reject')

# #     @admin.display(description='photo')
# #     def preview(self, o):
# #         return format_html('<img src="{}" style="height:44px;border-radius:6px" loading="lazy">', o.url)

# #     def save_model(self, request, obj, form, change):
# #         super().save_model(request, obj, form, change)
# #         sync_school_images(obj.school_id)  # approved = visible on profile/listing; other status = hidden

# #     @admin.display(description='status', ordering='status')
# #     def status_badge(self, o):
# #         return badge(o.status)

# #     @admin.action(description='Approve selected photos (makes them live, notifies owner)')
# #     def approve(self, request, qs): run(self, request, qs, lambda p: review_photo(p, 'approved', None, '', request), 'Approved')

# #     @admin.action(description='Reject selected photos (notifies owner)')
# #     def reject(self, request, qs): run(self, request, qs, lambda p: review_photo(p, 'rejected', None, 'Rejected by the admin.', request), 'Rejected')


# # @admin.register(m.SchoolRegistration)
# # class SchoolRegistrationAdmin(Base):
# #     list_display = ('school_name', 'school_type', 'city', 'state', 'owner_name', 'owner_email', 'status_badge', 'verified', 'created_at')
# #     list_filter = ('status', 'verified', 'school_type', 'state', 'email_verified', 'phone_verified')
# #     search_fields = ('school_name', 'owner_name', 'owner_email', 'school_email', 'city')
# #     date_hierarchy = 'created_at'
# #     raw_id_fields = ('owner', 'reviewed_by', 'school')
# #     actions = ('approve', 'reject', 'request_info', 'suspend', 'keep_pending')

# #     @admin.display(description='status', ordering='status')
# #     def status_badge(self, o):
# #         return badge(o.status)

# #     def _decide(self, request, qs, decision, reason, label):
# #         run(self, request, qs, lambda r: decide_registration(r, decision, None, reason, request), label)

# #     @admin.action(description='APPROVE (creates the school, emails the owner who can then sign in)')
# #     def approve(self, request, qs): self._decide(request, qs, 'approved', None, 'Approved')

# #     @admin.action(description='REJECT (signs the owner out, emails them)')
# #     def reject(self, request, qs): self._decide(request, qs, 'rejected', 'Not approved by the admin.', 'Rejected')

# #     @admin.action(description='Ask for more information')
# #     def request_info(self, request, qs): self._decide(request, qs, 'info_requested', 'Please send more information about your school.', 'Asked')

# #     @admin.action(description='SUSPEND (hides the school, signs the owner out)')
# #     def suspend(self, request, qs): self._decide(request, qs, 'suspended', 'Suspended by the admin.', 'Suspended')

# #     @admin.action(description='Keep pending')
# #     def keep_pending(self, request, qs): self._decide(request, qs, 'pending', '', 'Moved to pending')


# # @admin.register(m.Enquiry)
# # class EnquiryAdmin(Base):
# #     list_display = ('parent_name', 'phone', 'school', 'class_applying', 'status_badge', 'created_at')
# #     list_filter = ('status', 'class_applying')
# #     search_fields = ('parent_name', 'phone', 'email', 'school__name', 'message')
# #     date_hierarchy = 'created_at'
# #     raw_id_fields = ('school',)
# #     actions = ('contacted', 'closed')

# #     @admin.display(description='status', ordering='status')
# #     def status_badge(self, o):
# #         return badge(o.status)

# #     @admin.action(description='Mark contacted')
# #     def contacted(self, request, qs): self.message_user(request, f'{qs.update(status="contacted")} updated.')

# #     @admin.action(description='Mark closed')
# #     def closed(self, request, qs): self.message_user(request, f'{qs.update(status="closed")} updated.')


# # @admin.register(m.Notification)
# # class NotificationAdmin(Base):
# #     list_display = ('title', 'user', 'type', 'read_at', 'created_at')
# #     list_filter = ('type',)
# #     search_fields = ('title', 'body', 'user__email')
# #     raw_id_fields = ('user',)


# # @admin.register(m.Institution)
# # class InstitutionAdmin(Base):
# #     list_display = ('name', 'trust_name', 'owner', 'founded_year', 'created_at')
# #     search_fields = ('name', 'trust_name', 'owner__email')
# #     raw_id_fields = ('owner',)


# # @admin.register(m.AuditLog)
# # class AuditLogAdmin(Base):
# #     list_display = ('created_at', 'action', 'actor', 'target_type', 'target_id', 'ip')
# #     list_filter = ('action', 'target_type', 'actor')   # filter by actor, entity, date
# #     search_fields = ('action', 'target_id', 'actor__email', 'meta')
# #     raw_id_fields = ('actor',)
# #     date_hierarchy = 'created_at'


# # @admin.register(m.RefreshSession)
# # class RefreshSessionAdmin(Base):
# #     list_display = ('user', 'family_id', 'expires_at', 'revoked_at', 'ip', 'created_at')
# #     list_filter = ('revoked_at',)
# #     search_fields = ('user__email', 'ip', 'family_id')
# #     raw_id_fields = ('user',)
# #     exclude = ('token_hash',)


# # @admin.register(m.SignupVerification)
# # class SignupVerificationAdmin(Base):
# #     list_display = ('target', 'channel', 'attempts', 'verified_at', 'consumed_at', 'expires_at', 'created_at')
# #     list_filter = ('channel',)
# #     search_fields = ('target', 'ip')
# #     exclude = ('code_hash',)


# # @admin.register(m.Captcha)
# # class CaptchaAdmin(Base):
# #     list_display = ('cid', 'expires_at', 'used_at', 'created_at')
# #     search_fields = ('cid',)
# #     exclude = ('answer_hash',)


# # @admin.register(m.Counter)
# # class CounterAdmin(Base):
# #     list_display = ('key', 'seq')


# # class HomeSectionItemInline(admin.TabularInline):
# #     model = m.HomeSectionItem
# #     extra = 1
# #     fields = ('school', 'sort_order')
# #     raw_id_fields = ('school',)
# #     ordering = ('sort_order',)


# # @admin.register(m.HomeSection)
# # class HomeSectionAdmin(Base):
# #     """Home sections manager: add / remove / reorder schools, schedule start and end dates. Empty or inactive = automatic rules."""
# #     list_display = ('title', 'key', 'is_active', 'live', 'start_at', 'end_at', 'school_count')
# #     list_filter = ('is_active',)
# #     search_fields = ('title', 'key')
# #     inlines = (HomeSectionItemInline,)

# #     @admin.display(boolean=True, description='live now')
# #     def live(self, o): return o.is_live()

# #     @admin.display(description='schools')
# #     def school_count(self, o): return o.items.count()


# # @admin.register(m.SiteSetting)
# # class SiteSettingAdmin(Base):
# #     list_display = ('key', 'value', 'note')
# #     search_fields = ('key',)


# # # Modern look & feel (Tailwind + React templates in backend/templates/admin/). Must stay last.
# # from . import admin_site  # noqa: E402
# # from . import admin_panel  # noqa: E402
# # admin_panel.install(admin.site)
# # admin_site.install(admin.site)


# # class PaymentInline(admin.TabularInline):
# #     model = m.Payment
# #     extra = 0
# #     can_delete = False
# #     fields = ('receipt_no', 'transaction_id', 'amount', 'method', 'status', 'paid_at')
# #     readonly_fields = fields


# # class AdmissionFileInline(admin.TabularInline):
# #     model = m.AdmissionFile
# #     extra = 0
# #     fields = ('kind', 'file_name', 'content_type', 'size', 'preview')
# #     readonly_fields = ('kind', 'file_name', 'content_type', 'size', 'preview')
# #     can_delete = True
# #     show_change_link = False

# #     def has_add_permission(self, request, obj=None):
# #         return False

# #     @admin.display(description='Preview')
# #     def preview(self, f):
# #         if not f.pk:
# #             return '-'
# #         if f.content_type.startswith('image/'):
# #             return format_html('<a href="/api/admissions/{}/files/{}" target="_blank">open</a>', f.admission_id, f.pk)
# #         return format_html('<a href="/api/admissions/{}/files/{}" target="_blank">open PDF</a>', f.admission_id, f.pk)


# # @admin.register(m.Admission)
# # class AdmissionAdmin(Base):
# #     """Super admin: who applied for admission, for which student, in which school, paid or not."""
# #     list_display = ('reference', 'created_at', 'student_name', 'class_applying', 'parent', 'parent_contact', 'school_name', 'school_city', 'school_owner',
# #                     'status_badge', 'fee_amount', 'payment_badge')
# #     list_display_links = ('reference', 'student_name')
# #     list_filter = ('status', 'payment_status', 'class_applying', 'school__state', 'school__city', 'school__type', 'created_at')
# #     search_fields = ('reference', 'slug', 'student_name', 'guardian_name', 'phone', 'email', 'applicant__email', 'school__name', 'school__city', 'school__owner__email')
# #     raw_id_fields = ('school', 'applicant')
# #     readonly_fields = ('reference', 'slug', 'track_link', 'school_summary', 'parent_account', 'paid_at', 'created_at', 'updated_at')
# #     date_hierarchy = 'created_at'
# #     list_select_related = ('school', 'school__owner', 'applicant')
# #     fieldsets = (
# #         ('Application', {'fields': ('reference', 'status', 'review_note', 'track_link', 'created_at', 'updated_at')}),
# #         ('School applied to', {'fields': ('school_summary', 'school', 'class_applying', 'session')}),
# #         ('Student', {'fields': ('student_name', 'dob', 'gender', 'previous_school')}),
# #         ('Parent or guardian', {'fields': ('parent_account', 'applicant', 'guardian_name', 'relation', 'phone', 'email', 'address', 'message')}),
# #         ('Application fee', {'fields': ('fee_amount', 'payment_status', 'paid_at')}),
# #         ('Technical', {'classes': ('collapse',), 'fields': ('slug',)}),
# #     )
# #     inlines = [AdmissionFileInline, PaymentInline]
# #     actions = ['export_csv', 'resend_details']

# #     @admin.action(description='Email the full admission + payment details again (student, school and admins)')
# #     def resend_details(self, request, qs):
# #         from .admission_mail import send_application_mails, send_payment_mails
# #         n = 0
# #         for a in qs.select_related('school', 'applicant'):
# #             send_application_mails(a)
# #             p = a.payments.filter(status='success').order_by('-paid_at').first()
# #             if p:
# #                 send_payment_mails(a, p)
# #             n += 1
# #         self.message_user(request, f'Emails sent for {n} application(s).')

# #     @admin.display(description='Parent (account)', ordering='applicant__email')
# #     def parent(self, a):
# #         return f'{a.applicant.first_name} {a.applicant.last_name} <{a.applicant.email}>'

# #     @admin.display(description='Phone')
# #     def parent_contact(self, a):
# #         return a.phone

# #     @admin.display(description='School', ordering='school__name')
# #     def school_name(self, a):
# #         return f'{a.school.name}{f" ({a.school.branch_name})" if a.school.branch_name else ""}'

# #     @admin.display(description='City', ordering='school__city')
# #     def school_city(self, a):
# #         return f'{a.school.city}, {a.school.state}'

# #     @admin.display(description='School owner')
# #     def school_owner(self, a):
# #         o = a.school.owner
# #         return o.email if o else '-'

# #     @admin.display(description='Status', ordering='status')
# #     def status_badge(self, a):
# #         return badge(a.status)

# #     @admin.display(description='Payment', ordering='payment_status')
# #     def payment_badge(self, a):
# #         c = {'paid': '#15803d', 'unpaid': '#b45309'}.get(a.payment_status, '#64748b')
# #         return format_html('<span style="background:{}1a;color:{};padding:2px 10px;border-radius:999px;font-weight:600;font-size:12px">{}</span>', c, c, a.payment_status)

# #     @admin.display(description='School details')
# #     def school_summary(self, a):
# #         s, o = a.school, a.school.owner
# #         return format_html('<b>{}</b>{}<br>{}, {} · {}<br>Owner: {}', s.name, f' ({s.branch_name})' if s.branch_name else '', s.city, s.state, s.type, o.email if o else 'no owner')

# #     @admin.display(description='Parent account')
# #     def parent_account(self, a):
# #         u = a.applicant
# #         return format_html('<b>{} {}</b><br>{} · {}', u.first_name, u.last_name, u.email, u.phone or 'no phone')

# #     @admin.display(description='Public tracking URL')
# #     def track_link(self, a):
# #         from . import conf
# #         return format_html('<a href="{0}/admissions/track/{1}" target="_blank">{0}/admissions/track/{1}</a>', conf.FRONTEND_URL, a.slug) if a.slug else '-'

# #     @admin.action(description='Download selected as CSV')
# #     def export_csv(self, request, queryset):
# #         import csv
# #         from django.http import HttpResponse
# #         resp = HttpResponse(content_type='text/csv')
# #         resp['Content-Disposition'] = 'attachment; filename="admissions.csv"'
# #         w = csv.writer(resp)
# #         w.writerow(['Reference', 'Date', 'Student', 'Class', 'Parent', 'Parent email', 'Phone', 'School', 'City', 'State', 'Status', 'Fee', 'Payment'])
# #         for a in queryset.select_related('school', 'applicant'):
# #             w.writerow([a.reference, a.created_at.strftime('%Y-%m-%d'), a.student_name, a.class_applying, a.guardian_name, a.applicant.email, a.phone,
# #                         a.school.name, a.school.city, a.school.state, a.status, a.fee_amount, a.payment_status])
# #         return resp


# # @admin.register(m.Payment)
# # class PaymentAdmin(Base):
# #     list_display = ('receipt_no', 'paid_at', 'admission', 'amount', 'method', 'status', 'transaction_id')
# #     list_filter = ('status', 'method', 'paid_at')
# #     search_fields = ('receipt_no', 'transaction_id', 'admission__reference', 'admission__student_name', 'admission__school__name')
# #     raw_id_fields = ('admission',)
# #     date_hierarchy = 'paid_at'


# # @admin.register(m.AdmissionFile)
# # class AdmissionFileAdmin(Base):
# #     list_display = ('file_name', 'kind', 'content_type', 'size', 'admission', 'created_at')
# #     fieldsets = (('File', {'fields': ('admission', 'kind', 'file_name', 'content_type', 'size')}),)
# #     list_filter = ('kind', 'content_type')
# #     search_fields = ('file_name', 'admission__reference', 'admission__student_name')
# #     raw_id_fields = ('admission',)
# #     exclude = ('data',)


# # @admin.register(m.StoredImage)
# # class StoredImageAdmin(Base):
# #     list_display = ('file_name', 'content_type', 'size', 'folder', 'created_at')
# #     search_fields = ('file_name', 'folder')
# #     exclude = ('data',)























































# """Django Admin: every migrated collection is visible and manageable. 50 rows per page, search and filters on each."""
# from django import forms
# from django.contrib.admin.utils import unquote
# from django.http import Http404, HttpResponseRedirect
# from django.urls import path, reverse
# from django.utils.http import url_has_allowed_host_and_scheme
# from django.contrib import admin

# from . import models as m

# admin.site.site_header = 'GurukulGateway Admin'
# admin.site.site_title = 'GurukulGateway'


# class Base(admin.ModelAdmin):
#     list_per_page = 50
#     list_max_show_all = 500
#     show_full_result_count = True
#     save_on_top = True


# from django.contrib import messages
# from django.utils import timezone
# from django.utils.html import format_html, format_html_join

# from . import conf, facility_catalog
# from .admin_import import ALUMNI_COLS, FAQ_COLS, JsonRowsWidget, LinesField, SchoolImportMixin
# from .errors import ApiError
# from .helpers import slug_for
# from .panel_services import decide_registration, review_listing, review_photo
# from .photo_service import MAX_GALLERY, add_photo_file, sniff_mime, sync_facilities, sync_school_images

# admin.site.index_title = 'Schools, owners and moderation'



# # --- Inline rows lost their hidden id (this is what blocked saving a school) ---
# # Django only prints the hidden "id" input of an inline row when the primary key is an AutoField.
# # Here the keys are plain integers / text ids, so existing rows were posted as brand-new rows.
# # Print the hidden id for every inline row whose primary key is not one of the visible fields.
# from django.contrib.admin import helpers as _helpers

# _orig_needs_pk = _helpers.InlineAdminForm.needs_explicit_pk_field


# def _needs_explicit_pk_field(self):
#     if _orig_needs_pk(self):
#         return True
#     fields = self.form._meta.fields
#     return fields is not None and self.form._meta.model._meta.pk.name not in fields


# _helpers.InlineAdminForm.needs_explicit_pk_field = _needs_explicit_pk_field







# COLORS = {'approved': '#15803d', 'published': '#15803d', 'active': '#15803d', 'contacted': '#15803d', 'pending': '#b45309', 'new': '#1d4ed8',
#           'draft': '#64748b', 'info_requested': '#b45309', 'rejected': '#b91c1c', 'suspended': '#b91c1c', 'hidden': '#64748b', 'archived': '#64748b',
#           'deleted': '#b91c1c', 'closed': '#64748b'}


# def badge(value):
#     c = COLORS.get(value, '#334155')
#     return format_html('<span style="background:{}1a;color:{};padding:2px 10px;border-radius:999px;font-weight:600;font-size:12px">{}</span>', c, c, value)


# def run(modeladmin, request, queryset, fn, ok_msg):
#     """Runs fn(obj) on each selected row; one bad row never stops the rest."""
#     good = 0
#     for obj in queryset:
#         try:
#             fn(obj)
#             good += 1
#         except ApiError as e:
#             modeladmin.message_user(request, f'{obj}: {e.message}', messages.WARNING)
#     if good:
#         modeladmin.message_user(request, f'{ok_msg}: {good}', messages.SUCCESS)


# class FacilityInline(admin.TabularInline):
#     """Edit / remove one facility, add a custom one, or change its description (the check-boxes above add the common ones)."""
#     model = m.Facility
#     extra = 0
#     verbose_name_plural = 'Facility details: edit, add your own, or tick DELETE to remove'
#     fields = ('group', 'name', 'description', 'available', 'sort_order')
#     show_change_link = True




























# class PhotoInline(admin.TabularInline):
#     """Every uploaded photo of the school. Edit caption / category / order, change status to hide it from the website
#     (approved = visible on profile and listing), or tick DELETE. New photos are added with the upload boxes above."""
#     model = m.Photo
#     extra = 0
#     verbose_name_plural = 'Uploaded photos: edit, hide (status) or tick DELETE to remove'
#     fields = ('preview', 'caption', 'category', 'role', 'status', 'sort_order')
#     readonly_fields = ('preview',)
#     show_change_link = True

#     def has_add_permission(self, request, obj=None):
#         return False

#     @admin.display(description='Photo')
#     def preview(self, o):
#         return format_html('<img src="{}" alt="" style="height:64px;border-radius:8px;border:1px solid #e5e9f2" loading="lazy">', o.url) if o.pk else '-'


# class ClassFeeInline(admin.TabularInline):
#     """Admissions, Fee Structure and Age criteria on the profile page: ONE ROW PER CLASS.
#     Add a row per class (Nursery, LKG ... Class 12). Edit the numbers, or tick DELETE to remove a row."""
#     model = m.ClassFee
#     extra = 3
#     fields = ('session', 'class_name', 'annual_fee', 'monthly_fee', 'one_time_fee', 'first_year_total', 'apply_by', 'admissions_open', 'min_age', 'age_as_on', 'sort_order')
#     verbose_name = 'class fee'
#     verbose_name_plural = 'Class fees & admissions'


# class SchoolResultInline(admin.TabularInline):
#     model = m.SchoolResult
#     extra = 1
#     fields = ('year', 'board', 'level', 'pass_percent', 'distinction', 'top_score')
#     verbose_name_plural = 'School results'


# class SchoolVideoInline(admin.TabularInline):
#     model = m.SchoolVideo
#     extra = 1
#     fields = ('title', 'youtube_id', 'sort_order')
#     verbose_name_plural = 'Videos'


# class SchoolResourceInline(admin.TabularInline):
#     model = m.SchoolResource
#     extra = 1
#     fields = ('title', 'description', 'url', 'sort_order')
#     verbose_name_plural = 'Academic resources'


# class ReviewInline(admin.TabularInline):
#     model = m.Review
#     extra = 0
#     fields = ('author', 'rating', 'status', 'verified')
#     show_change_link = True


# @admin.register(m.User)
# class UserAdmin(Base):
#     list_display = ('email', 'first_name', 'last_name', 'role', 'status_badge', 'email_verified', 'phone_verified', 'last_login_at', 'created_at')
#     list_filter = ('role', 'status', 'email_verified', 'phone_verified')
#     search_fields = ('email', 'first_name', 'last_name', 'phone', 'id')
#     ordering = ('-created_at',)
#     exclude = ('password_hash',)  # hashes are never shown or edited here
#     readonly_fields = ('id', 'created_at', 'updated_at', 'last_login_at')
#     actions = ('suspend', 'activate')

#     @admin.display(description='status', ordering='status')
#     def status_badge(self, o):
#         return badge(o.status)

#     @admin.action(description='Suspend selected users (signs them out everywhere)')
#     def suspend(self, request, qs):
#         from .auth import revoke_all_sessions
#         n = 0
#         for u in qs.exclude(role='admin'):
#             u.status = 'suspended'
#             u.save()
#             revoke_all_sessions(u.pk)
#             n += 1
#         self.message_user(request, f'Suspended {n} user(s). Admin accounts are skipped on purpose.')

#     @admin.action(description='Activate selected users')
#     def activate(self, request, qs):
#         self.message_user(request, f'Activated {qs.update(status="active", updated_at=timezone.now())} user(s).')


# class MultipleFileInput(forms.FileInput):
#     allow_multiple_selected = True


# class MultipleFileField(forms.FileField):
#     """Lets the admin pick several gallery photos at once."""
#     def __init__(self, *args, **kwargs):
#         kwargs.setdefault('widget', MultipleFileInput(attrs={'accept': 'image/jpeg,image/png,image/webp'}))
#         super().__init__(*args, **kwargs)

#     def clean(self, data, initial=None):
#         one = super().clean
#         files = data if isinstance(data, (list, tuple)) else [data]
#         return [f for f in (one(d, initial) for d in files) if f]


# def _check_image(f):
#     head = f.read(16)
#     f.seek(0)
#     if not sniff_mime(head.ljust(16, b'\0')):
#         raise forms.ValidationError(f'{f.name}: please choose a JPG, PNG or WebP image.')
#     if f.size > 4 * 1024 * 1024:
#         raise forms.ValidationError(f'{f.name}: each photo must be 4 MB or smaller.')


# class SchoolAdminForm(forms.ModelForm):
#     logo_file = forms.FileField(required=False, label='School logo', widget=forms.FileInput(attrs={'accept': 'image/jpeg,image/png,image/webp'}),
#                                 help_text='Shown on the listing card and profile header. Uploading a new one replaces the old logo.')
#     cover_file = forms.FileField(required=False, label='Cover photo', widget=forms.FileInput(attrs={'accept': 'image/jpeg,image/png,image/webp'}),
#                                  help_text='The big picture on the listing card and at the top of the profile. Uploading a new one replaces the old cover.')
#     gallery_files = MultipleFileField(required=False, label='Gallery photos',
#                                       help_text='Select several files at once. JPG / PNG / WebP, 4 MB each, up to 12 per school. Shown in the Photos section of the profile.')
#     facility_picks = forms.MultipleChoiceField(required=False, label='Facilities', choices=facility_catalog.choices(), widget=forms.CheckboxSelectMultiple,
#                                                help_text='Tick everything the school has. They appear under "Facilities, Activities & Safety" on the profile.')
#     extra_facilities = forms.CharField(required=False, label='Other facilities', help_text='Anything not in the list above, separated by commas.')

#     class Meta:
#         model = m.School
#         fields = '__all__'
#         widgets = {'alumni': JsonRowsWidget(ALUMNI_COLS), 'faqs': JsonRowsWidget(FAQ_COLS)}

#     # one item per line, so a comma inside a sentence never splits it
#     highlights = LinesField(required=False, help_text='One highlight per line.')
#     awards = LinesField(required=False, help_text='One award per line.')
#     documents_required = LinesField(required=False, help_text='One document per line. Empty = the standard list is shown.')
#     documents_optional = LinesField(required=False, help_text='One document per line. Empty = the standard list is shown.')
#     admission_steps = LinesField(required=False, help_text='One step per line. Empty = the standard 4 steps are shown.')

#     def __init__(self, *args, **kwargs):
#         super().__init__(*args, **kwargs)
#         for f in ('id', 'slug'):  # generated automatically when left empty
#             if f in self.fields:
#                 self.fields[f].required = False
#                 self.fields[f].help_text = 'Leave empty: it is created automatically.'
#         if self.instance.pk:
#             self.fields['facility_picks'].initial = [f'{g}|{n}' for g, n in m.Facility.objects.filter(school_id=self.instance.pk, available=True).values_list('group', 'name')]

#     def clean_logo_file(self):
#         f = self.cleaned_data.get('logo_file')
#         if f:
#             _check_image(f)
#         return f

#     def clean_cover_file(self):
#         f = self.cleaned_data.get('cover_file')
#         if f:
#             _check_image(f)
#         return f

#     def clean_gallery_files(self):
#         files = self.cleaned_data.get('gallery_files') or []
#         for f in files:
#             _check_image(f)
#         have = m.Photo.objects.filter(school_id=self.instance.pk, role='gallery').exclude(status='rejected').count() if self.instance.pk else 0
#         if have + len(files) > MAX_GALLERY:
#             raise forms.ValidationError(f'A school can have up to {MAX_GALLERY} gallery photos ({have} already uploaded).')
#         return files


# class OwnerSchoolsInline(admin.TabularInline):
#     """Read-only list of the schools that belong to this owner (open one with the link)."""
#     model = m.School
#     fk_name = 'vendor'
#     extra = 0
#     can_delete = False
#     fields = readonly_fields = ('name', 'branch_name', 'city', 'state', 'status')
#     show_change_link = True
#     verbose_name_plural = 'Schools of this owner'

#     def has_add_permission(self, request, obj=None):
#         return False


# @admin.register(m.SchoolOwner)
# class SchoolOwnerAdmin(Base):
#     """All school owners (vendors) in one place. Admin-only: none of this is exposed on the website."""
#     list_display = ('name', 'email', 'phone', 'designation', 'vendor_name', 'school_names', 'school_count', 'created_at')
#     list_display_links = ('name', 'email')
#     list_filter = ('designation',)
#     search_fields = ('name', 'email', 'phone', 'vendor_name', 'designation', 'schools__name')
#     ordering = ('name',)
#     readonly_fields = ('created_at', 'updated_at')
#     inlines = (OwnerSchoolsInline,)
#     fieldsets = (
#         ('Owner details', {'description': 'Private. Used only inside this admin panel, never on the listing or profile pages.',
#                            'fields': ('name', 'email', 'phone', 'designation', 'vendor_name')}),
#         ('Notes', {'fields': ('notes', 'created_at', 'updated_at')}),
#     )

#     def get_queryset(self, request):
#         return super().get_queryset(request).prefetch_related('schools').distinct()

#     @admin.display(description='Schools')
#     def school_names(self, o):
#         names = [s.name for s in o.schools.all()]
#         if not names:
#             return '-'
#         return ', '.join(names[:3]) + (f' +{len(names) - 3} more' if len(names) > 3 else '')

#     @admin.display(description='No. of schools')
#     def school_count(self, o):
#         return len(o.schools.all())


# @admin.register(m.School)
# class SchoolAdmin(SchoolImportMixin, Base):
#     form = SchoolAdminForm
#     change_form_template = 'admin/core/school/change_form.html'  # turns the sections into tabs
#     list_display = ('id', 'thumb', 'school_title', 'place', 'type', 'owner_col', 'status_badge', 'rating', 'actions_col')
#     list_display_links = ('id', 'thumb', 'school_title')
#     list_filter = ('status', 'type', 'gender', 'state', 'admissions_open', 'hostel', 'verified', 'partner', 'international', 'pin_recommended')
#     search_fields = ('name', 'city', 'area', 'state', 'slug', 'email', 'phone', 'vendor__name', 'vendor__email', 'vendor__vendor_name')
#     ordering = ('id',)
#     raw_id_fields = ('owner', 'institution')

#     class Media:
#         js = ('gg/vendor_pick.js',)
#     readonly_fields = ('created_at', 'updated_at', 'current_images')
#     inlines = (ClassFeeInline, SchoolResultInline, SchoolVideoInline, SchoolResourceInline, FacilityInline, PhotoInline, ReviewInline)
#     actions = ('approve', 'suspend', 'archive', 'feature', 'unfeature', 'pin', 'unpin', 'approve_submission', 'reject_submission')
#     fieldsets = (
#         ('Basic details', {'fields': ('name', 'branch_name', 'is_main_campus', 'type', 'gender', 'classes', 'boards', 'medium', 'session', 'academic_session',
#                                       'categories', 'founded', 'hostel', 'boarding_type', 'affiliation_no', 'school_timing', 'student_count', 'teacher_count',
#                                       'admissions_open', 'international', 'status')}),
#         ('School owner (vendor)', {'description': 'Pick the owner of this school. Not in the list? Press the green + to add a new owner without leaving this form. '
#                                                   'PRIVATE: these details are only visible here in the admin, never on the listing or profile pages.',
#                                    'fields': ('vendor',)}),
#         ('Location & contact', {'fields': ('state', 'city', 'area', 'locality', 'pincode', 'address', 'lat', 'lng', 'phone', 'email', 'website', 'social')}),
#         ('Facilities', {'description': 'Tick the facilities below. Use the table underneath for descriptions, your own items or to remove one.',
#                         'fields': ('facility_picks', 'extra_facilities')}),
#         ('About & highlights', {'fields': ('description', 'about', 'highlights', 'awards', 'languages', 'student_teacher_ratio', 'campus_size')}),
#         ('Admissions info', {'description': 'Shown in Admissions > Documents and > How to apply. Leave empty to use the standard lists.',
#                              'fields': ('documents_required', 'documents_optional', 'admission_steps')}),
#         ('FAQs & alumni', {'description': 'Your own FAQs appear first in the FAQs section; alumni cards appear in Alumni & Top Achievers.',
#                            'fields': ('faqs', 'alumni')}),
#         ('Fees', {'description': 'Class-wise fees are entered in the table below ("Class-wise fees ..."). The range here is filled from that table automatically; type it only if you have no class table.',
#                   'fields': ('fee_min', 'fee_max', 'application_fee')}),
#         ('Photos', {'description': 'Upload here. Photos added by the admin go live immediately on the listing and profile pages.',
#                     'fields': ('current_images', 'logo_file', 'cover_file', 'gallery_files')}),
#         ('Videos, results & ratings (advanced)', {'classes': ('collapse',), 'fields': ('videos', 'results', 'rating_parameters')}),
#         ('Admin & advanced', {'fields': ('id', 'slug', 'owner', 'institution', 'verified', 'partner', 'pin_recommended', 'rating', 'reviews', 'parent_rating', 'views',
#                                          'source_url', 'verification', 'review_note', 'submitted_at', 'created_at', 'updated_at')}),
#     )

#     @admin.display(description='School', ordering='name')
#     def school_title(self, o):
#         return format_html('<b>{}</b>{}', o.name, format_html('<br><small style="color:#64748b">{}</small>', o.branch_name) if o.branch_name else '')

#     @admin.display(description='Owner (vendor)', ordering='vendor__name')
#     def owner_col(self, o):
#         v = o.vendor
#         return format_html('{}<br><small style="color:#64748b">{}</small>', v.name, v.email) if v else '-'

#     def get_queryset(self, request):
#         return super().get_queryset(request).select_related('vendor')

#     @admin.display(description='Where', ordering='city')
#     def place(self, o):
#         return f'{o.city}, {o.state}'

#     @admin.display(description='What do you want to do?')
#     def actions_col(self, o):
#         toggle = ''
#         url = reverse('admin:core_school_toggle', args=[o.pk])
#         if o.status == 'approved':
#             toggle = format_html('<button type="button" class="gg-act hide" data-post="{}" title="Remove from the website without deleting">Hide</button>', url)
#         elif o.status in ('archived', 'suspended'):
#             toggle = format_html('<button type="button" class="gg-act show" data-post="{}" title="Put back on the website">Show</button>', url)
#         return format_html('<span class="gg-rowbtns"><a class="gg-act edit" href="{}">Edit</a>{}<a class="gg-act del" href="{}">Delete</a></span>',
#                            reverse('admin:core_school_change', args=[o.pk]), toggle, reverse('admin:core_school_delete', args=[o.pk]))

#     def get_urls(self):
#         return [path('<path:object_id>/toggle-visibility/', self.admin_site.admin_view(self.toggle_view), name='core_school_toggle')] + super().get_urls()

#     def toggle_view(self, request, object_id):
#         s = self.get_object(request, unquote(object_id))
#         if s is None or not self.has_change_permission(request, s):
#             raise Http404
#         if request.method == 'POST':
#             if s.status == 'approved':
#                 s.status = 'archived'
#                 self.message_user(request, f'"{s.name}" is now HIDDEN from the website. Nothing was deleted; use Show to bring it back.', messages.SUCCESS)
#             elif s.status in ('archived', 'suspended'):
#                 s.status = 'approved'
#                 self.message_user(request, f'"{s.name}" is now VISIBLE on the website.', messages.SUCCESS)
#             else:
#                 self.message_user(request, f'A "{s.status}" school is not live yet. Approve it from the Actions menu on the list.', messages.WARNING)
#             s.save()
#         back = request.META.get('HTTP_REFERER', '')
#         if not (back and url_has_allowed_host_and_scheme(back, {request.get_host()})):
#             back = reverse('admin:core_school_changelist')
#         return HttpResponseRedirect(back)

#     def add_view(self, request, form_url='', extra_context=None):
#         return super().add_view(request, form_url, {**self.guide_context(), **(extra_context or {})})

#     def changelist_view(self, request, extra_context=None):
#         return super().changelist_view(request, {**self.guide_context(), **(extra_context or {})})

#     def change_view(self, request, object_id, form_url='', extra_context=None):
#         extra = dict(extra_context or {}, **self.guide_context())
#         extra.update({'gg_list_url': reverse('admin:core_school_changelist'), 'gg_toggle_url': reverse('admin:core_school_toggle', args=[object_id]),
#                       'gg_delete_url': reverse('admin:core_school_delete', args=[object_id]), 'gg_site_url': conf.FRONTEND_URL.rstrip('/')})
#         return super().change_view(request, object_id, form_url, extra)

#     @admin.display(description='')
#     def thumb(self, o):
#         return format_html('<img src="{}" alt="" style="height:36px;width:54px;object-fit:cover;border-radius:6px" loading="lazy">', o.image or o.logo) if (o.image or o.logo) else '-'

#     @admin.display(description='Currently on the website')
#     def current_images(self, o):
#         if not o.pk:
#             return 'Nothing uploaded yet: save the school once, or just choose files below and save.'
#         items = [('Logo', o.logo), ('Cover', o.image)] + [(f'Gallery {i + 1}', u) for i, u in enumerate(o.gallery or [])]
#         items = [(label, u) for label, u in items if u]
#         if not items:
#             return 'No photos yet.'
#         return format_html('<div class="gg-thumbs">{}</div>', format_html_join('', '<figure><img src="{}" alt="" loading="lazy"><figcaption>{}</figcaption></figure>',
#                                                                               ((u, label) for label, u in items)))

#     def save_model(self, request, obj, form, change):
#         if not change:
#             if obj.id is None:
#                 obj.id = m.Counter.next('school')
#             if not obj.slug:
#                 base = slug_for(' '.join(x for x in (obj.name, obj.branch_name) if x), obj.area, obj.city)
#                 obj.slug = base if not m.School.objects.filter(slug=base).exists() else f'{base}-{obj.id}'
#         super().save_model(request, obj, form, change)

#     def save_related(self, request, form, formsets, change):
#         super().save_related(request, form, formsets, change)  # facility / photo / review rows (edits and deletes)
#         school, d = form.instance, form.cleaned_data
#         uploads = [('logo', d.get('logo_file')), ('cover', d.get('cover_file'))] + [('gallery', f) for f in d.get('gallery_files') or []]
#         done = 0
#         for role, f in uploads:
#             if not f:
#                 continue
#             try:
#                 add_photo_file(school.pk, None, role, f)
#                 done += 1
#             except ApiError as e:
#                 self.message_user(request, e.message, messages.ERROR)
#         sync_facilities(school.pk, d.get('facility_picks'), d.get('extra_facilities', ''))
#         # keep the card / filter fee range in step with the class-wise fee rows
#         fees = [f for f in school.class_fees.values_list('annual_fee', flat=True) if f and f > 0]
#         if fees:
#             school.fee_min, school.fee_max = min(fees), max(fees)
#             school.save(update_fields=['fee_min', 'fee_max', 'fee_label'])
#         sync_school_images(school.pk)  # picks up edits made in the photos table (hide / order / role) and deletions
#         if done:
#             self.message_user(request, f'{done} photo(s) uploaded and now visible on the listing and profile pages.', messages.SUCCESS)

#     @admin.display(description='status', ordering='status')
#     def status_badge(self, o):
#         return badge(o.status)

#     def _set(self, request, qs, **kw):
#         n = 0
#         for s in qs:
#             for k, v in kw.items():
#                 setattr(s, k, v)
#             s.save()
#             n += 1
#         self.message_user(request, f'Updated {n} school(s).')

#     @admin.action(description='Set status: approved (live)')
#     def approve(self, request, qs): self._set(request, qs, status='approved')

#     @admin.action(description='Set status: suspended')
#     def suspend(self, request, qs): self._set(request, qs, status='suspended')

#     @admin.action(description='Set status: archived')
#     def archive(self, request, qs): self._set(request, qs, status='archived')

#     @admin.action(description='Show in Featured (home page)')
#     def feature(self, request, qs): self._set(request, qs, partner=True)

#     @admin.action(description='Remove from Featured')
#     def unfeature(self, request, qs): self._set(request, qs, partner=False)

#     @admin.action(description='Pin first in Recommended')
#     def pin(self, request, qs): self._set(request, qs, pin_recommended=True)

#     @admin.action(description='Unpin from Recommended')
#     def unpin(self, request, qs): self._set(request, qs, pin_recommended=False)

#     @admin.action(description='Review: APPROVE submitted listings (emails the owner)')
#     def approve_submission(self, request, qs):
#         run(self, request, qs, lambda s: review_listing(s, 'approved', None, '', request), 'Approved')

#     @admin.action(description='Review: REJECT submitted listings (emails the owner)')
#     def reject_submission(self, request, qs):
#         run(self, request, qs, lambda s: review_listing(s, 'rejected', None, 'Rejected by the admin. Please review and resubmit.', request), 'Rejected')


# @admin.register(m.Review)
# class ReviewAdmin(Base):
#     list_display = ('id', 'school', 'author', 'role', 'rating', 'status_badge', 'verified', 'helpful', 'reviewed_on')
#     list_filter = ('status', 'verified', 'role', 'rating')
#     search_fields = ('author', 'title', 'text', 'school__name')
#     date_hierarchy = 'reviewed_on'
#     raw_id_fields = ('school',)
#     ordering = ('-reviewed_on',)
#     actions = ('publish', 'hide', 'delete_selected')

#     @admin.display(description='status', ordering='status')
#     def status_badge(self, o):
#         return badge(o.status)

#     @admin.action(description='Publish selected reviews')
#     def publish(self, request, qs): self.message_user(request, f'Published {qs.update(status="published")} review(s).')

#     @admin.action(description='Hide selected reviews')
#     def hide(self, request, qs): self.message_user(request, f'Hidden {qs.update(status="hidden")} review(s).')


# @admin.register(m.Facility)
# class FacilityAdmin(Base):
#     list_display = ('id', 'school', 'group', 'name', 'available', 'sort_order')
#     list_filter = ('group', 'available')
#     search_fields = ('name', 'description', 'school__name')
#     raw_id_fields = ('school',)


# @admin.register(m.Photo)
# class PhotoAdmin(Base):
#     list_display = ('id', 'preview', 'school', 'category', 'role', 'status_badge', 'is_cover', 'sort_order', 'created_at')
#     list_filter = ('status', 'category', 'role', 'is_cover')
#     search_fields = ('caption', 'url', 'school__name')
#     raw_id_fields = ('school', 'owner')
#     actions = ('approve', 'reject')

#     @admin.display(description='photo')
#     def preview(self, o):
#         return format_html('<img src="{}" style="height:44px;border-radius:6px" loading="lazy">', o.url)

#     def save_model(self, request, obj, form, change):
#         super().save_model(request, obj, form, change)
#         sync_school_images(obj.school_id)  # approved = visible on profile/listing; other status = hidden

#     @admin.display(description='status', ordering='status')
#     def status_badge(self, o):
#         return badge(o.status)

#     @admin.action(description='Approve selected photos (makes them live, notifies owner)')
#     def approve(self, request, qs): run(self, request, qs, lambda p: review_photo(p, 'approved', None, '', request), 'Approved')

#     @admin.action(description='Reject selected photos (notifies owner)')
#     def reject(self, request, qs): run(self, request, qs, lambda p: review_photo(p, 'rejected', None, 'Rejected by the admin.', request), 'Rejected')


# @admin.register(m.SchoolRegistration)
# class SchoolRegistrationAdmin(Base):
#     list_display = ('school_name', 'school_type', 'city', 'state', 'owner_name', 'owner_email', 'status_badge', 'verified', 'created_at')
#     list_filter = ('status', 'verified', 'school_type', 'state', 'email_verified', 'phone_verified')
#     search_fields = ('school_name', 'owner_name', 'owner_email', 'school_email', 'city')
#     date_hierarchy = 'created_at'
#     raw_id_fields = ('owner', 'reviewed_by', 'school')
#     actions = ('approve', 'reject', 'request_info', 'suspend', 'keep_pending')

#     @admin.display(description='status', ordering='status')
#     def status_badge(self, o):
#         return badge(o.status)

#     def _decide(self, request, qs, decision, reason, label):
#         run(self, request, qs, lambda r: decide_registration(r, decision, None, reason, request), label)

#     @admin.action(description='APPROVE (creates the school, emails the owner who can then sign in)')
#     def approve(self, request, qs): self._decide(request, qs, 'approved', None, 'Approved')

#     @admin.action(description='REJECT (signs the owner out, emails them)')
#     def reject(self, request, qs): self._decide(request, qs, 'rejected', 'Not approved by the admin.', 'Rejected')

#     @admin.action(description='Ask for more information')
#     def request_info(self, request, qs): self._decide(request, qs, 'info_requested', 'Please send more information about your school.', 'Asked')

#     @admin.action(description='SUSPEND (hides the school, signs the owner out)')
#     def suspend(self, request, qs): self._decide(request, qs, 'suspended', 'Suspended by the admin.', 'Suspended')

#     @admin.action(description='Keep pending')
#     def keep_pending(self, request, qs): self._decide(request, qs, 'pending', '', 'Moved to pending')


# @admin.register(m.Enquiry)
# class EnquiryAdmin(Base):
#     list_display = ('parent_name', 'phone', 'school', 'class_applying', 'status_badge', 'created_at')
#     list_filter = ('status', 'class_applying')
#     search_fields = ('parent_name', 'phone', 'email', 'school__name', 'message')
#     date_hierarchy = 'created_at'
#     raw_id_fields = ('school',)
#     actions = ('contacted', 'closed')

#     @admin.display(description='status', ordering='status')
#     def status_badge(self, o):
#         return badge(o.status)

#     @admin.action(description='Mark contacted')
#     def contacted(self, request, qs): self.message_user(request, f'{qs.update(status="contacted")} updated.')

#     @admin.action(description='Mark closed')
#     def closed(self, request, qs): self.message_user(request, f'{qs.update(status="closed")} updated.')


# @admin.register(m.Notification)
# class NotificationAdmin(Base):
#     list_display = ('title', 'user', 'type', 'read_at', 'created_at')
#     list_filter = ('type',)
#     search_fields = ('title', 'body', 'user__email')
#     raw_id_fields = ('user',)


# @admin.register(m.Institution)
# class InstitutionAdmin(Base):
#     list_display = ('name', 'trust_name', 'owner', 'founded_year', 'created_at')
#     search_fields = ('name', 'trust_name', 'owner__email')
#     raw_id_fields = ('owner',)


# @admin.register(m.AuditLog)
# class AuditLogAdmin(Base):
#     list_display = ('created_at', 'action', 'actor', 'target_type', 'target_id', 'ip')
#     list_filter = ('action', 'target_type', 'actor')   # filter by actor, entity, date
#     search_fields = ('action', 'target_id', 'actor__email', 'meta')
#     raw_id_fields = ('actor',)
#     date_hierarchy = 'created_at'


# @admin.register(m.RefreshSession)
# class RefreshSessionAdmin(Base):
#     list_display = ('user', 'family_id', 'expires_at', 'revoked_at', 'ip', 'created_at')
#     list_filter = ('revoked_at',)
#     search_fields = ('user__email', 'ip', 'family_id')
#     raw_id_fields = ('user',)
#     exclude = ('token_hash',)


# @admin.register(m.SignupVerification)
# class SignupVerificationAdmin(Base):
#     list_display = ('target', 'channel', 'attempts', 'verified_at', 'consumed_at', 'expires_at', 'created_at')
#     list_filter = ('channel',)
#     search_fields = ('target', 'ip')
#     exclude = ('code_hash',)


# @admin.register(m.Captcha)
# class CaptchaAdmin(Base):
#     list_display = ('cid', 'expires_at', 'used_at', 'created_at')
#     search_fields = ('cid',)
#     exclude = ('answer_hash',)


# @admin.register(m.Counter)
# class CounterAdmin(Base):
#     list_display = ('key', 'seq')


# class HomeSectionItemInline(admin.TabularInline):
#     model = m.HomeSectionItem
#     extra = 1
#     fields = ('school', 'sort_order')
#     raw_id_fields = ('school',)
#     ordering = ('sort_order',)


# STANDARD_SECTIONS = [('featured', 'Featured schools', 10), ('recommended', 'Recommended for you', 20), ('rankings', 'Top ranked schools', 30)]


# @admin.register(m.HomeSection)
# class HomeSectionAdmin(Base):
#     """Home sections manager: add / remove / reorder schools, schedule start and end dates, rename, switch on/off.
#     A section that is off, outside its dates or empty makes the website use its automatic rules instead."""
#     list_display = ('title', 'key', 'sort_order', 'is_active', 'live', 'start_at', 'end_at', 'school_count')
#     list_editable = ('sort_order', 'is_active')
#     list_filter = ('is_active',)
#     search_fields = ('title', 'key')
#     inlines = (HomeSectionItemInline,)
#     change_list_template = 'admin/core/homesection/change_list.html'

#     def get_urls(self):
#         return [path('seed/', self.admin_site.admin_view(self.seed_view), name='core_homesection_seed')] + super().get_urls()

#     def seed_view(self, request):
#         if request.method == 'POST' and self.has_add_permission(request):
#             made = 0
#             for key, title, order in STANDARD_SECTIONS:
#                 _, c = m.HomeSection.objects.get_or_create(key=key, defaults={'title': title, 'sort_order': order})
#                 made += c
#             self.message_user(request, f'{made} standard section(s) created. Open one and add schools; the website updates within a minute.', messages.SUCCESS)
#         return HttpResponseRedirect(reverse('admin:core_homesection_changelist'))

#     def changelist_view(self, request, extra_context=None):
#         return super().changelist_view(request, {'gg_seed_url': reverse('admin:core_homesection_seed'), **(extra_context or {})})

#     @admin.display(boolean=True, description='live now')
#     def live(self, o): return o.is_live()

#     @admin.display(description='schools')
#     def school_count(self, o): return o.items.count()


# @admin.register(m.ImportBatch)
# class ImportBatchAdmin(Base):
#     list_display = ('id', 'created_at', 'by', 'filename', 'created', 'updated_count', 'skipped', 'undone_at')
#     readonly_fields = [f.name for f in m.ImportBatch._meta.fields]

#     def has_add_permission(self, request): return False

#     def has_change_permission(self, request, obj=None): return False


# @admin.register(m.SiteSetting)
# class SiteSettingAdmin(Base):
#     list_display = ('key', 'value', 'note')
#     search_fields = ('key',)


# # Modern look & feel (Tailwind + React templates in backend/templates/admin/). Must stay last.
# from . import admin_site  # noqa: E402
# from . import admin_panel  # noqa: E402
# admin_panel.install(admin.site)
# admin_site.install(admin.site)


# class PaymentInline(admin.TabularInline):
#     model = m.Payment
#     extra = 0
#     can_delete = False
#     fields = ('receipt_no', 'transaction_id', 'amount', 'method', 'status', 'paid_at')
#     readonly_fields = fields


# class AdmissionFileInline(admin.TabularInline):
#     model = m.AdmissionFile
#     extra = 0
#     fields = ('kind', 'file_name', 'content_type', 'size', 'preview')
#     readonly_fields = ('kind', 'file_name', 'content_type', 'size', 'preview')
#     can_delete = True
#     show_change_link = False

#     def has_add_permission(self, request, obj=None):
#         return False

#     @admin.display(description='Preview')
#     def preview(self, f):
#         if not f.pk:
#             return '-'
#         if f.content_type.startswith('image/'):
#             return format_html('<a href="/api/admissions/{}/files/{}" target="_blank">open</a>', f.admission_id, f.pk)
#         return format_html('<a href="/api/admissions/{}/files/{}" target="_blank">open PDF</a>', f.admission_id, f.pk)


# @admin.register(m.Admission)
# class AdmissionAdmin(Base):
#     """Super admin: who applied for admission, for which student, in which school, paid or not."""
#     list_display = ('reference', 'created_at', 'student_name', 'class_applying', 'parent', 'parent_contact', 'school_name', 'school_city', 'school_owner',
#                     'status_badge', 'fee_amount', 'payment_badge')
#     list_display_links = ('reference', 'student_name')
#     list_filter = ('status', 'payment_status', 'class_applying', 'school__state', 'school__city', 'school__type', 'created_at')
#     search_fields = ('reference', 'slug', 'student_name', 'guardian_name', 'phone', 'email', 'applicant__email', 'school__name', 'school__city', 'school__owner__email')
#     raw_id_fields = ('school', 'applicant')
#     readonly_fields = ('reference', 'slug', 'track_link', 'school_summary', 'parent_account', 'paid_at', 'created_at', 'updated_at')
#     date_hierarchy = 'created_at'
#     list_select_related = ('school', 'school__owner', 'applicant')
#     fieldsets = (
#         ('Application', {'fields': ('reference', 'status', 'review_note', 'track_link', 'created_at', 'updated_at')}),
#         ('School applied to', {'fields': ('school_summary', 'school', 'class_applying', 'session')}),
#         ('Student', {'fields': ('student_name', 'dob', 'gender', 'previous_school')}),
#         ('Parent or guardian', {'fields': ('parent_account', 'applicant', 'guardian_name', 'relation', 'phone', 'email', 'address', 'message')}),
#         ('Application fee', {'fields': ('fee_amount', 'payment_status', 'paid_at')}),
#         ('Technical', {'classes': ('collapse',), 'fields': ('slug',)}),
#     )
#     inlines = [AdmissionFileInline, PaymentInline]
#     actions = ['export_csv', 'resend_details']

#     @admin.action(description='Email the full admission + payment details again (student, school and admins)')
#     def resend_details(self, request, qs):
#         from .admission_mail import send_application_mails, send_payment_mails
#         n = 0
#         for a in qs.select_related('school', 'applicant'):
#             send_application_mails(a)
#             p = a.payments.filter(status='success').order_by('-paid_at').first()
#             if p:
#                 send_payment_mails(a, p)
#             n += 1
#         self.message_user(request, f'Emails sent for {n} application(s).')

#     @admin.display(description='Parent (account)', ordering='applicant__email')
#     def parent(self, a):
#         return f'{a.applicant.first_name} {a.applicant.last_name} <{a.applicant.email}>'

#     @admin.display(description='Phone')
#     def parent_contact(self, a):
#         return a.phone

#     @admin.display(description='School', ordering='school__name')
#     def school_name(self, a):
#         return f'{a.school.name}{f" ({a.school.branch_name})" if a.school.branch_name else ""}'

#     @admin.display(description='City', ordering='school__city')
#     def school_city(self, a):
#         return f'{a.school.city}, {a.school.state}'

#     @admin.display(description='School owner')
#     def school_owner(self, a):
#         o = a.school.owner
#         return o.email if o else '-'

#     @admin.display(description='Status', ordering='status')
#     def status_badge(self, a):
#         return badge(a.status)

#     @admin.display(description='Payment', ordering='payment_status')
#     def payment_badge(self, a):
#         c = {'paid': '#15803d', 'unpaid': '#b45309'}.get(a.payment_status, '#64748b')
#         return format_html('<span style="background:{}1a;color:{};padding:2px 10px;border-radius:999px;font-weight:600;font-size:12px">{}</span>', c, c, a.payment_status)

#     @admin.display(description='School details')
#     def school_summary(self, a):
#         s, o = a.school, a.school.owner
#         return format_html('<b>{}</b>{}<br>{}, {} · {}<br>Owner: {}', s.name, f' ({s.branch_name})' if s.branch_name else '', s.city, s.state, s.type, o.email if o else 'no owner')

#     @admin.display(description='Parent account')
#     def parent_account(self, a):
#         u = a.applicant
#         return format_html('<b>{} {}</b><br>{} · {}', u.first_name, u.last_name, u.email, u.phone or 'no phone')

#     @admin.display(description='Public tracking URL')
#     def track_link(self, a):
#         from . import conf
#         return format_html('<a href="{0}/admissions/track/{1}" target="_blank">{0}/admissions/track/{1}</a>', conf.FRONTEND_URL, a.slug) if a.slug else '-'

#     @admin.action(description='Download selected as CSV')
#     def export_csv(self, request, queryset):
#         import csv
#         from django.http import HttpResponse
#         resp = HttpResponse(content_type='text/csv')
#         resp['Content-Disposition'] = 'attachment; filename="admissions.csv"'
#         w = csv.writer(resp)
#         w.writerow(['Reference', 'Date', 'Student', 'Class', 'Parent', 'Parent email', 'Phone', 'School', 'City', 'State', 'Status', 'Fee', 'Payment'])
#         for a in queryset.select_related('school', 'applicant'):
#             w.writerow([a.reference, a.created_at.strftime('%Y-%m-%d'), a.student_name, a.class_applying, a.guardian_name, a.applicant.email, a.phone,
#                         a.school.name, a.school.city, a.school.state, a.status, a.fee_amount, a.payment_status])
#         return resp


# @admin.register(m.Payment)
# class PaymentAdmin(Base):
#     list_display = ('receipt_no', 'paid_at', 'admission', 'amount', 'method', 'status', 'transaction_id')
#     list_filter = ('status', 'method', 'paid_at')
#     search_fields = ('receipt_no', 'transaction_id', 'admission__reference', 'admission__student_name', 'admission__school__name')
#     raw_id_fields = ('admission',)
#     date_hierarchy = 'paid_at'


# @admin.register(m.AdmissionFile)
# class AdmissionFileAdmin(Base):
#     list_display = ('file_name', 'kind', 'content_type', 'size', 'admission', 'created_at')
#     fieldsets = (('File', {'fields': ('admission', 'kind', 'file_name', 'content_type', 'size')}),)
#     list_filter = ('kind', 'content_type')
#     search_fields = ('file_name', 'admission__reference', 'admission__student_name')
#     raw_id_fields = ('admission',)
#     exclude = ('data',)


# @admin.register(m.StoredImage)
# class StoredImageAdmin(Base):
#     list_display = ('file_name', 'content_type', 'size', 'folder', 'created_at')
#     search_fields = ('file_name', 'folder')
#     exclude = ('data',)






# # ----------------------------------------------------------------------------- SEO management
# from .admin_seo import SeoManagerMixin  # noqa: E402


# @admin.register(m.SeoSetting)
# class SeoSettingAdmin(SeoManagerMixin, Base):
#     """The page itself lives at manager/ (Admin > SEO Management > Dynamic Metadata). This list is the raw table, read-only."""
#     list_display = ('school', 'title_override_enabled', 'description_override_enabled', 'updated_by', 'updated_at')
#     list_filter = ('title_override_enabled', 'description_override_enabled')
#     search_fields = ('school__name', 'school__slug', 'title_override', 'description_override')
#     raw_id_fields = ('school',)

#     def has_change_permission(self, request, obj=None):
#         return request.user.is_active and request.user.has_perm('core.change_seosetting')

#     def has_delete_permission(self, request, obj=None):
#         return False


# @admin.register(m.SeoTemplate)
# class SeoTemplateAdmin(Base):
#     list_display = ('name', 'page_type', 'is_default', 'active', 'priority', 'updated_by', 'updated_at')
#     list_filter = ('is_default', 'active', 'page_type')
#     search_fields = ('name', 'title_template', 'description_template')

#     def has_add_permission(self, request):
#         return False  # templates are created in the visual editor (it validates variables and records history)

#     def has_change_permission(self, request, obj=None):
#         return False

#     def has_delete_permission(self, request, obj=None):
#         return False


# @admin.register(m.SeoVersion)
# class SeoVersionAdmin(Base):
#     list_display = ('created_at', 'actor', 'kind', 'action', 'school', 'template', 'batch_id')
#     list_filter = ('kind', 'action')
#     search_fields = ('actor', 'school__name', 'template__name', 'batch_id')
#     date_hierarchy = 'created_at'
#     raw_id_fields = ('school', 'template')

#     def has_add_permission(self, request):
#         return False

#     def has_change_permission(self, request, obj=None):
#         return False

#     def has_delete_permission(self, request, obj=None):
#         return False


# @admin.register(m.SlugRedirect)
# class SlugRedirectAdmin(Base):
#     """Old school URLs that redirect to the current one (created automatically when a slug changes)."""
#     list_display = ('old_slug', 'school', 'created_at')
#     search_fields = ('old_slug', 'school__name', 'school__slug')
#     raw_id_fields = ('school',)








# """Django Admin: every migrated collection is visible and manageable. 50 rows per page, search and filters on each."""
# from django import forms
# from django.contrib.admin.utils import unquote
# from django.http import Http404, HttpResponseRedirect
# from django.urls import path, reverse
# from django.utils.http import url_has_allowed_host_and_scheme
# from django.contrib import admin

# from . import models as m

# admin.site.site_header = 'GurukulGateway Admin'
# admin.site.site_title = 'GurukulGateway'


# class Base(admin.ModelAdmin):
#     list_per_page = 50
#     list_max_show_all = 500
#     show_full_result_count = True
#     save_on_top = True


# from django.contrib import messages
# from django.utils import timezone
# from django.utils.html import format_html, format_html_join

# from . import conf, facility_catalog
# from .errors import ApiError
# from .helpers import slug_for
# from .panel_services import decide_registration, review_listing, review_photo
# from .photo_service import MAX_GALLERY, add_photo_file, sniff_mime, sync_facilities, sync_school_images

# admin.site.index_title = 'Schools, owners and moderation'

# COLORS = {'approved': '#15803d', 'published': '#15803d', 'active': '#15803d', 'contacted': '#15803d', 'pending': '#b45309', 'new': '#1d4ed8',
#           'draft': '#64748b', 'info_requested': '#b45309', 'rejected': '#b91c1c', 'suspended': '#b91c1c', 'hidden': '#64748b', 'archived': '#64748b',
#           'deleted': '#b91c1c', 'closed': '#64748b'}


# def badge(value):
#     c = COLORS.get(value, '#334155')
#     return format_html('<span style="background:{}1a;color:{};padding:2px 10px;border-radius:999px;font-weight:600;font-size:12px">{}</span>', c, c, value)


# def run(modeladmin, request, queryset, fn, ok_msg):
#     """Runs fn(obj) on each selected row; one bad row never stops the rest."""
#     good = 0
#     for obj in queryset:
#         try:
#             fn(obj)
#             good += 1
#         except ApiError as e:
#             modeladmin.message_user(request, f'{obj}: {e.message}', messages.WARNING)
#     if good:
#         modeladmin.message_user(request, f'{ok_msg}: {good}', messages.SUCCESS)


# class FacilityInline(admin.TabularInline):
#     """Edit / remove one facility, add a custom one, or change its description (the check-boxes above add the common ones)."""
#     model = m.Facility
#     extra = 0
#     verbose_name_plural = 'Facility details: edit, add your own, or tick DELETE to remove'
#     fields = ('group', 'name', 'description', 'available', 'sort_order')
#     show_change_link = True


# class PhotoInline(admin.TabularInline):
#     """Every uploaded photo of the school. Edit caption / category / order, change status to hide it from the website
#     (approved = visible on profile and listing), or tick DELETE. New photos are added with the upload boxes above."""
#     model = m.Photo
#     extra = 0
#     verbose_name_plural = 'Uploaded photos: edit, hide (status) or tick DELETE to remove'
#     fields = ('preview', 'caption', 'category', 'role', 'status', 'sort_order')
#     readonly_fields = ('preview',)
#     show_change_link = True

#     def has_add_permission(self, request, obj=None):
#         return False

#     @admin.display(description='Photo')
#     def preview(self, o):
#         return format_html('<img src="{}" alt="" style="height:64px;border-radius:8px;border:1px solid #e5e9f2" loading="lazy">', o.url) if o.pk else '-'


# class ClassFeeInline(admin.TabularInline):
#     """Admissions, Fee Structure and Age criteria on the profile page: ONE ROW PER CLASS.
#     Add a row per class (Nursery, LKG ... Class 12). Edit the numbers, or tick DELETE to remove a row."""
#     model = m.ClassFee
#     extra = 3
#     fields = ('session', 'class_name', 'annual_fee', 'monthly_fee', 'apply_by', 'admissions_open', 'min_age', 'age_as_on', 'sort_order')
#     verbose_name = 'class fee'
#     verbose_name_plural = 'Class fees & admissions'


# class SchoolResultInline(admin.TabularInline):
#     model = m.SchoolResult
#     extra = 1
#     fields = ('year', 'board', 'level', 'pass_percent', 'distinction', 'top_score')
#     verbose_name_plural = 'School results'


# class SchoolVideoInline(admin.TabularInline):
#     model = m.SchoolVideo
#     extra = 1
#     fields = ('title', 'youtube_id', 'sort_order')
#     verbose_name_plural = 'Videos'


# class SchoolResourceInline(admin.TabularInline):
#     model = m.SchoolResource
#     extra = 1
#     fields = ('title', 'description', 'url', 'sort_order')
#     verbose_name_plural = 'Academic resources'


# class ReviewInline(admin.TabularInline):
#     model = m.Review
#     extra = 0
#     fields = ('author', 'rating', 'status', 'verified')
#     show_change_link = True


# @admin.register(m.User)
# class UserAdmin(Base):
#     list_display = ('email', 'first_name', 'last_name', 'role', 'status_badge', 'email_verified', 'phone_verified', 'last_login_at', 'created_at')
#     list_filter = ('role', 'status', 'email_verified', 'phone_verified')
#     search_fields = ('email', 'first_name', 'last_name', 'phone', 'id')
#     ordering = ('-created_at',)
#     exclude = ('password_hash',)  # hashes are never shown or edited here
#     readonly_fields = ('id', 'created_at', 'updated_at', 'last_login_at')
#     actions = ('suspend', 'activate')

#     @admin.display(description='status', ordering='status')
#     def status_badge(self, o):
#         return badge(o.status)

#     @admin.action(description='Suspend selected users (signs them out everywhere)')
#     def suspend(self, request, qs):
#         from .auth import revoke_all_sessions
#         n = 0
#         for u in qs.exclude(role='admin'):
#             u.status = 'suspended'
#             u.save()
#             revoke_all_sessions(u.pk)
#             n += 1
#         self.message_user(request, f'Suspended {n} user(s). Admin accounts are skipped on purpose.')

#     @admin.action(description='Activate selected users')
#     def activate(self, request, qs):
#         self.message_user(request, f'Activated {qs.update(status="active", updated_at=timezone.now())} user(s).')


# class MultipleFileInput(forms.FileInput):
#     allow_multiple_selected = True


# class MultipleFileField(forms.FileField):
#     """Lets the admin pick several gallery photos at once."""
#     def __init__(self, *args, **kwargs):
#         kwargs.setdefault('widget', MultipleFileInput(attrs={'accept': 'image/jpeg,image/png,image/webp'}))
#         super().__init__(*args, **kwargs)

#     def clean(self, data, initial=None):
#         one = super().clean
#         files = data if isinstance(data, (list, tuple)) else [data]
#         return [f for f in (one(d, initial) for d in files) if f]


# def _check_image(f):
#     head = f.read(16)
#     f.seek(0)
#     if not sniff_mime(head.ljust(16, b'\0')):
#         raise forms.ValidationError(f'{f.name}: please choose a JPG, PNG or WebP image.')
#     if f.size > 4 * 1024 * 1024:
#         raise forms.ValidationError(f'{f.name}: each photo must be 4 MB or smaller.')


# class SchoolAdminForm(forms.ModelForm):
#     logo_file = forms.FileField(required=False, label='School logo', widget=forms.FileInput(attrs={'accept': 'image/jpeg,image/png,image/webp'}),
#                                 help_text='Shown on the listing card and profile header. Uploading a new one replaces the old logo.')
#     cover_file = forms.FileField(required=False, label='Cover photo', widget=forms.FileInput(attrs={'accept': 'image/jpeg,image/png,image/webp'}),
#                                  help_text='The big picture on the listing card and at the top of the profile. Uploading a new one replaces the old cover.')
#     gallery_files = MultipleFileField(required=False, label='Gallery photos',
#                                       help_text='Select several files at once. JPG / PNG / WebP, 4 MB each, up to 12 per school. Shown in the Photos section of the profile.')
#     facility_picks = forms.MultipleChoiceField(required=False, label='Facilities', choices=facility_catalog.choices(), widget=forms.CheckboxSelectMultiple,
#                                                help_text='Tick everything the school has. They appear under "Facilities, Activities & Safety" on the profile.')
#     extra_facilities = forms.CharField(required=False, label='Other facilities', help_text='Anything not in the list above, separated by commas.')

#     class Meta:
#         model = m.School
#         fields = '__all__'

#     def __init__(self, *args, **kwargs):
#         super().__init__(*args, **kwargs)
#         for f in ('id', 'slug'):  # generated automatically when left empty
#             if f in self.fields:
#                 self.fields[f].required = False
#                 self.fields[f].help_text = 'Leave empty: it is created automatically.'
#         if self.instance.pk:
#             self.fields['facility_picks'].initial = [f'{g}|{n}' for g, n in m.Facility.objects.filter(school_id=self.instance.pk, available=True).values_list('group', 'name')]

#     def clean_logo_file(self):
#         f = self.cleaned_data.get('logo_file')
#         if f:
#             _check_image(f)
#         return f

#     def clean_cover_file(self):
#         f = self.cleaned_data.get('cover_file')
#         if f:
#             _check_image(f)
#         return f

#     def clean_gallery_files(self):
#         files = self.cleaned_data.get('gallery_files') or []
#         for f in files:
#             _check_image(f)
#         have = m.Photo.objects.filter(school_id=self.instance.pk, role='gallery').exclude(status='rejected').count() if self.instance.pk else 0
#         if have + len(files) > MAX_GALLERY:
#             raise forms.ValidationError(f'A school can have up to {MAX_GALLERY} gallery photos ({have} already uploaded).')
#         return files


# @admin.register(m.School)
# class SchoolAdmin(Base):
#     form = SchoolAdminForm
#     change_form_template = 'admin/core/school/change_form.html'  # turns the sections into tabs
#     list_display = ('id', 'thumb', 'school_title', 'place', 'type', 'status_badge', 'rating', 'actions_col')
#     list_display_links = ('id', 'thumb', 'school_title')
#     list_filter = ('status', 'type', 'gender', 'state', 'admissions_open', 'hostel', 'verified', 'partner', 'international', 'pin_recommended')
#     search_fields = ('name', 'city', 'area', 'state', 'slug', 'email', 'phone')
#     ordering = ('id',)
#     raw_id_fields = ('owner', 'institution')
#     readonly_fields = ('created_at', 'updated_at', 'current_images')
#     inlines = (ClassFeeInline, SchoolResultInline, SchoolVideoInline, SchoolResourceInline, FacilityInline, PhotoInline, ReviewInline)
#     actions = ('approve', 'suspend', 'archive', 'feature', 'unfeature', 'pin', 'unpin', 'approve_submission', 'reject_submission')
#     fieldsets = (
#         ('Basic details', {'fields': ('name', 'branch_name', 'is_main_campus', 'type', 'gender', 'classes', 'boards', 'medium', 'session', 'academic_session',
#                                       'categories', 'founded', 'hostel', 'boarding_type', 'admissions_open', 'international', 'status')}),
#         ('Location & contact', {'fields': ('state', 'city', 'area', 'address', 'lat', 'lng', 'phone', 'email', 'website')}),
#         ('Facilities', {'description': 'Tick the facilities below. Use the table underneath for descriptions, your own items or to remove one.',
#                         'fields': ('facility_picks', 'extra_facilities')}),
#         ('About & highlights', {'fields': ('description', 'highlights', 'awards', 'languages', 'student_teacher_ratio', 'campus_size')}),
#         ('Fees', {'description': 'Class-wise fees are entered in the table below ("Class-wise fees ..."). The range here is filled from that table automatically; type it only if you have no class table.',
#                   'fields': ('fee_min', 'fee_max', 'application_fee')}),
#         ('Photos', {'description': 'Upload here. Photos added by the admin go live immediately on the listing and profile pages.',
#                     'fields': ('current_images', 'logo_file', 'cover_file', 'gallery_files')}),
#         ('Videos, alumni & results', {'classes': ('collapse',), 'fields': ('videos', 'alumni', 'results', 'rating_parameters')}),
#         ('Admin & advanced', {'fields': ('id', 'slug', 'owner', 'institution', 'verified', 'partner', 'pin_recommended', 'rating', 'reviews', 'parent_rating', 'views',
#                                          'source_url', 'verification', 'review_note', 'submitted_at', 'created_at', 'updated_at')}),
#     )

#     @admin.display(description='School', ordering='name')
#     def school_title(self, o):
#         return format_html('<b>{}</b>{}', o.name, format_html('<br><small style="color:#64748b">{}</small>', o.branch_name) if o.branch_name else '')

#     @admin.display(description='Where', ordering='city')
#     def place(self, o):
#         return f'{o.city}, {o.state}'

#     @admin.display(description='What do you want to do?')
#     def actions_col(self, o):
#         toggle = ''
#         url = reverse('admin:core_school_toggle', args=[o.pk])
#         if o.status == 'approved':
#             toggle = format_html('<button type="button" class="gg-act hide" data-post="{}" title="Remove from the website without deleting">Hide</button>', url)
#         elif o.status in ('archived', 'suspended'):
#             toggle = format_html('<button type="button" class="gg-act show" data-post="{}" title="Put back on the website">Show</button>', url)
#         return format_html('<span class="gg-rowbtns"><a class="gg-act edit" href="{}">Edit</a>{}<a class="gg-act del" href="{}">Delete</a></span>',
#                            reverse('admin:core_school_change', args=[o.pk]), toggle, reverse('admin:core_school_delete', args=[o.pk]))

#     def get_urls(self):
#         return [path('<path:object_id>/toggle-visibility/', self.admin_site.admin_view(self.toggle_view), name='core_school_toggle')] + super().get_urls()

#     def toggle_view(self, request, object_id):
#         s = self.get_object(request, unquote(object_id))
#         if s is None or not self.has_change_permission(request, s):
#             raise Http404
#         if request.method == 'POST':
#             if s.status == 'approved':
#                 s.status = 'archived'
#                 self.message_user(request, f'"{s.name}" is now HIDDEN from the website. Nothing was deleted; use Show to bring it back.', messages.SUCCESS)
#             elif s.status in ('archived', 'suspended'):
#                 s.status = 'approved'
#                 self.message_user(request, f'"{s.name}" is now VISIBLE on the website.', messages.SUCCESS)
#             else:
#                 self.message_user(request, f'A "{s.status}" school is not live yet. Approve it from the Actions menu on the list.', messages.WARNING)
#             s.save()
#         back = request.META.get('HTTP_REFERER', '')
#         if not (back and url_has_allowed_host_and_scheme(back, {request.get_host()})):
#             back = reverse('admin:core_school_changelist')
#         return HttpResponseRedirect(back)

#     def change_view(self, request, object_id, form_url='', extra_context=None):
#         extra = dict(extra_context or {})
#         extra.update({'gg_list_url': reverse('admin:core_school_changelist'), 'gg_toggle_url': reverse('admin:core_school_toggle', args=[object_id]),
#                       'gg_delete_url': reverse('admin:core_school_delete', args=[object_id]), 'gg_site_url': conf.FRONTEND_URL.rstrip('/')})
#         return super().change_view(request, object_id, form_url, extra)

#     @admin.display(description='')
#     def thumb(self, o):
#         return format_html('<img src="{}" alt="" style="height:36px;width:54px;object-fit:cover;border-radius:6px" loading="lazy">', o.image or o.logo) if (o.image or o.logo) else '-'

#     @admin.display(description='Currently on the website')
#     def current_images(self, o):
#         if not o.pk:
#             return 'Nothing uploaded yet: save the school once, or just choose files below and save.'
#         items = [('Logo', o.logo), ('Cover', o.image)] + [(f'Gallery {i + 1}', u) for i, u in enumerate(o.gallery or [])]
#         items = [(label, u) for label, u in items if u]
#         if not items:
#             return 'No photos yet.'
#         return format_html('<div class="gg-thumbs">{}</div>', format_html_join('', '<figure><img src="{}" alt="" loading="lazy"><figcaption>{}</figcaption></figure>',
#                                                                               ((u, label) for label, u in items)))

#     def save_model(self, request, obj, form, change):
#         if not change:
#             if obj.id is None:
#                 obj.id = m.Counter.next('school')
#             if not obj.slug:
#                 base = slug_for(' '.join(x for x in (obj.name, obj.branch_name) if x), obj.area, obj.city)
#                 obj.slug = base if not m.School.objects.filter(slug=base).exists() else f'{base}-{obj.id}'
#         super().save_model(request, obj, form, change)

#     def save_related(self, request, form, formsets, change):
#         super().save_related(request, form, formsets, change)  # facility / photo / review rows (edits and deletes)
#         school, d = form.instance, form.cleaned_data
#         uploads = [('logo', d.get('logo_file')), ('cover', d.get('cover_file'))] + [('gallery', f) for f in d.get('gallery_files') or []]
#         done = 0
#         for role, f in uploads:
#             if not f:
#                 continue
#             try:
#                 add_photo_file(school.pk, None, role, f)
#                 done += 1
#             except ApiError as e:
#                 self.message_user(request, e.message, messages.ERROR)
#         sync_facilities(school.pk, d.get('facility_picks'), d.get('extra_facilities', ''))
#         # keep the card / filter fee range in step with the class-wise fee rows
#         fees = [f for f in school.class_fees.values_list('annual_fee', flat=True) if f and f > 0]
#         if fees:
#             school.fee_min, school.fee_max = min(fees), max(fees)
#             school.save(update_fields=['fee_min', 'fee_max', 'fee_label'])
#         sync_school_images(school.pk)  # picks up edits made in the photos table (hide / order / role) and deletions
#         if done:
#             self.message_user(request, f'{done} photo(s) uploaded and now visible on the listing and profile pages.', messages.SUCCESS)

#     @admin.display(description='status', ordering='status')
#     def status_badge(self, o):
#         return badge(o.status)

#     def _set(self, request, qs, **kw):
#         n = 0
#         for s in qs:
#             for k, v in kw.items():
#                 setattr(s, k, v)
#             s.save()
#             n += 1
#         self.message_user(request, f'Updated {n} school(s).')

#     @admin.action(description='Set status: approved (live)')
#     def approve(self, request, qs): self._set(request, qs, status='approved')

#     @admin.action(description='Set status: suspended')
#     def suspend(self, request, qs): self._set(request, qs, status='suspended')

#     @admin.action(description='Set status: archived')
#     def archive(self, request, qs): self._set(request, qs, status='archived')

#     @admin.action(description='Show in Featured (home page)')
#     def feature(self, request, qs): self._set(request, qs, partner=True)

#     @admin.action(description='Remove from Featured')
#     def unfeature(self, request, qs): self._set(request, qs, partner=False)

#     @admin.action(description='Pin first in Recommended')
#     def pin(self, request, qs): self._set(request, qs, pin_recommended=True)

#     @admin.action(description='Unpin from Recommended')
#     def unpin(self, request, qs): self._set(request, qs, pin_recommended=False)

#     @admin.action(description='Review: APPROVE submitted listings (emails the owner)')
#     def approve_submission(self, request, qs):
#         run(self, request, qs, lambda s: review_listing(s, 'approved', None, '', request), 'Approved')

#     @admin.action(description='Review: REJECT submitted listings (emails the owner)')
#     def reject_submission(self, request, qs):
#         run(self, request, qs, lambda s: review_listing(s, 'rejected', None, 'Rejected by the admin. Please review and resubmit.', request), 'Rejected')


# @admin.register(m.Review)
# class ReviewAdmin(Base):
#     list_display = ('id', 'school', 'author', 'role', 'rating', 'status_badge', 'verified', 'helpful', 'reviewed_on')
#     list_filter = ('status', 'verified', 'role', 'rating')
#     search_fields = ('author', 'title', 'text', 'school__name')
#     date_hierarchy = 'reviewed_on'
#     raw_id_fields = ('school',)
#     ordering = ('-reviewed_on',)
#     actions = ('publish', 'hide', 'delete_selected')

#     @admin.display(description='status', ordering='status')
#     def status_badge(self, o):
#         return badge(o.status)

#     @admin.action(description='Publish selected reviews')
#     def publish(self, request, qs): self.message_user(request, f'Published {qs.update(status="published")} review(s).')

#     @admin.action(description='Hide selected reviews')
#     def hide(self, request, qs): self.message_user(request, f'Hidden {qs.update(status="hidden")} review(s).')


# @admin.register(m.Facility)
# class FacilityAdmin(Base):
#     list_display = ('id', 'school', 'group', 'name', 'available', 'sort_order')
#     list_filter = ('group', 'available')
#     search_fields = ('name', 'description', 'school__name')
#     raw_id_fields = ('school',)


# @admin.register(m.Photo)
# class PhotoAdmin(Base):
#     list_display = ('id', 'preview', 'school', 'category', 'role', 'status_badge', 'is_cover', 'sort_order', 'created_at')
#     list_filter = ('status', 'category', 'role', 'is_cover')
#     search_fields = ('caption', 'url', 'school__name')
#     raw_id_fields = ('school', 'owner')
#     actions = ('approve', 'reject')

#     @admin.display(description='photo')
#     def preview(self, o):
#         return format_html('<img src="{}" style="height:44px;border-radius:6px" loading="lazy">', o.url)

#     def save_model(self, request, obj, form, change):
#         super().save_model(request, obj, form, change)
#         sync_school_images(obj.school_id)  # approved = visible on profile/listing; other status = hidden

#     @admin.display(description='status', ordering='status')
#     def status_badge(self, o):
#         return badge(o.status)

#     @admin.action(description='Approve selected photos (makes them live, notifies owner)')
#     def approve(self, request, qs): run(self, request, qs, lambda p: review_photo(p, 'approved', None, '', request), 'Approved')

#     @admin.action(description='Reject selected photos (notifies owner)')
#     def reject(self, request, qs): run(self, request, qs, lambda p: review_photo(p, 'rejected', None, 'Rejected by the admin.', request), 'Rejected')


# @admin.register(m.SchoolRegistration)
# class SchoolRegistrationAdmin(Base):
#     list_display = ('school_name', 'school_type', 'city', 'state', 'owner_name', 'owner_email', 'status_badge', 'verified', 'created_at')
#     list_filter = ('status', 'verified', 'school_type', 'state', 'email_verified', 'phone_verified')
#     search_fields = ('school_name', 'owner_name', 'owner_email', 'school_email', 'city')
#     date_hierarchy = 'created_at'
#     raw_id_fields = ('owner', 'reviewed_by', 'school')
#     actions = ('approve', 'reject', 'request_info', 'suspend', 'keep_pending')

#     @admin.display(description='status', ordering='status')
#     def status_badge(self, o):
#         return badge(o.status)

#     def _decide(self, request, qs, decision, reason, label):
#         run(self, request, qs, lambda r: decide_registration(r, decision, None, reason, request), label)

#     @admin.action(description='APPROVE (creates the school, emails the owner who can then sign in)')
#     def approve(self, request, qs): self._decide(request, qs, 'approved', None, 'Approved')

#     @admin.action(description='REJECT (signs the owner out, emails them)')
#     def reject(self, request, qs): self._decide(request, qs, 'rejected', 'Not approved by the admin.', 'Rejected')

#     @admin.action(description='Ask for more information')
#     def request_info(self, request, qs): self._decide(request, qs, 'info_requested', 'Please send more information about your school.', 'Asked')

#     @admin.action(description='SUSPEND (hides the school, signs the owner out)')
#     def suspend(self, request, qs): self._decide(request, qs, 'suspended', 'Suspended by the admin.', 'Suspended')

#     @admin.action(description='Keep pending')
#     def keep_pending(self, request, qs): self._decide(request, qs, 'pending', '', 'Moved to pending')


# @admin.register(m.Enquiry)
# class EnquiryAdmin(Base):
#     list_display = ('parent_name', 'phone', 'school', 'class_applying', 'status_badge', 'created_at')
#     list_filter = ('status', 'class_applying')
#     search_fields = ('parent_name', 'phone', 'email', 'school__name', 'message')
#     date_hierarchy = 'created_at'
#     raw_id_fields = ('school',)
#     actions = ('contacted', 'closed')

#     @admin.display(description='status', ordering='status')
#     def status_badge(self, o):
#         return badge(o.status)

#     @admin.action(description='Mark contacted')
#     def contacted(self, request, qs): self.message_user(request, f'{qs.update(status="contacted")} updated.')

#     @admin.action(description='Mark closed')
#     def closed(self, request, qs): self.message_user(request, f'{qs.update(status="closed")} updated.')


# @admin.register(m.Notification)
# class NotificationAdmin(Base):
#     list_display = ('title', 'user', 'type', 'read_at', 'created_at')
#     list_filter = ('type',)
#     search_fields = ('title', 'body', 'user__email')
#     raw_id_fields = ('user',)


# @admin.register(m.Institution)
# class InstitutionAdmin(Base):
#     list_display = ('name', 'trust_name', 'owner', 'founded_year', 'created_at')
#     search_fields = ('name', 'trust_name', 'owner__email')
#     raw_id_fields = ('owner',)


# @admin.register(m.AuditLog)
# class AuditLogAdmin(Base):
#     list_display = ('created_at', 'action', 'actor', 'target_type', 'target_id', 'ip')
#     list_filter = ('action', 'target_type', 'actor')   # filter by actor, entity, date
#     search_fields = ('action', 'target_id', 'actor__email', 'meta')
#     raw_id_fields = ('actor',)
#     date_hierarchy = 'created_at'


# @admin.register(m.RefreshSession)
# class RefreshSessionAdmin(Base):
#     list_display = ('user', 'family_id', 'expires_at', 'revoked_at', 'ip', 'created_at')
#     list_filter = ('revoked_at',)
#     search_fields = ('user__email', 'ip', 'family_id')
#     raw_id_fields = ('user',)
#     exclude = ('token_hash',)


# @admin.register(m.SignupVerification)
# class SignupVerificationAdmin(Base):
#     list_display = ('target', 'channel', 'attempts', 'verified_at', 'consumed_at', 'expires_at', 'created_at')
#     list_filter = ('channel',)
#     search_fields = ('target', 'ip')
#     exclude = ('code_hash',)


# @admin.register(m.Captcha)
# class CaptchaAdmin(Base):
#     list_display = ('cid', 'expires_at', 'used_at', 'created_at')
#     search_fields = ('cid',)
#     exclude = ('answer_hash',)


# @admin.register(m.Counter)
# class CounterAdmin(Base):
#     list_display = ('key', 'seq')


# class HomeSectionItemInline(admin.TabularInline):
#     model = m.HomeSectionItem
#     extra = 1
#     fields = ('school', 'sort_order')
#     raw_id_fields = ('school',)
#     ordering = ('sort_order',)


# @admin.register(m.HomeSection)
# class HomeSectionAdmin(Base):
#     """Home sections manager: add / remove / reorder schools, schedule start and end dates. Empty or inactive = automatic rules."""
#     list_display = ('title', 'key', 'is_active', 'live', 'start_at', 'end_at', 'school_count')
#     list_filter = ('is_active',)
#     search_fields = ('title', 'key')
#     inlines = (HomeSectionItemInline,)

#     @admin.display(boolean=True, description='live now')
#     def live(self, o): return o.is_live()

#     @admin.display(description='schools')
#     def school_count(self, o): return o.items.count()


# @admin.register(m.SiteSetting)
# class SiteSettingAdmin(Base):
#     list_display = ('key', 'value', 'note')
#     search_fields = ('key',)


# # Modern look & feel (Tailwind + React templates in backend/templates/admin/). Must stay last.
# from . import admin_site  # noqa: E402
# from . import admin_panel  # noqa: E402
# admin_panel.install(admin.site)
# admin_site.install(admin.site)


# class PaymentInline(admin.TabularInline):
#     model = m.Payment
#     extra = 0
#     can_delete = False
#     fields = ('receipt_no', 'transaction_id', 'amount', 'method', 'status', 'paid_at')
#     readonly_fields = fields


# class AdmissionFileInline(admin.TabularInline):
#     model = m.AdmissionFile
#     extra = 0
#     fields = ('kind', 'file_name', 'content_type', 'size', 'preview')
#     readonly_fields = ('kind', 'file_name', 'content_type', 'size', 'preview')
#     can_delete = True
#     show_change_link = False

#     def has_add_permission(self, request, obj=None):
#         return False

#     @admin.display(description='Preview')
#     def preview(self, f):
#         if not f.pk:
#             return '-'
#         if f.content_type.startswith('image/'):
#             return format_html('<a href="/api/admissions/{}/files/{}" target="_blank">open</a>', f.admission_id, f.pk)
#         return format_html('<a href="/api/admissions/{}/files/{}" target="_blank">open PDF</a>', f.admission_id, f.pk)


# @admin.register(m.Admission)
# class AdmissionAdmin(Base):
#     """Super admin: who applied for admission, for which student, in which school, paid or not."""
#     list_display = ('reference', 'created_at', 'student_name', 'class_applying', 'parent', 'parent_contact', 'school_name', 'school_city', 'school_owner',
#                     'status_badge', 'fee_amount', 'payment_badge')
#     list_display_links = ('reference', 'student_name')
#     list_filter = ('status', 'payment_status', 'class_applying', 'school__state', 'school__city', 'school__type', 'created_at')
#     search_fields = ('reference', 'slug', 'student_name', 'guardian_name', 'phone', 'email', 'applicant__email', 'school__name', 'school__city', 'school__owner__email')
#     raw_id_fields = ('school', 'applicant')
#     readonly_fields = ('reference', 'slug', 'track_link', 'school_summary', 'parent_account', 'paid_at', 'created_at', 'updated_at')
#     date_hierarchy = 'created_at'
#     list_select_related = ('school', 'school__owner', 'applicant')
#     fieldsets = (
#         ('Application', {'fields': ('reference', 'status', 'review_note', 'track_link', 'created_at', 'updated_at')}),
#         ('School applied to', {'fields': ('school_summary', 'school', 'class_applying', 'session')}),
#         ('Student', {'fields': ('student_name', 'dob', 'gender', 'previous_school')}),
#         ('Parent or guardian', {'fields': ('parent_account', 'applicant', 'guardian_name', 'relation', 'phone', 'email', 'address', 'message')}),
#         ('Application fee', {'fields': ('fee_amount', 'payment_status', 'paid_at')}),
#         ('Technical', {'classes': ('collapse',), 'fields': ('slug',)}),
#     )
#     inlines = [AdmissionFileInline, PaymentInline]
#     actions = ['export_csv', 'resend_details']

#     @admin.action(description='Email the full admission + payment details again (student, school and admins)')
#     def resend_details(self, request, qs):
#         from .admission_mail import send_application_mails, send_payment_mails
#         n = 0
#         for a in qs.select_related('school', 'applicant'):
#             send_application_mails(a)
#             p = a.payments.filter(status='success').order_by('-paid_at').first()
#             if p:
#                 send_payment_mails(a, p)
#             n += 1
#         self.message_user(request, f'Emails sent for {n} application(s).')

#     @admin.display(description='Parent (account)', ordering='applicant__email')
#     def parent(self, a):
#         return f'{a.applicant.first_name} {a.applicant.last_name} <{a.applicant.email}>'

#     @admin.display(description='Phone')
#     def parent_contact(self, a):
#         return a.phone

#     @admin.display(description='School', ordering='school__name')
#     def school_name(self, a):
#         return f'{a.school.name}{f" ({a.school.branch_name})" if a.school.branch_name else ""}'

#     @admin.display(description='City', ordering='school__city')
#     def school_city(self, a):
#         return f'{a.school.city}, {a.school.state}'

#     @admin.display(description='School owner')
#     def school_owner(self, a):
#         o = a.school.owner
#         return o.email if o else '-'

#     @admin.display(description='Status', ordering='status')
#     def status_badge(self, a):
#         return badge(a.status)

#     @admin.display(description='Payment', ordering='payment_status')
#     def payment_badge(self, a):
#         c = {'paid': '#15803d', 'unpaid': '#b45309'}.get(a.payment_status, '#64748b')
#         return format_html('<span style="background:{}1a;color:{};padding:2px 10px;border-radius:999px;font-weight:600;font-size:12px">{}</span>', c, c, a.payment_status)

#     @admin.display(description='School details')
#     def school_summary(self, a):
#         s, o = a.school, a.school.owner
#         return format_html('<b>{}</b>{}<br>{}, {} · {}<br>Owner: {}', s.name, f' ({s.branch_name})' if s.branch_name else '', s.city, s.state, s.type, o.email if o else 'no owner')

#     @admin.display(description='Parent account')
#     def parent_account(self, a):
#         u = a.applicant
#         return format_html('<b>{} {}</b><br>{} · {}', u.first_name, u.last_name, u.email, u.phone or 'no phone')

#     @admin.display(description='Public tracking URL')
#     def track_link(self, a):
#         from . import conf
#         return format_html('<a href="{0}/admissions/track/{1}" target="_blank">{0}/admissions/track/{1}</a>', conf.FRONTEND_URL, a.slug) if a.slug else '-'

#     @admin.action(description='Download selected as CSV')
#     def export_csv(self, request, queryset):
#         import csv
#         from django.http import HttpResponse
#         resp = HttpResponse(content_type='text/csv')
#         resp['Content-Disposition'] = 'attachment; filename="admissions.csv"'
#         w = csv.writer(resp)
#         w.writerow(['Reference', 'Date', 'Student', 'Class', 'Parent', 'Parent email', 'Phone', 'School', 'City', 'State', 'Status', 'Fee', 'Payment'])
#         for a in queryset.select_related('school', 'applicant'):
#             w.writerow([a.reference, a.created_at.strftime('%Y-%m-%d'), a.student_name, a.class_applying, a.guardian_name, a.applicant.email, a.phone,
#                         a.school.name, a.school.city, a.school.state, a.status, a.fee_amount, a.payment_status])
#         return resp


# @admin.register(m.Payment)
# class PaymentAdmin(Base):
#     list_display = ('receipt_no', 'paid_at', 'admission', 'amount', 'method', 'status', 'transaction_id')
#     list_filter = ('status', 'method', 'paid_at')
#     search_fields = ('receipt_no', 'transaction_id', 'admission__reference', 'admission__student_name', 'admission__school__name')
#     raw_id_fields = ('admission',)
#     date_hierarchy = 'paid_at'


# @admin.register(m.AdmissionFile)
# class AdmissionFileAdmin(Base):
#     list_display = ('file_name', 'kind', 'content_type', 'size', 'admission', 'created_at')
#     fieldsets = (('File', {'fields': ('admission', 'kind', 'file_name', 'content_type', 'size')}),)
#     list_filter = ('kind', 'content_type')
#     search_fields = ('file_name', 'admission__reference', 'admission__student_name')
#     raw_id_fields = ('admission',)
#     exclude = ('data',)


# @admin.register(m.StoredImage)
# class StoredImageAdmin(Base):
#     list_display = ('file_name', 'content_type', 'size', 'folder', 'created_at')
#     search_fields = ('file_name', 'folder')
#     exclude = ('data',)























































"""Django Admin: every migrated collection is visible and manageable. 50 rows per page, search and filters on each."""
from django import forms
from django.contrib.admin.utils import unquote
from django.http import Http404, HttpResponseRedirect
from django.urls import path, reverse
from django.utils.http import url_has_allowed_host_and_scheme
from django.contrib import admin

from . import models as m

admin.site.site_header = 'GurukulGateway Admin'
admin.site.site_title = 'GurukulGateway'


class Base(admin.ModelAdmin):
    list_per_page = 50
    list_max_show_all = 500
    show_full_result_count = True
    save_on_top = True


from django.contrib import messages
from django.utils import timezone
from django.utils.html import format_html, format_html_join

from . import conf, facility_catalog
from .admin_import import ALUMNI_COLS, FAQ_COLS, JsonRowsWidget, LinesField, SchoolImportMixin
from .errors import ApiError
from .helpers import slug_for
from .panel_services import decide_registration, review_listing, review_photo
from .photo_service import MAX_GALLERY, add_photo_file, sniff_mime, sync_facilities, sync_school_images

admin.site.index_title = 'Schools, owners and moderation'



# --- Inline rows lost their hidden id (this is what blocked saving a school) ---
# Django only prints the hidden "id" input of an inline row when the primary key is an AutoField.
# Here the keys are plain integers / text ids, so existing rows were posted as brand-new rows.
# Print the hidden id for every inline row whose primary key is not one of the visible fields.
from django.contrib.admin import helpers as _helpers

_orig_needs_pk = _helpers.InlineAdminForm.needs_explicit_pk_field


def _needs_explicit_pk_field(self):
    if _orig_needs_pk(self):
        return True
    fields = self.form._meta.fields
    return fields is not None and self.form._meta.model._meta.pk.name not in fields


_helpers.InlineAdminForm.needs_explicit_pk_field = _needs_explicit_pk_field







COLORS = {'approved': '#15803d', 'published': '#15803d', 'active': '#15803d', 'contacted': '#15803d', 'pending': '#b45309', 'new': '#1d4ed8',
          'draft': '#64748b', 'info_requested': '#b45309', 'rejected': '#b91c1c', 'suspended': '#b91c1c', 'hidden': '#64748b', 'archived': '#64748b',
          'deleted': '#b91c1c', 'closed': '#64748b'}


def badge(value):
    c = COLORS.get(value, '#334155')
    return format_html('<span style="background:{}1a;color:{};padding:2px 10px;border-radius:999px;font-weight:600;font-size:12px">{}</span>', c, c, value)


def run(modeladmin, request, queryset, fn, ok_msg):
    """Runs fn(obj) on each selected row; one bad row never stops the rest."""
    good = 0
    for obj in queryset:
        try:
            fn(obj)
            good += 1
        except ApiError as e:
            modeladmin.message_user(request, f'{obj}: {e.message}', messages.WARNING)
    if good:
        modeladmin.message_user(request, f'{ok_msg}: {good}', messages.SUCCESS)


class FacilityInline(admin.TabularInline):
    """Edit / remove one facility, add a custom one, or change its description (the check-boxes above add the common ones)."""
    model = m.Facility
    extra = 0
    verbose_name_plural = 'Facility details: edit, add your own, or tick DELETE to remove'
    fields = ('group', 'name', 'description', 'available', 'sort_order')
    show_change_link = True




























class PhotoInline(admin.TabularInline):
    """Every uploaded photo of the school. Edit caption / category / order, change status to hide it from the website
    (approved = visible on profile and listing), or tick DELETE. New photos are added with the upload boxes above."""
    model = m.Photo
    extra = 0
    verbose_name_plural = 'Uploaded photos: edit, hide (status) or tick DELETE to remove'
    fields = ('preview', 'caption', 'category', 'role', 'status', 'sort_order')
    readonly_fields = ('preview',)
    show_change_link = True

    def has_add_permission(self, request, obj=None):
        return False

    @admin.display(description='Photo')
    def preview(self, o):
        return format_html('<img src="{}" alt="" style="height:64px;border-radius:8px;border:1px solid #e5e9f2" loading="lazy">', o.url) if o.pk else '-'


class ClassFeeInline(admin.TabularInline):
    """Admissions, Fee Structure and Age criteria on the profile page: ONE ROW PER CLASS.
    Add a row per class (Nursery, LKG ... Class 12). Edit the numbers, or tick DELETE to remove a row."""
    model = m.ClassFee
    extra = 3
    fields = ('session', 'class_name', 'annual_fee', 'monthly_fee', 'one_time_fee', 'first_year_total', 'apply_by', 'admissions_open', 'min_age', 'age_as_on', 'sort_order')
    verbose_name = 'class fee'
    verbose_name_plural = 'Class fees & admissions'


class SchoolResultInline(admin.TabularInline):
    model = m.SchoolResult
    extra = 1
    fields = ('year', 'board', 'level', 'pass_percent', 'distinction', 'top_score')
    verbose_name_plural = 'School results'


class SchoolVideoInline(admin.TabularInline):
    model = m.SchoolVideo
    extra = 1
    fields = ('title', 'youtube_id', 'sort_order')
    verbose_name_plural = 'Videos'


class SchoolResourceInline(admin.TabularInline):
    model = m.SchoolResource
    extra = 1
    fields = ('title', 'description', 'url', 'sort_order')
    verbose_name_plural = 'Academic resources'


class ReviewInline(admin.TabularInline):
    model = m.Review
    extra = 0
    fields = ('author', 'rating', 'status', 'verified')
    show_change_link = True


@admin.register(m.User)
class UserAdmin(Base):
    list_display = ('email', 'first_name', 'last_name', 'role', 'status_badge', 'email_verified', 'phone_verified', 'last_login_at', 'created_at')
    list_filter = ('role', 'status', 'email_verified', 'phone_verified')
    search_fields = ('email', 'first_name', 'last_name', 'phone', 'id')
    ordering = ('-created_at',)
    exclude = ('password_hash',)  # hashes are never shown or edited here
    readonly_fields = ('id', 'created_at', 'updated_at', 'last_login_at')
    actions = ('suspend', 'activate')

    @admin.display(description='status', ordering='status')
    def status_badge(self, o):
        return badge(o.status)

    @admin.action(description='Suspend selected users (signs them out everywhere)')
    def suspend(self, request, qs):
        from .auth import revoke_all_sessions
        n = 0
        for u in qs.exclude(role='admin'):
            u.status = 'suspended'
            u.save()
            revoke_all_sessions(u.pk)
            n += 1
        self.message_user(request, f'Suspended {n} user(s). Admin accounts are skipped on purpose.')

    @admin.action(description='Activate selected users')
    def activate(self, request, qs):
        self.message_user(request, f'Activated {qs.update(status="active", updated_at=timezone.now())} user(s).')


class MultipleFileInput(forms.FileInput):
    allow_multiple_selected = True


class MultipleFileField(forms.FileField):
    """Lets the admin pick several gallery photos at once."""
    def __init__(self, *args, **kwargs):
        kwargs.setdefault('widget', MultipleFileInput(attrs={'accept': 'image/jpeg,image/png,image/webp'}))
        super().__init__(*args, **kwargs)

    def clean(self, data, initial=None):
        one = super().clean
        files = data if isinstance(data, (list, tuple)) else [data]
        return [f for f in (one(d, initial) for d in files) if f]


def _check_image(f):
    head = f.read(16)
    f.seek(0)
    if not sniff_mime(head.ljust(16, b'\0')):
        raise forms.ValidationError(f'{f.name}: please choose a JPG, PNG or WebP image.')
    if f.size > 4 * 1024 * 1024:
        raise forms.ValidationError(f'{f.name}: each photo must be 4 MB or smaller.')


class SchoolAdminForm(forms.ModelForm):
    logo_file = forms.FileField(required=False, label='School logo', widget=forms.FileInput(attrs={'accept': 'image/jpeg,image/png,image/webp'}),
                                help_text='Shown on the listing card and profile header. Uploading a new one replaces the old logo.')
    cover_file = forms.FileField(required=False, label='Cover photo', widget=forms.FileInput(attrs={'accept': 'image/jpeg,image/png,image/webp'}),
                                 help_text='The big picture on the listing card and at the top of the profile. Uploading a new one replaces the old cover.')
    gallery_files = MultipleFileField(required=False, label='Gallery photos',
                                      help_text='Select several files at once. JPG / PNG / WebP, 4 MB each, up to 12 per school. Shown in the Photos section of the profile.')
    facility_picks = forms.MultipleChoiceField(required=False, label='Facilities', choices=facility_catalog.choices(), widget=forms.CheckboxSelectMultiple,
                                               help_text='Tick everything the school has. They appear under "Facilities, Activities & Safety" on the profile.')
    extra_facilities = forms.CharField(required=False, label='Other facilities', help_text='Anything not in the list above, separated by commas.')

    class Meta:
        model = m.School
        fields = '__all__'
        widgets = {'alumni': JsonRowsWidget(ALUMNI_COLS), 'faqs': JsonRowsWidget(FAQ_COLS)}

    # one item per line, so a comma inside a sentence never splits it
    highlights = LinesField(required=False, help_text='One highlight per line.')
    awards = LinesField(required=False, help_text='One award per line.')
    documents_required = LinesField(required=False, help_text='One document per line. Empty = the standard list is shown.')
    documents_optional = LinesField(required=False, help_text='One document per line. Empty = the standard list is shown.')
    admission_steps = LinesField(required=False, help_text='One step per line. Empty = the standard 4 steps are shown.')

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        for f in ('id', 'slug'):  # generated automatically when left empty
            if f in self.fields:
                self.fields[f].required = False
                self.fields[f].help_text = 'Leave empty: it is created automatically.'
        if self.instance.pk:
            self.fields['facility_picks'].initial = [f'{g}|{n}' for g, n in m.Facility.objects.filter(school_id=self.instance.pk, available=True).values_list('group', 'name')]

    def clean_logo_file(self):
        f = self.cleaned_data.get('logo_file')
        if f:
            _check_image(f)
        return f

    def clean_cover_file(self):
        f = self.cleaned_data.get('cover_file')
        if f:
            _check_image(f)
        return f

    def clean_gallery_files(self):
        files = self.cleaned_data.get('gallery_files') or []
        for f in files:
            _check_image(f)
        have = m.Photo.objects.filter(school_id=self.instance.pk, role='gallery').exclude(status='rejected').count() if self.instance.pk else 0
        if have + len(files) > MAX_GALLERY:
            raise forms.ValidationError(f'A school can have up to {MAX_GALLERY} gallery photos ({have} already uploaded).')
        return files


class OwnerSchoolsInline(admin.TabularInline):
    """Read-only list of the schools that belong to this owner (open one with the link)."""
    model = m.School
    fk_name = 'vendor'
    extra = 0
    can_delete = False
    fields = readonly_fields = ('name', 'branch_name', 'city', 'state', 'status')
    show_change_link = True
    verbose_name_plural = 'Schools of this owner'

    def has_add_permission(self, request, obj=None):
        return False


@admin.register(m.SchoolOwner)
class SchoolOwnerAdmin(Base):
    """All school owners (vendors) in one place. Admin-only: none of this is exposed on the website."""
    list_display = ('name', 'email', 'phone', 'designation', 'vendor_name', 'school_names', 'school_count', 'created_at')
    list_display_links = ('name', 'email')
    list_filter = ('designation',)
    search_fields = ('name', 'email', 'phone', 'vendor_name', 'designation', 'schools__name')
    ordering = ('name',)
    readonly_fields = ('created_at', 'updated_at')
    inlines = (OwnerSchoolsInline,)
    fieldsets = (
        ('Owner details', {'description': 'Private. Used only inside this admin panel, never on the listing or profile pages.',
                           'fields': ('name', 'email', 'phone', 'designation', 'vendor_name')}),
        ('Notes', {'fields': ('notes', 'created_at', 'updated_at')}),
    )

    def get_queryset(self, request):
        return super().get_queryset(request).prefetch_related('schools').distinct()

    @admin.display(description='Schools')
    def school_names(self, o):
        names = [s.name for s in o.schools.all()]
        if not names:
            return '-'
        return ', '.join(names[:3]) + (f' +{len(names) - 3} more' if len(names) > 3 else '')

    @admin.display(description='No. of schools')
    def school_count(self, o):
        return len(o.schools.all())


@admin.register(m.School)
class SchoolAdmin(SchoolImportMixin, Base):
    form = SchoolAdminForm
    change_form_template = 'admin/core/school/change_form.html'  # turns the sections into tabs
    list_display = ('id', 'thumb', 'school_title', 'place', 'type', 'owner_col', 'status_badge', 'rating', 'actions_col')
    list_display_links = ('id', 'thumb', 'school_title')
    list_filter = ('status', 'type', 'gender', 'state', 'admissions_open', 'hostel', 'verified', 'partner', 'international', 'pin_recommended')
    search_fields = ('name', 'city', 'area', 'state', 'slug', 'email', 'phone', 'vendor__name', 'vendor__email', 'vendor__vendor_name')
    ordering = ('id',)
    raw_id_fields = ('owner', 'institution')

    class Media:
        js = ('gg/vendor_pick.js',)

    def get_deleted_objects(self, objs, request):
        """Let anyone who may delete schools do so, even though the related SEO rows (SeoSetting / SeoVersion) are
        read-only in their own admin pages. Deleting a school removes its SEO rows with it (cascade); without this
        override Django refuses with "your account doesn't have permission to delete: seo version, seo setting"."""
        deleted, model_count, perms_needed, protected = super().get_deleted_objects(objs, request)
        if request.user.is_active and (request.user.is_superuser or request.user.has_perm('core.delete_school')):
            perms_needed = set()
        return deleted, model_count, perms_needed, protected

    def has_delete_permission(self, request, obj=None):
        return bool(request.user.is_active and (request.user.is_superuser or request.user.has_perm('core.delete_school')))

    readonly_fields = ('created_at', 'updated_at', 'current_images')
    inlines = (ClassFeeInline, SchoolResultInline, SchoolVideoInline, SchoolResourceInline, FacilityInline, PhotoInline, ReviewInline)
    actions = ('approve', 'suspend', 'archive', 'feature', 'unfeature', 'pin', 'unpin', 'approve_submission', 'reject_submission')
    fieldsets = (
        ('Basic details', {'fields': ('name', 'branch_name', 'is_main_campus', 'type', 'gender', 'classes', 'boards', 'medium', 'session', 'academic_session',
                                      'categories', 'founded', 'hostel', 'boarding_type', 'affiliation_no', 'school_timing', 'student_count', 'teacher_count',
                                      'admissions_open', 'international', 'status')}),
        ('School owner (vendor)', {'description': 'Pick the owner of this school. Not in the list? Press the green + to add a new owner without leaving this form. '
                                                  'PRIVATE: these details are only visible here in the admin, never on the listing or profile pages.',
                                   'fields': ('vendor',)}),
        ('Location & contact', {'fields': ('state', 'city', 'area', 'locality', 'pincode', 'address', 'lat', 'lng', 'phone', 'email', 'website', 'social')}),
        ('Facilities', {'description': 'Tick the facilities below. Use the table underneath for descriptions, your own items or to remove one.',
                        'fields': ('facility_picks', 'extra_facilities')}),
        ('About & highlights', {'fields': ('description', 'about', 'highlights', 'awards', 'languages', 'student_teacher_ratio', 'campus_size')}),
        ('Admissions info', {'description': 'Shown in Admissions > Documents and > How to apply. Leave empty to use the standard lists.',
                             'fields': ('documents_required', 'documents_optional', 'admission_steps')}),
        ('FAQs & alumni', {'description': 'Your own FAQs appear first in the FAQs section; alumni cards appear in Alumni & Top Achievers.',
                           'fields': ('faqs', 'alumni')}),
        ('Fees', {'description': 'Class-wise fees are entered in the table below ("Class-wise fees ..."). The range here is filled from that table automatically; type it only if you have no class table.',
                  'fields': ('fee_min', 'fee_max', 'application_fee', 'fees_note')}),
        ('Photos', {'description': 'Upload here. Photos added by the admin go live immediately on the listing and profile pages.',
                    'fields': ('current_images', 'logo_file', 'cover_file', 'gallery_files')}),
        ('Videos, results & ratings (advanced)', {'classes': ('collapse',), 'fields': ('videos', 'results', 'rating_parameters')}),
        ('Admin & advanced', {'fields': ('id', 'slug', 'owner', 'institution', 'verified', 'partner', 'pin_recommended', 'rating', 'reviews', 'parent_rating', 'views',
                                         'source_url', 'verification', 'review_note', 'submitted_at', 'created_at', 'updated_at')}),
    )

    @admin.display(description='School', ordering='name')
    def school_title(self, o):
        return format_html('<b>{}</b>{}', o.name, format_html('<br><small style="color:#64748b">{}</small>', o.branch_name) if o.branch_name else '')

    @admin.display(description='Owner (vendor)', ordering='vendor__name')
    def owner_col(self, o):
        v = o.vendor
        return format_html('{}<br><small style="color:#64748b">{}</small>', v.name, v.email) if v else '-'

    def get_queryset(self, request):
        return super().get_queryset(request).select_related('vendor')

    @admin.display(description='Where', ordering='city')
    def place(self, o):
        return f'{o.city}, {o.state}'

    @admin.display(description='What do you want to do?')
    def actions_col(self, o):
        toggle = ''
        url = reverse('admin:core_school_toggle', args=[o.pk])
        if o.status == 'approved':
            toggle = format_html('<button type="button" class="gg-act hide" data-post="{}" title="Remove from the website without deleting">Hide</button>', url)
        elif o.status in ('archived', 'suspended'):
            toggle = format_html('<button type="button" class="gg-act show" data-post="{}" title="Put back on the website">Show</button>', url)
        return format_html('<span class="gg-rowbtns"><a class="gg-act edit" href="{}">Edit</a>{}<a class="gg-act del" href="{}">Delete</a></span>',
                           reverse('admin:core_school_change', args=[o.pk]), toggle, reverse('admin:core_school_delete', args=[o.pk]))

    def get_urls(self):
        return [path('<path:object_id>/toggle-visibility/', self.admin_site.admin_view(self.toggle_view), name='core_school_toggle')] + super().get_urls()

    def toggle_view(self, request, object_id):
        s = self.get_object(request, unquote(object_id))
        if s is None or not self.has_change_permission(request, s):
            raise Http404
        if request.method == 'POST':
            if s.status == 'approved':
                s.status = 'archived'
                self.message_user(request, f'"{s.name}" is now HIDDEN from the website. Nothing was deleted; use Show to bring it back.', messages.SUCCESS)
            elif s.status in ('archived', 'suspended'):
                s.status = 'approved'
                self.message_user(request, f'"{s.name}" is now VISIBLE on the website.', messages.SUCCESS)
            else:
                self.message_user(request, f'A "{s.status}" school is not live yet. Approve it from the Actions menu on the list.', messages.WARNING)
            s.save()
        back = request.META.get('HTTP_REFERER', '')
        if not (back and url_has_allowed_host_and_scheme(back, {request.get_host()})):
            back = reverse('admin:core_school_changelist')
        return HttpResponseRedirect(back)

    def add_view(self, request, form_url='', extra_context=None):
        return super().add_view(request, form_url, {**self.guide_context(), **(extra_context or {})})

    def changelist_view(self, request, extra_context=None):
        return super().changelist_view(request, {**self.guide_context(), **(extra_context or {})})

    def change_view(self, request, object_id, form_url='', extra_context=None):
        extra = dict(extra_context or {}, **self.guide_context())
        extra.update({'gg_list_url': reverse('admin:core_school_changelist'), 'gg_toggle_url': reverse('admin:core_school_toggle', args=[object_id]),
                      'gg_delete_url': reverse('admin:core_school_delete', args=[object_id]), 'gg_site_url': conf.FRONTEND_URL.rstrip('/')})
        return super().change_view(request, object_id, form_url, extra)

    @admin.display(description='')
    def thumb(self, o):
        return format_html('<img src="{}" alt="" style="height:36px;width:54px;object-fit:cover;border-radius:6px" loading="lazy">', o.image or o.logo) if (o.image or o.logo) else '-'

    @admin.display(description='Currently on the website')
    def current_images(self, o):
        if not o.pk:
            return 'Nothing uploaded yet: save the school once, or just choose files below and save.'
        items = [('Logo', o.logo), ('Cover', o.image)] + [(f'Gallery {i + 1}', u) for i, u in enumerate(o.gallery or [])]
        items = [(label, u) for label, u in items if u]
        if not items:
            return 'No photos yet.'
        return format_html('<div class="gg-thumbs">{}</div>', format_html_join('', '<figure><img src="{}" alt="" loading="lazy"><figcaption>{}</figcaption></figure>',
                                                                              ((u, label) for label, u in items)))

    def save_model(self, request, obj, form, change):
        if not change:
            if obj.id is None:
                obj.id = m.Counter.next('school')
            if not obj.slug:
                base = slug_for(' '.join(x for x in (obj.name, obj.branch_name) if x), obj.area, obj.city)
                obj.slug = base if not m.School.objects.filter(slug=base).exists() else f'{base}-{obj.id}'
        super().save_model(request, obj, form, change)

    def save_related(self, request, form, formsets, change):
        super().save_related(request, form, formsets, change)  # facility / photo / review rows (edits and deletes)
        school, d = form.instance, form.cleaned_data
        uploads = [('logo', d.get('logo_file')), ('cover', d.get('cover_file'))] + [('gallery', f) for f in d.get('gallery_files') or []]
        done = 0
        for role, f in uploads:
            if not f:
                continue
            try:
                add_photo_file(school.pk, None, role, f)
                done += 1
            except ApiError as e:
                self.message_user(request, e.message, messages.ERROR)
        sync_facilities(school.pk, d.get('facility_picks'), d.get('extra_facilities', ''))
        # keep the card / filter fee range in step with the class-wise fee rows
        fees = [f for f in school.class_fees.values_list('annual_fee', flat=True) if f and f > 0]
        if fees:
            school.fee_min, school.fee_max = min(fees), max(fees)
            school.save(update_fields=['fee_min', 'fee_max', 'fee_label'])
        sync_school_images(school.pk)  # picks up edits made in the photos table (hide / order / role) and deletions
        if done:
            self.message_user(request, f'{done} photo(s) uploaded and now visible on the listing and profile pages.', messages.SUCCESS)

    @admin.display(description='status', ordering='status')
    def status_badge(self, o):
        return badge(o.status)

    def _set(self, request, qs, **kw):
        n = 0
        for s in qs:
            for k, v in kw.items():
                setattr(s, k, v)
            s.save()
            n += 1
        self.message_user(request, f'Updated {n} school(s).')

    @admin.action(description='Set status: approved (live)')
    def approve(self, request, qs): self._set(request, qs, status='approved')

    @admin.action(description='Set status: suspended')
    def suspend(self, request, qs): self._set(request, qs, status='suspended')

    @admin.action(description='Set status: archived')
    def archive(self, request, qs): self._set(request, qs, status='archived')

    @admin.action(description='Show in Featured (home page)')
    def feature(self, request, qs): self._set(request, qs, partner=True)

    @admin.action(description='Remove from Featured')
    def unfeature(self, request, qs): self._set(request, qs, partner=False)

    @admin.action(description='Pin first in Recommended')
    def pin(self, request, qs): self._set(request, qs, pin_recommended=True)

    @admin.action(description='Unpin from Recommended')
    def unpin(self, request, qs): self._set(request, qs, pin_recommended=False)

    @admin.action(description='Review: APPROVE submitted listings (emails the owner)')
    def approve_submission(self, request, qs):
        run(self, request, qs, lambda s: review_listing(s, 'approved', None, '', request), 'Approved')

    @admin.action(description='Review: REJECT submitted listings (emails the owner)')
    def reject_submission(self, request, qs):
        run(self, request, qs, lambda s: review_listing(s, 'rejected', None, 'Rejected by the admin. Please review and resubmit.', request), 'Rejected')


@admin.register(m.Review)
class ReviewAdmin(Base):
    list_display = ('id', 'school', 'author', 'role', 'rating', 'status_badge', 'verified', 'helpful', 'reviewed_on')
    list_filter = ('status', 'verified', 'role', 'rating')
    search_fields = ('author', 'title', 'text', 'school__name')
    date_hierarchy = 'reviewed_on'
    raw_id_fields = ('school',)
    ordering = ('-reviewed_on',)
    actions = ('publish', 'hide', 'delete_selected')

    @admin.display(description='status', ordering='status')
    def status_badge(self, o):
        return badge(o.status)

    @admin.action(description='Publish selected reviews')
    def publish(self, request, qs): self.message_user(request, f'Published {qs.update(status="published")} review(s).')

    @admin.action(description='Hide selected reviews')
    def hide(self, request, qs): self.message_user(request, f'Hidden {qs.update(status="hidden")} review(s).')


@admin.register(m.Facility)
class FacilityAdmin(Base):
    list_display = ('id', 'school', 'group', 'name', 'available', 'sort_order')
    list_filter = ('group', 'available')
    search_fields = ('name', 'description', 'school__name')
    raw_id_fields = ('school',)


@admin.register(m.Photo)
class PhotoAdmin(Base):
    list_display = ('id', 'preview', 'school', 'category', 'role', 'status_badge', 'is_cover', 'sort_order', 'created_at')
    list_filter = ('status', 'category', 'role', 'is_cover')
    search_fields = ('caption', 'url', 'school__name')
    raw_id_fields = ('school', 'owner')
    actions = ('approve', 'reject')

    @admin.display(description='photo')
    def preview(self, o):
        return format_html('<img src="{}" style="height:44px;border-radius:6px" loading="lazy">', o.url)

    def save_model(self, request, obj, form, change):
        super().save_model(request, obj, form, change)
        sync_school_images(obj.school_id)  # approved = visible on profile/listing; other status = hidden

    @admin.display(description='status', ordering='status')
    def status_badge(self, o):
        return badge(o.status)

    @admin.action(description='Approve selected photos (makes them live, notifies owner)')
    def approve(self, request, qs): run(self, request, qs, lambda p: review_photo(p, 'approved', None, '', request), 'Approved')

    @admin.action(description='Reject selected photos (notifies owner)')
    def reject(self, request, qs): run(self, request, qs, lambda p: review_photo(p, 'rejected', None, 'Rejected by the admin.', request), 'Rejected')


@admin.register(m.SchoolRegistration)
class SchoolRegistrationAdmin(Base):
    list_display = ('school_name', 'school_type', 'city', 'state', 'owner_name', 'owner_email', 'status_badge', 'verified', 'created_at')
    list_filter = ('status', 'verified', 'school_type', 'state', 'email_verified', 'phone_verified')
    search_fields = ('school_name', 'owner_name', 'owner_email', 'school_email', 'city')
    date_hierarchy = 'created_at'
    raw_id_fields = ('owner', 'reviewed_by', 'school')
    actions = ('approve', 'reject', 'request_info', 'suspend', 'keep_pending')

    @admin.display(description='status', ordering='status')
    def status_badge(self, o):
        return badge(o.status)

    def _decide(self, request, qs, decision, reason, label):
        run(self, request, qs, lambda r: decide_registration(r, decision, None, reason, request), label)

    @admin.action(description='APPROVE (creates the school, emails the owner who can then sign in)')
    def approve(self, request, qs): self._decide(request, qs, 'approved', None, 'Approved')

    @admin.action(description='REJECT (signs the owner out, emails them)')
    def reject(self, request, qs): self._decide(request, qs, 'rejected', 'Not approved by the admin.', 'Rejected')

    @admin.action(description='Ask for more information')
    def request_info(self, request, qs): self._decide(request, qs, 'info_requested', 'Please send more information about your school.', 'Asked')

    @admin.action(description='SUSPEND (hides the school, signs the owner out)')
    def suspend(self, request, qs): self._decide(request, qs, 'suspended', 'Suspended by the admin.', 'Suspended')

    @admin.action(description='Keep pending')
    def keep_pending(self, request, qs): self._decide(request, qs, 'pending', '', 'Moved to pending')


@admin.register(m.Enquiry)
class EnquiryAdmin(Base):
    list_display = ('parent_name', 'phone', 'school', 'class_applying', 'status_badge', 'created_at')
    list_filter = ('status', 'class_applying')
    search_fields = ('parent_name', 'phone', 'email', 'school__name', 'message')
    date_hierarchy = 'created_at'
    raw_id_fields = ('school',)
    actions = ('contacted', 'closed')

    @admin.display(description='status', ordering='status')
    def status_badge(self, o):
        return badge(o.status)

    @admin.action(description='Mark contacted')
    def contacted(self, request, qs): self.message_user(request, f'{qs.update(status="contacted")} updated.')

    @admin.action(description='Mark closed')
    def closed(self, request, qs): self.message_user(request, f'{qs.update(status="closed")} updated.')


@admin.register(m.Notification)
class NotificationAdmin(Base):
    list_display = ('title', 'user', 'type', 'read_at', 'created_at')
    list_filter = ('type',)
    search_fields = ('title', 'body', 'user__email')
    raw_id_fields = ('user',)


@admin.register(m.Institution)
class InstitutionAdmin(Base):
    list_display = ('name', 'trust_name', 'owner', 'founded_year', 'created_at')
    search_fields = ('name', 'trust_name', 'owner__email')
    raw_id_fields = ('owner',)


@admin.register(m.AuditLog)
class AuditLogAdmin(Base):
    list_display = ('created_at', 'action', 'actor', 'target_type', 'target_id', 'ip')
    list_filter = ('action', 'target_type', 'actor')   # filter by actor, entity, date
    search_fields = ('action', 'target_id', 'actor__email', 'meta')
    raw_id_fields = ('actor',)
    date_hierarchy = 'created_at'


@admin.register(m.RefreshSession)
class RefreshSessionAdmin(Base):
    list_display = ('user', 'family_id', 'expires_at', 'revoked_at', 'ip', 'created_at')
    list_filter = ('revoked_at',)
    search_fields = ('user__email', 'ip', 'family_id')
    raw_id_fields = ('user',)
    exclude = ('token_hash',)


@admin.register(m.SignupVerification)
class SignupVerificationAdmin(Base):
    list_display = ('target', 'channel', 'attempts', 'verified_at', 'consumed_at', 'expires_at', 'created_at')
    list_filter = ('channel',)
    search_fields = ('target', 'ip')
    exclude = ('code_hash',)


@admin.register(m.Captcha)
class CaptchaAdmin(Base):
    list_display = ('cid', 'expires_at', 'used_at', 'created_at')
    search_fields = ('cid',)
    exclude = ('answer_hash',)


@admin.register(m.Counter)
class CounterAdmin(Base):
    list_display = ('key', 'seq')


class HomeSectionItemInline(admin.TabularInline):
    model = m.HomeSectionItem
    extra = 1
    fields = ('school', 'sort_order')
    raw_id_fields = ('school',)
    ordering = ('sort_order',)


STANDARD_SECTIONS = [('featured', 'Featured schools', 10), ('recommended', 'Recommended for you', 20), ('rankings', 'Top ranked schools', 30)]


@admin.register(m.HomeSection)
class HomeSectionAdmin(Base):
    """Home sections manager: add / remove / reorder schools, schedule start and end dates, rename, switch on/off.
    A section that is off, outside its dates or empty makes the website use its automatic rules instead."""
    list_display = ('title', 'key', 'sort_order', 'is_active', 'live', 'start_at', 'end_at', 'school_count')
    list_editable = ('sort_order', 'is_active')
    list_filter = ('is_active',)
    search_fields = ('title', 'key')
    inlines = (HomeSectionItemInline,)
    change_list_template = 'admin/core/homesection/change_list.html'

    def get_urls(self):
        return [path('seed/', self.admin_site.admin_view(self.seed_view), name='core_homesection_seed')] + super().get_urls()

    def seed_view(self, request):
        if request.method == 'POST' and self.has_add_permission(request):
            made = 0
            for key, title, order in STANDARD_SECTIONS:
                _, c = m.HomeSection.objects.get_or_create(key=key, defaults={'title': title, 'sort_order': order})
                made += c
            self.message_user(request, f'{made} standard section(s) created. Open one and add schools; the website updates within a minute.', messages.SUCCESS)
        return HttpResponseRedirect(reverse('admin:core_homesection_changelist'))

    def changelist_view(self, request, extra_context=None):
        return super().changelist_view(request, {'gg_seed_url': reverse('admin:core_homesection_seed'), **(extra_context or {})})

    @admin.display(boolean=True, description='live now')
    def live(self, o): return o.is_live()

    @admin.display(description='schools')
    def school_count(self, o): return o.items.count()


@admin.register(m.ImportBatch)
class ImportBatchAdmin(Base):
    list_display = ('id', 'created_at', 'by', 'filename', 'created', 'updated_count', 'skipped', 'undone_at')
    readonly_fields = [f.name for f in m.ImportBatch._meta.fields]

    def has_add_permission(self, request): return False

    def has_change_permission(self, request, obj=None): return False


@admin.register(m.SiteSetting)
class SiteSettingAdmin(Base):
    list_display = ('key', 'value', 'note')
    search_fields = ('key',)


# Modern look & feel (Tailwind + React templates in backend/templates/admin/). Must stay last.
from . import admin_site  # noqa: E402
from . import admin_panel  # noqa: E402
admin_panel.install(admin.site)
admin_site.install(admin.site)


class PaymentInline(admin.TabularInline):
    model = m.Payment
    extra = 0
    can_delete = False
    fields = ('receipt_no', 'transaction_id', 'amount', 'method', 'status', 'paid_at')
    readonly_fields = fields


class AdmissionFileInline(admin.TabularInline):
    model = m.AdmissionFile
    extra = 0
    fields = ('kind', 'file_name', 'content_type', 'size', 'preview')
    readonly_fields = ('kind', 'file_name', 'content_type', 'size', 'preview')
    can_delete = True
    show_change_link = False

    def has_add_permission(self, request, obj=None):
        return False

    @admin.display(description='Preview')
    def preview(self, f):
        if not f.pk:
            return '-'
        if f.content_type.startswith('image/'):
            return format_html('<a href="/api/admissions/{}/files/{}" target="_blank">open</a>', f.admission_id, f.pk)
        return format_html('<a href="/api/admissions/{}/files/{}" target="_blank">open PDF</a>', f.admission_id, f.pk)


@admin.register(m.Admission)
class AdmissionAdmin(Base):
    """Super admin: who applied for admission, for which student, in which school, paid or not."""
    list_display = ('reference', 'created_at', 'student_name', 'class_applying', 'parent', 'parent_contact', 'school_name', 'school_city', 'school_owner',
                    'status_badge', 'fee_amount', 'payment_badge')
    list_display_links = ('reference', 'student_name')
    list_filter = ('status', 'payment_status', 'class_applying', 'school__state', 'school__city', 'school__type', 'created_at')
    search_fields = ('reference', 'slug', 'student_name', 'guardian_name', 'phone', 'email', 'applicant__email', 'school__name', 'school__city', 'school__owner__email')
    raw_id_fields = ('school', 'applicant')
    readonly_fields = ('reference', 'slug', 'track_link', 'school_summary', 'parent_account', 'paid_at', 'created_at', 'updated_at')
    date_hierarchy = 'created_at'
    list_select_related = ('school', 'school__owner', 'applicant')
    fieldsets = (
        ('Application', {'fields': ('reference', 'status', 'review_note', 'track_link', 'created_at', 'updated_at')}),
        ('School applied to', {'fields': ('school_summary', 'school', 'class_applying', 'session')}),
        ('Student', {'fields': ('student_name', 'dob', 'gender', 'previous_school')}),
        ('Parent or guardian', {'fields': ('parent_account', 'applicant', 'guardian_name', 'relation', 'phone', 'email', 'address', 'message')}),
        ('Application fee', {'fields': ('fee_amount', 'payment_status', 'paid_at')}),
        ('Technical', {'classes': ('collapse',), 'fields': ('slug',)}),
    )
    inlines = [AdmissionFileInline, PaymentInline]
    actions = ['export_csv', 'resend_details']

    @admin.action(description='Email the full admission + payment details again (student, school and admins)')
    def resend_details(self, request, qs):
        from .admission_mail import send_application_mails, send_payment_mails
        n = 0
        for a in qs.select_related('school', 'applicant'):
            send_application_mails(a)
            p = a.payments.filter(status='success').order_by('-paid_at').first()
            if p:
                send_payment_mails(a, p)
            n += 1
        self.message_user(request, f'Emails sent for {n} application(s).')

    @admin.display(description='Parent (account)', ordering='applicant__email')
    def parent(self, a):
        return f'{a.applicant.first_name} {a.applicant.last_name} <{a.applicant.email}>'

    @admin.display(description='Phone')
    def parent_contact(self, a):
        return a.phone

    @admin.display(description='School', ordering='school__name')
    def school_name(self, a):
        return f'{a.school.name}{f" ({a.school.branch_name})" if a.school.branch_name else ""}'

    @admin.display(description='City', ordering='school__city')
    def school_city(self, a):
        return f'{a.school.city}, {a.school.state}'

    @admin.display(description='School owner')
    def school_owner(self, a):
        o = a.school.owner
        return o.email if o else '-'

    @admin.display(description='Status', ordering='status')
    def status_badge(self, a):
        return badge(a.status)

    @admin.display(description='Payment', ordering='payment_status')
    def payment_badge(self, a):
        c = {'paid': '#15803d', 'unpaid': '#b45309'}.get(a.payment_status, '#64748b')
        return format_html('<span style="background:{}1a;color:{};padding:2px 10px;border-radius:999px;font-weight:600;font-size:12px">{}</span>', c, c, a.payment_status)

    @admin.display(description='School details')
    def school_summary(self, a):
        s, o = a.school, a.school.owner
        return format_html('<b>{}</b>{}<br>{}, {} · {}<br>Owner: {}', s.name, f' ({s.branch_name})' if s.branch_name else '', s.city, s.state, s.type, o.email if o else 'no owner')

    @admin.display(description='Parent account')
    def parent_account(self, a):
        u = a.applicant
        return format_html('<b>{} {}</b><br>{} · {}', u.first_name, u.last_name, u.email, u.phone or 'no phone')

    @admin.display(description='Public tracking URL')
    def track_link(self, a):
        from . import conf
        return format_html('<a href="{0}/admissions/track/{1}" target="_blank">{0}/admissions/track/{1}</a>', conf.FRONTEND_URL, a.slug) if a.slug else '-'

    @admin.action(description='Download selected as CSV')
    def export_csv(self, request, queryset):
        import csv
        from django.http import HttpResponse
        resp = HttpResponse(content_type='text/csv')
        resp['Content-Disposition'] = 'attachment; filename="admissions.csv"'
        w = csv.writer(resp)
        w.writerow(['Reference', 'Date', 'Student', 'Class', 'Parent', 'Parent email', 'Phone', 'School', 'City', 'State', 'Status', 'Fee', 'Payment'])
        for a in queryset.select_related('school', 'applicant'):
            w.writerow([a.reference, a.created_at.strftime('%Y-%m-%d'), a.student_name, a.class_applying, a.guardian_name, a.applicant.email, a.phone,
                        a.school.name, a.school.city, a.school.state, a.status, a.fee_amount, a.payment_status])
        return resp


@admin.register(m.Payment)
class PaymentAdmin(Base):
    list_display = ('receipt_no', 'paid_at', 'admission', 'amount', 'method', 'status', 'transaction_id')
    list_filter = ('status', 'method', 'paid_at')
    search_fields = ('receipt_no', 'transaction_id', 'admission__reference', 'admission__student_name', 'admission__school__name')
    raw_id_fields = ('admission',)
    date_hierarchy = 'paid_at'


@admin.register(m.AdmissionFile)
class AdmissionFileAdmin(Base):
    list_display = ('file_name', 'kind', 'content_type', 'size', 'admission', 'created_at')
    fieldsets = (('File', {'fields': ('admission', 'kind', 'file_name', 'content_type', 'size')}),)
    list_filter = ('kind', 'content_type')
    search_fields = ('file_name', 'admission__reference', 'admission__student_name')
    raw_id_fields = ('admission',)
    exclude = ('data',)


@admin.register(m.StoredImage)
class StoredImageAdmin(Base):
    list_display = ('file_name', 'content_type', 'size', 'folder', 'created_at')
    search_fields = ('file_name', 'folder')
    exclude = ('data',)






# ----------------------------------------------------------------------------- SEO management
from .admin_seo import SeoManagerMixin  # noqa: E402


@admin.register(m.SeoSetting)
class SeoSettingAdmin(SeoManagerMixin, Base):
    """The page itself lives at manager/ (Admin > SEO Management > Dynamic Metadata). This list is the raw table, read-only."""
    list_display = ('school', 'title_override_enabled', 'description_override_enabled', 'updated_by', 'updated_at')
    list_filter = ('title_override_enabled', 'description_override_enabled')
    search_fields = ('school__name', 'school__slug', 'title_override', 'description_override')
    raw_id_fields = ('school',)

    def has_change_permission(self, request, obj=None):
        return request.user.is_active and request.user.has_perm('core.change_seosetting')

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(m.SeoTemplate)
class SeoTemplateAdmin(Base):
    list_display = ('name', 'page_type', 'is_default', 'active', 'priority', 'updated_by', 'updated_at')
    list_filter = ('is_default', 'active', 'page_type')
    search_fields = ('name', 'title_template', 'description_template')

    def has_add_permission(self, request):
        return False  # templates are created in the visual editor (it validates variables and records history)

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(m.SeoVersion)
class SeoVersionAdmin(Base):
    list_display = ('created_at', 'actor', 'kind', 'action', 'school', 'template', 'batch_id')
    list_filter = ('kind', 'action')
    search_fields = ('actor', 'school__name', 'template__name', 'batch_id')
    date_hierarchy = 'created_at'
    raw_id_fields = ('school', 'template')

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
    

@admin.register(m.SlugRedirect)
class SlugRedirectAdmin(Base):
    """Old school URLs that redirect to the current one (created automatically when a slug changes)."""
    list_display = ('old_slug', 'school', 'created_at')
    search_fields = ('old_slug', 'school__name', 'school__slug')
    raw_id_fields = ('school',)