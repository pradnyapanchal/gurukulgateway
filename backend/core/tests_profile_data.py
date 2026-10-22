"""Run: python manage.py test core.tests_profile_data
Checks that rows typed in the admin (class fees, results, videos, resources) reach the profile API output."""
from django.test import TestCase

from . import models as m
from .serializers import school_profile_json


class ProfileDataTests(TestCase):
    def setUp(self):
        self.school = m.School(name='Test School', city='Delhi', state='Delhi', type='Day School', classes='Nursery - 2')
        self.school.save()

    def test_plain_school_has_no_extra_keys(self):
        d = school_profile_json(self.school)
        for key in ('classFees', 'resources'):
            self.assertNotIn(key, d)

    def test_create_read_update_delete_class_fee(self):
        fee = m.ClassFee.objects.create(school=self.school, class_name='Nursery', annual_fee=120000, min_age='3 years and above')  # create
        row = school_profile_json(self.school)['classFees'][0]                                                                      # read
        self.assertEqual((row['cls'], row['annualFee'], row['minAge'], row['session']), ('Nursery', 120000, '3 years and above', '2027-2028'))
        fee.annual_fee = 130000; fee.save()                                                                                         # update
        self.assertEqual(school_profile_json(self.school)['classFees'][0]['annualFee'], 130000)
        fee.delete()                                                                                                                # delete
        self.assertNotIn('classFees', school_profile_json(self.school))

    def test_results_videos_resources_override_json_fields(self):
        m.SchoolResult.objects.create(school=self.school, year=2025, level='Class 12', pass_percent=96.3, distinction=62, top_score='96%')
        m.SchoolVideo.objects.create(school=self.school, title='Campus tour', youtube_id='https://youtu.be/dQw4w9WgXcQ')
        m.SchoolResource.objects.create(school=self.school, title='Syllabus', url='https://www.cbse.gov.in')
        d = school_profile_json(self.school)
        self.assertEqual(d['results'][0]['passPercent'], 96.3)
        self.assertEqual(d['videos'][0]['youtubeId'], 'dQw4w9WgXcQ')  # full link is reduced to the id
        self.assertEqual(d['resources'][0]['url'], 'https://www.cbse.gov.in')
