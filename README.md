# GurukulGateway — Next.js frontend + Django/PostgreSQL backend

```
frontend/                 Next.js + TypeScript + Tailwind                     -> http://localhost:3000
backend/                  Django + PostgreSQL (REST API, Super Admin panel)   -> http://localhost:8000/api
backend-express-legacy/   Legacy Express API reference                        -> http://localhost:5001
```

## Architecture & Integration
* `frontend/.env.local` points to `NEXT_PUBLIC_API_URL=http://localhost:8000/api` -> the frontend communicates with **Django**.
* Django supports CORS and HttpOnly session cookies for authenticated requests.
* Core data (Schools, Users, Registrations, Facilities, Photos, Reviews, Admissions) is served by Django from **PostgreSQL**.

## Development Setup

### 1. Backend (Django + PostgreSQL)
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver 8000
```
Run tests:
```bash
python manage.py test core.tests_approval_workflow core.tests_school_owner
```

### 2. Frontend (Next.js)
```bash
cd frontend
npm install
npm run dev      # http://localhost:3000
```
Build verification:
```bash
npm run build
```

## Key Features & Security Gates
* **Owner Registration & Approval Gate:** Owners register via `/school/register` with CAPTCHA and Email OTP verification. Accounts start as `pending_verification` and are restricted to an "Under Review" state until verified and approved by a Super Admin.
* **Strict Photo Moderation:** Uploads default to `pending`, enforce minimum resolution (800x600 for campus photos), strip EXIF metadata, and compute SHA-256 hashes to prevent duplicate/stock photography.
* **Atomic Approvals:** Approving school registrations links the school to the owner, marks the school live, logs an audit entry, and dispatches automated lifecycle notification emails via SMTP.
* **Super Admin Management Console:** Dedicated administration console for school registrations, submissions, photo moderation, SEO rules, placements, and security audit logs.
