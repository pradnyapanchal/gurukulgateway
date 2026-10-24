"""Copies schools_dump.json into the database named by DATABASE_URL, in small batches, and prints progress.
Run from the backend folder (next to manage.py), with the virtual environment on:
    $env:PYTHONUTF8 = "1"
    $env:DATABASE_URL = "postgresql://...External Database URL..."
    python load_in_batches.py
Safe to run again: rows with the same id are updated, not duplicated."""
import json
import os
import sys
import time

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
import django  # noqa: E402

django.setup()
from django.core import serializers  # noqa: E402
from django.core.management.color import no_style  # noqa: E402
from django.db import connection, transaction  # noqa: E402

FILE = sys.argv[1] if len(sys.argv) > 1 else 'schools_dump.json'
BATCH = 100

host = connection.settings_dict.get('HOST')
print(f'Target database host: {host}')
if host in ('127.0.0.1', 'localhost', ''):
    sys.exit('STOP: DATABASE_URL is not set, so this would write to your LOCAL database. Set it to the Render External Database URL first.')

t = time.time()
with connection.cursor() as c:
    c.execute('select 1')
print(f'Connected to Render in {time.time() - t:.1f} s')

# Leftovers of an interrupted earlier run can hold the tables locked. Close any session that has been "idle in transaction" for 2+ minutes.
with connection.cursor() as c:
    c.execute("select pid, state, now() - xact_start from pg_stat_activity where datname = current_database() and pid <> pg_backend_pid() and state = 'idle in transaction' and now() - xact_start > interval '2 minutes'")
    stale = c.fetchall()
    for pid, state, age in stale:
        print(f'Closing a stuck leftover session (pid {pid}, open for {age}).')
        c.execute('select pg_terminate_backend(%s)', [pid])
    if not stale:
        print('No stuck sessions found.')

with open(FILE, encoding='utf-8') as f:
    rows = json.load(f)

# Rows of a model that this copy of the project does not have (for example the SEO tables in an older folder) cannot be loaded here: skip and report them.
from django.apps import apps  # noqa: E402
known = {m._meta.label_lower for m in apps.get_models()}
skipped = {}
kept = []
for r in rows:
    if r['model'] in known:
        kept.append(r)
    else:
        skipped[r['model']] = skipped.get(r['model'], 0) + 1
rows = kept
for name, n in skipped.items():
    print(f'SKIPPING {n} rows of {name}: this project folder has no such model. Run the script from the folder that has the SEO code to copy them.')
total = len(rows)
print(f'{total} rows to copy, in batches of {BATCH}.\n')

models = set()
done = 0
start = time.time()
for i in range(0, total, BATCH):
    chunk = rows[i:i + BATCH]
    with transaction.atomic():
        for obj in serializers.deserialize('json', json.dumps(chunk)):
            obj.save()
            models.add(obj.object.__class__)
    done += len(chunk)
    rate = done / max(time.time() - start, 0.001)
    left = (total - done) / max(rate, 0.001)
    print(f'{done}/{total} rows copied  (about {left / 60:.1f} min left)', flush=True)

# Make sure new rows added later get fresh ids.
with connection.cursor() as c:
    for sql in connection.ops.sequence_reset_sql(no_style(), list(models)):
        c.execute(sql)
print('\nFINISHED. All rows copied.')