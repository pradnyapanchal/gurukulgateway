import json
import secrets
from datetime import timedelta
from unittest.mock import patch

from django.core.management import call_command
from django.test import TestCase
from django.utils import timezone

from core.auth import SA_COOKIE, sa_token
from core.email_templates_service import send_templated_email
from core.models import EmailSendLog, RefreshSession, School, User
from core.notify import send_all


class GurukulGatewayEmailInfraTests(TestCase):
    """Verify Pure Free Gmail SMTP/POP3 config masking, reply_to routing, DNS check, and DB cleanup."""

    def setUp(self):
        self.admin = User.objects.create(
            first_name='Super',
            last_name='Admin',
            email='sa@gg.test',
            role='admin',
            status='active',
            owner_status='approved',
        )
        sess = RefreshSession.objects.create(
            user=self.admin,
            family_id='sa:' + secrets.token_hex(8),
            ip='127.0.0.1',
            user_agent='TestClient/1.0',
            expires_at=timezone.now() + timedelta(days=1),
        )
        self.client.cookies[SA_COOKIE] = sa_token(self.admin.id, sess.id)

    def test_sa_email_controls_masks_app_password_and_stores_gmail_smtp(self):
        app_pw = 'qwer tyui opaz xcvb'
        res = self.client.post(
            '/api/super-admin/email-controls',
            data=json.dumps({
                'provider_mode': 'gmail',
                'smtp_host': 'smtp.gmail.com',
                'smtp_port': 587,
                'smtp_user': 'gurukul.mailer@gmail.com',
                'smtp_pass': app_pw,
                'pop3_host': 'pop.gmail.com',
                'pop3_port': 995,
                'sender_email': 'info@gurukulgateway.com',
                'reply_to_email': 'info@gurukulgateway.com',
                'sender_name': 'Gurukul Gateway',
            }),
            content_type='application/json',
            HTTP_X_REQUESTED_WITH='gurukul',
        )
        self.assertEqual(res.status_code, 200, res.content)
        ps = (res.json().get('data') or {}).get('provider_status') or {}
        self.assertEqual(ps.get('provider_mode'), 'gmail')
        self.assertEqual(ps.get('smtp_host'), 'smtp.gmail.com')
        self.assertEqual(ps.get('pop3_host'), 'pop.gmail.com')
        self.assertEqual(ps.get('sender_email'), 'info@gurukulgateway.com')
        self.assertEqual(ps.get('reply_to_email'), 'info@gurukulgateway.com')
        self.assertTrue(ps.get('has_smtp_password'))
        self.assertNotIn('qwertyuiopazxcvb', str(res.content))
        self.assertNotIn(app_pw, str(res.content))

    @patch('core.email_infra_views.send_mail_detailed')
    def test_direct_send_and_reply_to_forwarding(self, mock_send):
        mock_send.return_value = {'sent': True, 'mode': 'sent', 'provider': 'gmail'}
        res = self.client.post(
            '/api/super-admin/email-direct-send',
            data=json.dumps({
                'to_email': 'parent@example.com',
                'subject': 'School Admission Reply',
                'message': 'Here are the fee and admission details.',
                'reply_to': 'info@gurukulgateway.com',
            }),
            content_type='application/json',
            HTTP_X_REQUESTED_WITH='gurukul',
        )
        self.assertEqual(res.status_code, 200, res.content)
        self.assertEqual(mock_send.call_args.kwargs.get('reply_to'), 'info@gurukulgateway.com')
        self.assertTrue(EmailSendLog.objects.filter(to_email='parent@example.com', template_key='direct_admin_reply').exists())

    @patch('core.notify.send_mail')
    @patch('core.email_templates_service.send_mail_detailed')
    def test_templated_and_enquiry_send_all_forward_reply_to(self, mock_tpl, mock_notify_send):
        mock_tpl.return_value = {'sent': True, 'mode': 'sent', 'provider': 'gmail'}
        send_templated_email(
            key='test_reply_to',
            to_email='parent@example.com',
            is_test=True,
            override_subject='Hello',
            override_body_html='<p>Hi</p>',
            reply_to='info@gurukulgateway.com',
        )
        self.assertEqual(mock_tpl.call_args.kwargs.get('reply_to'), 'info@gurukulgateway.com')

        send_all(['owner@school.test'], 'New Enquiry', 'Body', reply_to='parent@example.com')
        self.assertEqual(mock_notify_send.call_args.kwargs.get('reply_to'), 'parent@example.com')

    @patch('core.email_infra_views._query_dns')
    def test_dns_check_reports_mx_spf_dmarc(self, mock_dns):
        def fake_dns(rrtype, qname):
            if rrtype == 'MX':
                return ['10 eforward1.registrar-servers.com']
            if rrtype == 'TXT' and qname == 'gurukulgateway.com':
                return ['v=spf1 include:_spf.google.com ~all']
            if rrtype == 'TXT' and qname == '_dmarc.gurukulgateway.com':
                return ['v=DMARC1; p=none; rua=mailto:info@gurukulgateway.com']
            return []

        mock_dns.side_effect = fake_dns
        res = self.client.get('/api/super-admin/email-dns-check?domain=gurukulgateway.com')
        self.assertEqual(res.status_code, 200, res.content)
        checks = (res.json().get('data') or {}).get('checks') or {}
        self.assertTrue(checks['mx']['ok'])
        self.assertTrue(checks['spf']['ok'])
        self.assertTrue(checks['dmarc']['ok'])

    def test_db_cleanup_endpoint_and_cli_command(self):
        old_log = EmailSendLog.objects.create(template_key='old', to_email='old@test.com', subject='Old', status='sent')
        fresh_log = EmailSendLog.objects.create(template_key='new', to_email='new@test.com', subject='New', status='sent')
        EmailSendLog.objects.filter(pk=old_log.pk).update(created_at=timezone.now() - timedelta(days=45))

        res = self.client.post(
            '/api/super-admin/email-db-cleanup',
            data=json.dumps({'log_retention_days': 7, 'clean_now': True}),
            content_type='application/json',
            HTTP_X_REQUESTED_WITH='gurukul',
        )
        self.assertEqual(res.status_code, 200, res.content)
        self.assertFalse(EmailSendLog.objects.filter(pk=old_log.pk).exists())
        self.assertTrue(EmailSendLog.objects.filter(pk=fresh_log.pk).exists())
        call_command('cleanup_email_logs', '--days', '7')

    def test_builtin_templates_billing_alias_worker_and_sitemap_shape(self):
        from core.billing_service import is_school_owner_free
        from core.email_templates_service import ensure_builtin_templates
        from core.models import EmailTemplate

        ensure_builtin_templates()
        for key in ('enquiry_confirmation', 'owner_new_lead', 'enquiry_status_update', 'welcome_registration', 'counseling_booked'):
            self.assertTrue(EmailTemplate.objects.filter(key=key).exists(), f'Missing builtin template: {key}')
        self.assertTrue(is_school_owner_free(None))

        call_command('run_broadcast_worker')

        smap = self.client.get('/api/seo/sitemap')
        self.assertEqual(smap.status_code, 200, smap.content)
        sdata = smap.json().get('data') or {}
        for k in ('schools', 'blogs', 'landingPages', 'topLists'):
            self.assertIn(k, sdata)
