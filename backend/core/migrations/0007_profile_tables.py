import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [('core', '0006_admission_payment_files')]
    operations = [
        migrations.CreateModel(name='ClassFee', fields=[
            ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
            ('session', models.CharField(choices=[('2026-2027', '2026-2027'), ('2027-2028', '2027-2028')], default='2027-2028', max_length=20)),
            ('class_name', models.CharField(help_text='e.g. Nursery, LKG, UKG, Class 1 ... Class 12', max_length=40)),
            ('apply_by', models.CharField(blank=True, default='', help_text='Last date to apply, e.g. 31 Dec 2026. Empty shows "Not disclosed".', max_length=60)),
            ('admissions_open', models.BooleanField(default=True)),
            ('annual_fee', models.FloatField(default=0, help_text='Yearly fee in rupees. 0 = not disclosed.')),
            ('monthly_fee', models.FloatField(blank=True, default=0, help_text='Optional. Empty / 0 = yearly fee divided by 12.')),
            ('min_age', models.CharField(blank=True, default='', help_text='e.g. "3 years and above" (Age criteria table)', max_length=60)),
            ('age_as_on', models.CharField(blank=True, default='', help_text='e.g. "31 March 2027"', max_length=60)),
            ('sort_order', models.PositiveSmallIntegerField(default=0)),
            ('school', models.ForeignKey(db_column='school_id', on_delete=django.db.models.deletion.CASCADE, related_name='class_fees', to='core.school')),
        ], options={'db_table': 'school_class_fees', 'ordering': ['session', 'sort_order', 'id']}),
        migrations.CreateModel(name='SchoolResource', fields=[
            ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
            ('title', models.CharField(max_length=150)),
            ('description', models.CharField(blank=True, default='', max_length=200)),
            ('url', models.URLField(blank=True, default='', help_text='Link to the document. Empty = "ask the school".', max_length=500)),
            ('sort_order', models.PositiveSmallIntegerField(default=0)),
            ('school', models.ForeignKey(db_column='school_id', on_delete=django.db.models.deletion.CASCADE, related_name='resources', to='core.school')),
        ], options={'db_table': 'school_resources', 'ordering': ['sort_order', 'id']}),
        migrations.CreateModel(name='SchoolResult', fields=[
            ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
            ('year', models.PositiveSmallIntegerField(default=2025)),
            ('board', models.CharField(default='CBSE', max_length=40)),
            ('level', models.CharField(default='Class 12', help_text='Class 10 or Class 12', max_length=40)),
            ('pass_percent', models.FloatField(default=0)),
            ('distinction', models.FloatField(blank=True, default=0, help_text='% of students with distinction')),
            ('top_score', models.CharField(blank=True, default='', help_text='e.g. 96%', max_length=20)),
            ('school', models.ForeignKey(db_column='school_id', on_delete=django.db.models.deletion.CASCADE, related_name='result_rows', to='core.school')),
        ], options={'db_table': 'school_results', 'ordering': ['-year', 'level', 'id']}),
        migrations.CreateModel(name='SchoolVideo', fields=[
            ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
            ('title', models.CharField(help_text='e.g. Campus tour', max_length=150)),
            ('youtube_id', models.CharField(blank=True, default='', max_length=200, verbose_name='YouTube link or id')),
            ('sort_order', models.PositiveSmallIntegerField(default=0)),
            ('school', models.ForeignKey(db_column='school_id', on_delete=django.db.models.deletion.CASCADE, related_name='video_rows', to='core.school')),
        ], options={'db_table': 'school_videos', 'ordering': ['sort_order', 'id']}),
    ]
