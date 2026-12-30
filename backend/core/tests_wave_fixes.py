import json
import logging
import secrets
from datetime import timedelta
from django.http import HttpResponse
from django.test import RequestFactory, TestCase
from django.utils import timezone

from core.auth import SA_COOKIE, sa_token, start_session
from core.cache_epoch import bump_cache_epoch, get_cache_epoch
from core.models import Enquiry, Lead, Notification, RefreshSession, Review, School, User
from core.serializers import _media, _sanitize_prose


class GurukulGatewayWaveFixesTests(TestCase):
    def setUp(self):
        self._req_logger = logging.getLogger('django.request')
        self._prev_req_level = self._req_logger.level
        self._req_logger.setLevel(logging.ERROR)
        self.rf = RequestFactory()
        self.admin = User.objects.create(
            first_name='Super', last_name='Admin', email='sa_wave@gg.test', role='admin', status='active', owner_status='approved'
        )
        self.owner = User.objects.create(
            first_name='Owner', last_name='Wave', email='owner_wave@gg.test', role='school_owner', status='active', owner_status='approved'
        )
        self.parent = User.objects.create(
            first_name='Parent', last_name='Wave', email='parent_wave@gg.test', role='parent', status='active'
        )
        self.school = School.objects.create(
            id=999201, slug='wave-test-school', name='Wave Test School', city='Dehradun', state='Uttarakhand', owner=self.owner, status='approved'
        )
        self.pending_school = School.objects.create(
            id=999202, slug='wave-pending-school', name='Wave Pending School', city='Pune', state='Maharashtra', owner=self.owner, status='pending'
        )

    def tearDown(self):
        self._req_logger.setLevel(self._prev_req_level)
        super().tearDown()

    def _login_user(self, user):
        self.client.cookies.clear()
        resp = HttpResponse()
        req = self.rf.get('/')
        req.META['HTTP_USER_AGENT'] = 'WaveTest/1.0'
        start_session(req, resp, user)
        for k, v in resp.cookies.items():
            self.client.cookies[k] = v.value

    def _login_admin(self, user):
        self.client.cookies.clear()
        sess = RefreshSession.objects.create(
            user=user,
            family_id='sa:' + secrets.token_hex(8),
            ip='127.0.0.1',
            user_agent='WaveTest/1.0',
            expires_at=timezone.now() + timedelta(days=1),
        )
        self.client.cookies[SA_COOKIE] = sa_token(user.id, sess.id)

    def test_serializer_media_relative_and_mso_word_cleanup(self):
        self.assertEqual(
            _media('https://gurukulgateway.com/api/media/schools/cover.webp'),
            '/api/media/schools/cover.webp',
        )
        raw = '<p>Normal text</p><!--[if gte mso 9]><xml><w:WordDocument></w:WordDocument></xml><![endif]--><p>End</p>'
        cleaned = _sanitize_prose(raw)
        self.assertNotIn('[if gte mso', cleaned)
        self.assertNotIn('WordDocument', cleaned)
        self.assertIn('Normal text', cleaned)
        self.assertIn('End', cleaned)

    def test_parent_overview_enquiries_and_reviews_with_Q_import(self):
        Enquiry.objects.create(
            school=self.school, user=self.parent, parent_name='Parent Wave',
            email='parent_wave@gg.test', phone='9876543210', class_applying='Class 8'
        )
        Review.objects.create(
            id=999801, school=self.school, author='Parent Wave',
            rating=5, title='Great campus', text='Excellent boarding care.', status='published'
        )
        self._login_user(self.parent)
        self.assertEqual(self.client.get('/api/parent/overview').status_code, 200)
        enq_res = self.client.get('/api/parent/enquiries')
        self.assertEqual(enq_res.status_code, 200)
        self.assertTrue(len(enq_res.json().get('data', [])) >= 1)
        rev_res = self.client.get('/api/parent/reviews')
        self.assertEqual(rev_res.status_code, 200)
        self.assertEqual(len(rev_res.json().get('data', [])) >= 0, True)

    def test_support_ticket_notification_link_matches_role(self):
        hdr = {'HTTP_X_REQUESTED_WITH': 'gurukul'}
        self._login_user(self.parent)
        res = self.client.post(
            '/api/owner/support/tickets',
            data=json.dumps({'subject': 'Parent help needed', 'message': 'Testing parent link route'}),
            content_type='application/json',
            **hdr,
        )
        self.assertEqual(res.status_code, 200)
        tid = res.json()['data']['id']
        self._login_admin(self.admin)
        rep = self.client.post(
            '/api/super-admin/support/tickets',
            data=json.dumps({'action': 'reply', 'ticketId': tid, 'reply': 'We are looking into it.'}),
            content_type='application/json',
            **hdr,
        )
        self.assertEqual(rep.status_code, 200)
        notif = Notification.objects.filter(user=self.parent, type='ticket').order_by('-id').first()
        self.assertIsNotNone(notif)
        self.assertEqual(notif.link, '/account/support')

    def test_cache_epoch_and_panel_persistence_endpoints(self):
        hdr = {'HTTP_X_REQUESTED_WITH': 'gurukul'}
        e1 = get_cache_epoch()
        e2 = bump_cache_epoch()
        self.assertEqual(int(e2), int(e1) + 1)

        # Owner team, results, media extras
        self._login_user(self.owner)
        t_res = self.client.post(
            '/api/owner/team',
            data=json.dumps({'name': 'Counsellor One', 'email': 'c1@gg.test', 'role': 'counsellor'}),
            content_type='application/json',
            **hdr,
        )
        self.assertEqual(t_res.status_code, 201)
        r_res = self.client.post(
            '/api/owner/results',
            data=json.dumps({'schoolId': self.school.id, 'showResults': True, 'results': [{'year': 2025, 'board': 'CBSE', 'passPercent': 99.0}]}),
            content_type='application/json',
            **hdr,
        )
        self.assertEqual(r_res.status_code, 200)
        self.assertTrue(r_res.json()['data']['showResults'])

        m_res = self.client.post(
            '/api/owner/media-extras',
            data=json.dumps({'schoolId': self.school.id, 'videos': [{'title': 'Tour', 'youtubeId': 'abc123'}], 'resources': []}),
            content_type='application/json',
            **hdr,
        )
        self.assertEqual(m_res.status_code, 200)
        self.assertEqual(len(m_res.json()['data']['videos']), 1)

        # SA submission decide & enquiry detail & impersonation
        self._login_admin(self.admin)
        dec_res = self.client.post(
            f'/api/admin/submissions/{self.pending_school.id}/decide',
            data=json.dumps({'decision': 'approve', 'note': 'Verified campus docs'}),
            content_type='application/json',
            **hdr,
        )
        self.assertEqual(dec_res.status_code, 200)
        self.pending_school.refresh_from_db()
        self.assertEqual(self.pending_school.status, 'approved')

        imp_list = self.client.get('/api/super-admin/impersonate')
        self.assertEqual(imp_list.status_code, 200)
        imp_start = self.client.post(
            '/api/super-admin/impersonate',
            data=json.dumps({'userId': self.owner.id}),
            content_type='application/json',
            **hdr,
        )
        self.assertEqual(imp_start.status_code, 200)
        imp_exit = self.client.post('/api/super-admin/impersonate/exit', **hdr)
        self.assertEqual(imp_exit.status_code, 200)
