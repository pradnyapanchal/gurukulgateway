import csv
import io
from datetime import date, timedelta
from django.db import transaction
from django.utils import timezone
from .models import (
    Lead,
    LeadEvent,
    LeadTemplate,
    LeadStageConfig,
    School,
    User,
    Enquiry,
    Admission,
    Notification,
    AuditLog,
    STAGE_PARENT_LABELS,
)

DEFAULT_STAGES = [
    ('new', 'New', 'Enquiry sent', 0),
    ('contacted', 'Contacted', 'School has replied', 1),
    ('in_discussion', 'In discussion', 'School is in touch', 2),
    ('visit_planned', 'In discussion', 'School is in touch', 2),
    ('applied', 'Applied', 'Application received', 3),
    ('admitted', 'Admitted', 'Admission confirmed', 4),
    ('lost', 'Lost', 'Closed', 5),
]

BUILTIN_TEMPLATES = [
    (
        'Thank you for reaching out',
        'Dear {parent},\n\nThank you for reaching out regarding {school} for {child} (Class {class}). We have received your details and our team will get in touch with you shortly.\n\nWarm regards,\n{school} Admissions Team',
    ),
    (
        'Invitation for campus visit',
        "Dear {parent},\n\nWe cordially invite you and {child} to visit our campus at {school}. Experiencing our learning atmosphere and facilities will help you make the best decision for your child's education.\n\nPlease let us know your preferred day and time.\n\nBest regards,\n{school} Admissions",
    ),
    (
        'Admission documents requested',
        'Dear {parent},\n\nTo proceed with the admission of {child} for Class {class} at {school}, please provide previous academic records, transfer certificate, and identification documents.\n\nThank you,\n{school} Office',
    ),
    (
        'Application follow-up',
        'Dear {parent},\n\nWe are following up on your application for {child} at {school}. Our admission committee is currently reviewing applications for the upcoming academic session. Please let us know if you have any questions.\n\nSincerely,\n{school}',
    ),
]


def init_default_stages_and_templates():
    """Ensure standard stages and built-in reply templates exist."""
    for key, disp, parent_lbl, ord_num in DEFAULT_STAGES:
        LeadStageConfig.objects.get_or_create(
            stage_key=key,
            defaults={
                'display_name': disp,
                'parent_label': parent_lbl,
                'order': ord_num,
            },
        )

    for name, body in BUILTIN_TEMPLATES:
        if not LeadTemplate.objects.filter(school__isnull=True, name=name).exists():
            LeadTemplate.objects.create(school=None, name=name, body=body)


def get_stage_maps():
    """Returns {stage_key: display_name} and {stage_key: parent_label}."""
    init_default_stages_and_templates()
    configs = list(LeadStageConfig.objects.all().order_by('order'))
    display_map = {}
    parent_map = {}
    for c in configs:
        display_map[c.stage_key] = c.display_name
        parent_map[c.stage_key] = c.parent_label
    return display_map, parent_map


def sanitize_csv_cell(value: str) -> str:
    """Neutralize spreadsheet formulas (=, +, -, @, \\t, \\r)."""
    if not value:
        return ''
    s = str(value).strip()
    if s and s[0] in ('=', '+', '-', '@', '\t', '\r'):
        return "'" + s
    return s


