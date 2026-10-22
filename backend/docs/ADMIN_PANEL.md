# Redesigned Django admin – http://localhost:8000/admin/

## What changed (all inside `backend/`)
| File | Purpose |
|---|---|
| `templates/admin/base.html`, `base_site.html` | New shell: dark sidebar, top bar, breadcrumbs (Tailwind CSS via CDN) |
| `templates/admin/login.html` | Formal split-screen sign-in |
| `templates/admin/index.html` + `core/static/gg/dashboard.js` | Dashboard built with React 18 (stat cards, chart, queue, activity) |
| `core/static/gg/admin.css` | Restyles Django's own list/forms/buttons to match |
| `core/admin_site.py` | Sidebar items with pending-count badges + dashboard data |
| `core/admin.py` (last 3 lines) | Activates the above |
| `config/settings.py` | `TEMPLATES[...]['DIRS']` so our templates override Django's |
| `core/tests_admin_crud.py` | Automated CRUD test |
| `docs/admin-previews/*.png` | The four preview images |

Models, permissions and CRUD behaviour were **not** changed. The theme loads Tailwind/React/Inter from CDNs, so the browser needs internet.

## Run
```
cd backend
python manage.py createsuperuser        # username: super-admin
python manage.py runserver 8000
```
Open http://localhost:8000/admin/

## CRUD – how to do each by hand (Schools as the example)
* **Create**: Schools -> "Add school" (top right). `id`, `slug`, name, city, state, type and classes are required. Save.
* **Read**: Schools list. Search box, filters on the right, click a row to open it.
* **Update**: open a school, edit, "Save". The green message at the top confirms it.
* **Delete**: open a school -> "Delete" -> confirm. Or tick rows in the list -> Action "Delete selected" -> Go.
Every other table (Enquiries, Photos, Reviews, Users…) works the same way.

## Test CRUD automatically
```
python manage.py test core.tests_admin_crud -v 2
```
Django builds a temporary PostgreSQL test database, so your real data is untouched. Tests: login page, dashboard, School create/read/update/delete, Enquiry create/read/update/delete.

## About Next.js
Next.js cannot render pages served by Django on port 8000. `/admin/` therefore uses React + Tailwind inside Django templates. Your existing Next.js admin screens (frontend/app/admin, port 3000) are unchanged.

---
## Super-admin panel (spec file 04) - added
Run first: `python manage.py migrate` (migration `0004_admin_panel`: HomeSection, HomeSectionItem, SiteSetting).

| Screen | URL | What it does |
|---|---|---|
| Owners directory | `/admin/panel/owners/` | search + filters (status, state, type, has pending photos), 25/page |
| Owner detail | `/admin/panel/owners/<id>/` | profile, consent time, institution, schools/branches, evidence, photos, enquiry counts, history; suspend / reactivate / force sign-out / transfer school / soft delete (type e-mail + reason) |
| Approvals queue | `/admin/panel/approvals/` | tabs New schools, Registrations (live); Approve / Reject+reason / Ask for info / Keep pending; 48 h SLA highlight |
| Photo moderation | `/admin/panel/photos/` | pending grid oldest first, keys A / R / N, reason picklist, bulk approve per school |
| Home sections | Admin > Home sections | add/remove/reorder schools (sort order), start/end dates |
| Settings | `/admin/panel/settings/` | limits, flags, maintenance banner |
| Reviews / Audit log / Users / Schools | existing | Reviews: publish, hide, delete. Audit log: filter by actor, entity, date. Schools: full CRUD |

Not built yet (need new models / services): pending-identity-change, verification-case, claim and facility-request tabs, CSV imports, catalogs merge,
TOTP 2FA, password-reset link, health metrics. Home sections are stored and editable but the public home API still uses its automatic rules until it is pointed at `HomeSection`.
Tests: `python manage.py test core.tests_admin_crud -v 2`

---
## Admission process v2 (reference + unique URL, documents in the database, simulated payment)
Run: `python manage.py makemigrations core` (should report nothing new) then `python manage.py migrate` (applies `0006_admission_payment_files`; it also gives every existing application a reference and slug).

