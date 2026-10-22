/**
 * Loads the schools in schools.data.ts into MongoDB.
 *   npm run seed         -> upsert by slug (safe to re-run, keeps schools you added through the API)
 *   npm run seed:fresh   -> empties the schools collection first
 */
import { connectDb, disconnectDb } from '../config/db'
import { Counter } from '../models/Counter'
import { Facility, type FACILITY_GROUPS } from '../models/Facility'
import { Photo } from '../models/Photo'
import { Review } from '../models/Review'
import { School } from '../models/School'
import { slugFor } from '../utils/schoolHelpers'
import curated from './curated.json'
import { EXTRA_SCHOOLS, type Extra } from './extra.data'
import { EZY_SCHOOLS, type Ezy } from './ezy.data'
import { BOARDING, DELHI_DAY, PUNE_DAY, type Row } from './schools.data'
import { EXTRAS, NEW_SCHOOLS, type NewSchool, type SchoolExtras } from './related.data'

/** Stable pseudo-random number 0..1 from text, so seeding twice gives the same views. */
function hash01(text: string): number {
  let h = 2166136261
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return ((h >>> 0) % 10000) / 10000
}

/** Indicative figures. Replace with real analytics / parent reviews when you have them. */
function profileExtras(d: { slug: string; area?: string; city: string; state: string; type: string; boards: string[]; hostel?: boolean; rating?: number; classes: string; facilities?: string[]; international?: boolean }) {
  const boarding = d.type === 'Boarding School'
  const highlights = [
    ...(d.boards.length ? [`${d.boards.join(', ')} curriculum`] : []),
    boarding ? 'Residential campus with hostel & mess' : d.type === 'Play School' ? 'Play-based early learning' : 'Day school with strong academics',
    ...(d.international ? ['International curriculum'] : []),
    ...(d.facilities?.includes('Sports') ? ['Sports ground & coaching'] : []),
    ...(d.facilities?.includes('Labs') ? ['Science & computer labs'] : []),
  ]
  return {
    views: Math.round(1500 + hash01(d.slug) * 38000),
    ...((d.rating ?? 0) > 0 ? { parentRating: Math.max(0, Math.round(((d.rating ?? 0) - 0.1) * 10) / 10) } : {}),
    address: [d.area, d.city, d.state].filter((x, i, a) => x && a.indexOf(x) === i).join(', '),
    highlights,
  }
}

/** Notable alumni that are well documented in public sources. */
const ALUMNI: Record<string, Array<{ name: string; rank: string; wentTo: string }>> = {
  'thedoonschool|dehradun': [
    { name: 'Rajiv Gandhi', rank: 'Notable alumnus', wentTo: 'Prime Minister of India' },
    { name: 'Vikram Seth', rank: 'Notable alumnus', wentTo: 'Author, A Suitable Boy' },
    { name: 'Amitav Ghosh', rank: 'Notable alumnus', wentTo: 'Author and novelist' },
    { name: 'Naveen Patnaik', rank: 'Notable alumnus', wentTo: 'Chief Minister of Odisha' },
  ],
  'thelawrenceschoolsanawar|solan': [
    { name: 'Sanjay Dutt', rank: 'Notable alumnus', wentTo: 'Film actor' },
  ],
  'mayocollege|ajmer': [
    { name: 'Jaswant Singh', rank: 'Notable alumnus', wentTo: 'Politician; Union Minister of India' },
  ],
}

