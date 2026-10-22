import secrets

import core.models
import django.db.models.deletion
import django.utils.timezone
from django.db import migrations, models


def backfill(apps, schema_editor):
    """Gives every existing application a unique reference and tracking slug."""
    Admission = apps.get_model('core', 'Admission')
    used = set()
    for a in Admission.objects.select_related('school').all():
        while True:
            token = ''.join(secrets.choice('ABCDEFGHJKMNPQRSTUVWXYZ23456789') for _ in range(6))
            ref = f'GG-{a.created_at.year}-{token}'
            if ref not in used and not Admission.objects.filter(reference=ref).exists():
                break
        used.add(ref)
        import re
        base = re.sub(r'^-+|-+$', '', re.sub(r'[^a-z0-9]+', '-', f'{a.student_name} {a.school.name} {a.school.city}'.lower()))[:170]
        a.reference, a.slug = ref, f'{base}-{token.lower()}'
        a.save(update_fields=['reference', 'slug'])


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0005_admission'),
    ]

    operations = [
        migrations.AddField(model_name='admission', name='reference', field=models.CharField(blank=True, help_text='e.g. GG-2026-K7M2QX, generated automatically', max_length=24, null=True, unique=True)),
        migrations.AddField(model_name='admission', name='slug', field=models.CharField(blank=True, help_text='unique public tracking URL: /admissions/track/<slug>', max_length=200, null=True, unique=True)),
        migrations.AddField(model_name='admission', name='fee_amount', field=models.IntegerField(default=0, help_text='application fee in rupees')),
        migrations.AddField(model_name='admission', name='payment_status', field=models.CharField(choices=[('unpaid', 'unpaid'), ('paid', 'paid'), ('not_required', 'not_required')], db_index=True, default='unpaid', max_length=14)),
        migrations.AddField(model_name='admission', name='paid_at', field=models.DateTimeField(blank=True, null=True)),
        migrations.RunPython(backfill, migrations.RunPython.noop),
        migrations.CreateModel(
            name='Payment',
            fields=[
                ('created_at', models.DateTimeField(default=django.utils.timezone.now)),
                ('updated_at', models.DateTimeField(default=django.utils.timezone.now)),
                ('id', models.CharField(default=core.models.new_oid, max_length=24, primary_key=True, serialize=False)),
                ('amount', models.IntegerField()),
                ('method', models.CharField(max_length=20)),
                ('status', models.CharField(default='success', max_length=10)),
                ('transaction_id', models.CharField(max_length=30, unique=True)),
                ('receipt_no', models.CharField(max_length=30, unique=True)),
                ('paid_at', models.DateTimeField(default=django.utils.timezone.now)),
                ('admission', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='payments', to='core.admission')),
            ],
            options={'db_table': 'admission_payments'},
        ),
        migrations.CreateModel(
            name='AdmissionFile',
            fields=[
                ('created_at', models.DateTimeField(default=django.utils.timezone.now)),
                ('updated_at', models.DateTimeField(default=django.utils.timezone.now)),
                ('id', models.CharField(default=core.models.new_oid, max_length=24, primary_key=True, serialize=False)),
                ('kind', models.CharField(choices=[('student_photo', 'student_photo'), ('birth_certificate', 'birth_certificate'), ('address_proof', 'address_proof'), ('previous_report_card', 'previous_report_card'), ('other', 'other')], default='other', max_length=24)),
                ('file_name', models.CharField(max_length=120)),
                ('content_type', models.CharField(max_length=60)),
                ('size', models.IntegerField()),
                ('data', models.BinaryField(editable=False)),
                ('admission', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='files', to='core.admission')),
            ],
            options={'db_table': 'admission_files'},
        ),
        migrations.CreateModel(
            name='StoredImage',
            fields=[
                ('created_at', models.DateTimeField(default=django.utils.timezone.now)),
                ('updated_at', models.DateTimeField(default=django.utils.timezone.now)),
                ('id', models.CharField(default=core.models.new_oid, max_length=24, primary_key=True, serialize=False)),
                ('file_name', models.CharField(max_length=120)),
                ('content_type', models.CharField(max_length=40)),
                ('size', models.IntegerField()),
                ('folder', models.CharField(blank=True, default='', max_length=200)),
                ('data', models.BinaryField(editable=False)),
            ],
            options={'db_table': 'stored_images'},
        ),
    ]
