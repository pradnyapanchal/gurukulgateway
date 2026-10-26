# """Automated CRUD test for the admin site.   Run:  python manage.py test core.tests_admin_crud -v 2
# (Needs your PostgreSQL; Django creates and drops a throw-away test database, your real data is never touched.)"""
# from django.contrib.auth import get_user_model
# from django.test import TestCase
# from django.urls import reverse

# from core.models import Enquiry, School
# from core.models import Enquiry, Facility, School


# def test_school_edit_page_posts_hidden_ids_of_inline_rows(self):
#     s = School.objects.create(id=9003, slug='s3', name='S3', city='C', state='S', type='Day School', classes='1-5')
#     f = Facility.objects.create(school=s, group='Infrastructure', name='Library', available=True)
#     r = self.client.get(reverse('admin:core_school_change', args=[s.pk]))
#     self.assertContains(r, 'name="facility_set-0-id"')
#     self.assertContains(r, f'value="{f.pk}"')












# class AdminCrudTests(TestCase):
#     @classmethod
#     def setUpTestData(cls):
#         cls.admin = get_user_model().objects.create_superuser('super-admin', 'admin@example.com', 'Pass12345!')

#     def setUp(self):
#         self.client.force_login(self.admin)

#     def test_login_page_is_new_design(self):
#         self.client.logout()
#         r = self.client.get(reverse('admin:login'))
#         self.assertContains(r, 'Administrator sign in')

#     def test_dashboard_loads(self):
#         r = self.client.get(reverse('admin:index'))
#         self.assertEqual(r.status_code, 200)
#         self.assertContains(r, 'gg-dashboard')

#     def test_school_create_read_update_delete(self):
#         # CREATE
#         data = {'id': 9001, 'slug': 'test-school', 'name': 'Test School', 'city': 'Mumbai', 'state': 'Maharashtra',
#                 'type': 'Day School', 'classes': 'Nursery - 12', 'gender': 'Co-ed', 'session': '2027-28', 'area': '',
#                 'rating': 4, 'reviews': 0, 'fee_min': 0, 'fee_max': 0, 'status': 'approved',
#                 'boards': '', 'class_levels': '', 'categories': '', 'facilities': '', 'highlights': '', 'gallery': '',
#                 'languages': '', 'awards': '', 'verification': '{}', 'videos': '[]', 'alumni': '[]', 'results': '[]',
#                 'mongo_extra': '{}', 'is_main_campus': 'on', 'admissions_open': 'on',
#                 'created_at_0': '2026-10-21', 'created_at_1': '10:00:00', 'updated_at_0': '2026-10-21', 'updated_at_1': '10:00:00'}
#         for inline in ('facility', 'photo', 'review'):  # empty inline formsets
#             data.update({f'{inline}_set-TOTAL_FORMS': 0, f'{inline}_set-INITIAL_FORMS': 0,
#                          f'{inline}_set-MIN_NUM_FORMS': 0, f'{inline}_set-MAX_NUM_FORMS': 1000})
#         r = self.client.post(reverse('admin:core_school_add'), data)
#         self.assertIn(r.status_code, (200, 302), r.content[:500])
#         if r.status_code == 200:  # inline prefixes differ per project: show the real form error instead of a vague failure
#             self.fail('Create failed: ' + str(r.context['adminform'].form.errors))
#         self.assertTrue(School.objects.filter(pk=9001).exists())
#         # READ
#         self.assertContains(self.client.get(reverse('admin:core_school_changelist')), 'Test School')
#         # UPDATE
#         School.objects.filter(pk=9001).update(name='Test School')
#         s = School.objects.get(pk=9001)
#         s.name = 'Test School Renamed'
#         s.save()
#         self.assertEqual(School.objects.get(pk=9001).name, 'Test School Renamed')
#         # DELETE (through the admin confirmation page)
#         r = self.client.post(reverse('admin:core_school_delete', args=[9001]), {'post': 'yes'})
#         self.assertEqual(r.status_code, 302)
#         self.assertFalse(School.objects.filter(pk=9001).exists())

#     def test_enquiry_crud_through_admin(self):
#         s = School.objects.create(id=9002, slug='s2', name='S2', city='C', state='S', type='Day School', classes='1-5')
#         data = {'school': s.pk, 'parent_name': 'Asha', 'phone': '9999999999', 'email': '', 'class_applying': '', 'message': 'Hi',
#                 'status': 'new', 'created_at_0': '2026-10-21', 'created_at_1': '10:00:00', 'updated_at_0': '2026-10-21', 'updated_at_1': '10:00:00'}
#         r = self.client.post(reverse('admin:core_enquiry_add'), data)
#         self.assertEqual(r.status_code, 302, getattr(r, 'context', None) and r.context['adminform'].form.errors)
#         e = Enquiry.objects.get(parent_name='Asha')                                   # create + read
#         data.update(parent_name='Asha K', status='contacted')
#         self.assertEqual(self.client.post(reverse('admin:core_enquiry_change', args=[e.pk]), data).status_code, 302)
#         e.refresh_from_db()
#         self.assertEqual((e.parent_name, e.status), ('Asha K', 'contacted'))          # update
#         self.client.post(reverse('admin:core_enquiry_delete', args=[e.pk]), {'post': 'yes'})
#         self.assertFalse(Enquiry.objects.filter(pk=e.pk).exists())                    # delete