function toExtraDoc(e: Extra) {
  const boarding = e.type === 'Boarding School'
  const slug = slugFor(e.name, e.area, e.city)
  const base = {
    slug, name: e.name, city: e.city, state: e.state, area: e.area, type: e.type, boards: e.boards, classes: e.classes,
    gender: e.gender, description: `${e.name} is a ${e.boards.join('/')} ${boarding ? 'boarding' : e.type === 'Play School' ? 'play' : 'day'} school in ${e.area}, ${e.city} for ${e.classes}.`,
    hostel: boarding, rating: 0, reviews: 0, feeMin: e.fee[0], feeMax: e.fee[1], admissionsOpen: true,
    international: e.boards.some((b) => INTERNATIONAL_BOARDS.has(b)), categories: boarding ? ['Boarding'] : [],
    facilities: [...(e.facilities ?? []), ...(boarding && !(e.facilities ?? []).includes('Hostel') ? ['Hostel'] : [])],
    sourceUrl: e.url, address: e.address,
    ...(e.lat != null && e.lng != null ? { lat: e.lat, lng: e.lng } : {}),
    ...(e.founded ? { founded: e.founded } : {}),
  }
  const x = profileExtras(base)
  return { ...base, ...x, highlights: [...(e.highlights ?? []), ...x.highlights], address: e.address }
}

const INTERNATIONAL_BOARDS = new Set(['IB', 'IGCSE', 'Cambridge'])

/** A school from ezy.data.ts: real photos, views, rating, fees, highlights and description from the Ezyschooling page. */
function toEzyDoc(e: Ezy) {
  const boarding = e.type === 'Boarding School'
  const factor = e.monthly ? 12 : 1
  const rating = e.rating ?? 0
  return {
    slug: slugFor(e.name, e.area, e.city), name: e.name, city: e.city, state: e.state, area: e.area, type: e.type,
    boards: e.boards, classes: e.classes, gender: e.gender, description: e.summary, hostel: boarding,
    rating, reviews: e.reviews ?? 0, ...(rating > 0 ? { parentRating: rating } : {}),
    feeMin: e.fee[0] * factor, feeMax: e.fee[1] * factor, admissionsOpen: e.open ?? true,
    international: e.boards.some((b) => INTERNATIONAL_BOARDS.has(b)), categories: boarding ? ['Boarding'] : [],
    facilities: e.facilities, image: e.cover, gallery: e.gallery ?? [], views: e.views, sourceUrl: e.url,
    address: [e.area, e.city, e.state].filter((x, i, a) => x && a.indexOf(x) === i).join(', '),
    highlights: e.highlights, ...(e.founded ? { founded: e.founded } : {}), ...(e.alumni ? { alumni: e.alumni } : {}),
  }
}

/** Site rating "4.772" = 4.7 stars + 72 reviews. */
export function parseRating(raw: number | null): { rating: number; reviews: number } {
  if (raw == null) return { rating: 0, reviews: 0 }
  const [whole, dec = ''] = raw.toString().split('.')
  return { rating: Number(`${whole}.${dec[0] ?? '0'}`), reviews: dec.length > 1 ? Number(dec.slice(1)) : 0 }
}

function toDoc(row: Row, type: 'Day School' | 'Boarding School', monthly: boolean) {
  const factor = monthly ? 12 : 1
  const [min, max] = row.fee
  const { rating, reviews } = parseRating(row.rating)
  const boarding = type === 'Boarding School'
  return {
    slug: slugFor(row.name, row.area, row.city),
    name: row.name,
    city: row.city,
    state: row.state,
    area: row.area,
    type,
    boards: row.boards,
    classes: row.classes,
    gender: row.gender ?? 'Co-ed',
    description: `${row.name} is a ${row.boards.join('/')} ${boarding ? 'boarding' : 'day'} school in ${row.area}${row.area === row.city ? '' : `, ${row.city}`} for ${row.classes === '1 - 10' ? 'Classes 1 to 10' : row.classes}.`,
    hostel: boarding,
    rating,
    reviews,
    feeMin: min * factor,
    feeMax: max * factor,
    admissionsOpen: true,
    international: row.boards.some((b) => INTERNATIONAL_BOARDS.has(b)),
    categories: boarding ? ['Boarding'] : [],
    facilities: boarding ? ['Hostel'] : [],
    sourceUrl: row.url,
  }
}

