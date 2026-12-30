from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0031_multi_gateway_and_public_pay'),
    ]

    operations = [
        migrations.AlterField(
            model_name='school',
            name='type',
            field=models.CharField(
                choices=[
                    ('Day School', 'Day School'),
                    ('Boarding School', 'Boarding School'),
                    ('Play School', 'Play School'),
                    ('Engineering College', 'Engineering College'),
                    ('Management College', 'Management College'),
                    ('College', 'College'),
                ],
                db_index=True,
                max_length=30,
            ),
        ),
    ]
