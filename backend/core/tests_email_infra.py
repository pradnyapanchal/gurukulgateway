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

    @patch('core.email_infra_views.send_mail_detailed')
    def test_multi_channel_crud_masking_resolution_and_channel_test(self, mock_send):
        from types import SimpleNamespace
        from core.mail import _resolve_mail_cfg, resolve_gg_counselling_channel

        mock_send.return_value = {'sent': True, 'mode': 'sent', 'provider': 'smtp', 'sender_email': 'day@gurukulgateway.com'}

        # 1. Load built-in channels
        g_res = self.client.get('/api/super-admin/email-channels')
        self.assertEqual(g_res.status_code, 200, g_res.content)
        ch_list = (g_res.json().get('data') or {}).get('channels') or []
        keys = [c['key'] for c in ch_list]
        for expected in ('general', 'boarding', 'day', 'play', 'profile_counselling', 'owners', 'otp_auth'):
            self.assertIn(expected, keys)

        # 2. Save custom Mailcow SMTP & counsellor desk inboxes on 'day' channel (mask password)
        secret_pw = 'MailcowDaySecret88!'
        p_res = self.client.post(
            '/api/super-admin/email-channels',
            data=json.dumps({
                'channel': {
                    'key': 'day',
                    'label': 'Day Schools Counselling',
                    'enabled': True,
                    'sender_name': 'GG Day Desk',
                    'sender_email': 'day@gurukulgateway.com',
                    'reply_to_email': 'day@gurukulgateway.com',
                    'counsellor_emails': ['day.desk@gurukulgateway.com'],
                    'smtp_mode': 'custom',
                    'provider_mode': 'smtp',
                    'smtp_host': 'mail.gurukulgateway.com',
                    'smtp_port': 587,
                    'smtp_user': 'day@gurukulgateway.com',
                    'smtp_pass': secret_pw,
                    'pop3_host': 'mail.gurukulgateway.com',
                    'pop3_port': 995,
                }
            }),
            content_type='application/json',
            HTTP_X_REQUESTED_WITH='gurukul',
        )
        self.assertEqual(p_res.status_code, 200, p_res.content)
        self.assertNotIn(secret_pw, str(p_res.content))
        saved_day = next(c for c in p_res.json()['data']['channels'] if c['key'] == 'day')
        self.assertTrue(saved_day['has_smtp_password'])
        self.assertEqual(saved_day['sender_email'], 'day@gurukulgateway.com')
        self.assertEqual(saved_day['counsellor_emails'], ['day.desk@gurukulgateway.com'])

        # 3. Verify channel config resolution & stream mapping
        cfg = _resolve_mail_cfg(channel='day')
        self.assertEqual(cfg['smtp_host'], 'mail.gurukulgateway.com')
        self.assertEqual(cfg['sender_email'], 'day@gurukulgateway.com')
        self.assertEqual(resolve_gg_counselling_channel(school=SimpleNamespace(type='Boarding School', name='Doon')), 'boarding')
        self.assertEqual(resolve_gg_counselling_channel(school=SimpleNamespace(type='Day School', name='DPS')), 'day')
        self.assertEqual(resolve_gg_counselling_channel(school=SimpleNamespace(type='Play School', name='Kangaroo')), 'play')
        self.assertEqual(resolve_gg_counselling_channel(school=SimpleNamespace(type='K12', name='City'), is_profile=True), 'profile_counselling')
        self.assertEqual(resolve_gg_counselling_channel(), 'general')

        # 4. Channel test send
        t_res = self.client.post(
            '/api/super-admin/email-channels/test',
            data=json.dumps({'channel': 'day', 'to_email': 'qa@example.com'}),
            content_type='application/json',
            HTTP_X_REQUESTED_WITH='gurukul',
        )
        self.assertEqual(t_res.status_code, 200, t_res.content)
        self.assertEqual(mock_send.call_args.kwargs.get('channel'), 'day')

        # 5. Add & delete custom stream channel
        add_res = self.client.post(
            '/api/super-admin/email-channels',
            data=json.dumps({'channel': {'key': 'ib_schools', 'label': 'IB Curriculum Desk', 'sender_email': 'ib@gurukulgateway.com'}}),
            content_type='application/json',
            HTTP_X_REQUESTED_WITH='gurukul',
        )
        self.assertEqual(add_res.status_code, 200)
        self.assertTrue(any(c['key'] == 'ib_schools' for c in add_res.json()['data']['channels']))
        del_res = self.client.post(
            '/api/super-admin/email-channels',
            data=json.dumps({'delete_key': 'ib_schools'}),
            content_type='application/json',
            HTTP_X_REQUESTED_WITH='gurukul',
        )
        self.assertEqual(del_res.status_code, 200)
        self.assertFalse(any(c['key'] == 'ib_schools' for c in del_res.json()['data']['channels']))
