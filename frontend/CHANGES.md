# What changed

## Typography
- Body font: Inter. Headings: Source Serif 4 for h1/h2, Inter for h3/h4. Loaded in `components/home/layout.tsx`.
- Fluid type scale defined once in `globals.css` (`text-display`, `text-h2`, `text-h3`, `text-h4`, `text-lead`, `text-stat`).
  Headings are smaller (H1 max ~49px, H2 max ~33px) and scale with the screen. Small text moved from 14/16px to ~13.5/15px.
- Extra-bold (800) headings and card titles are now bold (700).

## Layout
- One shared `container-x` utility: fluid side gutters (`clamp(1rem, 4vw, 4rem)`), about 1360px of content on a 1920px screen with open space on both sides (navbar, jump bar and every section).
- Fixed pixel heights/paddings reduced; cards, forms and grids now reflow on tablet and phone.
- New mobile menu (hamburger) in the navbar; city selector is available on mobile too.

## Navigation animation (pic-1 style)
- `.pill` class in `globals.css`: white pill, soft shadow. On hover / focus / current section a navy fill sweeps in from the left and text turns white; click presses the pill in.
- Applied to the "Jump to" bar and the school-type filters. Main nav links get a growing underline.

## Animations
- Hero: staged load animation, floating sun, waving flag.
- `Reveal.tsx`: sections, cards, forms and footer fade/slide in once on scroll, with staggered delays.
- `CountUp.tsx`: "Clarity you can check" numbers count up.
- FAQ opens/closes with a smooth height animation.
- Buttons: shine sweep + arrow nudge. Cards lift on hover.
- All motion is disabled for visitors who prefer reduced motion.

## Latest round
- Jump bar order now matches the page. Scroll progress moved to `ScrollProgress.tsx` (no navbar re-render on scroll).
- Jump bar no longer re-centres under the pointer; only the hovered chip is filled while hovering; clicked chip stays selected until scrolling ends.
- Nav dropdowns close after a click. Nav links get a light blue hover background plus underline.
- `.btn-shine` shine only on the main call-to-action buttons (not navbar, jump bar, filters, tabs, chips).
- Cards about 12-15% smaller.

## URLs
- Home is `/home` (`/` redirects there). Every section has its own URL from `lib/sections.ts`: /search, /categories, /boards, /featured, /recommended, /why-us, /budget, /rankings, /counselling, /news, /faq, /list-your-school.
- Clicking a link, jump chip or the logo scrolls smoothly and writes the URL (`SectionLinks.tsx`); scrolling updates the URL too (`JumpBar.tsx`). Opening a section URL directly scrolls to it (`app/[section]/page.tsx`).

## Search results page
- `/explore-schools` is now the results page (`components/schools/`). "Search Schools" on the home page opens it with the chosen type and location, e.g. `/explore-schools?type=Boarding%20School&location=Dehradun`. The Explore School Type menu and the category cards link to it too.
- Edit the schools in `components/schools/data.ts`. Filter rules and the sidebar groups are in `filters.ts`.
- Desktop: the filter panel sticks under the header and scrolls on its own; the list scrolls with the page. Mobile: filters open in a drawer.

## School profile pages
- Every school has its own full page: `/schools/<name>-<city>`, e.g. `/schools/welham-boys-school-dehradun`. The pop-up was removed.
- "View profile" and "Enquire" on the results page and on every home-page school card open that page ("Enquire" jumps to the Admissions section).
- Page order (`components/profile/`): dark summary hero (breadcrumb, logo, meta, fee / admissions / rating bar, Apply now, Compare, Save, Share), sticky tabs with scroll-spy, photo banner, "Parents are applying" strip, About + How to apply, Fill Admission Form (session tabs and class table), Fee Structure, Facilities, Photos, Reviews, Alumni & Results, FAQs.
- Page width is the full screen minus a small side gutter (the profile screenshots use ~1800px at 1920px).
- Edit the schools in `components/schools/data.ts`. Extra profile fields (founded year, views, applications, languages) are built in `components/profile/data.ts`; the numbers there are sample values.
- Fee Structure, Facilities, Photos, Reviews, Alumni & Results and FAQs follow the same card style but were not in the design screenshots.
- Added Samarth, Scindia, Sri Venkateshwar and Delhi International School Edge to the school list so every home card has a page.
- "View all" buttons open the results page; footer city chips open it filtered by city.