def sync_lead_for_enquiry(enquiry: Enquiry) -> Lead:
    """An enquiry creates or updates the school lead."""
    email = (enquiry.email or '').strip().lower()
    lead = Lead.objects.filter(
        school=enquiry.school, email__iexact=email, is_merged=False
    ).first() if email else None

    child_name = ''
    if enquiry.message:
        import re
        st_m = re.search(r'\[?Student:\s*([^,\]]+)', enquiry.message)
        if st_m and st_m.group(1).strip() and st_m.group(1).strip().lower() != 'n/a':
            child_name = st_m.group(1).strip()

    if lead:
        lead.linked_enquiry = enquiry
        if not lead.phone and enquiry.phone:
            lead.phone = enquiry.phone
        if not lead.parent_name and enquiry.parent_name:
            lead.parent_name = enquiry.parent_name
        if not lead.class_applying and enquiry.class_applying:
            lead.class_applying = enquiry.class_applying
        if not lead.child_name and child_name:
            lead.child_name = child_name
        lead.last_activity_at = timezone.now()
        lead.save()

        LeadEvent.objects.create(
            lead=lead,
            event_type='reply',
            author_name='System',
            payload={
                'type': 'enquiry_received',
                'message': enquiry.message or 'Follow-up enquiry received',
            },
        )
    else:
        lead = Lead.objects.create(
            school=enquiry.school,
            source='enquiry',
            parent_name=enquiry.parent_name or 'Parent',
            phone=enquiry.phone or '',
            email=email,
            child_name=child_name,
            class_applying=enquiry.class_applying or '',
            session='2027-28',
            message=enquiry.message or '',
            stage='new',
            linked_enquiry=enquiry,
            linked_user=enquiry.user,
        )
        LeadEvent.objects.create(
            lead=lead,
            event_type='created',
            author_name='System',
            payload={'source': 'enquiry', 'message': enquiry.message or ''},
        )

    # Check notification for school owner
    if enquiry.school.owner_id:
        Notification.objects.create(
            user=enquiry.school.owner,
            type='lead_new',
            title=f'New Lead: {enquiry.parent_name}',
            body=f'Enquiry received for Class {enquiry.class_applying or "N/A"} at {enquiry.school.name}',
            link='/owner/leads',
        )

    return lead


def sync_lead_for_admission(admission: Admission) -> Lead:
    """An application connects or converts the lead to source=application."""
    email = (admission.email or (admission.applicant.email if admission.applicant else '')).strip().lower()
    lead = Lead.objects.filter(
        school=admission.school, email__iexact=email, is_merged=False
    ).first() if email else None

    if lead:
        lead.source = 'application'  # source switches to application
        lead.stage = 'applied'
        lead.linked_admission = admission
        if admission.student_name:
            lead.child_name = admission.student_name
        if admission.class_applying:
            lead.class_applying = admission.class_applying
        if admission.phone and not lead.phone:
            lead.phone = admission.phone
        lead.last_activity_at = timezone.now()
        lead.save()

        LeadEvent.objects.create(
            lead=lead,
            event_type='stage_change',
            author_name='System',
            payload={
                'from_stage': 'enquiry',
                'to_stage': 'applied',
                'note': f'Online application submitted for {admission.student_name}',
            },
        )
    else:
        applicant_user = admission.applicant
        parent_name = admission.guardian_name or (f"{applicant_user.first_name} {applicant_user.last_name}" if applicant_user else 'Parent')
        lead = Lead.objects.create(
            school=admission.school,
            source='application',
            parent_name=parent_name,
            phone=admission.phone or '',
            email=email,
            child_name=admission.student_name or '',
            class_applying=admission.class_applying or '',
            session=admission.session or '2027-28',
            message=admission.message or '',
            stage='applied',
            linked_admission=admission,
            linked_user=applicant_user,
        )
        LeadEvent.objects.create(
            lead=lead,
            event_type='created',
            author_name='System',
            payload={'source': 'application', 'message': f'Application for {admission.student_name}'},
        )

    return lead


