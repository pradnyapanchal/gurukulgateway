# """Photo upload, facilities and clean-up used by the admin school form.   Run:  python manage.py test core.tests_school_images -v 2"""
# import base64

# from django.core.files.uploadedfile import SimpleUploadedFile
# from django.test import TestCase

# from core.errors import ApiError
# from core.models import Facility, Photo, School, StoredImage
# from core.photo_service import add_photo_file, sync_facilities, sync_school_images

# PNG = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==')


# def upload(name='a.png', data=PNG):
#     return SimpleUploadedFile(name, data, content_type='image/png')


# class SchoolImageTests(TestCase):
#     def setUp(self):
#         self.s = School.objects.create(id=7001, slug='img-school', name='Img School', city='Pune', state='Maharashtra', type='Day School', classes='1-5')

#     def test_cover_logo_gallery_reach_the_school_record(self):
#         add_photo_file(self.s.pk, None, 'cover', upload('c.png'))
#         add_photo_file(self.s.pk, None, 'logo', upload('l.png'))
#         add_photo_file(self.s.pk, None, 'gallery', upload('g1.png'))
#         add_photo_file(self.s.pk, None, 'gallery', upload('g2.png'))
#         s = School.objects.get(pk=self.s.pk)
#         self.assertIn('/api/media/', s.image)
#         self.assertIn('/api/media/', s.logo)
#         self.assertEqual(len(s.gallery), 2)
#         self.assertEqual(StoredImage.objects.count(), 4)  # images live in PostgreSQL
#         self.assertTrue(all(p.status == 'approved' for p in Photo.objects.filter(school_id=self.s.pk)))

#     def test_new_cover_replaces_old_cover(self):
#         add_photo_file(self.s.pk, None, 'cover', upload('c1.png'))
#         add_photo_file(self.s.pk, None, 'cover', upload('c2.png'))
#         self.assertEqual(Photo.objects.filter(school_id=self.s.pk, role='cover').count(), 1)
#         self.assertEqual(StoredImage.objects.count(), 1)

#     def test_delete_and_hide_remove_it_from_the_public_record(self):
#         p = add_photo_file(self.s.pk, None, 'gallery', upload('g.png'))
#         p.status = 'rejected'
#         p.save()
#         sync_school_images(self.s.pk)
#         self.assertEqual(School.objects.get(pk=self.s.pk).gallery, [])
#         p.status = 'approved'
#         p.save()
#         sync_school_images(self.s.pk)
#         self.assertEqual(len(School.objects.get(pk=self.s.pk).gallery), 1)
#         p.delete()  # as the admin "delete" button does
#         self.assertEqual(School.objects.get(pk=self.s.pk).gallery, [])
#         self.assertEqual(StoredImage.objects.count(), 0)

#     def test_non_image_is_refused(self):
#         with self.assertRaises(ApiError):
#             add_photo_file(self.s.pk, None, 'gallery', upload('x.png', b'not an image at all'))

#     def test_facility_picks_are_saved_and_removed(self):
#         sync_facilities(self.s.pk, ['Lab|Science Lab', 'Sports and Fitness|Gym'], 'Rooftop garden')
#         names = set(Facility.objects.filter(school_id=self.s.pk).values_list('name', flat=True))
#         self.assertEqual(names, {'Science Lab', 'Gym', 'Rooftop garden'})
#         self.assertIn('Gym', School.objects.get(pk=self.s.pk).facilities)
#         sync_facilities(self.s.pk, ['Lab|Science Lab'], '')
#         self.assertEqual(set(Facility.objects.filter(school_id=self.s.pk).values_list('name', flat=True)), {'Science Lab', 'Rooftop garden'})














"""Photo upload, facilities and clean-up used by the admin school form.   Run:  python manage.py test core.tests_school_images -v 2"""
import base64
import os
from unittest.mock import patch

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase

from core.errors import ApiError
from core.models import Facility, Photo, School, StoredImage
from core.photo_service import add_photo_file, sync_facilities, sync_school_images

PNG = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==')


def upload(name='a.png', data=PNG):
    return SimpleUploadedFile(name, data, content_type='image/png')


class SchoolImageTests(TestCase):
    def setUp(self):
        p = patch.dict(os.environ, {'IMAGE_STORAGE': 'database'})  # these tests check the database path, whatever keys are set
        p.start()
        self.addCleanup(p.stop)
        self.s = School.objects.create(id=7001, slug='img-school', name='Img School', city='Pune', state='Maharashtra', type='Day School', classes='1-5')

    def test_cover_logo_gallery_reach_the_school_record(self):
        add_photo_file(self.s.pk, None, 'cover', upload('c.png'))
        add_photo_file(self.s.pk, None, 'logo', upload('l.png'))
        add_photo_file(self.s.pk, None, 'gallery', upload('g1.png'))
        add_photo_file(self.s.pk, None, 'gallery', upload('g2.png'))
        s = School.objects.get(pk=self.s.pk)
        self.assertIn('/api/media/', s.image)
        self.assertIn('/api/media/', s.logo)
        self.assertEqual(len(s.gallery), 2)
        self.assertEqual(StoredImage.objects.count(), 4)  # images live in PostgreSQL
        self.assertTrue(all(p.status == 'approved' for p in Photo.objects.filter(school_id=self.s.pk)))

    def test_new_cover_replaces_old_cover(self):
        add_photo_file(self.s.pk, None, 'cover', upload('c1.png'))
        add_photo_file(self.s.pk, None, 'cover', upload('c2.png'))
        self.assertEqual(Photo.objects.filter(school_id=self.s.pk, role='cover').count(), 1)
        self.assertEqual(StoredImage.objects.count(), 1)

    def test_delete_and_hide_remove_it_from_the_public_record(self):
        p = add_photo_file(self.s.pk, None, 'gallery', upload('g.png'))
        p.status = 'rejected'
        p.save()
        sync_school_images(self.s.pk)
        self.assertEqual(School.objects.get(pk=self.s.pk).gallery, [])
        p.status = 'approved'
        p.save()
        sync_school_images(self.s.pk)
        self.assertEqual(len(School.objects.get(pk=self.s.pk).gallery), 1)
        p.delete()  # as the admin "delete" button does
        self.assertEqual(School.objects.get(pk=self.s.pk).gallery, [])
        self.assertEqual(StoredImage.objects.count(), 0)

    def test_non_image_is_refused(self):
        with self.assertRaises(ApiError):
            add_photo_file(self.s.pk, None, 'gallery', upload('x.png', b'not an image at all'))

    def test_facility_picks_are_saved_and_removed(self):
        sync_facilities(self.s.pk, ['Lab|Science Lab', 'Sports and Fitness|Gym'], 'Rooftop garden')
        names = set(Facility.objects.filter(school_id=self.s.pk).values_list('name', flat=True))
        self.assertEqual(names, {'Science Lab', 'Gym', 'Rooftop garden'})
        self.assertIn('Gym', School.objects.get(pk=self.s.pk).facilities)
        sync_facilities(self.s.pk, ['Lab|Science Lab'], '')
        self.assertEqual(set(Facility.objects.filter(school_id=self.s.pk).values_list('name', flat=True)), {'Science Lab', 'Rooftop garden'})