from django.core.management.base import BaseCommand
from core.models import Enquiry, Admission, Lead
from core.lead_service import (
    init_default_stages_and_templates,
    sync_lead_for_enquiry,
    sync_lead_for_admission,
)


class Command(BaseCommand):
    help = 'Backfill Leads from existing Enquiry and Admission rows'

    def handle(self, *args, **options):
        self.stdout.write('Initializing stages and templates...')
        init_default_stages_and_templates()

        initial_count = Lead.objects.count()

        # 1. Backfill Enquiries
        enquiries = Enquiry.objects.select_related('school', 'user').order_by('created_at')
        enq_count = 0
        for enq in enquiries:
            sync_lead_for_enquiry(enq)
            enq_count += 1

        # 2. Backfill Admissions
        admissions = Admission.objects.select_related('school', 'applicant').order_by('created_at')
        adm_count = 0
        for adm in admissions:
            sync_lead_for_admission(adm)
            adm_count += 1

        final_count = Lead.objects.count()
        self.stdout.write(
            self.style.SUCCESS(
                f'Successfully backfilled leads!\n'
                f'Processed {enq_count} enquiries and {adm_count} admissions.\n'
                f'Total leads before: {initial_count}, total leads now: {final_count} (+{final_count - initial_count}).'
            )
        )