def record_stage_change(lead: Lead, new_stage: str, author_name: str, author_user=None, lost_reason: str = ''):
    """Transition lead to a new stage, computing first_response_time and parent notification."""
    old_stage = lead.stage
    if old_stage == new_stage and not lost_reason:
        return lead

    now = timezone.now()
    if old_stage == 'new' and new_stage != 'new' and not lead.first_responded_at:
        lead.first_responded_at = now
        lead.first_response_time = max(0, int((now - lead.created_at).total_seconds()))

    if new_stage == 'lost':
        if not (lost_reason or '').strip():
            raise ValueError('A reason is required when marking a lead as Lost.')
        lead.lost_reason = lost_reason.strip()

    lead.stage = new_stage
    lead.last_activity_at = now
    lead.save()

    LeadEvent.objects.create(
        lead=lead,
        event_type='stage_change',
        author_name=author_name,
        author_user=author_user,
        payload={
            'from_stage': old_stage,
            'to_stage': new_stage,
            'lost_reason': lead.lost_reason if new_stage == 'lost' else '',
        },
    )

    # Sync back with Enquiry or Admission if applicable
    if lead.linked_enquiry:
        if new_stage in ('contacted', 'visit_planned', 'applied', 'admitted'):
            lead.linked_enquiry.status = 'contacted'
            lead.linked_enquiry.save(update_fields=['status'])
        elif new_stage == 'lost':
            lead.linked_enquiry.status = 'closed'
            lead.linked_enquiry.save(update_fields=['status'])

    # Notify parent
    _, parent_map = get_stage_maps()
    parent_label = parent_map.get(new_stage, STAGE_PARENT_LABELS.get(new_stage, new_stage.title()))
    if lead.linked_user:
        Notification.objects.create(
            user=lead.linked_user,
            type='lead_stage',
            title=f'{lead.school.name}: {parent_label}',
            body=f'Your status regarding {lead.school.name} is now: {parent_label}.',
            link='/account/enquiries',
        )

    # Write to AuditLog
    AuditLog.objects.create(
        actor=author_user if isinstance(author_user, User) else None,
        action='lead_stage_change',
        target_type='lead',
        target_id=str(lead.id),
        meta={'from': old_stage, 'to': new_stage, 'actor_name': author_name, 'lost_reason': lead.lost_reason},
    )

    return lead


def record_lead_note(lead: Lead, note_text: str, author_name: str, author_user=None):
    """Add a private note to the lead's timeline."""
    if not (note_text or '').strip():
        return
    lead.last_activity_at = timezone.now()
    lead.save(update_fields=['last_activity_at'])

    LeadEvent.objects.create(
        lead=lead,
        event_type='note',
        author_name=author_name,
        author_user=author_user,
        payload={'note': note_text.strip()},
    )


def record_lead_followup(lead: Lead, followup_date, author_name: str, author_user=None):
    """Schedule or clear follow-up date."""
    lead.follow_up_date = followup_date
    lead.last_activity_at = timezone.now()
    lead.save(update_fields=['follow_up_date', 'last_activity_at'])

    LeadEvent.objects.create(
        lead=lead,
        event_type='follow_up',
        author_name=author_name,
        author_user=author_user,
        payload={'follow_up_date': str(followup_date) if followup_date else None},
    )


def record_lead_assignment(lead: Lead, assigned_user, author_name: str, author_user=None):
    """Assign lead to platform team member."""
    lead.assigned_to = assigned_user
    lead.last_activity_at = timezone.now()
    lead.save(update_fields=['assigned_to', 'last_activity_at'])

    LeadEvent.objects.create(
        lead=lead,
        event_type='assignment',
        author_name=author_name,
        author_user=author_user,
        payload={
            'assigned_to_id': assigned_user.id if assigned_user else None,
            'assigned_to_name': f'{assigned_user.first_name} {assigned_user.last_name}' if assigned_user else 'Unassigned',
        },
    )


def record_lead_reply(lead: Lead, channel: str, template_name: str, text: str, author_name: str, author_user=None):
    """Record an outbound reply (Email, WhatsApp, or Manual)."""
    lead.last_activity_at = timezone.now()
    if lead.stage == 'new':
        lead = record_stage_change(lead, 'contacted', author_name, author_user)
    else:
        lead.save(update_fields=['last_activity_at'])

    LeadEvent.objects.create(
        lead=lead,
        event_type='reply',
        author_name=author_name,
        author_user=author_user,
        payload={'channel': channel, 'template': template_name, 'message': text},
    )
    return lead


