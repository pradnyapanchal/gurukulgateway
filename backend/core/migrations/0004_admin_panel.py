import django.db.models.deletion
import django.utils.timezone
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [('core', '0003_school_mongo_extra')]

    operations = [
        migrations.CreateModel(
            name='HomeSection',
            fields=[
                ('created_at', models.DateTimeField(default=django.utils.timezone.now)),
                ('updated_at', models.DateTimeField(default=django.utils.timezone.now)),
                ('id', models.AutoField(primary_key=True, serialize=False)),
                ('key', models.CharField(help_text='featured, recommended, rankings, board-cbse, board-icse, budget-low ...', max_length=60, unique=True)),
                ('title', models.CharField(max_length=120)),
                ('is_active', models.BooleanField(default=True)),
                ('start_at', models.DateTimeField(blank=True, null=True)),
                ('end_at', models.DateTimeField(blank=True, null=True)),
            ],
            options={'db_table': 'home_sections_admin', 'ordering': ['key']},
        ),
        migrations.CreateModel(
            name='HomeSectionItem',
            fields=[
                ('id', models.AutoField(primary_key=True, serialize=False)),
                ('sort_order', models.IntegerField(default=0)),
                ('school', models.ForeignKey(db_column='school_id', on_delete=django.db.models.deletion.CASCADE, related_name='+', to='core.school')),
                ('section', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='items', to='core.homesection')),
            ],
            options={'db_table': 'home_section_items', 'ordering': ['sort_order', 'id'],
                     'constraints': [models.UniqueConstraint(fields=('section', 'school'), name='home_item_unique_school')]},
        ),
        migrations.CreateModel(
            name='SiteSetting',
            fields=[
                ('key', models.CharField(max_length=60, primary_key=True, serialize=False)),
                ('value', models.TextField(blank=True, default='')),
                ('note', models.CharField(blank=True, default='', max_length=200)),
            ],
            options={'db_table': 'site_settings'},
        ),
    ]
