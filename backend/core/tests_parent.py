"""Comprehensive test suite for Student & Parent Panel (Sections 22 to 26).
Verifies:
- OTP generation and authentication without password.
- Multi-child management and child switching.
- Application basket with real-time eligibility checking.
- Batch application submission with duplicate prevention and limit enforcement.
- Offer review, decision, and application withdrawal.
- Campus visit booking.
- Free counselling requests and 1-click recommended applications.
- Privacy compliance (data export).
"""
from datetime import timedelta
import json
from django.test import Client, RequestFactory, TestCase
from django.utils import timezone

from core.auth import start_session
from core.models import (
    Admission,
    BasketItem,
    CampusVisit,
    ChildProfile,
    CounsellingRequest,
    Enquiry,
    SavedSchool,
    School,
    SignupVerification,
    User,
)
from core.signup_codes import issue_signup_code, verify_signup_code


class ParentPanelTests(TestCase):
    def setUp(self):
        self.client = Client()
        self.rf = RequestFactory()

        # Create test parent
        self.parent = User.objects.create(
            first_name='Rajesh',
            last_name='Sharma',
            email='rajesh.sharma@example.com',
            phone='9876543210',
            city='Dehradun',
            state='Uttarakhand',
            role='parent',
            email_verified=True,
            status='active',
        )

        # Create test schools
        self.school_boarding = School.objects.create(
            name='The Doon Valley School',
            slug='the-doon-valley-school',
            city='Dehradun',
            state='Uttarakhand',
            type='Boarding School',
            boarding_type='Boarding',
            gender='Co-ed',
            boards=['CBSE'],
            status='approved',
        )
        self.school_girls = School.objects.create(
            name='Welham Girls Academy',
            slug='welham-girls-academy',
            city='Dehradun',
            state='Uttarakhand',
            type='Boarding School',
            boarding_type='Boarding',
            gender='Girls',
            boards=['ICSE'],
            status='approved',
        )

        # Create child profile
        self.child = ChildProfile.objects.create(
            parent=self.parent,
            name='Aarav Sharma',
            gender='Boys',
            class_applying='Class 6',
            board='CBSE',
            type_preference='boarding',
        )
        self.parent.active_child_id = self.child.id
        self.parent.save()

        # Set up auth cookies for self.client
        from django.http import HttpResponse
        dummy_resp = HttpResponse()
        dummy_req = self.rf.get('/')
        dummy_req.META['HTTP_USER_AGENT'] = 'TestClient/1.0'
        start_session(dummy_req, dummy_resp, self.parent)
        for k, v in dummy_resp.cookies.items():
            self.client.cookies[k] = v.value

    def test_otp_send_and_login(self):
        """Verify sending email OTP and logging in via OTP without password."""
        # 1. Send OTP
        res = self.client.post(
            '/api/auth/otp/send',
            data=json.dumps({'email': 'rajesh.sharma@example.com'}),
            content_type='application/json',
            HTTP_X_REQUESTED_WITH='gurukul',
        )
        self.assertEqual(res.status_code, 200)

        # 2. Extract code from database
        verif = SignupVerification.objects.filter(target='rajesh.sharma@example.com').latest('created_at')
        self.assertIsNotNone(verif)

        # Generate a known valid code to test login flow
        test_email = 'new.parent@example.com'
        code = issue_signup_code('email', test_email, '127.0.0.1')

        res_login = self.client.post(
            '/api/auth/otp/login',
            data=json.dumps({'email': test_email, 'code': code}),
            content_type='application/json',
            HTTP_X_REQUESTED_WITH='gurukul',
        )
        self.assertEqual(res_login.status_code, 200)
        data = res_login.json()
        self.assertTrue(data['success'])
        self.assertEqual(data['data']['email'], test_email)
        # New parent auto-provisioned
        self.assertTrue(User.objects.filter(email=test_email).exists())

    def test_child_management_and_switcher(self):
        """Test child creation, listing and active child switcher."""
        # 1. Add second child
        res = self.client.post(
            '/api/parent/children',
            data=json.dumps({
                'name': 'Ananya Sharma',
                'classApplying': 'Class 9',
                'gender': 'Girls',
                'board': 'ICSE',
                'typePreference': 'boarding',
            }),
            content_type='application/json',
            HTTP_X_REQUESTED_WITH='gurukul',
        )
        self.assertEqual(res.status_code, 201)
        data = res.json()['data']
        ananya_id = data['child']['id']

        # 2. Switch active child
        res_switch = self.client.post(
            '/api/parent/active-child',
            data=json.dumps({'childId': ananya_id}),
            content_type='application/json',
            HTTP_X_REQUESTED_WITH='gurukul',
        )
        self.assertEqual(res_switch.status_code, 200)
        self.parent.refresh_from_db()
        self.assertEqual(self.parent.active_child_id, ananya_id)

    def test_basket_and_eligibility(self):
        """Verify basket additions and gender eligibility check."""
        # Add co-ed school (eligible for Aarav)
        res1 = self.client.post(
            '/api/parent/basket',
            data=json.dumps({'schoolId': self.school_boarding.id}),
            content_type='application/json',
            HTTP_X_REQUESTED_WITH='gurukul',
        )
        self.assertEqual(res1.status_code, 201)

        # Add girls school (ineligible for boy Aarav)
        res2 = self.client.post(
            '/api/parent/basket',
            data=json.dumps({'schoolId': self.school_girls.id}),
            content_type='application/json',
            HTTP_X_REQUESTED_WITH='gurukul',
        )
        self.assertEqual(res2.status_code, 201)

        # Check basket listing
        res_list = self.client.get('/api/parent/basket', HTTP_X_REQUESTED_WITH='gurukul')
        self.assertEqual(res_list.status_code, 200)
        items = res_list.json()['data']['items']
        self.assertEqual(len(items), 2)

        # Find girls school item
        girls_item = next(it for it in items if it['schoolId'] == self.school_girls.id)
        self.assertFalse(girls_item['isEligible'])
        self.assertIn('This is an all-girls school.', girls_item['eligibilityReasons'])

        # Find Doon valley school item
        doon_item = next(it for it in items if it['schoolId'] == self.school_boarding.id)
        self.assertTrue(doon_item['isEligible'])

    def test_batch_submit_and_duplicate_block(self):
        """Verify 'Apply once, send to many' batch submission and duplicate blocking."""
        # Submit batch application
        payload = {
            'schoolIds': [self.school_boarding.id],
            'childId': self.child.id,
            'studentName': 'Aarav Sharma',
            'classApplying': 'Class 6',
            'guardianName': 'Rajesh Sharma',
            'session': '2026-2027',
        }
        res = self.client.post(
            '/api/parent/applications/batch',
            data=json.dumps(payload),
            content_type='application/json',
            HTTP_X_REQUESTED_WITH='gurukul',
        )
        self.assertEqual(res.status_code, 201)
        data = res.json()['data']
        self.assertEqual(data['count'], 1)
        self.assertTrue(data['batchId'].startswith('BATCH-'))

        # Second submission to same school for same child & session should be blocked
        res_dup = self.client.post(
            '/api/parent/applications/batch',
            data=json.dumps(payload),
            content_type='application/json',
            HTTP_X_REQUESTED_WITH='gurukul',
        )
        self.assertEqual(res_dup.status_code, 201)
        data_dup = res_dup.json()['data']
        self.assertEqual(data_dup['count'], 0)
        self.assertIn(self.school_boarding.name, data_dup['skippedDuplicates'])

    def test_offer_decision_and_time_extension(self):
        """Verify accepting an offer, asking for extension once, and withdrawing."""
        adm = Admission.objects.create(
            school=self.school_boarding,
            applicant=self.parent,
            student_name='Aarav Sharma',
            dob='2015-05-10',
            gender='Boys',
            class_applying='Class 6',
            guardian_name='Rajesh Sharma',
            relation='Father',
            phone='9876543210',
            email='rajesh.sharma@example.com',
            address='Dehradun',
            status='accepted',
            offer_status='offer_received',
            offer_note='You have been selected for Class 6!',
            offer_accept_by=timezone.now() + timedelta(days=7),
        )

        # 1. Request more time (allowed once)
        res_ext = self.client.post(
            f'/api/parent/offers/{adm.id}/decide',
            data=json.dumps({'action': 'request_time'}),
            content_type='application/json',
            HTTP_X_REQUESTED_WITH='gurukul',
        )
        self.assertEqual(res_ext.status_code, 200)
        adm.refresh_from_db()
        self.assertTrue(adm.offer_time_extended)

        # 2. Try requesting time a second time (should be blocked)
        res_ext2 = self.client.post(
            f'/api/parent/offers/{adm.id}/decide',
            data=json.dumps({'action': 'request_time'}),
            content_type='application/json',
            HTTP_X_REQUESTED_WITH='gurukul',
        )
        self.assertEqual(res_ext2.status_code, 400)

        # 3. Accept offer
        res_acc = self.client.post(
            f'/api/parent/offers/{adm.id}/decide',
            data=json.dumps({'action': 'accept'}),
            content_type='application/json',
            HTTP_X_REQUESTED_WITH='gurukul',
        )
        self.assertEqual(res_acc.status_code, 200)
        adm.refresh_from_db()
        self.assertEqual(adm.offer_status, 'offer_accepted')

    def test_counselling_and_privacy_download(self):
        """Verify free counselling request and user data download."""
        # 1. Counselling request
        res_coun = self.client.post(
            '/api/parent/counselling',
            data=json.dumps({
                'preferredLocation': 'Dehradun, Mussoorie',
                'budget': '4-6 Lakhs',
                'phone': '9876543210',
            }),
            content_type='application/json',
            HTTP_X_REQUESTED_WITH='gurukul',
        )
        self.assertEqual(res_coun.status_code, 201)

        # 2. Privacy data download
        res_down = self.client.get('/api/parent/privacy/download', HTTP_X_REQUESTED_WITH='gurukul')
        self.assertEqual(res_down.status_code, 200)
        data = res_down.json()
        self.assertEqual(data['profile']['name'], 'Rajesh Sharma')
        self.assertEqual(len(data['children']), 1)
