from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [('core', '0011_import_profile_fields')]
    operations = [
        migrations.AddField('school', 'fees_note', models.TextField(
            default='', blank=True,
            help_text='Note under the Fee Structure table. Leave empty to show the standard "approximate fees" message. {session} is replaced by the selected session.')),
    ]