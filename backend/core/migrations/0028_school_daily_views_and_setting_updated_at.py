from django.db import migrations, models
import django.db.models.deletion
import django.utils.timezone


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0027_field_approvals_lead_entitlements_claim_fields'),
    ]

    operations = [
        migrations.AddField(
            model_name='sitesetting',
            name='updated_at',
            field=models.DateTimeField(auto_now=True, blank=True, null=True),
        ),
        migrations.CreateModel(
            name='SchoolDailyView',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('vid', models.CharField(db_index=True, max_length=64)),
                ('ip_hash', models.CharField(db_index=True, max_length=64)),
                ('view_date', models.DateField(db_index=True, default=django.utils.timezone.localdate)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                (
                    'school',
                    models.ForeignKey(
                        db_column='school_id',
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name='daily_views',
                        to='core.school',
                    ),
                ),
            ],
            options={
                'db_table': 'school_daily_views',
            },
        ),
        migrations.AddConstraint(
            model_name='schooldailyview',
            constraint=models.UniqueConstraint(
                fields=('school', 'vid', 'view_date'),
                name='uniq_school_daily_vid',
            ),
        ),
        migrations.AddIndex(
            model_name='schooldailyview',
            index=models.Index(
                fields=['school', 'view_date', 'ip_hash'],
                name='sdv_school_date_ip_idx',
            ),
        ),
        migrations.AddIndex(
            model_name='schooldailyview',
            index=models.Index(
                fields=['view_date'],
                name='sdv_view_date_idx',
            ),
        ),
    ]
