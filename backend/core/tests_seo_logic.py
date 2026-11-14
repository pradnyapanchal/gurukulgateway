"""Database-free tests for the SEO engine: python manage.py test core.tests_seo_logic   (also runs with plain unittest)."""
import unittest
from types import SimpleNamespace as NS

from core import seo


def S(**k):
    return NS(**{**dict(name='Welham Boys School', branch_name='', city='Dehradun', state='Uttarakhand', type='Boarding School', boards=['CBSE', 'ICSE'],
                        classes='Class 1 - 12', academic_session='2027-28', session='2027-28'), **k})


def T(t, d, **k):
    return NS(pk=k.get('pk', 1), name=k.get('name', 'T'), title_template=t, description_template=d, scope=k.get('scope', {}),
              priority=k.get('priority', 0), is_default=k.get('is_default', False), active=True)


class Validation(unittest.TestCase):
    def test_valid(self):
        self.assertEqual(seo.validate_template('{school_name} in {city}'), [])

    def test_unknown_variable_with_suggestion(self):
        e = seo.validate_template('{school_nme} x')
        self.assertIn('unknown variable', e[0])
        self.assertIn('school_name', e[0])

    def test_unbalanced_and_empty(self):
        self.assertTrue(any('not closed' in x for x in seo.validate_template('{city')))
        self.assertTrue(any('not closed' in x for x in seo.validate_template('city}')))
        self.assertEqual(seo.validate_template('  '), ['Template is empty.'])

    def test_override_rules(self):
        self.assertTrue(seo.validate_override('title', True, ''))
        self.assertFalse(seo.validate_override('title', False, ''))
        self.assertTrue(seo.validate_override('title', True, 'Has {city}'))
        self.assertTrue(seo.validate_override('title', True, 'x' * 121))
        self.assertTrue(seo.validate_override('description', True, 'x' * 321))


class Rendering(unittest.TestCase):
    def test_full(self):
        r, u = seo.render_template(seo.BUILTIN.title_template, S())
        self.assertEqual(r, 'Welham Boys School in Dehradun, Uttarakhand | GurukulGateway')
        self.assertEqual(u, [])

    def test_missing_state_is_tidied(self):
        r, u = seo.render_template(seo.BUILTIN.title_template, S(state=''))
        self.assertEqual(r, 'Welham Boys School in Dehradun | GurukulGateway')
        self.assertEqual(u, ['state'])

    def test_missing_city_and_state(self):
        r, _ = seo.render_template(seo.BUILTIN.title_template, S(city='', state=''))
        self.assertEqual(r, 'Welham Boys School | GurukulGateway')
        d, _ = seo.render_template(seo.BUILTIN.description_template, S(city='', state=''))
        self.assertNotIn('{', d)
        self.assertNotIn('  ', d)

    def test_name_fallback_and_all_variables(self):
        self.assertEqual(seo.render_template('{school_name}', S(name=''))[0], 'School')
        r, _ = seo.render_template('{school_board} | {admission_session} | {classes_offered} | {school_type}', S())
        self.assertEqual(r, 'CBSE, ICSE | 2027-28 | Class 1 - 12 | Boarding School')

    def test_never_leaks_placeholders(self):
        self.assertNotIn('{', seo.render_template('Hi {unknown_var}!', S())[0])


class Precedence(unittest.TestCase):
    def setUp(self):
        self.default = T('{school_name} | Default', 'Default {city}', pk=1, is_default=True, name='Default')

    def test_override_wins_only_when_on(self):
        on = seo.effective(S(), seo.State(title_override_enabled=True, title_override='My custom title'), [self.default])
        self.assertEqual((on['title'], on['title_source']), ('My custom title', 'override'))
        self.assertEqual(on['description'], 'Default Dehradun')  # description untouched
        off = seo.effective(S(), seo.State(title_override_enabled=False, title_override='My custom title'), [self.default])
        self.assertEqual(off['title'], 'Welham Boys School | Default')

    def test_empty_override_never_blanks_title(self):
        e = seo.effective(S(), seo.State(title_override_enabled=True, title_override='  '), [self.default])
        self.assertEqual(e['title'], 'Welham Boys School | Default')

    def test_scope_specificity_priority_default(self):
        st = T('A', 'a', pk=2, scope={'state': 'uttarakhand'})
        both = T('B', 'b', pk=3, scope={'state': 'Uttarakhand', 'type': 'Boarding School'})
        city = T('C', 'c', pk=4, scope={'city': 'Dehradun'}, priority=5)
        allt = [self.default, st, both, city]
        self.assertEqual(seo.best_template(S(), allt).pk, 3)
        self.assertEqual(seo.best_template(S(type='Day School'), allt).pk, 4)
        self.assertEqual(seo.best_template(S(state='Goa', city='Panaji'), allt).pk, 1)
        self.assertIs(seo.best_template(S(), []), seo.BUILTIN)
        self.assertEqual(seo.best_template(S(), [T('D', 'd', pk=5, scope={'board': 'icse'})]).pk, 5)

    def test_explicit_school_template_beats_scope(self):
        st = T('A {school_name}', 'a', pk=2, scope={'state': 'uttarakhand'})
        self.assertEqual(seo.effective(S(), seo.State(title_template_id=2), [self.default, st])['title'], 'A Welham Boys School')


