# Django management command to create sample LandingPage records for testing/demo

from django.core.management.base import BaseCommand
from core.models import LandingPage, LandingPageVersion, Faq, ScopeStats, Review
from django.utils import timezone

class Command(BaseCommand):
    help = "Create demo landing pages with sample data"

    def handle(self, *args, **options):
        # Clear existing demo pages (optional)
        LandingPage.objects.filter(url_path__startswith='demo-').delete()
        # Example landing page 1: Boarding schools in Mumbai
        lp1 = LandingPage.objects.create(
            url_path='demo-boarding-mumbai',
            status='published',
            filters={"type": "Boarding", "city": "Mumbai"},
            default_sort='rating_desc',
            meta_title='Best Boarding Schools in Mumbai – Fees & Reviews',
            meta_description='Explore top boarding schools in Mumbai with fee ranges, student reviews, and FAQs.',
            h1='Boarding Schools in Mumbai',
            intro='Find the best boarding schools in Mumbai with up‑to‑date fee information and authentic student reviews.',
            bottom='Contact us for more details or schedule a campus visit.',
            canonical=None,
            no_index=False,
            updated_at=timezone.now(),
            edited_by='demo',
        )
        # Create a version snapshot
        LandingPageVersion.objects.create(
            landing_page=lp1,
            snapshot=json.dumps({
                "url_path": lp1.url_path,
                "status": lp1.status,
                "filters": lp1.filters,
                "meta_title": lp1.meta_title,
                "meta_description": lp1.meta_description,
                "h1": lp1.h1,
                "intro": lp1.intro,
                "bottom": lp1.bottom,
            })
        )
        # Add some FAQs (generic placeholders)
        Faq.objects.create(question='What is the fee range?', answer='Fees typically range from ₹2‑5 lakh per annum.', landing_page=lp1)
        Faq.objects.create(question='How are admissions done?', answer='Admissions are based on entrance exams and interview.', landing_page=lp1)
        # Add a dummy ScopeStats entry (will be recomputed nightly)
        ScopeStats.objects.create(
            landing_page=lp1,
            school_count=12,
            fee_min=200000,
            fee_max=500000,
            average_rating=4.3,
            review_count=45,
        )
        self.stdout.write(self.style.SUCCESS('Demo landing page "demo-boarding-mumbai" created'))

        # Example landing page 2: CBSE schools in Delhi
        lp2 = LandingPage.objects.create(
            url_path='demo-cbse-delhi',
            status='draft',
            filters={"board": "CBSE", "city": "Delhi"},
            default_sort='rating_desc',
            meta_title='Top CBSE Schools in Delhi – Rankings & Fees',
            meta_description='A curated list of CBSE schools in Delhi with rankings, fee details and parent reviews.',
            h1='CBSE Schools in Delhi',
            intro='Discover the leading CBSE schools in Delhi with comprehensive rankings and fee information.',
            bottom='Reach out for admission counselling.',
            canonical=None,
            no_index=False,
            updated_at=timezone.now(),
            edited_by='demo',
        )
        LandingPageVersion.objects.create(
            landing_page=lp2,
            snapshot=json.dumps({
                "url_path": lp2.url_path,
                "status": lp2.status,
                "filters": lp2.filters,
                "meta_title": lp2.meta_title,
                "meta_description": lp2.meta_description,
                "h1": lp2.h1,
                "intro": lp2.intro,
                "bottom": lp2.bottom,
            })
        )
        Faq.objects.create(question='Do CBSE schools have transport?', answer='Many provide bus services; check individual school policies.', landing_page=lp2)
        ScopeStats.objects.create(
            landing_page=lp2,
            school_count=30,
            fee_min=100000,
            fee_max=400000,
            average_rating=4.1,
            review_count=80,
        )
        self.stdout.write(self.style.SUCCESS('Demo landing page "demo-cbse-delhi" created'))
