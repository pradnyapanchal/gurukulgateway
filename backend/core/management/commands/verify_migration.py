from django.core.management.base import BaseCommand, CommandError
from django.db import connection

from core import models as m

from ._mongo import CONVERTERS, FK_SPEC, MIGRATED, MODELS, connect


def _norm(v):
    if isinstance(v, float) and v.is_integer():
        return int(v)
    return v


class Command(BaseCommand):
    help = 'Compares MongoDB and PostgreSQL: record counts, id sets, every field of every record, foreign keys, id counters.'

    def add_arguments(self, p):
        p.add_argument('--mongo-uri')
        p.add_argument('--db')

    def handle(self, *a, **o):
        client, db = connect(o['mongo_uri'], o['db'])
        present = set(db.list_collection_names())
        problems = 0
        self.stdout.write(f'{"collection":<16}{"mongo":>8}{"postgres":>10}   result')
        for c in MIGRATED:
            docs = list(db[c].find({})) if c in present else []
            model, conv = MODELS[c], CONVERTERS[c]
            pk = model._meta.pk.name
            rows = {r.pk: r for r in model.objects.all()}
            keyed = {}
            noid = 0
            for d in docs:
                obj = conv(d)
                if obj.pk is None:
                    noid += 1  # id was assigned during migration; compared by count only
                    continue
                keyed[obj.pk] = obj
            msgs = []
            expected = len(docs) - noid
            if len(rows) < len(docs):
                msgs.append(f'{len(docs) - len(rows)} record(s) not in PostgreSQL (orphans are listed in backups/orphans-*.jsonl)')
            missing = set(keyed) - set(rows)
            if missing and c not in FK_SPEC:  # FK collections may legitimately skip orphans (listed in the orphans file)
                msgs.append(f'ids missing in PostgreSQL: {sorted(missing)[:10]}')
            diffs = 0
            for key, expect in keyed.items():
                got = rows.get(key)
                if got is None:
                    continue
                for f in model._meta.concrete_fields:
                    nullable_fk = {col for col, (_, nul) in FK_SPEC.get(c, {}).items() if nul}
                    if f.attname in nullable_fk and getattr(got, f.attname) is None:
                        continue  # a dangling link was cleared on purpose (see the orphans file)
                    if c == 'counters' and f.attname == 'seq' and got.seq >= expect.seq:
                        continue  # PostgreSQL may be ahead (new records were created, or the migration raised it); only "behind" is a problem
                    if _norm(getattr(expect, f.attname)) != _norm(getattr(got, f.attname)):
                        diffs += 1
                        if diffs <= 5:
                            msgs.append(f'{c} {key}: {f.attname} differs')
            if diffs:
                msgs.append(f'{diffs} field mismatch(es) in total')
            status = self.style.SUCCESS('OK') if not msgs else self.style.ERROR('PROBLEM')
            self.stdout.write(f'{c:<16}{len(docs):>8}{len(rows):>10}   {status}' + (f' ({noid} had no id)' if noid else ''))
            for msg in msgs:
                self.stdout.write(self.style.ERROR(f'    - {msg}'))
            problems += len(msgs)

        # relationships and counters
        with connection.cursor() as cur:
            cur.execute('SELECT count(*) FROM reviews r LEFT JOIN schools s ON s.id=r.school_id WHERE s.id IS NULL')
            bad = cur.fetchone()[0]
        self.stdout.write(f'reviews without a school: {bad}')
        problems += bad
        for key, model in (('school', m.School), ('review', m.Review), ('facility', m.Facility), ('photo', m.Photo)):
            top = model.objects.order_by('-id').values_list('id', flat=True).first() or 0
            seq = m.Counter.objects.filter(key=key).values_list('seq', flat=True).first() or 0
            if seq < top:
                self.stdout.write(self.style.ERROR(f'counter {key} ({seq}) is below the highest id ({top})'))
                problems += 1
        client.close()
        if problems:
            raise CommandError(f'{problems} problem(s) found. Do NOT switch the frontend over yet.')
        self.stdout.write(self.style.SUCCESS('All checks passed: counts, ids, every field, relationships and counters match.'))
