import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0030_school_gin_and_scope_indexes'),
    ]

    operations = [
        migrations.AddField(
            model_name='paymentgatewayconfig',
            name='beneficiary_name',
            field=models.CharField(blank=True, default='', max_length=160),
        ),
        migrations.AddField(
            model_name='paymentgatewayconfig',
            name='is_default',
            field=models.BooleanField(db_index=True, default=False),
        ),
        migrations.AddField(
            model_name='paymentgatewayconfig',
            name='salt',
            field=models.CharField(blank=True, default='', max_length=255),
        ),
        migrations.AddField(
            model_name='paymentgatewayconfig',
            name='supported_methods',
            field=models.JSONField(blank=True, default=list),
        ),
        migrations.AlterModelOptions(
            name='paymentgatewayconfig',
            options={'ordering': ['-is_default', '-is_active', '-updated_at']},
        ),
        migrations.AlterField(
            model_name='schoolpaymentrecord',
            name='school',
            field=models.ForeignKey(
                blank=True,
                db_column='school_id',
                null=True,
                on_delete=django.db.models.deletion.CASCADE,
                related_name='payment_records',
                to='core.school',
            ),
        ),
        migrations.AddField(
            model_name='schoolpaymentrecord',
            name='gateway_order_id',
            field=models.CharField(blank=True, db_index=True, default='', max_length=120),
        ),
        migrations.AddField(
            model_name='schoolpaymentrecord',
            name='gateway_provider',
            field=models.CharField(blank=True, db_index=True, default='', max_length=32),
        ),
        migrations.AddField(
            model_name='schoolpaymentrecord',
            name='is_sandbox',
            field=models.BooleanField(db_index=True, default=True),
        ),
        migrations.AddField(
            model_name='schoolpaymentrecord',
            name='metadata',
            field=models.JSONField(blank=True, default=dict),
        ),
        migrations.AddField(
            model_name='schoolpaymentrecord',
            name='payer_email',
            field=models.CharField(blank=True, default='', max_length=160),
        ),
        migrations.AddField(
            model_name='schoolpaymentrecord',
            name='payer_name',
            field=models.CharField(blank=True, default='', max_length=160),
        ),
        migrations.AddField(
            model_name='schoolpaymentrecord',
            name='payer_phone',
            field=models.CharField(blank=True, default='', max_length=40),
        ),
        migrations.AddField(
            model_name='schoolpaymentrecord',
            name='purpose',
            field=models.CharField(db_index=True, default='subscription', max_length=64),
        ),
        migrations.AddField(
            model_name='schoolpaymentrecord',
            name='utr_number',
            field=models.CharField(blank=True, default='', max_length=64),
        ),
        migrations.AlterField(
            model_name='schoolinvoicerecord',
            name='school',
            field=models.ForeignKey(
                blank=True,
                db_column='school_id',
                null=True,
                on_delete=django.db.models.deletion.CASCADE,
                related_name='invoices',
                to='core.school',
            ),
        ),
    ]