/** toDoc + views, parent rating, address and highlights. */
function toFullDoc(row: Row, type: 'Day School' | 'Boarding School', monthly: boolean) {
  const d = toDoc(row, type, monthly)
  return { ...d, ...profileExtras(d) }
}

/**
 * curated.json holds the hand-written schools from the original frontend (descriptions, photos, facilities,
 * partner flags, and fixed ids that profile/data.ts relies on). When a scraped school matches one by name + city,
 * the curated text/flags/id are kept and the scraped fees, rating, boards and classes are used.
 */
type Curated = (typeof curated)[number]
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
const key = (name: string, city: string) => norm(name) + '|' + norm(city)
const curatedByKey = new Map<string, Curated>(curated.map((c) => [key(c.name, c.city), c]))

type Doc = Record<string, unknown> & { slug: string; name: string; city: string; area: string }

function withCurated(doc: Doc): { doc: Doc; matched: boolean } {
  const c = curatedByKey.get(key(doc.name, doc.city))
  if (!c) return { doc, matched: false }
  const area = c.area
  return {
    matched: true,
    doc: {
      ...doc,
      id: c.id,
      area,
      description: c.description,
      hostel: c.hostel,
      admissionsOpen: c.admissionsOpen,
      partner: c.partner,
      categories: [...c.categories],
      facilities: [...c.facilities],
      gender: c.gender,
      ...('image' in c && c.image ? { image: c.image } : {}),
      slug: slugFor(doc.name, area, doc.city),
    },
  }
}

/** Address, map position, founding year, highlights and alumni from extra.data.ts / ALUMNI, merged onto a school with the same name + city. */
const extraByKey = new Map<string, Extra>(EXTRA_SCHOOLS.map((e) => [key(e.name, e.city), e]))
function overlay(doc: Doc): Doc {
  const k = key(doc.name, doc.city)
  const e = extraByKey.get(k)
  const alumni = ALUMNI[k]
  if (!e && !alumni) return doc
  return {
    ...doc,
    ...(e ? { address: e.address, ...(e.lat != null && e.lng != null ? { lat: e.lat, lng: e.lng } : {}), ...(e.founded ? { founded: e.founded } : {}), highlights: [...new Set([...(e.highlights ?? []), ...((doc['highlights'] as string[] | undefined) ?? [])])] } : {}),
    ...(alumni ? { alumni } : {}),
  }
}


/** A school that only exists in related.data.ts (not in the older seed lists). */
function toNewDoc(n: NewSchool) {
  const boarding = n.type === 'Boarding School'
  return {
    slug: slugFor(n.name, n.area, n.city), name: n.name, city: n.city, state: n.state, area: n.area, type: n.type,
    boards: n.boards, classes: n.classes, gender: n.gender, hostel: boarding,
    feeMin: n.feeMin, feeMax: n.feeMax, admissionsOpen: true,
    international: n.boards.some((b) => INTERNATIONAL_BOARDS.has(b)), categories: boarding ? ['Boarding'] : [],
    sourceUrl: n.url, ...n.extras.school,
  }
}

const extrasByKey = new Map<string, SchoolExtras>([...EXTRAS, ...NEW_SCHOOLS.map((n) => n.extras)].map((e) => [key(e.name, e.city), e]))

type Group = (typeof FACILITY_GROUPS)[number]
/** Listing tag -> facility group, used for schools that have no detailed facility list yet. */
const TAG_GROUP: Record<string, [Group, string]> = {
  Hostel: ['Boarding', 'Hostel'], Sports: ['Sports and Fitness', 'Outdoor Sports'], 'Swimming pool': ['Sports and Fitness', 'Swimming Pool'],
  Library: ['Infrastructure', 'Library/Reading Room'], Labs: ['Lab', 'Science Lab'], Robotics: ['Lab', 'Robotics Lab'],
  Transport: ['Advanced Facilities', 'Transportation'], Auditorium: ['Infrastructure', 'Auditorium/Media Room'],
  'Horse riding': ['Sports and Fitness', 'Horse Riding'], Chess: ['Sports and Fitness', 'Indoor Sports'], Tennis: ['Sports and Fitness', 'Outdoor Sports'],
  'Play area': ['Infrastructure', 'Playground'],
}