def merge_leads(source_lead: Lead, target_lead: Lead, author_name: str, author_user=None):
    """Merge source_lead into target_lead (must be same school)."""
    if source_lead.school_id != target_lead.school_id:
        raise ValueError('Cannot merge leads from different schools.')
    if source_lead.id == target_lead.id:
        raise ValueError('Cannot merge a lead into itself.')

    with transaction.atomic():
        source_lead.is_merged = True
        source_lead.merged_into = target_lead
        source_lead.save(update_fields=['is_merged', 'merged_into'])

        # Append info to target lead if target was missing it
        if not target_lead.phone and source_lead.phone:
            target_lead.phone = source_lead.phone
        if not target_lead.child_name and source_lead.child_name:
            target_lead.child_name = source_lead.child_name
        if not target_lead.class_applying and source_lead.class_applying:
            target_lead.class_applying = source_lead.class_applying
        target_lead.last_activity_at = timezone.now()
        target_lead.save()

        # Log events
        LeadEvent.objects.create(
            lead=source_lead,
            event_type='merge',
            author_name=author_name,
            author_user=author_user,
            payload={'merged_into_id': target_lead.id, 'merged_into_name': target_lead.parent_name},
        )
        LeadEvent.objects.create(
            lead=target_lead,
            event_type='merge',
            author_name=author_name,
            author_user=author_user,
            payload={'merged_from_id': source_lead.id, 'merged_from_name': source_lead.parent_name},
        )

        AuditLog.objects.create(
            actor=author_user if isinstance(author_user, User) else None,
            action='lead_merge',
            target_type='lead',
            target_id=str(target_lead.id),
            meta={'merged_from_id': str(source_lead.id), 'actor_name': author_name, 'school': target_lead.school.name},
        )


def record_lead_call(
    lead: Lead,
    result: str,
    decision_due_date=None,
    rejection_reason: str = '',
    notes: str = '',
    author_name: str = 'Staff',
    author_user=None,
):
    """
    Log direct call result.
    Results:
      - 'accepted': parent accepted, confirmed interest. Stage moves to in_discussion.
      - 'will_inform_later': parent pitched, thinking. Sets decision_due_date / follow_up_date.
      - 'rejected': parent rejected. Requires rejection reason (fees, location, chose another school, not interested, other).
      - 'not_reachable': parent did not answer / phone switched off.
      - 'wrong_number': invalid phone number.
    """
    now = timezone.now()
    if lead.stage == 'new' and not lead.first_responded_at:
        lead.first_responded_at = now
        lead.first_response_time = max(0, int((now - lead.created_at).total_seconds()))

    parsed_due = None
    if decision_due_date:
        if isinstance(decision_due_date, str):
            try:
                parsed_due = datetime.strptime(decision_due_date[:10], '%Y-%m-%d').date()
            except ValueError:
                pass
        elif isinstance(decision_due_date, date):
            parsed_due = decision_due_date

    if result == 'accepted':
        if lead.stage in ('new', 'contacted'):
            lead.stage = 'in_discussion'
    elif result == 'will_inform_later' and parsed_due:
        lead.follow_up_date = parsed_due
    elif result == 'rejected':
        lead.stage = 'lost'
        lead.lost_reason = rejection_reason or 'Parent rejected on call'

    lead.last_activity_at = now
    lead.save()

    LeadEvent.objects.create(
        lead=lead,
        event_type='call_logged',
        author_name=author_name,
        author_user=author_user,
        payload={
            'result': result,
            'decision_due_date': str(parsed_due) if parsed_due else None,
            'rejection_reason': rejection_reason,
            'notes': notes,
        },
    )
    return lead


def record_lead_manual_entry(
    lead: Lead,
    entry_type: str,
    entry_date=None,
    notes: str = '',
    tag: str = '',
    author_name: str = 'Staff',
    author_user=None,
):
    """
    Log manual record outside of regular calls:
    - 'contact_outside_call': campus visit, direct email, offline meeting
    - 'other_reason': non-standard reason or update
    - 'call_made_earlier': back-dated call entry
    - 'custom_tag': manual tag/categorization
    - 'manual_reminder': manual follow up reminder
    - 'internal_flag': internal staff flag
    """
    now = timezone.now()
    lead.last_activity_at = now
    lead.save(update_fields=['last_activity_at'])

    LeadEvent.objects.create(
        lead=lead,
        event_type='manual_entry',
        author_name=author_name,
        author_user=author_user,
        payload={
            'entry_type': entry_type,
            'entry_date': str(entry_date) if entry_date else None,
            'notes': notes,
            'tag': tag,
        },
    )
    return lead