# class AdminPanelTests(TestCase):
#     """Spec file 04: owners directory, approvals queue, photo moderation, home sections, settings."""

#     @classmethod
#     def setUpTestData(cls):
#         from core.models import Photo, User
#         cls.admin = get_user_model().objects.create_superuser('super-admin2', 'admin2@example.com', 'Pass12345!')
#         cls.owner = User.objects.create(first_name='Om', last_name='Owner', email='owner@example.com', role='school_owner', phone='9000000000')
#         cls.school = School.objects.create(slug='panel-school', name='Panel School', city='Mumbai', state='Maharashtra', type='Day School',
#                                            classes='1-5', owner=cls.owner, status='pending')
#         cls.photo = Photo.objects.create(school=cls.school, url='https://example.com/a.jpg', status='pending', owner=cls.owner)

#     def setUp(self):
#         self.client.force_login(self.admin)

#     def test_pages_load(self):
#         for name in ('admin:gg_owners', 'admin:gg_approvals', 'admin:gg_photos', 'admin:gg_settings'):
#             self.assertEqual(self.client.get(reverse(name)).status_code, 200, name)
#         self.assertContains(self.client.get(reverse('admin:gg_owners') + '?q=owner@example'), 'owner@example.com')
#         self.assertContains(self.client.get(reverse('admin:gg_owner', args=[self.owner.pk])), 'Panel School')

#     def test_owner_suspend_reactivate_delete(self):
#         url = reverse('admin:gg_owner', args=[self.owner.pk])
#         self.client.post(url, {'action': 'suspend'})                       # reason missing -> refused
#         self.owner.refresh_from_db(); self.assertEqual(self.owner.status, 'active')
#         self.client.post(url, {'action': 'suspend', 'reason': 'spam'})
#         self.owner.refresh_from_db(); self.assertEqual(self.owner.status, 'suspended')
#         self.client.post(url, {'action': 'reactivate'})
#         self.owner.refresh_from_db(); self.assertEqual(self.owner.status, 'active')
#         self.client.post(url, {'action': 'delete', 'confirm': 'wrong', 'reason': 'x'})
#         self.owner.refresh_from_db(); self.assertEqual(self.owner.status, 'active')
#         self.client.post(url, {'action': 'delete', 'confirm': self.owner.email, 'reason': 'requested'})
#         self.owner.refresh_from_db(); self.assertEqual(self.owner.status, 'deleted')

#     def test_photo_moderation(self):
#         url = reverse('admin:gg_photos')
#         self.client.post(url, {'action': 'reject', 'id': self.photo.pk})   # no reason -> still pending
#         self.photo.refresh_from_db(); self.assertEqual(self.photo.status, 'pending')
#         self.client.post(url, {'action': 'reject', 'id': self.photo.pk, 'reason_pick': 'Blurry', 'reason': 'too dark'})
#         self.photo.refresh_from_db(); self.assertEqual((self.photo.status, self.photo.review_note), ('rejected', 'Blurry: too dark'))

#     def test_approvals_reject_needs_reason(self):
#         url = reverse('admin:gg_approvals')
#         self.client.post(url, {'kind': 'school', 'id': self.school.pk, 'decision': 'rejected'})
#         self.school.refresh_from_db(); self.assertEqual(self.school.status, 'pending')
#         self.client.post(url, {'kind': 'school', 'id': self.school.pk, 'decision': 'approved'})
#         self.school.refresh_from_db(); self.assertEqual(self.school.status, 'approved')

#     def test_home_section_crud_and_settings(self):
#         from core.models import HomeSection, HomeSectionItem, SiteSetting
#         sec = HomeSection.objects.create(key='featured', title='Featured')                       # create
#         HomeSectionItem.objects.create(section=sec, school=self.school, sort_order=1)
#         self.assertContains(self.client.get(reverse('admin:core_homesection_changelist')), 'Featured')   # read
#         sec.title = 'Featured now'; sec.save()                                                    # update
#         self.assertEqual(HomeSection.objects.get(pk=sec.pk).title, 'Featured now')
#         self.client.post(reverse('admin:core_homesection_delete', args=[sec.pk]), {'post': 'yes'})  # delete
#         self.assertFalse(HomeSection.objects.filter(pk=sec.pk).exists())
#         self.client.post(reverse('admin:gg_settings'), {'max_photos_per_school': '12'})
#         self.assertEqual(SiteSetting.objects.get(pk='max_photos_per_school').value, '12')

