function facilityRows(schoolId: number, tags: string[], x?: SchoolExtras) {
  const rows: Array<{ schoolId: number; group: Group; name: string; available: boolean; description?: string; sortOrder: number }> = []
  const seen = new Set<string>()
  const add = (group: Group, name: string, available: boolean, description?: string) => {
    const k = group + '|' + name
    if (seen.has(k)) return
    seen.add(k)
    rows.push({ schoolId, group, name, available, ...(description ? { description } : {}), sortOrder: rows.length })
  }
  if (x) {
    for (const [group, names] of Object.entries(x.facilities)) for (const name of names ?? []) add(group as Group, name, true, x.facilityNotes?.[name])
    for (const [group, names] of Object.entries(x.missing ?? {})) for (const name of names ?? []) add(group as Group, name, false)
  } else {
    for (const tag of tags) { const m = TAG_GROUP[tag]; if (m) add(m[0], m[1], true); else add('Other', tag, true) }
  }
  return rows
}

/** Reviews, facilities and photos for every school. Upserts, so it is safe to run again. */
async function seedRelated() {
  const schools = await School.find()
  let f = 0, p = 0, r = 0
  for (const sc of schools) {
    const x = extrasByKey.get(key(sc.name, sc.city))
    for (const row of facilityRows(sc.id, [...(sc.facilities ?? [])], x)) {
      await Facility.updateOne({ schoolId: row.schoolId, group: row.group, name: row.name }, { $set: row, $setOnInsert: { id: await Counter.next('facility') } }, { upsert: true }); f++
    }
    const photos = x ? x.photos : [...(sc.image ? [{ url: sc.image, isCover: true, category: 'Cover' as const }] : []), ...(sc.gallery ?? []).map((url) => ({ url, category: 'Campus' as const }))]
    let order = 0
    for (const ph of photos) {
      const doc = { schoolId: sc.id, url: ph.url, caption: ph.caption ?? '', category: ph.category ?? 'Other', isCover: ph.isCover ?? false, sortOrder: order++ }
      await Photo.updateOne({ schoolId: sc.id, url: ph.url }, { $set: doc, $setOnInsert: { id: await Counter.next('photo') } }, { upsert: true }); p++
    }
    for (const rv of x?.reviews ?? []) {
      const doc = { schoolId: sc.id, author: rv.author, role: 'Parent', rating: rv.rating, text: rv.text ?? '', verified: true, helpful: rv.helpful ?? 0, reviewedOn: new Date(rv.on), source: 'Ezyschooling', status: 'published' as const }
      await Review.updateOne({ schoolId: sc.id, author: rv.author, reviewedOn: doc.reviewedOn }, { $set: doc, $setOnInsert: { id: await Counter.next('review') } }, { upsert: true }); r++
    }
  }
  const [cf, cp, cr] = await Promise.all([Facility.findOne().sort({ id: -1 }), Photo.findOne().sort({ id: -1 }), Review.findOne().sort({ id: -1 })])
  await Promise.all([Counter.ensureAtLeast('facility', cf?.id ?? 0), Counter.ensureAtLeast('photo', cp?.id ?? 0), Counter.ensureAtLeast('review', cr?.id ?? 0)])
  console.log(`Related data: ${f} facilities, ${p} photos, ${r} reviews processed. Totals: ${await Facility.countDocuments()} / ${await Photo.countDocuments()} / ${await Review.countDocuments()}`)
}

