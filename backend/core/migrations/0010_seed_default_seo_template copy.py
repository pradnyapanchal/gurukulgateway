"""Creates the default SEO template (same text as the built-in default) when none exists, so the admin always has one to edit.
Adds at most one row and never touches existing templates or school settings, so live titles do not change."""
from django.db import migrations


def seed(apps, schema_editor):
    T = apps.get_model('core', 'SeoTemplate')
    if T.objects.filter(page_type='school_profile', is_default=True).exists():
        return
    T.objects.create(
        name='Default', page_type='school_profile', is_default=True, active=True, scope={}, priority=0,
        title_template='{school_name} in {city}, {state} | GurukulGateway',
        description_template='Explore {school_name} in {city}, {state}, including school facilities, classes, and admission information.',
        created_by='migration', updated_by='migration',
    )


class Migration(migrations.Migration):
    dependencies = [('core', '0009_seotemplate_seosetting_slugredirect_seoversion')]
    operations = [migrations.RunPython(seed, migrations.RunPython.noop)]
