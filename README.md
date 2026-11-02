<<<<<<< HEAD
# gurukulgateway
=======
# GurukulGateway — Next.js frontend + Django/PostgreSQL backend

```
frontend/                 Next.js + TypeScript + Tailwind (unchanged)          -> http://localhost:3000
backend/                  Django + PostgreSQL (new API, admin panel)           -> http://localhost:5000/api  and  /admin
backend-express-legacy/   old Express API, only for routes not ported yet      -> http://localhost:5001  (Django forwards to it)
```

## How they are connected
* `frontend/.env.local` has `NEXT_PUBLIC_API_URL=http://localhost:5000/api` -> the frontend talks to **Django** (nothing to change in the UI code).
* Django already allows `http://localhost:3000` (CORS + cookies) and uses the same JWT secret/cookies, so existing sign-ins stay valid.
* Home, listing, profile, login/register and `/api/auth/*` are served by Django from **PostgreSQL**.
* Anything Django hasn't ported yet (owner signup, owner dashboard, admin screens, notifications, school registrations) is forwarded by
  Django to the old Express server on port 5001 (`LEGACY_API_URL`), so every page keeps working during the transition.

## Run it (4 terminals the first time)
```bash
# 0) PostgreSQL running, empty database created:   createdb gurukulgateway   (edit DATABASE_URL in backend/.env if needed)

# 1) Django  (first time: create tables and copy the data; MongoDB must be running, it is only READ)
cd backend
python -m venv .venv 
.venv\Scripts\activate
pip install -r requirements.txt
python manage.py makemigrations core 
python manage.py migrate
python manage.py migrate_from_mongo --dry-run 
python manage.py migrate_from_mongo
python manage.py verify_migration                         
python manage.py runserver 8000
python manage.py createsuperuser                           # login for http://localhost:8000/admin/

# 2) Old Express API (still serves the not-yet-ported routes; keeps using MongoDB)
cd backend-express-legacy && npm install && npm run dev    # now on port 5001

# 3) Frontend
cd frontend && npm install && npm run dev                  # http://localhost:3000
```
Quick check: http://localhost:5000/api/health -> `{"success":true,"status":"ok","db":"connected"}`, then open http://localhost:3000/home.

## What is now in Django (owner panel, wizard, admin)
Everything the Express server did for owners and admins is ported to Django + PostgreSQL (`backend/core/views_panel.py`, `panel_services.py`).
You can stop the Express server and set `LEGACY_API_URL=` (empty) in `backend/.env`.

| Area | Endpoints |
|---|---|
| Owner sign-up | `/api/owner-signup/*`, `POST /api/school-registrations`, `GET /api/school-registrations/mine` |
| Owner panel | `/api/owner/dashboard`, `/institution`, `/schools` (+ `/:id`, `/branch`, `/facilities`, `/sections`, `/history`, `/photos`, `/missing`, `/submit`, `/verify/*`), `/website/check`, `/enquiries` (`?format=csv`) |
| Public | `GET /api/facility-catalog`, `POST /api/schools/:slug/enquiries` |
| Admin | `/api/admin/*` stats, users, schools, submissions, photos, owners, registrations, audit-logs, enquiries |

**Submit gate (server side, never trusted from the browser):** required fields + verified email + UDISE + website reachable *right now* (SSRF-safe check) + at least one photo (pending is fine). If anything is missing the API answers 422 with `details.missing = [{field, message}]`.

**Add-school wizard:** `/owner/schools/new` (8 steps, saves a draft on every step, resume with `?id=`). Owner inbox: `/owner/enquiries`.

**Django admin (`/admin/`):** badges, filters, search, 50 per page, inlines (facilities, photos, reviews on a school) and bulk actions:
approve / reject / suspend registrations, approve / reject submitted listings, approve / reject photos, publish / hide reviews, suspend / activate users, feature / pin schools, mark enquiries contacted.
Create the admin login with `python manage.py createsuperuser` (Django's own login, separate from the website accounts).

**Next.js admin look:** `frontend/components/admin/admin.css` holds the design tokens (it was missing from the zip, which is why the admin looked unstyled). Sidebar, header, cards, badges and tables are Tailwind.

After pulling these changes run: `pip install -r requirements.txt && python manage.py makemigrations core && python manage.py migrate` (a new `Enquiry` table is added).

## Not verified
My sandbox has no PyPI/npm/PostgreSQL access, so Django, the migration and the Next.js build were **not run**. What I did check: every Python file compiles, `ruff` finds no undefined names, and the request-body schemas (`core/schemas.py`) were exercised with pydantic. Please run `python manage.py check`, `npm run build`, and click through register → approve → wizard → submit once.

## Known gaps vs. the spec (03-owner-panel)
Not built: Redis cache / `revalidateTag`, 30-day soft-delete purge, 2FA, enquiry creation form on the profile page (the API exists), owner approval flow for custom facilities, map picker, branch-manager accounts.
>>>>>>> 628bf49 (deploy)




<!-- 
$env:DATABASE_URL="postgresql://gurukul:EZFXhIJwQNIPtzvYWPljkte83fBTDr8W@dpg-dbd4duavcj2c73er6v90-a.oregon-postgres.render.com/gurukulgateway_9d6y
"
$env:PGSSLMODE="require" -->