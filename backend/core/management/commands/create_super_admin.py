"""Creates (or promotes / resets) the super-admin account used at /super-admin/login.

    python manage.py create_super_admin --email you@example.com --first Pradnya --last Admin
    (the password is asked for twice; or pass --password on a trusted terminal)

Administrators can NOT sign in on the public site any more; this is the only way in.
"""
import getpass

from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from core.auth import hash_password
from core.models import User
from core.views_superadmin import strong_password_problem


class Command(BaseCommand):
    help = 'Create a super-admin user, or reset the password of / promote an existing user.'

    def add_arguments(self, p):
        p.add_argument('--email', required=True)
        p.add_argument('--first', default='Super')
        p.add_argument('--last', default='Admin')
        p.add_argument('--password', default=None)

    def handle(self, *a, **o):
        email = o['email'].strip().lower()
        pw = o['password']
        if not pw:
            pw = getpass.getpass('Password: ')
            if pw != getpass.getpass('Password (again): '):
                raise CommandError('The two passwords differ')
        problem = strong_password_problem(pw, email)
        if problem:
            raise CommandError(problem)
        u = User.objects.filter(email=email).first()
        if u:
            u.role, u.status, u.password_hash, u.email_verified = 'admin', 'active', hash_password(pw), True
            u.save()
            self.stdout.write(self.style.SUCCESS(f'Updated {email}: now an active super-admin with the new password.'))
        else:
            User.objects.create(first_name=o['first'], last_name=o['last'], email=email, role='admin', status='active',
                                password_hash=hash_password(pw), email_verified=True, last_login_at=None, created_at=timezone.now())
            self.stdout.write(self.style.SUCCESS(f'Created super-admin {email}.'))
