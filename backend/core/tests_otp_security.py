import json
import re
from datetime import timedelta
from unittest.mock import patch
from django.test import Client, TestCase
from django.utils import timezone

from core.auth import hash_password, sa_token, verify_password
from core.models import RefreshSession, SignupVerification, User


class GurukulGatewayOtpSecurityTests(TestCase):
    def setUp(self):
        self.client = Client(HTTP_X_REQUESTED_WITH='gurukul')
        self.admin = User.objects.create(
            first_name='SA',
            last_name='Test',
            email='sa_otp_gg@gg.test',
            role='admin',
            status='active',
            password_hash=hash_password('AdminPass@12345!'),
            email_verified=True,
        )

    def test_forgot_password_never_leaks_otp_and_rejects_123456(self):
        sent_bodies = []

        def fake_mail(to, subject, text, **kwargs):
            sent_bodies.append(text)
            return {'sent': True, 'mode': 'sent', 'provider': 'smtp', 'error': ''}

        with patch('core.mail.send_mail_detailed', side_effect=fake_mail):
            res = self.client.post(
                '/api/auth/forgot-password',
                data=json.dumps({'email': 'sa_otp_gg@gg.test', 'portal': 'super-admin'}),
                content_type='application/json',
            )
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertIsNone(body['data'].get('devCode'))
        self.assertEqual(len(sent_bodies), 1)
        m = re.search(r'(\d{6})', sent_bodies[0])
        self.assertIsNotNone(m)
        real_code = m.group(1)
        self.assertNotIn(real_code, res.content.decode())

        # Hardcoded 123456 must fail unless real_code happened to be 123456
        if real_code != '123456':
            bad = self.client.post(
                '/api/auth/reset-password',
                data=json.dumps({'email': 'sa_otp_gg@gg.test', 'code': '123456', 'newPassword': 'NewAdminPass@99!', 'portal': 'super-admin'}),
                content_type='application/json',
            )
            self.assertEqual(bad.status_code, 400)

        ok = self.client.post(
            '/api/auth/reset-password',
            data=json.dumps({'email': 'sa_otp_gg@gg.test', 'code': real_code, 'newPassword': 'NewAdminPass@99!', 'portal': 'super-admin'}),
            content_type='application/json',
        )
        self.assertEqual(ok.status_code, 200)
        self.admin.refresh_from_db()
        self.assertTrue(verify_password(self.admin.password_hash, 'NewAdminPass@99!'))

    def test_super_admin_email_change_requires_otp_sent_by_email_only(self):
        sess = RefreshSession.objects.create(
            user=self.admin,
            family_id='sa:test-otp',
            token_hash='test-otp-hash-' + str(self.admin.id),
            expires_at=timezone.now() + timedelta(hours=12),
        )
        self.client.cookies['gg_sa'] = sa_token(self.admin.id, sess.id)
        sent_bodies = []

        def fake_mail(to, subject, text, **kwargs):
            sent_bodies.append((to, text))
            return {'sent': True, 'mode': 'sent', 'provider': 'smtp', 'error': ''}

        with patch('core.views_superadmin.check_email_domain', return_value=(True, '')), patch(
            'core.mail.send_mail_detailed', side_effect=fake_mail
        ):
            req = self.client.post(
                '/api/super-admin/account/email/request',
                data=json.dumps({'currentPassword': 'AdminPass@12345!', 'newEmail': 'sa_new_gg@gg.test'}),
                content_type='application/json',
            )
        self.assertEqual(req.status_code, 200)
        self.assertEqual(len(sent_bodies), 1)
        m = re.search(r'(\d{6})', sent_bodies[0][1])
        self.assertIsNotNone(m)
        real_code = m.group(1)
        self.assertNotIn(real_code, req.content.decode())

        with patch('core.mail.send_mail_detailed', side_effect=fake_mail):
            conf = self.client.post(
                '/api/super-admin/account/email/confirm',
                data=json.dumps({'newEmail': 'sa_new_gg@gg.test', 'code': real_code}),
                content_type='application/json',
            )
        self.assertEqual(conf.status_code, 200)
        self.admin.refresh_from_db()
        self.assertEqual(self.admin.email, 'sa_new_gg@gg.test')