## School profile page (all schools)
Every profile at `/schools/<slug>` now shows the same sections, in the same order and style, as the design screenshots:
Overview (photo, parents applying, About, How to apply) · Fill Admission Form (table, **Age criteria, Admission process, Documents required**) ·
Fee Structure (session, Download fees CSV, stats, class table with Details) · Facilities, Activities & Safety (grouped) · Alumni & Top Achievers ·
Photos & Videos · Parent Ratings & Reviews (score, category bars, filters, Write a review) · School Results + Academic Resources · Address & Contact ·
Parents also applied to · Similar schools · Talk to an Expert · FAQs.
- Data comes from `components/profile/data.ts` and the school listing. Welham Boys' School has detailed facilities; others are built from their listing tags.
- Sample reviews are labelled "Sample" until real ones exist.
- Animations: staged hero entrance, photo settle, scroll reveals with stagger, count-up numbers, bars that grow, accordion/expand motion, image zoom on hover, button shine. All disabled for "reduce motion".

## Round: crash fix, 4-card home sections, richer profiles
- Fixed `Cannot read properties of null (reading 'replace')`: schools are normalised in `lib/api.ts` (`normalizeSchool`) and `toHomeSchool` no longer assumes `classes` exists.
- `FeaturedSchools.tsx` and `RecommendedSchools.tsx` were empty files; rewritten.
- Home sections (Featured, Recommended, By board, By budget) show 4 cards plus a "See all" button that opens `/browse/<featured|recommended|boards|budget>` with the same filters applied.
- Cards now show views, parent rating, annual fee (boarding) or monthly fee (day/play) and a highlight.
- Profile: overview photo mosaic, photos + videos, alumni with rank/photo/where they went next, results table, map + address, resources, similar schools and "parents also applied to" as cards.
- Backend: new fields (views, parentRating, address, lat/lng, founded, highlights, gallery, videos, alumni, results); `extra.data.ts` is now loaded by the seed (merged onto existing schools, new ones added). Run `npm run seed` in `backend/` to apply.

## Round: card redesign + fixes
- "No Board" removed. Play schools show "Play-based"; schools with no board data show "Not disclosed" (`boardLabel()` in `profile/extras.ts`).
- Results list card now shows "Annual fee" for boarding and "Monthly fee" for day/play schools (was always the yearly figure).
- New school card (`components/home/SchoolCard.tsx`): photo banner with logo + status, stars, place, board, classes, fee, views, parent rating, Enquire / View profile.
- Home sections show 4 cards per row on wide screens (4 cards total) with a "See more schools" button to /browse/featured, /browse/recommended, /browse/budget.
- 12 more schools in `backend/src/seed/extra.data.ts` (residential, Uttar Pradesh, Mumbai junior colleges), 2 more alumni entries. Re-run `npm run seed` in /backend.

## Round: filters + card
- "All School Types" button removed everywhere. Only Boarding School, Day School, Play School remain; Boarding School is the default (Featured, Recommended, Boards, Budget, Rankings).
- Home cards no longer show fees. Photo is now 230px tall (about half the card); text is smaller.

## Round: square cards
- School card is now a square: photo fills the box, details (name, rating, place, type, board, classes) and two small buttons sit on the lower part of the photo. Views and parent rating removed.
- Cards slightly taller (5:6) with slightly larger text so more of the photo shows.
- Card restyled: frosted details panel on the photo, smaller text, rating chip top-right.

## Round: bigger photo cards
- Cards are now 4:5, three per row (home sections show 3 cards, See more for the rest). Photo zooms on hover; frosted details panel with rating pill, type/board/classes chips and two buttons.

## Fix: duplicate React key in SchoolListing
- Cause: paging by name returned the same school on two pages. Backend sorts now tie-break on id; fetchAllSchools de-duplicates; list key is id+slug; seed moves a clashing id.

## Fix: more unique-key hardening
- Lists built from school data (levels, languages, facilities, related schools, videos, hero meta, collection page) now use index-safe keys. Seed de-duplicates highlights.

## Round: Ezyschooling data
- New backend/src/seed/ezy.data.ts: 18 Delhi day-cum-boarding schools and 30 Bangalore schools from the two Ezyschooling pages, with real cover and gallery photo links, fees, boards, classes, founded year, ratings, views, highlights and facilities. seed.ts adds them and fills photos/views into schools that already exist (e.g. Army Public School). Run `npm run seed` in /backend.
- Not included: Good Samaritan School (Jasola Vihar) - that page could not be opened.

## Auth + admin (this version)
See ../backend/README.md "Auth and admin". New pages: /admin (+ /users, /schools, /school-registrations, /login), /register, /school/register.
