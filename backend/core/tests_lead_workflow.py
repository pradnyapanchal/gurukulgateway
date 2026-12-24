import logging
import secrets
from datetime import timedelta
from django.http import HttpResponse
from django.test import RequestFactory, TestCase
from django.utils import timezone
from core.models import AuditLog, BroadcastSettings, Lead, PlanAlertLog, RefreshSession, School, SchoolPlan, SchoolSubscription, User
from core.auth import SA_COOKIE, sa_token, start_session
from core.billing_service import get_school_lead_entitlement, unlock_lead_for_school
from core.broadcast_service import get_broadcast_settings


class GurukulGatewayLeadWorkflowTests(TestCase):
    def setUp(self):
        self._req_logger = logging.getLogger('django.request')
        self._prev_req_level = self._req_logger.level
        self._req_logger.setLevel(logging.ERROR)
        self.rf = RequestFactory()
        self.admin = User.objects.create(first_name='Super', last_name='Admin', email='sa@gg.test', role='admin', status='active', owner_status='approved')
        self.owner_a = User.objects.create(first_name='Owner', last_name='A', email='oa@gg.test', role='school_owner', status='active', owner_status='pending_verification')
        self.owner_b = User.objects.create(first_name='Owner', last_name='B', email='ob@gg.test', role='school_owner', status='active', owner_status='approved')
        self.school_a = School.objects.create(id=999101, slug='test-school-a-wf', name='School A', city='Pune', state='Maharashtra', owner=self.owner_a, status='approved')
        self.school_b = School.objects.create(id=999102, slug='test-school-b-wf', name='School B', city='Delhi', state='Delhi', owner=self.owner_b, status='approved')
        self.pro_plan = SchoolPlan.objects.create(
            code='pro_test_wf', name='Pro Test', price=5000, duration_days=365,
            limits={'leads_per_month': 5}, features={'see_contacts': True, 'csv_export': True}, active=True
        )

    def tearDown(self):
        self._req_logger.setLevel(self._prev_req_level)
        super().tearDown()

    def _login_user(self, user):
        self.client.cookies.clear()
        resp = HttpResponse()
        req = self.rf.get('/')
        req.META['HTTP_USER_AGENT'] = 'TestClient/1.0'
        start_session(req, resp, user)
        for k, v in resp.cookies.items():
            self.client.cookies[k] = v.value

    def _login_admin(self, user):
        self.client.cookies.clear()
        sess = RefreshSession.objects.create(
            user=user,
            family_id='sa:' + secrets.token_hex(8),
            ip='127.0.0.1',
            user_agent='TestClient/1.0',
            expires_at=timezone.now() + timedelta(days=1),
        )
        self.client.cookies[SA_COOKIE] = sa_token(user.id, sess.id)

    def test_unverified_owner_blocked_and_owner_isolation(self):
        self._login_user(self.owner_a)
        res = self.client.get('/api/owner/leads')
        self.assertEqual(res.status_code, 403)

        self.owner_a.owner_status = 'approved'
        self.owner_a.save()
        lead_a = Lead.objects.create(school=self.school_a, parent_name='P1', phone='9876543210', email='p1@test.com', is_profile_counselling=True)
        lead_b = Lead.objects.create(school=self.school_b, parent_name='P2', phone='9876500000', email='p2@test.com', is_profile_counselling=True)

        # Owner B cannot access Owner A's lead
        self._login_user(self.owner_b)
        self.assertEqual(self.client.get(f'/api/owner/leads/{lead_a.id}').status_code, 404)
        self.assertEqual(self.client.get(f'/api/owner/leads/{lead_b.id}').status_code, 200)

        # Super Admin profile_only filter
        self._login_admin(self.admin)
        sa_res = self.client.get('/api/super-admin/leads?profile_only=1')
        self.assertEqual(sa_res.status_code, 200)

    def test_alerts_exports_trash_and_broadcast_defaults(self):
        self.owner_a.owner_status = 'approved'
        self.owner_a.save()
        SchoolSubscription.objects.create(
            school=self.school_a, plan=self.pro_plan, status='active', end_date=timezone.now() + timedelta(days=5)
        )
        get_school_lead_entitlement(self.school_a)
        get_school_lead_entitlement(self.school_a)
        self.assertEqual(PlanAlertLog.objects.filter(school=self.school_a, alert_key='expiry_7d').count(), 1)

        leads = [
            Lead.objects.create(school=self.school_a, parent_name=f'P{i}', phone=f'980000000{i}', email=f'p{i}@test.com')
            for i in range(5)
        ]
        for l in leads[:4]:
            ok, _, _ = unlock_lead_for_school(self.school_a, l, actor=self.owner_a)
            self.assertTrue(ok)
        self.assertEqual(PlanAlertLog.objects.filter(school=self.school_a, alert_key='usage_80').count(), 1)
        ok5, _, _ = unlock_lead_for_school(self.school_a, leads[4], actor=self.owner_a)
        self.assertTrue(ok5)
        self.assertEqual(PlanAlertLog.objects.filter(school=self.school_a, alert_key='usage_100').count(), 1)

        self._login_user(self.owner_a)
        for fmt in ('csv', 'xlsx', 'pdf', 'json'):
            exp = self.client.get(f'/api/owner/leads?format={fmt}')
            self.assertEqual(exp.status_code, 200)
            self.assertGreater(len(exp.content), 20)

        target = leads[0]
        hdr = {'HTTP_X_REQUESTED_WITH': 'gurukul'}
        self.assertEqual(self.client.delete(f'/api/owner/leads/{target.id}', **hdr).status_code, 200)
        self.assertEqual(self.client.post(f'/api/owner/leads/{target.id}/restore', **hdr).status_code, 200)
        self.assertEqual(self.client.delete(f'/api/owner/leads/{target.id}?permanent=1', **hdr).status_code, 403)

        self._login_admin(self.admin)
        self.assertEqual(self.client.delete(f'/api/super-admin/leads/{target.id}?permanent=1', **hdr).status_code, 200)
        self.assertTrue(AuditLog.objects.filter(action='lead_delete_forever', target_id=target.id).exists())

        cfg = get_broadcast_settings()
        self.assertEqual(cfg.batch_size, 15)
        self.assertEqual(cfg.batch_delay_minutes, 5)

    def test_auth_notifications_and_pending_owner_profile_vs_leads_gate(self):
        from core.auth import hash_password
        from core.models import Notification
        self.owner_a.password_hash = hash_password('StrongPass@2026!')
        self.owner_a.save(update_fields=['password_hash'])
        hdr = {'HTTP_X_REQUESTED_WITH': 'gurukul'}

        # Pending owner can sign in via /api/auth/login to complete profile, and admins + user receive bell alerts
        res = self.client.post('/api/auth/login', {
            'email': 'oa@gg.test',
            'password': 'StrongPass@2026!',
            'portal': 'owner',
        }, content_type='application/json', **hdr)
        self.assertEqual(res.status_code, 200)
        self.assertTrue(Notification.objects.filter(user=self.admin, title__icontains='Signed In').exists())
        self.assertTrue(Notification.objects.filter(user=self.owner_a, title__icontains='Sign-In').exists())

        # Platform leads remain strictly 403 while unverified
        self.assertEqual(self.client.get('/api/owner/leads').status_code, 403)

        # Rejected owner is blocked at login (403)
        self.owner_a.owner_status = 'rejected'
        self.owner_a.save(update_fields=['owner_status'])
        self.client.cookies.clear()
        rej = self.client.post('/api/auth/login', {
            'email': 'oa@gg.test',
            'password': 'StrongPass@2026!',
            'portal': 'owner',
        }, content_type='application/json', **hdr)
        self.assertEqual(rej.status_code, 403)
