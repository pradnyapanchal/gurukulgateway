from django.db import migrations, models
import django.db.models.deletion
import django.utils.timezone
import core.models


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0028_school_daily_views_and_setting_updated_at'),
    ]

    operations = [
        migrations.AddField(
            model_name='lead',
            name='admission_proof',
            field=models.CharField(blank=True, default='', max_length=500),
        ),
        migrations.AddField(
            model_name='lead',
            name='billing_type',
            field=models.CharField(db_index=True, default='subscription', max_length=24),
        ),
        migrations.AddField(
            model_name='lead',
            name='commission_amount_inr',
            field=models.IntegerField(default=0),
        ),
        migrations.AddField(
            model_name='lead',
            name='commission_rate',
            field=models.DecimalField(decimal_places=2, default=0, max_digits=5),
        ),
        migrations.AddField(
            model_name='lead',
            name='commission_reversal_reason',
            field=models.TextField(blank=True, default=''),
        ),
        migrations.AddField(
            model_name='lead',
            name='commission_status',
            field=models.CharField(db_index=True, default='none', max_length=24),
        ),
        migrations.AddField(
            model_name='lead',
            name='deleted_at',
            field=models.DateTimeField(blank=True, db_index=True, null=True),
        ),
        migrations.AddField(
            model_name='lead',
            name='deleted_by',
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='deleted_leads', to='core.user'),
        ),
        migrations.AddField(
            model_name='lead',
            name='is_profile_counselling',
            field=models.BooleanField(db_index=True, default=False),
        ),
        migrations.AddField(
            model_name='lead',
            name='lead_price_inr',
            field=models.IntegerField(default=0),
        ),
        migrations.AddField(
            model_name='lead',
            name='priority',
            field=models.CharField(db_index=True, default='warm', max_length=20),
        ),
        migrations.AddField(
            model_name='lead',
            name='referral_reward',
            field=models.CharField(blank=True, default='', max_length=120),
        ),
        migrations.AddField(
            model_name='lead',
            name='referrer_name',
            field=models.CharField(blank=True, default='', max_length=120),
        ),
        migrations.AddField(
            model_name='schoolsubscription',
            name='custom_max_leads',
            field=models.IntegerField(blank=True, null=True),
        ),
        migrations.CreateModel(
            name='PlanAlertLog',
            fields=[
                ('created_at', models.DateTimeField(default=django.utils.timezone.now, editable=False)),
                ('updated_at', models.DateTimeField(default=django.utils.timezone.now)),
                ('id', models.CharField(default=core.models.new_oid, max_length=24, primary_key=True, serialize=False)),
                ('alert_key', models.CharField(db_index=True, max_length=64)),
                ('school', models.ForeignKey(db_column='school_id', on_delete=django.db.models.deletion.CASCADE, related_name='plan_alerts', to='core.school')),
                ('subscription', models.ForeignKey(blank=True, db_column='subscription_id', null=True, on_delete=django.db.models.deletion.CASCADE, related_name='plan_alerts', to='core.schoolsubscription')),
            ],
            options={
                'db_table': 'plan_alert_logs',
                'constraints': [
                    models.UniqueConstraint(fields=('school', 'subscription', 'alert_key'), name='uniq_gg_school_sub_alert_key'),
                ],
            },
        ),
        migrations.CreateModel(
            name='BroadcastSettings',
            fields=[
                ('created_at', models.DateTimeField(default=django.utils.timezone.now, editable=False)),
                ('updated_at', models.DateTimeField(default=django.utils.timezone.now)),
                ('id', models.CharField(default=core.models.new_oid, max_length=24, primary_key=True, serialize=False)),
                ('batch_size', models.PositiveIntegerField(default=15)),
                ('batch_delay_minutes', models.PositiveIntegerField(default=5)),
                ('daily_limit', models.PositiveIntegerField(default=300)),
                ('max_retries', models.PositiveIntegerField(default=3)),
            ],
            options={'db_table': 'broadcast_settings'},
        ),
        migrations.CreateModel(
            name='BroadcastCampaign',
            fields=[
                ('created_at', models.DateTimeField(default=django.utils.timezone.now, editable=False)),
                ('updated_at', models.DateTimeField(default=django.utils.timezone.now)),
                ('id', models.CharField(default=core.models.new_oid, max_length=24, primary_key=True, serialize=False)),
                ('title', models.CharField(max_length=180)),
                ('subject', models.CharField(max_length=255)),
                ('body_html', models.TextField()),
                ('body_text', models.TextField(blank=True, default='')),
                ('status', models.CharField(db_index=True, default='draft', max_length=24)),
                ('batch_size', models.PositiveIntegerField(default=15)),
                ('batch_delay_minutes', models.PositiveIntegerField(default=5)),
                ('total_recipients', models.PositiveIntegerField(default=0)),
                ('sent_count', models.PositiveIntegerField(default=0)),
                ('failed_count', models.PositiveIntegerField(default=0)),
                ('next_batch_at', models.DateTimeField(blank=True, db_index=True, null=True)),
                ('started_at', models.DateTimeField(blank=True, null=True)),
                ('completed_at', models.DateTimeField(blank=True, null=True)),
                ('created_by', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='+', to='core.user')),
            ],
            options={'db_table': 'broadcast_campaigns', 'ordering': ['-created_at']},
        ),
        migrations.CreateModel(
            name='BroadcastRecipient',
            fields=[
                ('created_at', models.DateTimeField(default=django.utils.timezone.now, editable=False)),
                ('updated_at', models.DateTimeField(default=django.utils.timezone.now)),
                ('id', models.CharField(default=core.models.new_oid, max_length=24, primary_key=True, serialize=False)),
                ('email', models.EmailField(db_index=True, max_length=254)),
                ('name', models.CharField(blank=True, default='', max_length=150)),
                ('status', models.CharField(db_index=True, default='pending', max_length=24)),
                ('attempts', models.PositiveIntegerField(default=0)),
                ('last_error', models.TextField(blank=True, default='')),
                ('sent_at', models.DateTimeField(blank=True, null=True)),
                ('campaign', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='recipients', to='core.broadcastcampaign')),
            ],
            options={
                'db_table': 'broadcast_recipients',
                'constraints': [
                    models.UniqueConstraint(fields=('campaign', 'email'), name='uniq_gg_campaign_email'),
                ],
            },
        ),
    ]
