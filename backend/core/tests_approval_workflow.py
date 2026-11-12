from django.test import RequestFactory, TestCase
from core import models as m
from core.panel_services import decide_registration
from core.views_panel import owner_schools


class ApprovalWorkflowTests(TestCase):
    def setUp(self):
        self.rf = RequestFactory()
        # Pending owner
        self.pending_owner = m.User.objects.create(
            first_name='Rohan', last_name='Mehta', email='rohan@example.com',
            phone='9876543210', role='school_owner', owner_status='pending_verification',
            email_verified=True
        )
        # Approved owner
        self.approved_owner = m.User.objects.create(
            first_name='Ananya', last_name='Iyer', email='ananya@example.com',
            phone='9876543211', role='school_owner', owner_status='approved',
            email_verified=True
        )

    def test_unapproved_owner_cannot_create_school(self):
        """Rule: An unapproved owner cannot publish or create anything."""
        req = self.rf.post('/api/owner/schools', data='{"name":"New Academy"}', content_type='application/json')
        req.me = self.pending_owner
        from core.errors import ApiError
        with self.assertRaises(ApiError) as ctx:
            owner_schools(req)
        self.assertEqual(ctx.exception.status, 403)
        self.assertIn('under review', ctx.exception.message.lower())

    def test_photo_status_defaults_to_pending(self):
        """Rule: Photo.status defaults to pending."""
        school = m.School.objects.create(
            name='Doon Valley School', city='Dehradun', state='Uttarakhand',
            type='Boarding School', classes='6 - 12'
        )
        photo = m.Photo.objects.create(
            school=school, url='https://example.com/photo.jpg',
            owner=self.approved_owner
        )
        self.assertEqual(photo.status, 'pending')

    def test_decide_registration_approves_owner_and_links_school(self):
        """Rule: Admin approval links school to owner and marks owner approved."""
        reg = m.SchoolRegistration.objects.create(
            school_name='St. Xavier School', school_type='Day School',
            school_email='xavier@example.com', school_phone='9876543210',
            owner_name='Rohan Mehta', owner_email='rohan@example.com', owner_phone='9876543210',
            owner=self.pending_owner, state='Delhi', city='New Delhi', address='12 Civil Lines',
            status='pending'
        )
        admin_user = m.User.objects.create(
            first_name='Super', last_name='Admin', email='admin@gurukulgateway.com',
            role='admin'
        )
        decide_registration(reg, 'approved', admin_user)

        # Reload
        reg.refresh_from_db()
        self.assertEqual(reg.status, 'approved')
        self.pending_owner.refresh_from_db()
        self.assertEqual(self.pending_owner.owner_status, 'approved')
        
        # Verify school was created and linked to owner
        school = m.School.objects.filter(owner=self.pending_owner).first()
        self.assertIsNotNone(school)
        self.assertEqual(school.status, 'approved')
        self.assertEqual(school.name, 'St. Xavier School')

        # Verify AuditLog was recorded
        audit = m.AuditLog.objects.filter(target_type='SchoolRegistration', target_id=str(reg.pk)).first()
        self.assertIsNotNone(audit)
        self.assertEqual(audit.action, 'registration.approve')

    def test_owner_editing_live_school_stages_pending_changes(self):
        """Rule: Editing an approved school keeps live data untouched and stages changes in pending_changes."""
        from core.views_panel import owner_school_detail
        school = m.School.objects.create(
            name='Modern High School', city='Pune', state='Maharashtra',
            type='Day School', classes='1 - 10', status='approved',
            owner=self.approved_owner, phone='9999999999', website='https://modernschool.edu.in',
            description='Original verified description'
        )

        # Owner submits an edit to description and phone
        req = self.rf.patch(
            f'/api/owner/schools/{school.id}',
            data='{"description":"Proposed new description with state of the art labs","phone":"9888888888"}',
            content_type='application/json'
        )
        req.me = self.approved_owner
        resp = owner_school_detail(req, school.id)
        self.assertEqual(resp.status_code, 200)

        # Check school in DB: LIVE fields are UNCHANGED
        school.refresh_from_db()
        self.assertEqual(school.description, 'Original verified description')
        self.assertEqual(school.phone, '9999999999')

        # Check pending staging fields
        self.assertTrue(school.has_pending_changes)
        self.assertEqual(school.pending_changes.get('phone'), '9888888888')
        self.assertEqual(school.pending_changes.get('description'), 'Proposed new description with state of the art labs')
        self.assertIsNotNone(school.pending_submitted_at)

    def test_admin_approving_edits_updates_live_fields(self):
        """Rule: Admin approval applies pending_changes to live fields and clears staging."""
        from core.views_panel import admin_decide_school_edits
        school = m.School.objects.create(
            name='Bishop Cotton School', city='Shimla', state='Himachal Pradesh',
            type='Boarding School', classes='3 - 12', status='approved',
            owner=self.approved_owner, phone='1111111111',
            has_pending_changes=True,
            pending_changes={'phone': '2222222222', 'description': 'Updated Shimla campus description'}
        )
        admin_user = m.User.objects.create(
            first_name='Super', last_name='Admin', email='admin2@gurukulgateway.com',
            role='admin'
        )

        req = self.rf.post(
            f'/api/admin/pending-edits/{school.id}/decide',
            data='{"decision":"approve"}',
            content_type='application/json'
        )
        req.me = admin_user
        resp = admin_decide_school_edits(req, school.id)
        self.assertEqual(resp.status_code, 200)

        # Check school in DB: live fields ARE updated, pending fields are cleared
        school.refresh_from_db()
        self.assertEqual(school.phone, '2222222222')
        self.assertEqual(school.description, 'Updated Shimla campus description')
        self.assertFalse(school.has_pending_changes)
        self.assertEqual(school.pending_changes, {})

    def test_admin_rejecting_edits_discards_changes_and_records_note(self):
        """Rule: Admin rejection discards pending_changes and stores the rejection reason."""
        from core.views_panel import admin_decide_school_edits
        school = m.School.objects.create(
            name='Mayo College', city='Ajmer', state='Rajasthan',
            type='Boarding School', classes='4 - 12', status='approved',
            owner=self.approved_owner, phone='3333333333',
            has_pending_changes=True,
            pending_changes={'phone': '4444444444'}
        )
        admin_user = m.User.objects.create(
            first_name='Super', last_name='Admin', email='admin3@gurukulgateway.com',
            role='admin'
        )

        req = self.rf.post(
            f'/api/admin/pending-edits/{school.id}/decide',
            data='{"decision":"reject","note":"Phone number could not be verified against the official school directory"}',
            content_type='application/json'
        )
        req.me = admin_user
        resp = admin_decide_school_edits(req, school.id)
        self.assertEqual(resp.status_code, 200)

        # Check school in DB: live fields untouched, pending cleared, review note saved
        school.refresh_from_db()
        self.assertEqual(school.phone, '3333333333')
        self.assertFalse(school.has_pending_changes)
        self.assertEqual(school.pending_changes, {})
        self.assertIn('verified against the official school directory', school.pending_review_note)
