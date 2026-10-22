# GurukulGateway web app

```
frontend/   Next.js + Tailwind site (home, listing, profile)
backend/    Express + MongoDB API (CRUD for schools)
```

## Run (two terminals)
Needs Node 22+ and MongoDB running on localhost.

```bash
# 1. backend  -> http://localhost:5000/api
cd backend
npm install
npm run seed        # fills MongoDB with 68 schools (safe to re-run)
npm run dev

# 2. frontend -> http://localhost:3000
cd frontend
npm install
npm run dev
```
`frontend/.env.local` points to the API (`NEXT_PUBLIC_API_URL`); `backend/.env` holds the MongoDB address and allowed origin.

## How they connect
- `frontend/lib/api.ts`: the API client. Read: `listSchools`, `fetchAllSchools`, `getSchool`. Write: `createSchool`, `updateSchool`, `deleteSchool`.
- `frontend/lib/schools.server.ts`: loads all schools once per request in the root layout, which hands them to `components/schools/SchoolsContext.tsx`.
- Listing, filters, profile pages, related schools and home school cards read from that context instead of the old hard-coded list.
- Home-page sections are live too. `frontend/components/home/live.ts` turns the database schools into the Featured (partner schools), Recommended, Rankings, Boards, Budget/gender/category filters, category cards, "Clarity you can check" numbers and the Search location drop-down. Change the grouping rules there (for example the fee bands or what counts as "Premium").
- The design and components are unchanged. Only data sources were swapped.

Add / edit / delete from anywhere in the frontend, then refresh:
```ts
import { createSchool, updateSchool, deleteSchool } from '@/lib/api'
await createSchool({ name: 'Test School', city: 'Pune', state: 'Maharashtra', type: 'Day School', classes: 'Nursery - 12' })
await updateSchool(12, { admissionsOpen: false })
await deleteSchool(12)
```
Full API details: `backend/README.md`.
