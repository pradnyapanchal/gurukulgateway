import json
import os
from datetime import timedelta
from unittest.mock import patch
from django.test import Client, TestCase
from django.utils import timezone

from core.auth import hash_password, sa_token
from core.helpers import slug_for
from core.models import EmailSendLog, EmailTemplate, Notification, RefreshSession, School, User


class GurukulGatewaySmtpTemplatesAndSlugTests(TestCase):
    def setUp(self):
        self.client = Client(HTTP_X_REQUESTED_WITH='gurukul')
        self.admin = User.objects.create(
            first_name='SA',
            last_name='Mail',
            email='sa_mail_test@gg.test',
            role='admin',
            status='active',
            password_hash=hash_password('AdminPass@12345!'),
            email_verified=True,
        )
        sess = RefreshSession.objects.create(
            user=self.admin,
            family_id='sa:mail-test',
            token_hash='mail-test-hash-' + str(self.admin.id),
            expires_at=timezone.now() + timedelta(hours=12),
        )
        self.client.cookies['gg_sa'] = sa_token(self.admin.id, sess.id)

    def test_school_slug_includes_city_and_state_without_duplication(self):
        self.assertEqual(
            slug_for('Welham Boys School', '', 'Dehradun', 'Uttarakhand'),
            'welham-boys-school-dehradun-uttarakhand',
        )
        self.assertEqual(
            slug_for('Aravali Public School', 'Naraina', 'Delhi', 'Delhi'),
            'aravali-public-school-naraina-delhi',
        )

    def test_gmail_app_password_smtp_priority_and_test_email(self):
        res = self.client.patch(
            '/api/super-admin/email-controls',
            data=json.dumps({
                'provider_mode': 'gmail',
                'smtp_host': 'smtp.gmail.com',
                'smtp_port': 587,
                'smtp_user': 'desk@gmail.com',
                'smtp_pass': 'abcd efgh ijkl mnop',
                'sender_email': 'desk@gmail.com',
                'sender_name': 'Gurukul Desk',
            }),
            content_type='application/json',
        )
        self.assertEqual(res.status_code, 200)
        body = res.json()['data']['provider_status']
        self.assertEqual(body['active_provider'], 'smtp')
        self.assertTrue(body['has_smtp_password'])
        self.assertNotIn('abcdefghijklmnop', res.content.decode())

        with patch.dict(os.environ, {'BREVO_API_KEY': 'xkeysib-legacy-brevo'}):
            check = self.client.get('/api/super-admin/email-controls')
            self.assertEqual(check.status_code, 200)
            self.assertEqual(check.json()['data']['provider_status']['active_provider'], 'smtp')

        with patch('core.mail.get_connection') as mock_conn:
            test_res = self.client.post(
                '/api/super-admin/email-smtp/test',
                data=json.dumps({'to_email': 'sa_mail_test@gg.test'}),
                content_type='application/json',
            )
            self.assertEqual(test_res.status_code, 200)
            payload = test_res.json()['data']
            self.assertTrue(payload['ok'])
            self.assertEqual(payload['result']['provider'], 'smtp')
            mock_conn.assert_called()

        self.assertTrue(EmailSendLog.objects.filter(template_key='smtp_test', status='sent').exists())
        self.assertTrue(Notification.objects.filter(user=self.admin, type='email.sent').exists())

    def test_custom_email_template_create_edit_test_and_delete(self):
        cr = self.client.post(
            '/api/super-admin/email-templates',
            data=json.dumps({
                'name': 'Custom Open Day Invite',
                'key': 'custom_open_day',
                'category': 'Event',
                'send_to': 'Parent',
                'status': 'active',
                'subject': 'Open Day at {{college_name}}',
                'body_html': '<p>Hello {{student_name}}</p>',
            }),
            content_type='application/json',
        )
        self.assertEqual(cr.status_code, 201)
        tpl_id = cr.json()['data']['id']

        up = self.client.patch(
            f'/api/super-admin/email-templates/{tpl_id}',
            data=json.dumps({'subject': 'Updated Open Day Invite'}),
            content_type='application/json',
        )
        self.assertEqual(up.status_code, 200)
        self.assertEqual(up.json()['data']['subject'], 'Updated Open Day Invite')

        with patch('core.mail.get_connection'):
            from core.mail import save_smtp_settings
            save_smtp_settings({'smtp_host': 'smtp.gmail.com', 'smtp_user': 'desk@gmail.com', 'smtp_pass': 'abcdefghijklmnop'})
            ts = self.client.post(
                f'/api/super-admin/email-templates/{tpl_id}/test-send',
                data=json.dumps({'to_email': 'parent@gg.test'}),
                content_type='application/json',
            )
            self.assertEqual(ts.status_code, 200)
            self.assertTrue(ts.json()['data']['result']['sent'])

        dl = self.client.delete(f'/api/super-admin/email-templates/{tpl_id}')
        self.assertEqual(dl.status_code, 200)
        self.assertFalse(EmailTemplate.objects.filter(pk=tpl_id).exists())
