from django.contrib.postgres.indexes import GinIndex
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0029_lead_billing_trash_alerts_broadcast'),
    ]

    operations = [
        migrations.AddIndex(
            model_name='school',
            index=models.Index(fields=['status', 'type', 'state', 'city'], name='school_scope_filter_idx'),
        ),
        migrations.AddIndex(
            model_name='school',
            index=GinIndex(fields=['boards'], name='school_boards_gin_idx'),
        ),
        migrations.AddIndex(
            model_name='school',
            index=GinIndex(fields=['class_levels'], name='school_levels_gin_idx'),
        ),
        migrations.AddIndex(
            model_name='school',
            index=GinIndex(fields=['categories'], name='school_cats_gin_idx'),
        ),
        migrations.AddIndex(
            model_name='school',
            index=GinIndex(fields=['facilities'], name='school_facs_gin_idx'),
        ),
    ]
