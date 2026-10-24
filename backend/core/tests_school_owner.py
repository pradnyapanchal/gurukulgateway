from django.test import TestCase

from core import models as m
from core.serializers import school_json


class SchoolOwnerTests(TestCase):
    def setUp(self):
        self.owner = m.SchoolOwner.objects.create(name='A. Sharma', email='  Sharma@Example.COM ', phone='9876543210',
                                                  designation='Director', vendor_name='Sharma Education Trust')
        self.school = m.School.objects.create(name='Test School', city='Pune', state='Maharashtra', type='Day School', classes='Nursery - 12',
                                              address='x', vendor=self.owner)

    def test_email_is_normalised(self):
        self.assertEqual(self.owner.email, 'sharma@example.com')

    def test_owner_has_schools(self):
        self.assertEqual(list(self.owner.schools.values_list('id', flat=True)), [self.school.id])

    def test_vendor_never_in_public_json(self):
        blob = str(school_json(self.school)).lower()
        for needle in ('vendor', 'sharma', '9876543210', 'director'):
            self.assertNotIn(needle, blob)
