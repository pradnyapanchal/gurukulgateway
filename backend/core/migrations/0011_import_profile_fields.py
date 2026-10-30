from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [('core', '0010_seed_default_seo_template')]
    operations = [
        migrations.AddField('school', 'locality', models.CharField(max_length=200, default='', blank=True)),
        migrations.AddField('school', 'pincode', models.CharField(max_length=12, default='', blank=True)),
        migrations.AddField('school', 'social', models.JSONField(default=dict, blank=True, help_text='{facebook, instagram, youtube, x, linkedin}')),
        migrations.AddField('school', 'affiliation_no', models.CharField(max_length=60, default='', blank=True)),
        migrations.AddField('school', 'school_timing', models.CharField(max_length=100, default='', blank=True)),
        migrations.AddField('school', 'student_count', models.IntegerField(null=True, blank=True)),
        migrations.AddField('school', 'teacher_count', models.IntegerField(null=True, blank=True)),
        migrations.AddField('school', 'about', models.TextField(default='', blank=True, help_text='Long "About us" text shown on the profile')),
        migrations.AddField('classfee', 'one_time_fee', models.FloatField(default=0, blank=True, help_text='Admission / one-time charges in rupees. 0 = none.')),
        migrations.AddField('classfee', 'first_year_total', models.FloatField(default=0, blank=True, help_text='Total payable in the first year. 0 = not shown.')),
    ]
