# GurukulGateway Backend

Express + TypeScript + Mongoose API. CRUD (list/search, get, add, update, delete) for **schools, reviews, facilities and photos**. No admin, no auth.

## Run it
```bash
cp .env.example .env        # already included; edit MONGODB_URI / PORT if needed
npm install
npm run seed                # loads 68 schools (boarding, Delhi, Pune + your curated ones) into mongodb://127.0.0.1:27017/gurukulgateway
npm run dev                 # http://localhost:5000/api
```
Needs Node 22+ and MongoDB running locally. `npm run seed:fresh` empties the collection first. `npm run build && npm start` for production.

## Endpoints
| Method | URL | What it does |
|---|---|---|
| GET | `/api/health` | server + db status |
| GET | `/api/schools` | list with filters, sort, paging |
| GET | `/api/schools/:idOrSlug` | one school by numeric id (`12`) or slug |
| POST | `/api/schools` | add a school |
| PATCH / PUT | `/api/schools/:idOrSlug` | update only the fields you send |
| DELETE | `/api/schools/:idOrSlug` | delete |

List query params: `q` (name/city/area/state), `city`, `state`, `type` (Day School / Boarding School / Play School), `board`, `gender`, `minFee`, `maxFee` (yearly ₹), `admissionsOpen`, `hostel`, `sort` (`-rating` default, `rating`, `fee`, `-fee`, `name`, `-name`, `newest`), `page`, `limit` (max 100).
Responses: `{ success, data, meta? }`; errors: `{ success:false, message, details? }`.

```bash
curl "localhost:5000/api/schools?city=Pune&board=CBSE&maxFee=100000"
curl -X POST localhost:5000/api/schools -H "Content-Type: application/json" \
  -d '{"name":"Test School","city":"Pune","state":"Maharashtra","type":"Day School","classes":"Nursery - 12","boards":["CBSE"],"feeMin":60000,"feeMax":90000}'
curl -X PATCH localhost:5000/api/schools/1 -H "Content-Type: application/json" -d '{"admissionsOpen":false}'
curl -X DELETE localhost:5000/api/schools/1
```
Only `name, city, state, type, classes` are required. `id`, `slug`, `initials`, `classLevels` and `feeLabel` are filled in automatically.

## Using it from the frontend
Field names match `ListedSchool` in `components/schools/types.ts`, so `data` can replace `SCHOOLS` in `components/schools/data.ts`:
```ts
const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/schools?limit=100`, { cache: 'no-store' })
const { data } = await res.json()   // ListedSchool[]
```
Set `NEXT_PUBLIC_API_URL=http://localhost:5000/api` in the frontend `.env.local`, and keep `CORS_ORIGINS` here pointing at the frontend URL.

## Reviews, facilities and photos (separate collections)
Each one is its own Mongoose model (`src/models/Review.ts`, `Facility.ts`, `Photo.ts`) linked to a school by the school's numeric `id` (`schoolId`).

| Method | URL | What it does |
|---|---|---|
| GET | `/api/schools/:idOrSlug/profile` | school + reviews + facilities + photos + review summary in one call (the profile page uses this) |
| GET / POST | `/api/schools/:idOrSlug/reviews` \| `/facilities` \| `/photos` | list or add for one school |
| GET / POST | `/api/reviews` \| `/api/facilities` \| `/api/photos` | list (`?schoolId=`, paging) or add (`schoolId` in the body) |
| GET / PATCH / PUT / DELETE | `/api/reviews/:id` \| `/api/facilities/:id` \| `/api/photos/:id` | one record by numeric id |

Filters: reviews `status`, `minRating`, `sort` (`newest`, `oldest`, `helpful`, `rating`, `-rating`); facilities `group`; photos `category`. Deleting a school also deletes its reviews, facilities and photos.
```bash
curl localhost:5000/api/schools/jain-international-residential-school-bangalore/profile
curl -X POST localhost:5000/api/schools/1/reviews -H "Content-Type: application/json" -d '{"author":"A Parent","rating":4,"text":"Good school"}'
curl -X POST localhost:5000/api/schools/1/facilities -H "Content-Type: application/json" -d '{"group":"Sports and Fitness","name":"Archery"}'
curl -X PATCH localhost:5000/api/reviews/3 -H "Content-Type: application/json" -d '{"status":"hidden"}'
curl -X DELETE localhost:5000/api/photos/12
```
Facility groups: Advanced Facilities, Boarding, Class, Disabled Friendly, Extra Curricular, Infrastructure, Lab, Safety and Security, Sports and Fitness, Other. Photo categories: Cover, Campus, Classroom, Lab, Sports, Hostel, Library, Auditorium, Safety, Activities, Other.

New school fields: `studentTeacherRatio, campusSize, boardingType, medium, academicSession, languages, applicationFee, email, website, phone, awards, ratingParameters`.

## Ezyschooling data (src/seed/related.data.ts)
Loaded completely from the page: **JAIN International Residential School** and **Aadya Academy** (photos, facilities by group, hostel notes, reviews, quick facts, contact, awards, fees). Review texts are short paraphrases. Every other school gets facility and photo rows built from its existing tags and gallery. Schools still to load are listed in `PENDING` in that file. Run `npm run seed` after editing.

## Where to change things
- `src/models/School.ts`: fields, defaults, auto-filled values
- `src/validators/school.validator.ts`: what the API accepts (create/update/query)
- `src/controllers/school.controller.ts`: filters (`buildFilter`) and sorting
- `src/seed/schools.data.ts`: seed rows (edit and re-run `npm run seed`; it updates by slug, no duplicates)
- `src/config/env.ts`: environment settings

## Seed data notes
Collected from the three ezyschooling pages, merged with the hand-written schools from the original frontend (`src/seed/curated.json`: descriptions, facilities, partner flags and fixed ids 1-16). Delhi and Pune fees were monthly and are stored x12 as yearly. The site's rating `4.772` is stored as 4.7 stars + 72 reviews. Three cards cut off on those pages were skipped. Gender is "Co-ed" unless the school name/source says otherwise; `description` is a one-line placeholder, `image` is empty. Review and edit before launch.

## Auth and admin
- Cookies: `gg_at` (15 min access JWT) and `gg_rt` (rotating refresh token, hash stored in Mongo). Both HttpOnly. Passwords use Argon2id.
- CSRF: every POST/PATCH/PUT/DELETE must send `X-Requested-With: gurukul` (the frontend does), and CORS only allows `CORS_ORIGINS`.
- Public: `POST /api/auth/register` (parents only), `/login`, `/refresh`, `/logout`, `POST /api/school-registrations`.
- Admin only (`/api/admin/*`, and all school/facility/photo writes): stats, users (suspend, soft delete, revoke sessions), schools (publish/archive), registrations (approve, reject, request-info, suspend), audit-logs. The last active admin cannot be removed.
- Public listing and profile show only schools whose `status` is not pending/suspended/archived.
- Parent reviews posted from a profile are saved as `pending`; set `status` to `published` in the admin API to show them.
- First admin: `npm run create-admin -- you@example.com "a-strong-password" First Last`
- Set `JWT_ACCESS_SECRET` (32+ random chars) in production.
- Not built yet: Google sign-in, email verification and password reset, Redis, tests, Docker.
