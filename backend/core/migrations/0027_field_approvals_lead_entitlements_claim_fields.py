# Generated for GurukulGateway critical fixes: field-level approvals, lead entitlements, claim locking & notification dedup

import core.models
import django.db.models.deletion
import django.utils.timezone
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0026_changesnapshot_paymentgatewayconfig'),
    ]

    operations = [
        migrations.AddField(
            model_name='school',
            name='district',
            field=models.CharField(blank=True, default='', max_length=150),
        ),
        migrations.AddIndex(
            model_name='school',
            index=models.Index(fields=['owner', 'status'], name='school_owner_status_idx'),
        ),
        migrations.AddField(
            model_name='schoolregistration',
            name='district',
            field=models.CharField(blank=True, default='', max_length=120),
        ),
        migrations.AddField(
            model_name='schoolregistration',
            name='pincode',
            field=models.CharField(blank=True, default='', max_length=16),
        ),
        migrations.AddField(
            model_name='schoolregistration',
            name='verification_documents',
            field=models.JSONField(blank=True, default=list),
        ),
        migrations.AddField(
            model_name='schoolregistration',
            name='verification_notes',
            field=models.TextField(blank=True, default=''),
        ),
        migrations.AddField(
            model_name='notification',
            name='dedup_key',
            field=models.CharField(blank=True, db_index=True, default='', max_length=160),
        ),
        migrations.AddField(
            model_name='notification',
            name='meta',
            field=models.JSONField(blank=True, default=dict),
        ),
        migrations.AddIndex(
            model_name='notification',
            index=models.Index(fields=['user', 'dedup_key'], name='notif_user_dedup_idx'),
        ),
        migrations.CreateModel(
            name='SchoolFieldApproval',
            fields=[
                ('created_at', models.DateTimeField(default=django.utils.timezone.now)),
                ('updated_at', models.DateTimeField(default=django.utils.timezone.now)),
                ('id', models.CharField(default=core.models.new_oid, max_length=24, primary_key=True, serialize=False)),
                ('batch_id', models.CharField(blank=True, db_index=True, default='', max_length=32)),
                ('field_name', models.CharField(db_index=True, max_length=80)),
                ('field_label', models.CharField(max_length=120)),
                ('previous_value', models.JSONField(blank=True, null=True)),
                ('submitted_value', models.JSONField(blank=True, null=True)),
                ('revision_number', models.PositiveIntegerField(default=1)),
                ('status', models.CharField(choices=[('pending', 'pending'), ('approved', 'approved'), ('rejected', 'rejected'), ('revision_requested', 'revision_requested')], db_index=True, default='pending', max_length=24)),
                ('reviewed_at', models.DateTimeField(blank=True, null=True)),
                ('admin_remarks', models.TextField(blank=True, default='')),
                ('submitted_at', models.DateTimeField(db_index=True, default=django.utils.timezone.now)),
                ('owner', models.ForeignKey(blank=True, db_column='owner_id', null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='submitted_field_approvals', to='core.user')),
                ('reviewed_by', models.ForeignKey(blank=True, db_column='reviewed_by_id', null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='reviewed_field_approvals', to='core.user')),
                ('school', models.ForeignKey(db_column='school_id', on_delete=django.db.models.deletion.CASCADE, related_name='field_approvals', to='core.school')),
            ],
            options={
                'db_table': 'school_field_approvals',
                'ordering': ['-submitted_at', '-created_at'],
            },
        ),
        migrations.AddIndex(
            model_name='schoolfieldapproval',
            index=models.Index(fields=['school', 'status', '-submitted_at'], name='sfa_school_status_idx'),
        ),
        migrations.AddIndex(
            model_name='schoolfieldapproval',
            index=models.Index(fields=['owner', 'status', '-submitted_at'], name='sfa_owner_status_idx'),
        ),
        migrations.AddIndex(
            model_name='schoolfieldapproval',
            index=models.Index(fields=['school', 'field_name', 'status'], name='sfa_school_field_idx'),
        ),
        migrations.CreateModel(
            name='SchoolLeadAccess',
            fields=[
                ('created_at', models.DateTimeField(default=django.utils.timezone.now)),
                ('updated_at', models.DateTimeField(default=django.utils.timezone.now)),
                ('id', models.CharField(default=core.models.new_oid, max_length=24, primary_key=True, serialize=False)),
                ('unique_lead_key', models.CharField(db_index=True, max_length=160)),
                ('accessed_by', models.ForeignKey(blank=True, db_column='accessed_by_id', null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='+', to='core.user')),
                ('lead', models.ForeignKey(blank=True, db_column='lead_id', null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='access_records', to='core.lead')),
                ('school', models.ForeignKey(db_column='school_id', on_delete=django.db.models.deletion.CASCADE, related_name='lead_accesses', to='core.school')),
                ('subscription', models.ForeignKey(db_column='subscription_id', on_delete=django.db.models.deletion.CASCADE, related_name='lead_accesses', to='core.schoolsubscription')),
            ],
            options={
                'db_table': 'school_lead_accesses',
                'ordering': ['-created_at'],
            },
        ),
        migrations.AddConstraint(
            model_name='schoolleadaccess',
            constraint=models.UniqueConstraint(fields=('subscription', 'unique_lead_key'), name='uniq_school_sub_lead_key'),
        ),
        migrations.AddIndex(
            model_name='schoolleadaccess',
            index=models.Index(fields=['school', 'subscription'], name='sla_school_sub_idx'),
        ),
    ]
