import core.models
import django.db.models.deletion
import django.utils.timezone
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0004_admin_panel'),
    ]

    operations = [
        migrations.CreateModel(
            name='Admission',
            fields=[
                ('created_at', models.DateTimeField(default=django.utils.timezone.now)),
                ('updated_at', models.DateTimeField(default=django.utils.timezone.now)),
                ('id', models.CharField(default=core.models.new_oid, max_length=24, primary_key=True, serialize=False)),
                ('student_name', models.CharField(max_length=100)),
                ('dob', models.DateField()),
                ('gender', models.CharField(max_length=10)),
                ('class_applying', models.CharField(max_length=40)),
                ('session', models.CharField(blank=True, default='', max_length=20)),
                ('previous_school', models.CharField(blank=True, default='', max_length=160)),
                ('guardian_name', models.CharField(max_length=100)),
                ('relation', models.CharField(max_length=20)),
                ('phone', models.CharField(max_length=20)),
                ('email', models.CharField(max_length=254)),
                ('address', models.TextField()),
                ('message', models.TextField(blank=True, default='')),
                ('status', models.CharField(choices=[('submitted', 'submitted'), ('under_review', 'under_review'), ('accepted', 'accepted'), ('rejected', 'rejected'), ('withdrawn', 'withdrawn')], db_index=True, default='submitted', max_length=14)),
                ('review_note', models.TextField(blank=True, default='')),
                ('applicant', models.ForeignKey(db_column='applicant_id', on_delete=django.db.models.deletion.CASCADE, related_name='+', to='core.user')),
                ('school', models.ForeignKey(db_column='school_id', on_delete=django.db.models.deletion.CASCADE, related_name='+', to='core.school')),
            ],
            options={'db_table': 'admissions', 'indexes': [models.Index(fields=['school', 'status', '-created_at'], name='adm_school_status_idx')]},
        ),
    ]