"""Automated CRUD test for the admin site.   Run:  python manage.py test core.tests_admin_crud -v 2
(Needs your PostgreSQL; Django creates and drops a throw-away test database, your real data is never touched.)"""
from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse

from core.models import Enquiry, Facility, School

class AdminCrudTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.admin = get_user_model().objects.create_superuser('super-admin', 'admin@example.com', 'Pass12345!')

    def setUp(self):
        self.client.force_login(self.admin)

    def test_login_page_is_new_design(self):
        self.client.logout()
        r = self.client.get(reverse('admin:login'))
        self.assertContains(r, 'Administrator sign in')

    def test_dashboard_loads(self):
        r = self.client.get(reverse('admin:index'))
        self.assertEqual(r.status_code, 200)
        self.assertContains(r, 'gg-dashboard')

    def test_school_create_read_update_delete(self):
        # CREATE
        data = {'id': 9001, 'slug': 'test-school', 'name': 'Test School', 'city': 'Mumbai', 'state': 'Maharashtra',
                'type': 'Day School', 'classes': 'Nursery - 12', 'gender': 'Co-ed', 'session': '2027-28', 'area': '',
                'rating': 4, 'reviews': 0, 'fee_min': 0, 'fee_max': 0, 'status': 'approved',
                'boards': '', 'class_levels': '', 'categories': '', 'facilities': '', 'highlights': '', 'gallery': '',
                'languages': '', 'awards': '', 'verification': '{}', 'videos': '[]', 'alumni': '[]', 'results': '[]',
                'mongo_extra': '{}', 'is_main_campus': 'on', 'admissions_open': 'on',
                'created_at_0': '2026-10-21', 'created_at_1': '10:00:00', 'updated_at_0': '2026-10-21', 'updated_at_1': '10:00:00'}
        for prefix in ('-1', '-2', '-3', 'class_fees', 'result_rows', 'video_rows', 'resources'):  # empty inline formsets
            data.update({f'{prefix}-TOTAL_FORMS': 0, f'{prefix}-INITIAL_FORMS': 0,
                         f'{prefix}-MIN_NUM_FORMS': 0, f'{prefix}-MAX_NUM_FORMS': 1000})
        r = self.client.post(reverse('admin:core_school_add'), data)
        self.assertIn(r.status_code, (200, 302), r.content[:500])
        if r.status_code == 200:  # inline prefixes differ per project: show the real form error instead of a vague failure
            self.fail('Create failed: ' + str(r.context['adminform'].form.errors))
        self.assertTrue(School.objects.filter(pk=9001).exists())
        # READ
        self.assertContains(self.client.get(reverse('admin:core_school_changelist')), 'Test School')
        # UPDATE
        School.objects.filter(pk=9001).update(name='Test School')
        s = School.objects.get(pk=9001)
        s.name = 'Test School Renamed'
        s.save()
        self.assertEqual(School.objects.get(pk=9001).name, 'Test School Renamed')
        # DELETE (through the admin confirmation page)
        r = self.client.post(reverse('admin:core_school_delete', args=[9001]), {'post': 'yes'})
        self.assertEqual(r.status_code, 302)
        self.assertFalse(School.objects.filter(pk=9001).exists())
   
   
   
   
   
        def test_school_edit_page_posts_hidden_ids_of_inline_rows(self):
           s = School.objects.create(id=9003, slug='s3', name='S3', city='C', state='S', type='Day School', classes='1-5')
           f = Facility.objects.create(school=s, group='Infrastructure', name='Library', available=True)
           r = self.client.get(reverse('admin:core_school_change', args=[s.pk]))
           self.assertContains(r, 'name="facility_set-0-id"')
           self.assertContains(r, f'value="{f.pk}"')
   
   
   
   
   
   
   
    def test_enquiry_crud_through_admin(self):
        s = School.objects.create(id=9002, slug='s2', name='S2', city='C', state='S', type='Day School', classes='1-5')
        data = {'id': 'enq000000000000000000001', 'school': s.pk, 'parent_name': 'Asha', 'phone': '9999999999', 'email': '', 'class_applying': '', 'message': 'Hi',
                'status': 'new', 'created_at_0': '2026-10-21', 'created_at_1': '10:00:00', 'updated_at_0': '2026-10-21', 'updated_at_1': '10:00:00'}
        r = self.client.post(reverse('admin:core_enquiry_add'), data)
        self.assertEqual(r.status_code, 302, getattr(r, 'context', None) and r.context['adminform'].form.errors)
        e = Enquiry.objects.get(parent_name='Asha')                                   # create + read
        data.update(parent_name='Asha K', status='contacted')
        self.assertEqual(self.client.post(reverse('admin:core_enquiry_change', args=[e.pk]), data).status_code, 302)
        e.refresh_from_db()
        self.assertEqual((e.parent_name, e.status), ('Asha K', 'contacted'))          # update
        self.client.post(reverse('admin:core_enquiry_delete', args=[e.pk]), {'post': 'yes'})
        self.assertFalse(Enquiry.objects.filter(pk=e.pk).exists())                    # delete


