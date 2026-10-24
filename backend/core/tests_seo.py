"""Database tests for Dynamic SEO metadata:  python manage.py test core.tests_seo"""
import json

from django.contrib.auth import get_user_model
from django.test import Client, TestCase

from core import models as m
from core import seo


def make_school(name, city, state, **kw):
    return m.School.objects.create(name=name, city=city, state=state, type=kw.pop('type', 'Day School'), classes='Nursery - 12', status=kw.pop('status', 'approved'),
                                   boards=kw.pop('boards', ['CBSE']), **kw)


class SeoDbTests(TestCase):
    def setUp(self):
        self.a = make_school('Alpha School', 'Pune', 'Maharashtra')
        self.b = make_school('Beta School', 'Dehradun', 'Uttarakhand', type='Boarding School')
        self.draft = make_school('Draft School', 'Goa', 'Goa', status='draft')

    def meta(self, school):
        return self.client.get(f'/api/schools/{school.slug}/seo').json()

    def test_default_template_is_seeded_and_public_api_resolves(self):
        self.assertTrue(m.SeoTemplate.objects.filter(is_default=True).exists())
        d = self.meta(self.a)['data']
        self.assertEqual(d['title'], 'Alpha School in Pune, Maharashtra | GurukulGateway')
        self.assertTrue(d['canonical'].endswith('/schools/' + self.a.slug))
        self.assertNotIn('{', d['title'] + d['description'])

    def test_unpublished_school_has_no_public_metadata(self):
        self.assertEqual(self.client.get(f'/api/schools/{self.draft.slug}/seo').status_code, 404)

    def test_override_precedence(self):
        seo.save_school('t', self.a, {'title_override_enabled': True, 'title_override': 'Custom Title'})
        d = self.meta(self.a)['data']
        self.assertEqual(d['title'], 'Custom Title')
        self.assertIn('Alpha School', d['description'])           # description still generated
        seo.save_school('t', self.a, {'title_override_enabled': False})
        self.assertEqual(self.meta(self.a)['data']['title'], 'Alpha School in Pune, Maharashtra | GurukulGateway')
        self.assertEqual(m.SeoSetting.objects.get(school=self.a).title_override, 'Custom Title')   # text kept for re-enabling

    def test_validation(self):
        for bad in ({'title_override_enabled': True, 'title_override': ''}, {'title_override_enabled': True, 'title_override': 'Hi {city}'},
                    {'description_override_enabled': True, 'description_override': 'x' * 400}):
            with self.assertRaises(ValueError):
                seo.save_school('t', self.a, bad)
        with self.assertRaises(ValueError):
            seo.save_template('t', {'name': 'x', 'title_template': '{nope}', 'description_template': '{city}'})
        with self.assertRaises(ValueError):
            seo.save_template('t', {'name': 'x', 'title_template': '{city', 'description_template': '{city}'})

    def test_template_scope_applies_to_group(self):
        seo.save_template('t', {'name': 'Boarding', 'title_template': 'Boarding: {school_name}', 'description_template': 'Stay at {school_name} in {city}', 'scope': {'type': 'Boarding School'}, 'priority': 1})
        self.assertEqual(self.meta(self.b)['data']['title'], 'Boarding: Beta School')
        self.assertTrue(self.meta(self.a)['data']['title'].startswith('Alpha School in Pune'))

    def test_bulk_conflict_confirmation_and_batch_restore(self):
        t = m.SeoTemplate.objects.get(is_default=True)
        seo.save_school('t', self.a, {'title_override_enabled': True, 'title_override': 'Custom Title'})
        sel = {'mode': 'ids', 'ids': [self.a.id, self.b.id]}
        opts = {'template_id': t.pk, 'parts': 'title'}
        prev = seo.run_bulk('t', 'apply_template', sel, opts, True, False)
        self.assertEqual((prev['conflicts'], prev['skipped'], prev['will_update']), (1, 1, 1))
        self.assertEqual(self.meta(self.a)['data']['title'], 'Custom Title')                     # preview changed nothing
        res = seo.run_bulk('t', 'apply_template', sel, opts, False, False)
        self.assertEqual((res['updated'], res['skipped']), (1, 1))
        self.assertTrue(m.SeoSetting.objects.get(school=self.a).title_override_enabled)           # custom value NOT silently replaced
        res = seo.run_bulk('t', 'apply_template', sel, opts, False, True)
        self.assertFalse(m.SeoSetting.objects.get(school=self.a).title_override_enabled)           # replaced after explicit confirmation
        seo.restore_versions('t', batch_id=res['batch_id'])
        self.assertEqual(self.meta(self.a)['data']['title'], 'Custom Title')                      # history restores the previous value
        self.assertTrue(m.SeoVersion.objects.filter(action='restore_version').exists())

    def test_select_all_matching_across_pages_and_restore_default(self):
        for i in range(30):
            make_school(f'Bulk {i}', 'Pune', 'Maharashtra')
        sel = {'mode': 'all', 'filters': {'city': 'Pune'}, 'exclude': [self.a.id]}
        self.assertEqual(seo.run_bulk('t', 'disable_override', sel, {}, True, False)['total'], 30)
        res = seo.run_bulk('t', 'restore_default', sel, {'parts': 'both'}, False, True)
        self.assertEqual(res['updated'], 0)          # nothing to restore: all already default
        seo.save_school('t', self.a, {'description_override_enabled': True, 'description_override': 'Mine'})
        res = seo.run_bulk('t', 'restore_default', {'mode': 'ids', 'ids': [self.a.id]}, {'parts': 'both'}, False, True)
        self.assertEqual(res['updated'], 1)
        self.assertFalse(m.SeoSetting.objects.get(school=self.a).description_override_enabled)
        self.assertEqual(m.School.objects.get(pk=self.a.pk).name, 'Alpha School')                 # school data untouched

    def test_permissions_and_csrf(self):
        url = '/admin/core/seosetting/manager/api/meta'
        self.assertEqual(self.client.get(url).status_code, 302)                                    # anonymous -> login
        U = get_user_model()
        staff = U.objects.create_user('staff', 's@x.com', 'pw', is_staff=True)
        c = Client(); c.force_login(staff)
        self.assertEqual(c.get(url).status_code, 403)                                              # staff without SEO permission
        root = U.objects.create_superuser('root', 'r@x.com', 'pw')
        c = Client(enforce_csrf_checks=True); c.force_login(root)
        self.assertTrue(c.get(url).json()['ok'])
        post = '/admin/core/seosetting/manager/api/preview'
        self.assertEqual(c.post(post, json.dumps({}), content_type='application/json').status_code, 403)   # missing CSRF token
        c2 = Client(); c2.force_login(root)
        r = c2.post(post, json.dumps({'title_template': '{city} | X', 'description_template': 'About {school_name}', 'school_id': self.a.id}), content_type='application/json').json()
        self.assertEqual(r['title'], 'Pune | X')
        bad = c2.post(post, json.dumps({'title_template': '{oops}', 'description_template': 'x'}), content_type='application/json').json()
        self.assertTrue(bad['errors'])

    def test_slug_change_creates_permanent_redirect_and_sitemap(self):
        old = self.a.slug
        self.a.slug = 'alpha-school-new-address'
        self.a.save()
        self.assertEqual(self.client.get(f'/api/schools/{old}/seo').json()['data'], {'redirect': '/schools/alpha-school-new-address'})
        self.assertEqual(self.client.get('/api/schools/alpha-school-new-address/seo').status_code, 200)
        self.a.slug = old                                   # changing back must not leave a loop
        self.a.save()
        self.assertFalse(m.SlugRedirect.objects.filter(old_slug=old).exists())
        self.assertEqual(self.client.get('/api/schools/nope-nope/seo').status_code, 404)

    def test_noindex_canonical_image_and_sitemap(self):
        seo.save_school('t', self.a, {'noindex': True, 'canonical_override': '/schools/alpha-main', 'og_image_override': 'https://cdn.example.com/a.jpg'})
        d = self.meta(self.a)['data']
        self.assertTrue(d['noindex'])
        self.assertTrue(d['canonical'].endswith('/schools/alpha-main'))
        self.assertEqual(d['image'], 'https://cdn.example.com/a.jpg')
        slugs = [x['slug'] for x in self.client.get('/api/seo/sitemap').json()['data']['schools']]
        self.assertNotIn(self.a.slug, slugs)                # noindex pages are not in the sitemap
        self.assertIn(self.b.slug, slugs)
        self.assertNotIn(self.draft.slug, slugs)            # drafts never are
        with self.assertRaises(ValueError):
            seo.save_school('t', self.a, {'canonical_override': 'https://evil.example/x'})

    def test_mass_noindex_needs_confirmation(self):
        for i in range(25):
            make_school(f'Mass {i}', 'Pune', 'Maharashtra')
        sel = {'mode': 'all', 'filters': {'city': 'Pune'}}
        self.assertTrue(seo.run_bulk('t', 'noindex_on', sel, {}, True, False)['mass_noindex'])
        with self.assertRaises(ValueError):
            seo.run_bulk('t', 'noindex_on', sel, {}, False, False)
        self.assertEqual(seo.run_bulk('t', 'noindex_on', sel, {}, False, True)['updated'], 26)
