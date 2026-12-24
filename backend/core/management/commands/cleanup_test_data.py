from django.core.management.base import BaseCommand
from django.db.models import Q

from core.models import (
    Institution,
    LandingPage,
    Lead,
    Notification,
    School,
    SchoolPlan,
    SchoolRegistration,
    User,
)

TEST_EMAIL_DOMAINS = ('@gg.test', '@test.com', '@example.com', '@gurukul.demo')
PROTECTED_EMAILS = {'pradnyapanchal130@gmail.com'}


def _email_q(field: str) -> Q:
    q = Q()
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
        reg_del, _ = SchoolRegistration.objects.filter(
            Q(owner_id__in=user_ids) | _email_q('owner_email') | _email_q('school_email')
        ).delete()
        notif_del, _ = Notification.objects.filter(user_id__in=user_ids).delete()
        school_del, _ = test_schools.delete()
        inst_del, _ = Institution.objects.filter(owner_id__in=user_ids).delete()
        plan_del, _ = SchoolPlan.objects.filter(code='pro_test_wf').delete()
        lp_del, _ = LandingPage.objects.filter(url_path__in=['demo-boarding-mumbai', 'demo-cbse-delhi']).delete()
        user_del, _ = test_users.delete()

        self.stdout.write(self.style.SUCCESS(
            f'GG Cleanup done — users:{user_del} regs:{reg_del} insts:{inst_del} '
            f'schools:{school_del} leads:{lead_del} plans:{plan_del} landing_pages:{lp_del} notifs:{notif_del} | '
            f'remaining_users:{User.objects.count()} remaining_regs:{SchoolRegistration.objects.count()}'
        ))