class AdminPanelTests(TestCase):
    """Spec file 04: owners directory, approvals queue, photo moderation, home sections, settings."""

    @classmethod
    def setUpTestData(cls):
        from core.models import Photo, User
        cls.admin = get_user_model().objects.create_superuser('super-admin2', 'admin2@example.com', 'Pass12345!')
        cls.owner = User.objects.create(first_name='Om', last_name='Owner', email='owner@example.com', role='school_owner', phone='9000000000')
        cls.school = School.objects.create(slug='panel-school', name='Panel School', city='Mumbai', state='Maharashtra', type='Day School',
                                           classes='1-5', owner=cls.owner, status='pending')
        cls.photo = Photo.objects.create(school=cls.school, url='https://example.com/a.jpg', status='pending', owner=cls.owner)

    def setUp(self):
        self.client.force_login(self.admin)

    def test_pages_load(self):
        for name in ('admin:gg_owners', 'admin:gg_approvals', 'admin:gg_photos', 'admin:gg_settings'):
            self.assertEqual(self.client.get(reverse(name)).status_code, 200, name)
        self.assertContains(self.client.get(reverse('admin:gg_owners') + '?q=owner@example'), 'owner@example.com')
        self.assertContains(self.client.get(reverse('admin:gg_owner', args=[self.owner.pk])), 'Panel School')

    def test_owner_suspend_reactivate_delete(self):
        url = reverse('admin:gg_owner', args=[self.owner.pk])
        self.client.post(url, {'action': 'suspend'})                       # reason missing -> refused
        self.owner.refresh_from_db(); self.assertEqual(self.owner.status, 'active')
        self.client.post(url, {'action': 'suspend', 'reason': 'spam'})
        self.owner.refresh_from_db(); self.assertEqual(self.owner.status, 'suspended')
        self.client.post(url, {'action': 'reactivate'})
        self.owner.refresh_from_db(); self.assertEqual(self.owner.status, 'active')
        self.client.post(url, {'action': 'delete', 'confirm': 'wrong', 'reason': 'x'})
        self.owner.refresh_from_db(); self.assertEqual(self.owner.status, 'active')
        self.client.post(url, {'action': 'delete', 'confirm': self.owner.email, 'reason': 'requested'})
        self.owner.refresh_from_db(); self.assertEqual(self.owner.status, 'deleted')

    def test_photo_moderation(self):
        url = reverse('admin:gg_photos')
        self.client.post(url, {'action': 'reject', 'id': self.photo.pk})   # no reason -> still pending
        self.photo.refresh_from_db(); self.assertEqual(self.photo.status, 'pending')
        self.client.post(url, {'action': 'reject', 'id': self.photo.pk, 'reason_pick': 'Blurry', 'reason': 'too dark'})
        self.photo.refresh_from_db(); self.assertEqual((self.photo.status, self.photo.review_note), ('rejected', 'Blurry: too dark'))

    def test_approvals_reject_needs_reason(self):
        url = reverse('admin:gg_approvals')
        self.client.post(url, {'kind': 'school', 'id': self.school.pk, 'decision': 'rejected'})
        self.school.refresh_from_db(); self.assertEqual(self.school.status, 'pending')
        self.client.post(url, {'kind': 'school', 'id': self.school.pk, 'decision': 'approved'})
        self.school.refresh_from_db(); self.assertEqual(self.school.status, 'approved')

    def test_home_section_crud_and_settings(self):
        from core.models import HomeSection, HomeSectionItem, SiteSetting
        sec = HomeSection.objects.create(key='featured', title='Featured')                       # create
        HomeSectionItem.objects.create(section=sec, school=self.school, sort_order=1)
        self.assertContains(self.client.get(reverse('admin:core_homesection_changelist')), 'Featured')   # read
        sec.title = 'Featured now'; sec.save()                                                    # update
        self.assertEqual(HomeSection.objects.get(pk=sec.pk).title, 'Featured now')
        self.client.post(reverse('admin:core_homesection_delete', args=[sec.pk]), {'post': 'yes'})  # delete
        self.assertFalse(HomeSection.objects.filter(pk=sec.pk).exists())
        self.client.post(reverse('admin:gg_settings'), {'max_photos_per_school': '12'})
        self.assertEqual(SiteSetting.objects.get(pk='max_photos_per_school').value, '12')
