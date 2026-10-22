import json
from datetime import datetime
from pathlib import Path

from bson import json_util
from django.conf import settings
from django.core.management.base import BaseCommand

from ._mongo import connect


class Command(BaseCommand):
    help = 'Backs up EVERY MongoDB collection to backups/mongo-<timestamp>/*.jsonl (read-only; MongoDB is not modified).'

    def add_arguments(self, p):
        p.add_argument('--mongo-uri')
        p.add_argument('--db')
        p.add_argument('--out', help='Output folder (default: backups/mongo-<timestamp>)')

    def handle(self, *a, **o):
        client, db = connect(o['mongo_uri'], o['db'])
        out = Path(o['out'] or settings.BASE_DIR / 'backups' / f'mongo-{datetime.now():%Y%m%d-%H%M%S}')
        out.mkdir(parents=True, exist_ok=True)
        manifest = {'database': db.name, 'collections': {}}
        for name in sorted(db.list_collection_names()):
            n = 0
            with open(out / f'{name}.jsonl', 'w', encoding='utf-8') as f:
                for doc in db[name].find({}):
                    f.write(json_util.dumps(doc, json_options=json_util.CANONICAL_JSON_OPTIONS) + '\n')  # canonical = lossless types
                    n += 1
            manifest['collections'][name] = n
            self.stdout.write(f'  {name}: {n} documents')
        (out / 'manifest.json').write_text(json.dumps(manifest, indent=2))
        self.stdout.write(self.style.SUCCESS(f'Backup written to {out}'))
        self.stdout.write(f'(Optional extra safety: mongodump --uri="$MONGODB_URI" --out="{out}/dump")')
        client.close()
