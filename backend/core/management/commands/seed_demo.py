"""Demo logins for local testing ONLY. Safe to run twice (it updates, never duplicates).  python manage.py seed_demo"""
from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from core import conf
from core.auth import hash_password
from core.models import Counter, Institution, School, SchoolRegistration, User
from core.panel_services import unique_slug

PEOPLE = [
    ('admin@gurukul.demo', 'Admin@12345', 'admin', 'Demo', 'Admin'),
    ('owner@gurukul.demo', 'Owner@12345', 'school_owner', 'Demo', 'Owner'),
    ('parent@gurukul.demo', 'Parent@12345', 'parent', 'Demo', 'Parent'),
]
SCHOOLS = [  # name, branch, type, city, state, status, main
    ('Doon Boarding School', None, 'Boarding School', 'Dehradun', 'Uttarakhand', 'approved', True),
    ('Doon Day School', 'Pune branch', 'Day School', 'Pune', 'Maharashtra', 'pending', False),
    ('Doon Play School', 'Mumbai branch', 'Play School', 'Mumbai', 'Maharashtra', 'draft', False),
]


class Command(BaseCommand):
    help = 'Create demo admin, school owner and parent accounts with a demo institution and three schools (local testing only).'

    def handle(self, *a, **o):
        if conf.IS_PROD:
            raise CommandError('Refusing to create demo accounts in production.')
        users = {}
        for email, pw, role, first, last in PEOPLE:
            u, _ = User.objects.get_or_create(email=email, defaults={'first_name': first, 'last_name': last})
            u.role, u.status, u.email_verified, u.phone, u.password_hash = role, 'active', True, '9876543210', hash_password(pw)
            u.save()
            users[role] = u
        owner = users['school_owner']
        inst, _ = Institution.objects.get_or_create(owner=owner, defaults={'name': 'Doon Group', 'trust_name': 'Doon Education Trust'})
        for name, branch, typ, city, state, status, main in SCHOOLS:
            if School.objects.filter(owner=owner, name=name, city=city).exists():
                continue
            School.objects.create(id=Counter.next('school'), slug=unique_slug(name, '', city), name=name, branch_name=branch, type=typ, city=city, state=state,
                                  classes='Nursery - 12', boards=['CBSE'], description='Demo school for local testing.', address=f'1 Demo Road, {city}',
                                  phone='9876543210', email='school@gurukul.demo', website='https://example.com', status=status, is_main_campus=main,
                                  institution=inst, owner=owner, admissions_open=True, submitted_at=timezone.now() if status == 'pending' else None)
        if not SchoolRegistration.objects.filter(owner=owner).exists():  # an approved registration lets the owner sign in
            SchoolRegistration.objects.create(school_name='Doon Group', school_type='Boarding School', school_email='school@gurukul.demo', school_phone='9876543210',
                                              owner_name='Demo Owner', owner_email=owner.email, owner=owner, state='Uttarakhand', city='Dehradun',
                                              address='1 Demo Road, Dehradun', status='approved', verified=True, email_verified=True)
        self.stdout.write(self.style.SUCCESS('Demo accounts ready. See the "Demo logins" table in README.md.'))