def lead_to_dict(lead: Lead, is_staff: bool = True, display_map=None, parent_map=None, is_free_owner: bool = False) -> dict:
    """Format lead for API response with server-enforced 5-field masking for free schools."""
    if not display_map or not parent_map:
        d_map, p_map = get_stage_maps()
        display_map = display_map or d_map
        parent_map = parent_map or p_map

    stage_display = display_map.get(lead.stage, lead.stage.title())
    parent_label = parent_map.get(lead.stage, STAGE_PARENT_LABELS.get(lead.stage, lead.stage.title()))

    # Calculate 48h no-reply marker
    is_48h_unreplied = False
    if lead.stage == 'new':
        age_hours = (timezone.now() - lead.created_at).total_seconds() / 3600.0
        if age_hours >= 48:
            is_48h_unreplied = True

    # Parse student location and child name from message metadata if present
    city = lead.school.city or ''
    state = lead.school.state or ''
    country = 'India'
    boarding_type = 'Residential'

    import re
    msg = lead.message or ''
    if msg:
        c_m = re.search(r'City:\s*([^,\]]+)', msg)
        if c_m and c_m.group(1).strip() and c_m.group(1).strip().lower() != 'n/a':
            city = c_m.group(1).strip()
        cnt_m = re.search(r'Country:\s*([^,\]]+)', msg)
        if cnt_m and cnt_m.group(1).strip() and cnt_m.group(1).strip().lower() != 'n/a':
            country = cnt_m.group(1).strip()
        st_m = re.search(r'State:\s*([^,\]]+)', msg)
        if st_m and st_m.group(1).strip() and st_m.group(1).strip().lower() != 'n/a':
            state = st_m.group(1).strip()
        b_m = re.search(r'Boarding:\s*([^,\]]+)', msg)
        if b_m and b_m.group(1).strip() and b_m.group(1).strip().lower() != 'n/a':
            boarding_type = b_m.group(1).strip()

    child_name = lead.child_name
    if not child_name and msg:
        st_m = re.search(r'\[?Student:\s*([^,\]]+)', msg)
        if st_m and st_m.group(1).strip() and st_m.group(1).strip().lower() != 'n/a':
            child_name = st_m.group(1).strip()

    from core.billing_service import get_school_plan
    p_info = get_school_plan(lead.school) if lead.school_id else {}
    owner_is_paid = bool(p_info.get('is_paid', False))
    owner_plan_name = p_info.get('name', 'Free Starter')

    base = {
        'id': lead.id,
        'schoolId': lead.school_id,
        'schoolName': lead.school.name,
        'schoolCity': lead.school.city,
        'schoolState': lead.school.state,
        'city': city,
        'state': state,
        'country': country,
        'boardingType': boarding_type,
        'source': lead.source,
        'billingType': getattr(lead, 'billing_type', 'subscription') or 'subscription',
        'priority': getattr(lead, 'priority', 'warm') or 'warm',
        'isProfileCounselling': bool(getattr(lead, 'is_profile_counselling', False)),
        'leadPriceInr': getattr(lead, 'lead_price_inr', 0) or 0,
        'commissionRate': float(getattr(lead, 'commission_rate', 0) or 0),
        'commissionAmountInr': getattr(lead, 'commission_amount_inr', 0) or 0,
        'commissionStatus': getattr(lead, 'commission_status', 'none') or 'none',
        'commissionReversalReason': getattr(lead, 'commission_reversal_reason', '') or '',
        'admissionProof': getattr(lead, 'admission_proof', '') or '',
        'referrerName': getattr(lead, 'referrer_name', '') or '',
        'referralReward': getattr(lead, 'referral_reward', '') or '',
        'deletedAt': lead.deleted_at.isoformat() if getattr(lead, 'deleted_at', None) else None,
        'ownerIsPaid': owner_is_paid,
        'ownerPlanName': owner_plan_name,
        'stage': lead.stage,
        'stageDisplay': stage_display,
        'stageLabel': stage_display,
        'parentLabel': parent_label,
        'childName': child_name or lead.child_name or '',
        'studentName': child_name or lead.child_name or '',
        'parentName': lead.parent_name,
        'classApplying': lead.class_applying or '',
        'session': lead.session,
        'claimed': bool(lead.school.owner_id),
        'claimStatus': 'claimed' if lead.school.owner_id else 'unclaimed',
        'isClaimed': bool(lead.school.owner_id),
        'createdAt': lead.created_at.isoformat(),
        'lastActivityAt': lead.last_activity_at.isoformat(),
    }

    if not is_staff:
        # Parent view: plain language only, NEVER internal notes, assignment or lost reason
        return base

    today = date.today()
    is_overdue = bool(lead.follow_up_date and lead.follow_up_date < today)
    is_due_today = bool(lead.follow_up_date and lead.follow_up_date == today)

    # Attach non-sensitive preferred board info for both Free & Paid views
    school_boards = getattr(lead.school, 'boards', None) or []
    preferred_board = ', '.join([str(b) for b in school_boards if b]) if isinstance(school_boards, list) else str(school_boards or '')
    base['preferredBoard'] = preferred_board

    if is_free_owner:
        # Strict Server Masking for Free School Owners:
        # All non-sensitive form details (student name, class, preferred board, school/location,
        # counselling requirements, submission date) remain visible, while phone & email are
        # strictly masked on the server as XXXXXX1234 and p******@gmail.com.
        from core.billing_service import mask_phone, mask_email, scrub_pii_text
        base.update({
            'phone': mask_phone(lead.phone),
            'email': mask_email(lead.email),
            'message': scrub_pii_text(lead.message),
            'isMasked': True,
            'contactLocked': True,
            'planTier': 'free',
            'upgradeRequired': True,
            'lockReason': 'Upgrade your plan to unlock student phone numbers and email addresses',
            'lostReason': '',
            'followUpDate': str(lead.follow_up_date) if lead.follow_up_date else None,
            'isOverdue': is_overdue,
            'isDueToday': is_due_today,
            'is48hUnreplied': is_48h_unreplied,
            'firstResponseTime': lead.first_response_time,
            'firstRespondedAt': lead.first_responded_at.isoformat() if lead.first_responded_at else None,
            'assignedTo': None,
            'isMerged': lead.is_merged,
            'mergedIntoId': lead.merged_into_id,
            'linkedEnquiryId': lead.linked_enquiry_id,
            'linkedAdmissionId': lead.linked_admission_id,
        })
        return base

    # Paid Owner & Super Admin Full View
    base.update({
        'phone': lead.phone,
        'email': lead.email,
        'message': lead.message,
        'isMasked': False,
        'contactLocked': False,
        'planTier': 'paid',
        'upgradeRequired': False,
        'lostReason': lead.lost_reason,
        'followUpDate': str(lead.follow_up_date) if lead.follow_up_date else None,
        'isOverdue': is_overdue,
        'isDueToday': is_due_today,
        'is48hUnreplied': is_48h_unreplied,
        'firstResponseTime': lead.first_response_time,
        'firstRespondedAt': lead.first_responded_at.isoformat() if lead.first_responded_at else None,
        'assignedTo': {
            'id': lead.assigned_to.id,
            'name': f'{lead.assigned_to.first_name} {lead.assigned_to.last_name}',
            'email': lead.assigned_to.email,
        } if lead.assigned_to else None,
        'isMerged': lead.is_merged,
        'mergedIntoId': lead.merged_into_id,
        'linkedEnquiryId': lead.linked_enquiry_id,
        'linkedAdmissionId': lead.linked_admission_id,
    })
    return base