async function main() {
  await connectDb()
  if (process.argv.includes('--fresh')) {
    await School.deleteMany({})
    await Promise.all([Review.deleteMany({}), Facility.deleteMany({}), Photo.deleteMany({})])
    await Promise.all([Counter.reset('school'), Counter.reset('review'), Counter.reset('facility'), Counter.reset('photo')])
    console.log('Cleared schools collection')
  }

  const scraped = [
    ...BOARDING.map((r) => toFullDoc(r, 'Boarding School', false)),
    ...DELHI_DAY.map((r) => toFullDoc(r, 'Day School', true)),
    ...PUNE_DAY.map((r) => toFullDoc(r, 'Day School', true)),
  ].map((d) => withCurated(overlay(d)))

  // Extra schools that are not already in the scraped lists or curated.json are added as new schools.
  const known = new Set([...scraped.map((x) => key(x.doc.name, x.doc.city)), ...curated.map((c) => key(c.name, c.city))])
  for (const e of EXTRA_SCHOOLS) if (!known.has(key(e.name, e.city))) scraped.push(withCurated(overlay(toExtraDoc(e))))

  // Ezyschooling schools: add the new ones; for schools we already have, fill in the real photos, gallery and views.
  const ezyByKey = new Map<string, Ezy>(EZY_SCHOOLS.map((e) => [key(e.name, e.city), e]))
  for (const e of EZY_SCHOOLS) if (!known.has(key(e.name, e.city))) scraped.push({ doc: toEzyDoc(e) as unknown as Doc, matched: false })

  // Schools from related.data.ts (read from Ezyschooling pages): add the ones we do not have yet.
  for (const n of NEW_SCHOOLS) if (!scraped.some((x) => key(x.doc.name, x.doc.city) === key(n.name, n.city)) && !known.has(key(n.name, n.city))) scraped.push({ doc: toNewDoc(n) as unknown as Doc, matched: false })

  const matchedKeys = new Set(scraped.filter((x) => x.matched).map((x) => key(x.doc.name, x.doc.city)))
  // Curated schools that are not on the scraped pages (e.g. play schools) are added as they are.
  const extras = curated.filter((c) => !matchedKeys.has(key(c.name, c.city))).map((c) => ({ ...c, slug: slugFor(c.name, c.area, c.city) }))

  // Curated ids first (they are fixed), then everything else gets the next free ids.
  const docs: Array<Record<string, unknown> & { slug: string }> = [...scraped.filter((x) => x.matched).map((x) => x.doc), ...extras, ...scraped.filter((x) => !x.matched).map((x) => x.doc)]
  for (const d of docs) {
    const e = ezyByKey.get(key(String(d['name']), String(d['city'])))
    if (e && !('sourceUrl' in d && d['sourceUrl'] === e.url)) {
      d['image'] = d['image'] ?? e.cover
      d['gallery'] = e.gallery ?? []
      d['views'] = e.views
    }
  }
  // Real data read from the school pages wins over the older placeholder values.
  for (const d of docs) {
    const x = extrasByKey.get(key(String(d['name']), String(d['city'])))
    if (x) Object.assign(d, x.school)
  }
  await Counter.ensureAtLeast('school', Math.max(0, ...curated.map((c) => c.id)))

  let created = 0
  let updated = 0
  for (const d of docs) {
    // A curated school keeps its fixed id; if another school already holds that id, move that one to a new id.
    if (typeof d.id === 'number') {
      const clash = await School.findOne({ id: d.id, slug: { $ne: d.slug } })
      if (clash) { clash.id = await Counter.next('school'); await clash.save() }
    }
    const existing = await School.findOne({ slug: d.slug })
    if (existing) {
      existing.set(d)
      await existing.save()
      updated++
    } else {
      await School.create(d) // id, initials, classLevels, feeLabel are filled in by the model
      created++
    }
  }
  const top = await School.findOne().sort({ id: -1 })
  if (top) await Counter.ensureAtLeast('school', top.id)
  await seedRelated()
  console.log(`Seed done: ${created} created, ${updated} updated, ${await School.countDocuments()} total`)
  await disconnectDb()
}

main().catch(async (err) => { console.error(err); await disconnectDb(); process.exit(1) })