class BulkPlanning(unittest.TestCase):
    tp = {1: T('{school_name} | Default', 'd', pk=1)}

    def plan(self, st, action, **opts):
        confirm = opts.pop('confirm', False)
        return seo.plan_one(st, action, opts, self.tp, confirm)

    def test_conflict_needs_confirmation(self):
        st = seo.State(title_override_enabled=True, title_override='x')
        self.assertEqual(self.plan(st, 'apply_template', template_id=1, parts='title')[1:4:2], ('skipped', True))
        new, status, _, conflict = self.plan(st, 'apply_template', template_id=1, parts='title', confirm=True)
        self.assertEqual((status, conflict, new.title_override_enabled, new.title_template_id, new.title_override), ('apply', True, False, 1, 'x'))

    def test_titles_only_leaves_description_override(self):
        st = seo.State(description_override_enabled=True, description_override='d')
        new, status, _, conflict = self.plan(st, 'apply_template', template_id=1, parts='title')
        self.assertEqual((status, conflict, new.description_override_enabled), ('apply', False, True))

    def test_enable_disable(self):
        self.assertEqual(self.plan(seo.State(), 'enable_override', parts='both')[1], 'skipped')  # nothing saved to enable
        new, status, _, _ = self.plan(seo.State(title_override='t', description_override='d'), 'enable_override', parts='both')
        self.assertEqual((status, new.title_override_enabled, new.description_override_enabled), ('apply', True, True))
        self.assertEqual(self.plan(seo.State(), 'disable_override', parts='both')[1], 'skipped')

    def test_restore_default(self):
        st = seo.State(title_template_id=1, description_override_enabled=True, description_override='d')
        new, status, _, _ = self.plan(st, 'restore_default', parts='both', confirm=True)
        self.assertEqual((status, new.title_template_id, new.description_override_enabled), ('apply', None, False))
        self.assertEqual(self.plan(seo.State(), 'restore_default', parts='both')[1], 'skipped')


class IndexingAndLinks(unittest.TestCase):
    site = 'https://gurukulgateway-bay.vercel.app'

    def test_noindex_actions(self):
        new, status, _, _ = seo.plan_one(seo.State(), 'noindex_on', {}, {}, False)
        self.assertEqual((status, new.noindex), ('apply', True))
        self.assertEqual(seo.plan_one(seo.State(noindex=True), 'noindex_on', {}, {}, False)[1], 'skipped')
        self.assertFalse(seo.plan_one(seo.State(noindex=True), 'noindex_off', {}, {}, False)[0].noindex)

    def test_canonical_must_stay_on_site(self):
        self.assertEqual(seo.validate_canonical('/schools/x', self.site), ([], self.site + '/schools/x'))
        self.assertEqual(seo.validate_canonical('', self.site), ([], ''))
        self.assertTrue(seo.validate_canonical('https://evil.example/x', self.site)[0])
        self.assertTrue(seo.validate_canonical('javascript:alert(1)', self.site)[0])
        self.assertTrue(seo.validate_canonical('https://gurukulgateway-bay.vercel.app/a b', self.site)[0])

    def test_image_url_rules(self):
        self.assertEqual(seo.validate_image_url(''), [])
        self.assertEqual(seo.validate_image_url('https://cdn.example.com/a.jpg'), [])
        self.assertTrue(seo.validate_image_url('data:image/png;base64,AAA'))
        self.assertTrue(seo.validate_image_url('https://x/a b.jpg'))


class Lengths(unittest.TestCase):
    def test_notes(self):
        w, e = seo.length_notes('x' * 61, 'y' * 10)
        self.assertTrue(w and not e)
        self.assertTrue(seo.length_notes('', 'd')[1])
        self.assertTrue(seo.length_notes('x' * 121, 'd')[1])

    def test_truncate(self):
        t = seo.truncate('word ' * 40, 50)
        self.assertTrue(t.endswith('…') and len(t) <= 50)
        self.assertEqual(seo.truncate('short', 50), 'short')


if __name__ == '__main__':
    unittest.main()
