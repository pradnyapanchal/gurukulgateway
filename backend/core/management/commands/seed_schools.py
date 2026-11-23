import os
import sys
from django.core.management import call_command
from django.core.management.base import BaseCommand
from django.core.management.color import no_style
from django.db import connection
from core.models import School, Facility, Photo, Review, ClassFee

def get_dump_path():
    base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(__file__))))
    candidates = [
        os.path.join(base_dir, 'schools_dump.json'),
        os.path.join(base_dir, 'backend', 'schools_dump.json'),
        os.path.join(os.getcwd(), 'schools_dump.json'),
        os.path.join(os.getcwd(), 'backend', 'schools_dump.json'),
        os.path.abspath('schools_dump.json'),
        os.path.abspath('backend/schools_dump.json'),
        '/opt/render/project/src/backend/schools_dump.json',
        '/opt/render/project/src/schools_dump.json',
    ]
    for p in candidates:
        if os.path.exists(p):
            return p
    return None

class Command(BaseCommand):
    help = 'Seeds the database with schools from schools_dump.json if fewer than 1500 approved schools exist.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--force',
            action='store_true',
            help='Force seeding even if 1500+ schools already exist.',
        )

    def handle(self, *args, **options):
        force = options.get('force', False)
        current_count = School.objects.filter(status='approved').count()

        if current_count >= 1500 and not force:
            self.stdout.write(
                self.style.SUCCESS(
                    f'Database already populated with {current_count} approved schools. Skipping seed.'
                )
            )
            return

        self.stdout.write(
            self.style.WARNING(
                f'Current approved school count ({current_count}) is under 1500. Seeding from schools_dump.json...'
            )
        )

        dump_path = get_dump_path()
        if not dump_path:
            self.stdout.write(self.style.ERROR(f'Dump file schools_dump.json not found in candidate paths. Cwd: {os.getcwd()}'))
            return

        self.stdout.write(f'Found dump at: {dump_path}')
        try:
            self.stdout.write('Clearing existing partial school data to prevent duplicate slug conflicts...')
            ClassFee.objects.all().delete()
            Review.objects.all().delete()
            Photo.objects.all().delete()
            Facility.objects.all().delete()
            School.objects.all().delete()

            self.stdout.write('Loading schools_dump.json via loaddata...')
            call_command('loaddata', dump_path, ignorenonexistent=True)

            # Reset database sequences for PostgreSQL
            if connection.vendor == 'postgresql':
                with connection.cursor() as cursor:
                    statements = connection.ops.sequence_reset_sql(
                        no_style(),
                        [School, Facility, Photo, Review, ClassFee]
                    )
                    for sql in statements:
                        cursor.execute(sql)

            new_count = School.objects.filter(status='approved').count()
            self.stdout.write(
                self.style.SUCCESS(
                    f'Successfully populated database! Approved schools count: {new_count}.'
                )
            )
        except Exception as e:
            self.stdout.write(
                self.style.ERROR(f'Error during seeding: {e}')
            )
            # Do not exit with 1 on Render so build continues
            sys.exit(0)
