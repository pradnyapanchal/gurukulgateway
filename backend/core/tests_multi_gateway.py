import hashlib
import hmac
import json
import logging
import secrets
from datetime import timedelta
from django.test import TestCase
from django.utils import timezone

from core.auth import SA_COOKIE, sa_token
from core.gateway_adapters import (
    compute_payu_request_hash,
    verify_instamojo_mac,
    verify_payu_response_hash,
)
from core.models import Notification, PaymentGatewayConfig, RefreshSession, School, SchoolPaymentRecord, SchoolPlan, SchoolSubscription, User


class GurukulGatewayMultiGatewayTests(TestCase):
    def setUp(self):
        self._req_logger = logging.getLogger('django.request')
        self._prev_req_level = self._req_logger.level
        self._req_logger.setLevel(logging.ERROR)
        self.admin = User.objects.create(
            first_name='Super', last_name='Admin', email='mg_sa@gg.test', role='admin', status='active', owner_status='approved'
        )
        self.owner = User.objects.create(
            first_name='Owner', last_name='MG', email='mg_owner@gg.test', role='school_owner', status='active', owner_status='approved'
        )
        self.school = School.objects.create(
            id=999301, slug='wave-mg-school', name='Wave MG School', city='Pune', state='Maharashtra', owner=self.owner, status='approved'
        )
        self.pro_plan = SchoolPlan.objects.create(
            code='paid_mg', name='Paid MG', price=4999, duration_days=365, limits={'leads_per_month': 50}, features={'see_contacts': True}, active=True
        )

    def tearDown(self):
        self._req_logger.setLevel(self._prev_req_level)
        super().tearDown()

    def _login_admin(self):
        self.client.cookies.clear()
        sess = RefreshSession.objects.create(
            user=self.admin,
            family_id='sa:' + secrets.token_hex(8),
            ip='127.0.0.1',
            user_agent='MGTest/1.0',
            expires_at=timezone.now() + timedelta(days=1),
        )
        self.client.cookies[SA_COOKIE] = sa_token(self.admin.id, sess.id)

    def _login_user(self, user):
        from django.http import HttpResponse
        from django.test import RequestFactory
        from core.auth import start_session
        self.client.cookies.clear()
        resp = HttpResponse()
        req = RequestFactory().get('/')
        req.META['HTTP_USER_AGENT'] = 'MGTest/1.0'
        start_session(req, resp, user)
        for k, v in resp.cookies.items():
            self.client.cookies[k] = v.value

    def test_sa_multi_gateway_salt_masking_and_public_pay_upi_flow(self):
        hdr = {'HTTP_X_REQUESTED_WITH': 'gurukul'}
        self._login_admin()
        res = self.client.post(
            '/api/payment-gateways',
            data=json.dumps({
                'provider': 'payu',
                'display_name': 'PayU Production',
                'key_id': 'PAYUKEY123',
                'salt': 'PayUSalt9988',
                'is_sandbox': True,
                'is_active': True,
            }),
            content_type='application/json',
            **hdr,
        )
        self.assertEqual(res.status_code, 201)
        gw_data = res.json()['data']
        self.assertNotIn('PayUSalt9988', str(gw_data))
        self.assertEqual(gw_data['salt_masked'][-4:], '9988')

        # Public / unauthenticated callers must be blocked from payment checkout creation
        pub_client = self.client_class()
        blocked_chk = pub_client.post(
            '/api/payments/create-checkout',
            data=json.dumps({
                'purpose': 'custom_pay',
                'gateway': 'payu',
                'amount_inr': 2000,
                'payer_name': 'Meera Sharma',
                'payer_email': 'meera@test.com',
            }),
            content_type='application/json',
            **hdr,
        )
        self.assertIn(blocked_chk.status_code, (401, 403))

        # Super Admin PayU post_form checkout creation
        chk = self.client.post(
            '/api/payments/create-checkout',
            data=json.dumps({
                'purpose': 'custom_pay',
                'gateway': 'payu',
                'amount_inr': 2000,
                'include_gst': False,
                'payer_name': 'Meera Sharma',
                'payer_email': 'meera@test.com',
                'payer_phone': '9811122233',
                'description': 'School Assessment Fee',
            }),
            content_type='application/json',
            **hdr,
        )
        self.assertEqual(chk.status_code, 201)
        d = chk.json()['data']
        self.assertEqual(d['mode'], 'post_form')
        self.assertEqual(d['form_fields']['key'], 'PAYUKEY123')
        self.assertNotIn('PayUSalt9988', json.dumps(d))

        # Test PayU reverse hash verification directly on /api/payments/verify as Admin
        txnid = d['order_ref']
        rev_raw = f"PayUSalt9988|success|||||||||||meera@test.com|Meera Sharma|School Assessment Fee|2000.00|{txnid}|PAYUKEY123"
        rev_hash = hashlib.sha512(rev_raw.encode()).hexdigest()
        ver = self.client.post(
            '/api/payments/verify',
            data=json.dumps({
                'order_ref': txnid,
                'txnid': txnid,
                'status': 'success',
                'amount': '2000.00',
                'productinfo': 'School Assessment Fee',
                'firstname': 'Meera Sharma',
                'email': 'meera@test.com',
                'hash': rev_hash,
                'mihpayid': 'MIHPAY999',
            }),
            content_type='application/json',
            **hdr,
        )
        self.assertEqual(ver.status_code, 200)
        self.assertTrue(ver.json()['data']['verified'])
        self.assertTrue(bool(ver.json()['data']['invoice_number']))
        self.assertEqual(SchoolPaymentRecord.objects.get(reference='MIHPAY999').status, 'success')

    def test_subscription_activation_upi_approval_and_exempt_webhook(self):
        hdr = {'HTTP_X_REQUESTED_WITH': 'gurukul'}
        upi_gw = PaymentGatewayConfig.objects.create(
            gateway='upi', display_name='School UPI', upi_id='gg@icici', is_active=True, is_default=True, is_sandbox=False
        )
        mojo_gw = PaymentGatewayConfig.objects.create(
            gateway='instamojo', display_name='Instamojo', key_id='MKEY', key_secret='MTOK', salt='MSALT123', is_active=True, is_sandbox=True
        )

        # 1. Owner starts UPI subscription checkout -> submit UTR -> stays pending -> SA approves -> subscription activates
        self._login_user(self.owner)
        sub_chk = self.client.post(
            '/api/payments/create-checkout',
            data=json.dumps({
                'purpose': 'subscription',
                'gateway': 'upi',
                'gateway_id': upi_gw.id,
                'planCode': 'paid_mg',
                'term': 'yearly',
                'schoolId': self.school.id,
            }),
            content_type='application/json',
            **hdr,
        )
        self.assertEqual(sub_chk.status_code, 201)
        order_ref = sub_chk.json()['data']['order_ref']

        utr_res = self.client.post(
            '/api/payments/verify',
            data=json.dumps({'order_ref': order_ref, 'utr_number': '555666777888'}),
            content_type='application/json',
            **hdr,
        )
        self.assertEqual(utr_res.status_code, 200)
        self.assertEqual(utr_res.json()['data']['status'], 'pending')
        self.assertFalse(SchoolSubscription.objects.filter(school=self.school, plan=self.pro_plan, status='active').exists())
        self.assertTrue(Notification.objects.filter(user=self.admin, type='payment.upi_pending').exists())

        pay = SchoolPaymentRecord.objects.get(reference=order_ref)
        self._login_admin()
        app = self.client.post(
            f'/api/super-admin/payments/{pay.id}/approve-upi',
            data=json.dumps({'decision': 'approve'}),
            content_type='application/json',
            **hdr,
        )
        self.assertEqual(app.status_code, 200)
        self.assertEqual(app.json()['data']['status'], 'success')
        self.assertTrue(SchoolSubscription.objects.filter(school=self.school, plan=self.pro_plan, status='active').exists())

        # 2. Webhook without X-Requested-With header (CSRF exempt) activates Instamojo subscription
        wh_pay = SchoolPaymentRecord.objects.create(
            school=self.school, plan=self.pro_plan, amount=4999, method='instamojo',
            gateway_provider='instamojo', gateway_order_id='GG_MOJO_99', reference='GGWH99',
            purpose='subscription', status='pending', metadata={'gateway_id': mojo_gw.id, 'term': 'yearly'},
        )
        wh_data = {'payment_id': 'MOJO_GG_88', 'payment_request_id': 'GG_MOJO_99', 'status': 'Credit'}
        wh_data['mac'] = hmac.new(b'MSALT123', b'MOJO_GG_88|GG_MOJO_99|Credit', hashlib.sha1).hexdigest()
        pub = self.client_class()
        wh_res = pub.post('/api/payments/webhook/instamojo', data=json.dumps(wh_data), content_type='application/json')
        self.assertEqual(wh_res.status_code, 200)
        wh_pay.refresh_from_db()
        self.assertEqual(wh_pay.status, 'success')

    def test_adapters_salt_hmac_verification(self):
        h = compute_payu_request_hash('K', 'T1', '100.00', 'Fee', 'Ana', 'ana@x.com', 'S1')
        self.assertEqual(len(h), 128)
        rev = hashlib.sha512(b'S1|success|||||||||||ana@x.com|Ana|Fee|100.00|T1|K').hexdigest()
        self.assertTrue(verify_payu_response_hash('K', 'T1', '100.00', 'Fee', 'Ana', 'ana@x.com', 'success', 'S1', rev))
        self.assertFalse(verify_payu_response_hash('K', 'T1', '100.00', 'Fee', 'Ana', 'ana@x.com', 'success', 'S2', rev))
        payload = {'amount': '500.00', 'payment_id': 'M1'}
        payload['mac'] = hmac.new(b'SALT', b'500.00|M1', hashlib.sha1).hexdigest()
        self.assertTrue(verify_instamojo_mac(payload, 'SALT'))
