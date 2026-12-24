from django.core.management.base import BaseCommand
from django.db.models import Q

from core.models import (
    CounsellingRequest,
    Enquiry,
    Institution,
    Lead,
    Notification,
    School,
    SchoolOwner,
    SchoolPlan,
    SchoolRegistration,
    User,
)

TEST_EMAIL_DOMAINS = ('@gg.test', '@test.com', '@test.in', '@example.com', '@gurukul.demo', '@gurukulgateway.test', '@admissionquest.test', '.test')
PROTECTED_EMAILS = {'pradnyapanchal130@gmail.com'}


def _email_q(field: str) -> Q:
    q = Q(**{f'{field}__istartswith': 'qa_owner_'})
    for dom in TEST_EMAIL_DOMAINS:
        q |= Q(**{f'{field}__iendswith': dom})
    return q


class Command(BaseCommand):
    help = 'Remove test/demo/workflow logins, registrations, leads, and test records without removing any real data or features.'

    def handle(self, *args, **options):
        test_users = User.objects.filter(_email_q('email')).exclude(email__in=PROTECTED_EMAILS)
        user_ids = list(test_users.values_list('id', flat=True))

        test_schools = School.objects.filter(
            Q(owner_id__in=user_ids)
            | Q(id__in=[999101, 999102])
            | Q(slug__in=['test-school-a-wf', 'test-school-b-wf'])
            | Q(email__iendswith='@gurukul.demo')
        )
        school_ids = list(test_schools.values_list('id', flat=True))

        lead_del, _ = Lead.objects.filter(
            Q(school_id__in=school_ids) | _email_q('email')
        ).delete()
        enq_del, _ = Enquiry.objects.filter(
            Q(school_id__in=school_ids) | Q(user_id__in=user_ids) | _email_q('email')
        ).delete()
        cr_del, _ = CounsellingRequest.objects.filter(user_id__in=user_ids).delete()
        reg_del, _ = SchoolRegistration.objects.filter(
            Q(owner_id__in=user_ids) | _email_q('owner_email') | _email_q('school_email')
        ).delete()
        notif_del, _ = Notification.objects.filter(user_id__in=user_ids).delete()
        so_del, _ = SchoolOwner.objects.filter(_email_q('email')).exclude(email__in=PROTECTED_EMAILS).delete()
        school_del, _ = test_schools.delete()
        inst_del, _ = Institution.objects.filter(owner_id__in=user_ids).delete()
        plan_del, _ = SchoolPlan.objects.filter(code__in=['pro_test_wf', 'pro-test-wf']).delete()
        user_del, _ = test_users.delete()

        remaining_users = list(User.objects.values_list('email', 'role', 'status').order_by('created_at'))
        remaining_regs = list(SchoolRegistration.objects.values_list('school_name', 'owner_email', 'status').order_by('created_at'))

        self.stdout.write(self.style.SUCCESS(
            f'GG Cleanup done — users:{user_del} owners:{so_del} regs:{reg_del} insts:{inst_del} '
            f'schools:{school_del} leads:{lead_del} enqs:{enq_del} cr:{cr_del} plans:{plan_del} notifs:{notif_del} | '
            f'remaining_users:{len(remaining_users)} remaining_regs:{len(remaining_regs)}'
        ))
        self.stdout.write(f'GG remaining_users: {remaining_users}')
        self.stdout.write(f'GG remaining_regs: {remaining_regs}')
