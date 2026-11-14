import json
import secrets
from datetime import date, timedelta
from django.http import HttpResponse
from django.test import TestCase, Client, RequestFactory
from django.utils import timezone
from core.auth import start_session, sa_token, SA_COOKIE
from core.models import User, School, Enquiry, Admission, Lead, LeadEvent, LeadTemplate, LeadStageConfig, RefreshSession
from core.lead_service import (
    init_default_stages_and_templates,
    sync_lead_for_enquiry,
    sync_lead_for_admission,
    record_stage_change,
    merge_leads,
)


class LeadsTests(TestCase):
    def setUp(self):
        init_default_stages_and_templates()
        self.client = Client()
        self.rf = RequestFactory()

        # Admin user
        self.admin = User.objects.create(
            first_name='Admin', last_name='Super', email='admin@gurukul.com', role='admin', status='active'
        )

        # Owner 1 & School 1
        self.owner1 = User.objects.create(
            first_name='Owner', last_name='One', email='owner1@school.com', role='school_owner', status='active'
        )
        self.school1 = School.objects.create(
            name='Doon Heritage School', city='Dehradun', state='Uttarakhand', status='approved', owner=self.owner1
        )

        # Owner 2 & School 2
        self.owner2 = User.objects.create(
            first_name='Owner', last_name='Two', email='owner2@school.com', role='school_owner', status='active'
        )
        self.school2 = School.objects.create(
            name='Mayo College', city='Ajmer', state='Rajasthan', status='approved', owner=self.owner2
        )

        # Parent user
        self.parent = User.objects.create(
            first_name='Rajesh', last_name='Sharma', email='rajesh@example.com', role='parent', status='active'
        )

    def _login(self, user):
        dummy_resp = HttpResponse()
        dummy_req = self.rf.get('/')
        dummy_req.META['HTTP_USER_AGENT'] = 'TestClient/1.0'
        start_session(dummy_req, dummy_resp, user)
        for k, v in dummy_resp.cookies.items():
            self.client.cookies[k] = v.value

    def _login_admin(self, user):
        sess = RefreshSession.objects.create(
            user=user,
            family_id='sa:' + secrets.token_hex(8),
            ip='127.0.0.1',
            user_agent='TestClient/1.0',
            expires_at=timezone.now() + timedelta(days=1),
        )
        token = sa_token(user.id, sess.id)
        self.client.cookies[SA_COOKIE] = token

    def test_sync_enquiry_and_admission_to_single_lead(self):
        """Enquiry followed by an application from same email becomes one lead (source switches to application)."""
        enq = Enquiry.objects.create(
            school=self.school1,
            parent_name='Rajesh Sharma',
            email='rajesh@example.com',
            phone='9876543210',
            class_applying='Class 6',
            message='Please share fee details',
        )
        lead = sync_lead_for_enquiry(enq)
        self.assertEqual(lead.source, 'enquiry')
        self.assertEqual(lead.stage, 'new')
        self.assertEqual(Lead.objects.count(), 1)

        # Now parent submits online application for same school & email
        adm = Admission.objects.create(
            school=self.school1,
            applicant=self.parent,
            student_name='Aarav Sharma',
            dob=date(2014, 5, 10),
            gender='Boys',
            class_applying='Class 6',
            guardian_name='Rajesh Sharma',
            relation='Father',
            phone='9876543210',
            email='rajesh@example.com',
            address='Dehradun',
            status='submitted',
        )
        lead_after_adm = sync_lead_for_admission(adm)
        self.assertEqual(Lead.objects.count(), 1)
        self.assertEqual(lead_after_adm.id, lead.id)
        self.assertEqual(lead_after_adm.source, 'application')
        self.assertEqual(lead_after_adm.stage, 'applied')
        self.assertEqual(lead_after_adm.child_name, 'Aarav Sharma')

    def test_stage_change_and_lost_reason(self):
        """Moving to Lost requires a reason; response time is computed from New."""
        lead = Lead.objects.create(
            school=self.school1,
            source='enquiry',
            parent_name='Sunita Verma',
            email='sunita@example.com',
            phone='9988776655',
            stage='new',
        )
        # 1. New -> Contacted
        record_stage_change(lead, 'contacted', 'Staff Member', author_user=self.admin)
        lead.refresh_from_db()
        self.assertEqual(lead.stage, 'contacted')
        self.assertIsNotNone(lead.first_responded_at)
        self.assertIsNotNone(lead.first_response_time)

        # 2. Contacted -> Lost without reason fails
        with self.assertRaises(ValueError):
            record_stage_change(lead, 'lost', 'Staff Member', author_user=self.admin, lost_reason='')

        # 3. Contacted -> Lost with reason succeeds
        record_stage_change(lead, 'lost', 'Staff Member', author_user=self.admin, lost_reason='Fee out of budget')
        lead.refresh_from_db()
        self.assertEqual(lead.stage, 'lost')
        self.assertEqual(lead.lost_reason, 'Fee out of budget')

    def test_owner_isolation(self):
        """Owner only sees their own schools' leads; other schools answer 404."""
        lead1 = Lead.objects.create(
            school=self.school1, parent_name='P1', email='p1@example.com', stage='new'
        )
        lead2 = Lead.objects.create(
            school=self.school2, parent_name='P2', email='p2@example.com', stage='new'
        )

        # Login as owner1
        self._login(self.owner1)
        # Can access own lead
        r1 = self.client.get(f'/api/owner/leads/{lead1.id}')
        self.assertEqual(r1.status_code, 200)

        # Cannot access owner2's lead -> 404
        r2 = self.client.get(f'/api/owner/leads/{lead2.id}')
        self.assertEqual(r2.status_code, 404)

    def test_parent_my_leads(self):
        """Parent sees plain language labels and no internal notes or lost reasons."""
        lead = Lead.objects.create(
            school=self.school1,
            linked_user=self.parent,
            parent_name='Rajesh Sharma',
            email=self.parent.email,
            stage='contacted',
            lost_reason='Internal note test',
        )
        self._login(self.parent)
        res = self.client.get('/api/leads/mine')
        self.assertEqual(res.status_code, 200)
        data = res.json()['data']
        self.assertEqual(data['count'], 1)
        item = data['leads'][0]
        self.assertEqual(item['parentLabel'], 'School has replied')
        self.assertNotIn('lostReason', item)
        self.assertNotIn('assignedTo', item)

    def test_board_view_and_csv_export(self):
        """Test board view grouped by stage and CSV export with neutralized formula characters."""
        Lead.objects.create(school=self.school1, parent_name='=cmd|calc', email='formula@test.com', stage='new')
        Lead.objects.create(school=self.school1, parent_name='P2', email='p2@test.com', stage='applied')

        self._login_admin(self.admin)
        # Board view
        r_board = self.client.get('/api/super-admin/leads?view=board')
        self.assertEqual(r_board.status_code, 200)
        b_data = r_board.json()['data']['board']
        self.assertEqual(len(b_data), 6)

        # CSV export
        r_csv = self.client.get('/api/super-admin/leads?format=csv')
        self.assertEqual(r_csv.status_code, 200)
        self.assertEqual(r_csv['Content-Type'], 'text/csv; charset=utf-8')
        content = r_csv.content.decode('utf-8')
        self.assertIn("'=cmd|calc", content)  # neutralized formula

    def test_lead_merge(self):
        """Merge duplicate lead into target lead."""
        l1 = Lead.objects.create(school=self.school1, parent_name='Aarav Mom', email='m@test.com', phone='111', stage='new')
        l2 = Lead.objects.create(school=self.school1, parent_name='Aarav Dad', email='m@test.com', phone='222', stage='applied')

        self._login_admin(self.admin)
        res = self.client.post(
            f'/api/super-admin/leads/{l1.id}/merge',
            data=json.dumps({'intoId': l2.id}),
            content_type='application/json',
            HTTP_X_REQUESTED_WITH='gurukul',
        )
        self.assertEqual(res.status_code, 200)
        l1.refresh_from_db()
        self.assertTrue(l1.is_merged)
        self.assertEqual(l1.merged_into_id, l2.id)

    def test_reports_endpoint(self):
        """Test reports endpoint computing funnel, response time, and slow schools."""
        Lead.objects.create(school=self.school1, parent_name='P1', email='p1@test.com', stage='new')
        self._login_admin(self.admin)
        r = self.client.get('/api/super-admin/leads/reports?days=30')
        self.assertEqual(r.status_code, 200)
        data = r.json()['data']
        self.assertIn('funnel', data)
        self.assertIn('responseTime', data)
        self.assertIn('slowSchools', data)

    def test_templates_crud(self):
        """Test templates listing, creation, and deletion."""
        self._login(self.owner1)
        r_list = self.client.get('/api/owner/leads/templates')
        self.assertEqual(r_list.status_code, 200)

        # Create
        r_create = self.client.post(
            '/api/owner/leads/templates',
            data=json.dumps({'name': 'Owner Welcome', 'body': 'Hello {parent} from {school}', 'schoolId': self.school1.id}),
            content_type='application/json',
            HTTP_X_REQUESTED_WITH='gurukul',
        )
        self.assertEqual(r_create.status_code, 201)
        tid = r_create.json()['data']['id']

        # Delete
        r_del = self.client.delete(f'/api/owner/leads/templates/{tid}', HTTP_X_REQUESTED_WITH='gurukul')
        self.assertEqual(r_del.status_code, 200)