**Parent flow:** `/admissions/apply?school=ID` (details) -> `/admissions/manage/<id>` (photo + documents, then pay) -> public tracking link `/admissions/track/<slug>`.
* **Unique URL / slug:** every application gets `reference` (`GG-2026-K7M2QX`) and `slug` (`student-school-city-k7m2qx`) automatically. The tracking page shows progress only, never address/phone/email/documents.
* **Images and documents:** student photo, birth certificate (required), address proof, report card (optional). JPG/PNG/WebP/PDF, 2 MB each, stored in PostgreSQL (`admission_files.data`) and served only to the parent, that school's owner and admins (`GET /api/admissions/<id>/files/<fid>`).
* **School photos (logo / cover / gallery):** when `IMAGEKIT_*` is not set, uploads are now stored in PostgreSQL (`stored_images`) and served from `/api/media/<id>`; with ImageKit keys set nothing changes. Set `PUBLIC_API_URL` in `.env` if the API is not `http://localhost:5000`.
* **Payment (simulated, no gateway):** fee = the school's `application_fee` (blank = Rs 500, 0 = free). Pay creates a `Payment` row (receipt + transaction id), marks the application paid, emails a receipt and notifies the school.

**Super admin:** Django admin -> *Admissions (who applied where)* lists reference, student, class, parent account, phone, school, city/state, school owner, status and payment, with filters (status, payment, class, state, city, school type, date), search, CSV action, and inline documents + payments. Also *Admission payments*. Next.js: `/admin/admissions` (same data, summary cards, CSV).
School owners' registrations remain under *Registration approvals*; parents' accounts under *Users & parents*.

New endpoints: `GET /api/admissions/<id>`, `POST /api/admissions/<id>/files`, `GET|DELETE /api/admissions/<id>/files/<fid>`, `POST /api/admissions/<id>/pay`, `GET /api/admissions/track/<slug>` (public), `GET /api/media/<id>` (public), `GET /api/admin/admissions`.

---
## School form: photo uploads, facilities, tabs (Django admin -> Schools -> Add / edit)
* **Tabs:** Basic details · Location & contact · Facilities · About & highlights · Fees · Photos · Videos/alumni/results · Admin & advanced (+ Reviews).
* **Photos tab:** upload **Logo**, **Cover** and several **Gallery** photos (JPG/PNG/WebP, 4 MB, max 12 gallery). Stored in PostgreSQL (`stored_images`), shown at once on
  the listing card (cover) and the profile (header cover, logo, Photos section). A new logo/cover replaces the old one.
  The table below lists every photo: edit caption/category/order, set **status** (approved = visible, anything else = hidden from the website) or tick **DELETE**.
  Deleting a photo also removes it from the public profile and from the database.
* **Facilities tab:** grouped check-box buttons (Infrastructure, Boarding, Lab, Sports, Safety...) + an "Other facilities" box. They become `Facility` rows
  (profile page "Facilities, Activities & Safety") and refresh `School.facilities` (listing filters). The table underneath edits descriptions or removes one.
* `id` and `slug` are generated automatically when left empty.
* **Fixed:** uploaded-image links used `http://localhost:5000` while the site talks to `:8000`, so images would not load. `PUBLIC_API_URL=http://localhost:8000` is now in `.env`.
  The request-size guard also capped every `/admin/` page at 100 KB; it now allows photo uploads there.
* Existing schools: images already saved keep working. If you uploaded photos earlier with the old port, re-upload them (or run
  `UPDATE photos SET url = replace(url,'localhost:5000','localhost:8000'); UPDATE schools SET image = replace(image,'localhost:5000','localhost:8000'), logo = replace(logo,'localhost:5000','localhost:8000');`).
* Tests: `python manage.py test core.tests_school_images -v 2`

---
## Admission e-mails and notifications (all details)
Student/parent, school and site admins now each get an e-mail with **every detail** at three moments, plus a bell notification:
1. **Application submitted:** reference, school, class, student (name, DOB, gender, previous school), guardian (name, phone, e-mail, address), message, documents, fee + payment status, tracking link.
2. **Payment received:** receipt no, transaction id, amount, method, paid time + the full application above.
3. **Decision (under review / accepted / rejected):** decision + school note + full details; admins get a copy.
Set `ADMIN_NOTIFY_EMAIL=you@example.com` in `backend/.env` (comma separated for several) so admins are e-mailed; without it, e-mails go to users whose role is `admin`.
Real delivery needs one of `SMTP_*`, `EMAILJS_*` or `MAIL_WEBHOOK_URL` in `.env`; without them mails are printed in the terminal (development).
Admin list of all applications: Django admin -> *Admissions (who applied where)* (filters, search, CSV, documents, payments) and *Admission payments*.
Action *Email the full admission + payment details again* re-sends everything for the selected rows.
