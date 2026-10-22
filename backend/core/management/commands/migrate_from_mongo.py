import json
from collections import Counter as Tally
from datetime import datetime
from pathlib import Path

from bson import json_util
from django.conf import settings
from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from core import models as m

from ._mongo import CONVERTERS, FK_SPEC, KNOWN, MIGRATED, MODELS, connect


class Command(BaseCommand):
    help = ('Copies ALL collections (users, schools, reviews, facilities, photos, institutions, registrations, notifications, ...) from MongoDB into PostgreSQL. '
            'MongoDB is only READ. Safe to re-run (upserts by id). Everything happens in ONE transaction: all or nothing.')

    def add_arguments(self, p):
        p.add_argument('--mongo-uri')
        p.add_argument('--db')
        p.add_argument('--skip-backup', action='store_true', help='Do not take a backup first (not recommended)')
        p.add_argument('--dry-run', action='store_true', help='Convert and check everything, then roll back')

    def handle(self, *a, **o):
        client, db = connect(o['mongo_uri'], o['db'])
        present = set(db.list_collection_names())
        self.stdout.write(f'MongoDB database: {db.name}')

        if not o['skip_backup'] and not o['dry_run']:
            self.stdout.write('Taking a backup first...')
            call_command('backup_mongo', mongo_uri=o['mongo_uri'], db=o['db'], stdout=self.stdout)

        orphans: dict[str, list] = {}
        unknown: dict[str, Tally] = {}
        docs = {c: list(db[c].find({})) if c in present else [] for c in MIGRATED}

        for c in MIGRATED:  # catch fields we have no column for
            t = Tally()
            for d in docs[c]:
                for k in d.keys() - KNOWN[c]:
                    t[k] += 1
            if t:
                unknown[c] = t
        if unknown:
            for c, t in unknown.items():
                self.stderr.write(self.style.ERROR(f'  {c}: fields with no PostgreSQL column: {dict(t)}'))
            raise CommandError('Stopped so no data is lost. Add these fields to core/models.py (and _mongo.py), then re-run.')

        self.assign_missing_ids(docs)

        with transaction.atomic():
            for c in MIGRATED:  # MIGRATED is in dependency order: parents before children
                self.load(c, docs, orphans)
            for key, model in (('school', m.School), ('review', m.Review), ('facility', m.Facility), ('photo', m.Photo)):
                top = model.objects.order_by('-id').values_list('id', flat=True).first() or 0
                m.Counter.ensure_at_least(key, top)  # next generated id is always above the highest existing one
            if o['dry_run']:
                transaction.set_rollback(True)
                self.stdout.write(self.style.WARNING('Dry run: rolled back, nothing written to PostgreSQL.'))

        if orphans:
            f = Path(settings.BASE_DIR) / 'backups' / f'orphans-{datetime.now():%Y%m%d-%H%M%S}.jsonl'
            f.parent.mkdir(exist_ok=True)
            with open(f, 'w', encoding='utf-8') as fh:
                for coll, items in orphans.items():
                    for d in items:
                        fh.write(json.dumps({'collection': coll, 'doc': json.loads(json_util.dumps(d))}) + '\n')
            self.stdout.write(self.style.WARNING(f'{sum(map(len, orphans.values()))} record(s) pointed at a missing school/user; saved to {f} (still in MongoDB too).'))

        left = sorted(present - set(MIGRATED) - {'system.indexes'})
        if left:
            self.stdout.write(self.style.WARNING(f'Collections in MongoDB with no PostgreSQL model (not copied): {", ".join(left)}'))
        self.stdout.write(self.style.SUCCESS('Done. Now run: python manage.py verify_migration'))
        client.close()

    def assign_missing_ids(self, docs):
        """Same as backfillSchoolIds() in server.ts, for every numeric-id collection: documents inserted without an id get the next free one."""
        for c in ('schools', 'reviews', 'facilities', 'photos'):
            top = max([int(round(d['id'])) for d in docs[c] if isinstance(d.get('id'), (int, float))] or [0])
            fixed = 0
            for d in sorted((d for d in docs[c] if not isinstance(d.get('id'), (int, float))), key=lambda d: str(d['_id'])):
                top += 1
                d['id'] = top
                fixed += 1
            if fixed:
                self.stdout.write(self.style.WARNING(f'  {c}: {fixed} document(s) had no numeric id; assigned {top - fixed + 1}..{top} (MongoDB itself is unchanged)'))

    # def load(self, coll, docs, orphans):
    #     conv, model = CONVERTERS[coll], MODELS[coll]
    #     valid = {t: set(MODELS[t].objects.values_list('pk', flat=True)) for t in {t for t, _ in FK_SPEC.get(coll, {}).values()}}
    #     objs = []
    #     for d in docs[coll]:
    #         o = conv(d)
    #         skip = False
    #         for col, (target, nullable) in FK_SPEC.get(coll, {}).items():
    #             v = getattr(o, col)
    #             if v is None or v in valid[target]:
    #                 continue
    #             if nullable:
    #                 setattr(o, col, None)
    #                 orphans.setdefault(f'{coll}.{col}', []).append(d)  # record kept, broken link logged
    #             else:
    #                 orphans.setdefault(coll, []).append(d)
    #                 skip = True
    #                 break
    #         if not skip:
    #             objs.append(o)
    #     pk = model._meta.pk.name
    #     fields = [f.name for f in model._meta.concrete_fields if f.name != pk]
    #     model.objects.bulk_create(objs, batch_size=500, update_conflicts=True, unique_fields=[pk], update_fields=fields)
    #     self.stdout.write(f'  {coll}: {len(objs)}/{len(docs[coll])} copied')
    
    def load(self, coll, docs, orphans):
        conv, model = CONVERTERS[coll], MODELS[coll]

        valid = {
            t: set(MODELS[t].objects.values_list('pk', flat=True))
            for t in {
                target
                for target, _ in FK_SPEC.get(coll, {}).values()
            }
        }

        objs = []

        for d in docs[coll]:
            o = conv(d)

            # Diagnose an invalid converter result.
            if not isinstance(o, model):
                raise CommandError(
                    f"Invalid converter result: "
                    f"collection={coll!r}, "
                    f"document_id={d.get('_id')!r}, "
                    f"converter={conv.__name__!r}, "
                    f"expected={model.__name__}, "
                    f"actual_type={type(o).__name__}, "
                    f"value={o!r}"
                )

            skip = False

            # Check foreign-key references.
            for col, (target, nullable) in FK_SPEC.get(coll, {}).items():
                v = getattr(o, col)

                if v is None or v in valid[target]:
                    continue

                if nullable:
                    setattr(o, col, None)
                    orphans.setdefault(
                        f'{coll}.{col}', []
                    ).append(d)
                else:
                    orphans.setdefault(coll, []).append(d)
                    skip = True
                    break

            if not skip:
                objs.append(o)

        # Upsert converted objects into PostgreSQL.
        pk = model._meta.pk.name
        fields = [
            f.name
            for f in model._meta.concrete_fields
            if f.name != pk
        ]

        model.objects.bulk_create(
            objs,
            batch_size=500,
            update_conflicts=True,
            unique_fields=[pk],
            update_fields=fields,
        )

        self.stdout.write(
            f'  {coll}: {len(objs)}/{len(docs[coll])} copied'
        )

    
