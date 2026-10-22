import { similarSchools } from '@/components/schools/profile'
import type { ApiFacility, ApiReview } from '@/lib/api'
import type { ListedSchool } from '@/components/schools/types'
import { highlightsOf, profileViews } from './extras'

export type Tone = 'blue' | 'green' | 'amber' | 'purple'

export const TONE: Record<Tone, { bg: string; text: string; sub: string }> = {
  blue: { bg: '#e5f2fd', text: '#1a5fb4', sub: '#3b82c4' },
  green: { bg: '#e2f5ec', text: '#17775a', sub: '#2f9a78' },
  amber: { bg: '#fdf3d5', text: '#9a5b07', sub: '#b9771c' },
  purple: { bg: '#ece8fb', text: '#5b3fc4', sub: '#7d63d6' },
}

export interface ApplyStats { lastHour: number; last24: number; month: number; year: number }
export interface Language { name: string; color: string }
export interface AdmissionRow { cls: string; session: string; applyBy: string; open: boolean; fee: string }

const THIS_YEAR = new Date().getFullYear()

/** Founding years. Schools not listed here simply omit "Since ...". */
const FOUNDED: Readonly<Record<number, number>> = { 1: 1869, 2: 1845, 3: 1937, 4: 1935, 5: 1999, 6: 1984, 7: 1875 }

/** Sample numbers for the "Parents are applying" strip: replace with real analytics. */
const KNOWN_STATS: Readonly<Record<number, { views: string; apply: ApplyStats }>> = {
  3: { views: '31.0K', apply: { lastHour: 4, last24: 35, month: 809, year: 8236 } },
}

function seeded(id: number, salt: number): number {
  return ((id * 9301 + salt * 49297) % 233280) / 233280
}

const inr = new Intl.NumberFormat('en-IN')
export const formatINR = (n: number): string => `₹${inr.format(n)}`

export function annualFee(s: ListedSchool): string {
  if (s.feeMax === 0) return 'On request'
  return s.feeMin === s.feeMax ? formatINR(s.feeMax) : `${formatINR(s.feeMin)} – ${formatINR(s.feeMax)}`
}

const CLASS_ORDER: readonly string[] = ['Toddler', 'Pre Nursery', 'Nursery', 'LKG', 'UKG', ...Array.from({ length: 12 }, (_, i) => `Class ${i + 1}`)]

function toClass(token: string): string {
  const t = token.trim()
  if (/^\d+$/.test(t)) return `Class ${t}`
  return CLASS_ORDER.find((c) => c.toLowerCase() === t.toLowerCase()) ?? t
}

/** "4 - 12" -> Class 4 ... Class 12, "Nursery - 12" -> Nursery, LKG, UKG, Class 1 ... */
export function classRange(label: string): string[] {
  if (label.trim() === '') return []
  const [a, b] = label.split(/\s*[-–]\s*/)
  const from = CLASS_ORDER.indexOf(toClass(a ?? ''))
  const to = CLASS_ORDER.indexOf(toClass(b ?? ''))
  return from >= 0 && to >= from ? CLASS_ORDER.slice(from, to + 1) : [label]
}

export const SESSIONS = ['2026-2027', '2027-2028'] as const

export function admissionRows(s: ListedSchool, session: string): AdmissionRow[] {
  if (s.classFees && s.classFees.length > 0) {  // real rows typed in the admin panel
    return s.classFees.filter((f) => f.session === session)
      .map((f) => ({ cls: f.cls, session, applyBy: f.applyBy || 'Not disclosed', open: f.open, fee: formatINR(f.annualFee) }))
  }
  const open = s.admissionsOpen && session === '2027-2028'
  return classRange(s.classes).map((cls) => ({ cls, session, applyBy: 'Not disclosed', open, fee: '₹0' }))
}

const LEVEL_TONE: readonly [prefix: string, tone: Tone][] = [['Primary', 'blue'], ['Middle', 'green'], ['Secondary', 'amber'], ['Senior', 'purple'], ['Pre', 'blue']]
export const levelTone = (label: string): Tone => LEVEL_TONE.find(([p]) => label.startsWith(p))?.[1] ?? 'blue'

const LANG_COLORS = ['#2f3fc4', '#0f9d8a', '#f08a1c', '#8b5cf6'] as const

export interface SchoolProfile {
  founded: number | null
  views: string
  apply: ApplyStats
  annualFee: string
  applicationFee: string
  highlights: string[]
  languages: Language[]
  languageNote: string
  logoGradient: string
  typeLabel: string
  metaBoard: string
  facilities: readonly { name: string; text: string }[]
  faqs: readonly { q: string; a: string }[]
}

const LOGO_GRADIENTS = [
  'from-[#1b1f7a] to-[#2a35c9]', 'from-[#0f766e] to-[#14b8a6]', 'from-[#4c1d95] to-[#a21caf]',
  'from-[#9a3412] to-[#f59e0b]', 'from-[#1e3a8a] to-[#0ea5e9]', 'from-[#831843] to-[#e11d48]',
] as const

const FACILITY_TEXT: Readonly<Record<string, string>> = {
  Hostel: 'Residential hostel with supervised day-to-day care.',
  Sports: 'Playing fields and coaching across popular sports.',
  Library: 'Library with reading space for every class level.',
  Labs: 'Science and computer labs for hands-on learning.',
  'Swimming pool': 'Swimming pool with trained coaches.',
  Robotics: 'Robotics and technology programmes.',
  'Play area': 'Safe, supervised play spaces for young children.',
}

export function buildProfile(s: ListedSchool): SchoolProfile {
  const founded = s.founded ?? FOUNDED[s.id] ?? null
  const known = KNOWN_STATS[s.id]
  const views = known?.views ?? profileViews(s)
  const apply = known?.apply ?? {
    lastHour: Math.round(1 + seeded(s.id, 2) * 8),
    last24: Math.round(10 + seeded(s.id, 3) * 60),
    month: Math.round(200 + seeded(s.id, 4) * 900),
    year: Math.round(2000 + seeded(s.id, 5) * 8000),
  }

  const highlights = [
    ...highlightsOf(s),
    ...(s.boards.length > 0 ? [`${s.boards.join(', ')} affiliated`] : []),
    s.gender,
    s.classes,
    ...(founded ? [`${THIS_YEAR - founded} years of teaching (since ${founded})`] : []),
    ...(s.international ? ['International curriculum'] : []),
  ]

  const names = s.languages && s.languages.length > 0 ? [...s.languages] : s.type === 'Play School' ? ['English', 'Hindi'] : ['English', 'Hindi', 'Sanskrit']
  const boardText = s.boards[0] ?? s.type
  const facilityNames = [...new Set([...s.facilities, ...(s.hostel ? ['Hostel'] : [])])]

  return {
    founded,
    views,
    apply,
    annualFee: annualFee(s),
    applicationFee: formatINR(s.applicationFee ?? 0),
    highlights,
    languages: names.map((name, i) => ({ name, color: LANG_COLORS[i % LANG_COLORS.length] ?? '#2f3fc4' })),
    languageNote: s.languages && s.languages.length > 0 ? 'Languages taught, as listed by the school.' : `Typical for ${boardText} schools. Confirm the language options with the school.`,
    logoGradient: LOGO_GRADIENTS[s.id % LOGO_GRADIENTS.length] ?? LOGO_GRADIENTS[0],
    typeLabel: s.type === 'Boarding School' ? 'Boarding' : s.type === 'Day School' ? 'Day school' : 'Play school',
    metaBoard: s.boards.length > 0 ? s.boards.join(', ') : s.type === 'Play School' ? 'Play-based' : 'Not disclosed',
    facilities: facilityNames.map((name) => ({ name, text: FACILITY_TEXT[name] ?? `${name} available on campus.` })),
    faqs: buildFaqs(s),
  }
}

/* ---------------- Admissions extras ---------------- */

export interface AgeRow { cls: string; minAge: string; asOn: string }
/** Age rules are the same for every school until a school publishes its own. */
export function ageCriteria(s: ListedSchool): { rows: AgeRow[]; asOn: string } {
  const typed = (s.classFees ?? []).filter((f) => f.minAge)
  if (typed.length > 0) {  // age rules typed in the admin panel (first row per class wins)
    const seen = new Set<string>()
    const rows = typed.filter((f) => !seen.has(f.cls) && seen.add(f.cls)).map((f) => ({ cls: f.cls, minAge: f.minAge, asOn: f.ageAsOn || '' }))
    return { asOn: rows[0]?.asOn ?? '', rows }
  }
  const year = Number.parseInt(s.session, 10) || THIS_YEAR
  const asOn = `31 March ${year}`
  return {
    asOn,
    rows: [
      { cls: 'Nursery', minAge: '3 years and above', asOn },
      { cls: 'KG', minAge: '4 years and above', asOn },
      { cls: 'Class 1', minAge: '5 years and above', asOn },
    ],
  }
}

export const ADMISSION_STEPS: readonly string[] = [
  'Fill the admission form online and pay the application fee.',
  'The school shortlists by test, interview, merit or lottery and tells you the date.',
  'If admitted, pay the admission fee and submit the admission form.',
  'The school verifies and enrols your child.',
]

export interface DocumentItem { name: string; tag?: string }
export const DOCUMENTS: { required: DocumentItem[]; optional: DocumentItem[] } = {
  required: [
    { name: "Applicant's Birth Certificate" }, { name: "Applicant's Address Proof" },
    { name: "Applicant's Photo" }, { name: "Parent/Guardian's Photo" },
  ],
  optional: [
    { name: 'Last School Details', tag: 'If applicable' }, { name: 'Report Card', tag: 'Optional' },
    { name: 'Caste Category Certificate', tag: 'Optional' }, { name: 'Medical Certificate', tag: 'Optional' },
  ],
}

/* ---------------- Fee structure ---------------- */

export interface FeeRow { cls: string; monthly: number; yearly: number }
export interface FeeGroup { label: string; rows: FeeRow[] }

const PRE_PRIMARY: readonly string[] = ['Toddler', 'Pre Nursery', 'Nursery', 'LKG', 'UKG']
function groupLabel(cls: string): string {
  if (PRE_PRIMARY.includes(cls)) return 'Pre-primary (Toddler to UKG)'
  const n = Number.parseInt(cls.replace('Class ', ''), 10)
  if (Number.isNaN(n)) return 'All classes'
  if (n <= 5) return 'Primary (Classes 1 to 5)'
  if (n <= 8) return 'Middle (Classes 6 to 8)'
  if (n <= 10) return 'Secondary (Classes 9 to 10)'
  return 'Senior secondary (Classes 11 to 12)'
}

const monthlyOf = (yearly: number): number => Math.round(yearly / 12 / 10) * 10

/** One row per class. A fee range is spread evenly from the first class to the last. */
export function feeGroups(s: ListedSchool, session = '2027-2028'): FeeGroup[] {
  const typed = (s.classFees ?? []).filter((f) => f.session === session)
  if (typed.length > 0) {  // class-wise fees typed in the admin panel
    const out: FeeGroup[] = []
    for (const f of typed) {
      const label = groupLabel(f.cls)
      let group = out.find((g) => g.label === label)
      if (!group) { group = { label, rows: [] }; out.push(group) }
      group.rows.push({ cls: f.cls, yearly: f.annualFee, monthly: f.monthlyFee > 0 ? f.monthlyFee : monthlyOf(f.annualFee) })
    }
    return out
  }
  const classes = classRange(s.classes)
  const groups: FeeGroup[] = []
  classes.forEach((cls, i) => {
    const yearly = s.feeMax === 0 ? 0
      : s.feeMin === s.feeMax || classes.length === 1 ? s.feeMax
      : Math.round((s.feeMin + ((s.feeMax - s.feeMin) * i) / (classes.length - 1)) / 1000) * 1000
    const label = groupLabel(cls)
    let group = groups.find((g) => g.label === label)
    if (!group) { group = { label, rows: [] }; groups.push(group) }
    group.rows.push({ cls, yearly, monthly: monthlyOf(yearly) })
  })
  return groups
}

export function feeSummary(s: ListedSchool): { monthly: string; yearly: string; classes: number } {
  const onRequest = s.feeMax === 0
  const m = (y: number) => (onRequest ? 'On request' : formatINR(monthlyOf(y)))
  return {
    monthly: s.feeMin === s.feeMax ? m(s.feeMax) : `${m(s.feeMin)} – ${m(s.feeMax)}`,
    yearly: annualFee(s),
    classes: classRange(s.classes).length,
  }
}

/* ---------------- Facilities ---------------- */

export interface FacilityItem { name: string; icon: string | null; description?: string; available?: boolean }
export interface FacilityGroup { title: string; items: FacilityItem[] }

const GROUP_ORDER = ['Sports & fitness', 'Arts, clubs & activities', 'Hostel & meals', 'Other facilities'] as const

/** Tag on the listing -> group and the items it stands for. */
const FACILITY_MAP: Readonly<Record<string, readonly [group: (typeof GROUP_ORDER)[number], items: readonly FacilityItem[]]>> = {
  Sports: ['Sports & fitness', [{ name: 'Sports ground', icon: '⚽' }]],
  'Swimming pool': ['Sports & fitness', [{ name: 'Swimming pool', icon: '🏊' }]],
  Hostel: ['Hostel & meals', [{ name: 'Hostel', icon: '🏠' }, { name: 'Mess / meals', icon: '🍽️' }]],
  Library: ['Other facilities', [{ name: 'Library', icon: null }]],
  Labs: ['Other facilities', [{ name: 'Science & computer labs', icon: null }]],
  Robotics: ['Other facilities', [{ name: 'Robotics programme', icon: null }]],
  'Play area': ['Other facilities', [{ name: 'Play area', icon: null }]],
}

/** Detailed lists for schools that have shared them. Everyone else is built from the listing tags. */
const FACILITY_DETAIL: Readonly<Record<number, readonly FacilityGroup[]>> = {
  3: [
    { title: 'Sports & fitness', items: [{ name: 'Cricket', icon: '🏏' }, { name: 'Football', icon: '⚽' }, { name: 'Swimming pool', icon: '🏊' }] },
    { title: 'Arts, clubs & activities', items: [{ name: 'MUN & debate', icon: null }, { name: 'Music & dance', icon: '🎨' }] },
    { title: 'Hostel & meals', items: [{ name: 'Hostel', icon: '🏠' }, { name: 'Mess / meals', icon: '🍽️' }] },
    { title: 'Other facilities', items: [{ name: 'Leadership programmes', icon: null }, { name: 'NCC training', icon: null }] },
  ],
}

/** Emoji for the facility names we know; everything else gets a check mark. */
const FACILITY_ICON: Readonly<Record<string, string>> = {
  'Swimming Pool': '🏊', Gym: '🏋️', Yoga: '🧘', Karate: '🥋', Taekwondo: '🥋', Skating: '⛸️', 'Horse Riding': '🐎', 'Outdoor Sports': '⚽', 'Indoor Sports': '♟️',
  'Boys Hostel': '🏠', 'Girls Hostel': '🏠', Meals: '🍽️', Transportation: '🚌', Wifi: '📶', 'Smart Classes': '🖥️', CCTV: '📹', 'Medical Room': '🩺',
  Music: '🎵', Dance: '💃', Drama: '🎭', 'Art and Craft': '🎨', 'Robotics Lab': '🤖', 'Science Lab': '🔬', 'Computer Lab': '💻', 'Language Lab': '🗣️',
  'Library/Reading Room': '📚', Playground: '🛝', 'Cafeteria/Canteen': '🍴', 'Auditorium/Media Room': '🎤',
}

/** Facilities saved in the database (Facility collection), grouped the way Ezyschooling groups them. */
export function facilityGroupsFromDb(rows: readonly ApiFacility[]): FacilityGroup[] {
  const groups = new Map<string, FacilityItem[]>()
  for (const r of rows) {
    const list = groups.get(r.group) ?? []
    list.push({ name: r.name, icon: r.icon ?? FACILITY_ICON[r.name] ?? null, available: r.available, ...(r.description ? { description: r.description } : {}) })
    groups.set(r.group, list)
  }
  return [...groups].map(([title, items]) => ({ title, items }))
}

export function facilityGroups(s: ListedSchool): FacilityGroup[] {
  const detail = FACILITY_DETAIL[s.id]
  if (detail) return detail.map((g) => ({ title: g.title, items: [...g.items] }))
  const tags = [...new Set([...s.facilities, ...(s.hostel ? ['Hostel'] : [])])]
  const groups = new Map<string, FacilityItem[]>()
  for (const tag of tags) {
    const entry: readonly [string, readonly FacilityItem[]] = FACILITY_MAP[tag] ?? ['Other facilities', [{ name: tag, icon: null }]]
    const [group, items] = entry
    const have = groups.get(group) ?? []
    groups.set(group, [...have, ...items.filter((i) => !have.some((x) => x.name === i.name))])
  }
  return GROUP_ORDER.filter((g) => groups.has(g)).map((title) => ({ title, items: groups.get(title) ?? [] }))
}

/* ---------------- Reviews ---------------- */

export type Sentiment = 'good' | 'average' | 'bad'
export interface Review { id: string; who: string; rating: number; when: string; text: string; sample: boolean; color: string; topic?: string }

const REVIEW_COLORS = ['#2f7f9a', '#5b3fc4', '#a8772a', '#9b2c55', '#2a8a5b'] as const
const fmtDate = (iso: string): string => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

/** A review saved in the database -> the shape the Reviews section draws. */
export function reviewFromDb(r: ApiReview, i: number): Review {
  return { id: `db${r.id}`, who: r.author, rating: r.rating, when: fmtDate(r.reviewedOn), text: r.text ?? '', sample: false, color: REVIEW_COLORS[i % REVIEW_COLORS.length] ?? '#2f7f9a', ...(r.title ? { topic: r.title } : {}) }
}

export const sentimentOf = (rating: number): Sentiment => (rating >= 4 ? 'good' : rating >= 3 ? 'average' : 'bad')

/** Placeholder reviews, labelled "Sample" on screen until real parent reviews exist. */
export const SAMPLE_REVIEWS: readonly Review[] = [
  { id: 's1', who: 'Parent of a Class 3 student', rating: 5, when: '2 months ago', color: '#2f7f9a', sample: true, text: 'Teachers are caring and the campus feels safe. My child enjoys the activities and has improved a lot this year.' },
  { id: 's2', who: 'Parent of a Class 6 student', rating: 4, when: '4 months ago', color: '#5b3fc4', sample: true, text: 'Good academics and regular communication. Transport and canteen could be better, but overall a good experience.' },
  { id: 's3', who: 'Parent of a Nursery student', rating: 3, when: '6 months ago', color: '#a8772a', sample: true, text: 'A decent school. Fees are on the higher side and the homework load for young children feels a bit heavy.' },
  { id: 's4', who: 'Parent of a Class 9 student', rating: 2, when: '8 months ago', color: '#9b2c55', sample: true, text: 'Communication from the office was slow and the admission process took longer than we expected.' },
]

export const ratingWord = (r: number): string => (r >= 4.5 ? 'Excellent' : r >= 4 ? 'Very good' : r >= 3 ? 'Good' : 'Fair')

/** Facilities a parent can rate (keys match RATING_KEYS in backend/src/models/Review.ts). Add one here and in the backend to get a new row. */
export const RATING_PARAMS: readonly [key: string, label: string][] = [
  ['campus', 'College campus'], ['classrooms', 'Classrooms'], ['library', 'Library'], ['labs', 'Labs'],
  ['sports', 'Sports'], ['food', 'Food & canteen'], ['hostel', 'Hostel'], ['transport', 'Transport'],
  ['safety', 'Safety'], ['hygiene', 'Hygiene'], ['academics', 'Academics'], ['teachers', 'Teachers'],
  ['extracurriculars', 'Extracurriculars'], ['communication', 'Communication'], ['infrastructure', 'Infrastructure'], ['valueForMoney', 'Value for Money'],
]
const PARAM_LABELS = RATING_PARAMS
/** Parameter bars from real ratings (school.ratingParameters or review averages). Empty when there are none. */
export function parameterScores(params: Readonly<Record<string, number>> | undefined): [label: string, score: number][] {
  if (!params) return []
  return PARAM_LABELS.flatMap(([k, label]) => (typeof params[k] === 'number' ? [[label, params[k] as number] as [string, number]] : []))
}

/** Category scores follow the overall rating; infrastructure and safety sit a little lower. */
export function categoryScores(rating: number): readonly [label: string, score: number][] {
  const clamp = (n: number) => Math.min(5, Math.max(1, Math.round(n * 10) / 10))
  return [
    ['Academics', clamp(rating)], ['Teachers', clamp(rating)], ['Infrastructure', clamp(rating - 0.3)],
    ['Safety', clamp(rating - 0.3)], ['Sports & activities', clamp(rating)], ['Value for money', clamp(rating)],
  ]
}

/* ---------------- Resources, related schools, FAQs ---------------- */

const BOARD_SITES: Readonly<Record<string, string>> = {
  CBSE: 'https://www.cbse.gov.in', ICSE: 'https://www.cisce.org', ISC: 'https://www.cisce.org',
  IB: 'https://www.ibo.org', IGCSE: 'https://www.cambridgeinternational.org', Cambridge: 'https://www.cambridgeinternational.org',
}

export function boardResource(s: ListedSchool): { title: string; href: string | null } {
  const board = s.boards[0]
  return { title: board ? `${board} Syllabus & Curriculum` : 'Syllabus & Curriculum', href: board ? BOARD_SITES[board] ?? null : null }
}

/** Schools to compare: same type and city first. */
export const similarTo = (schools: readonly ListedSchool[], s: ListedSchool): ListedSchool[] => similarSchools(schools, s, 8)

/** Other schools parents looked at, kept stable per school and different from the similar list. */
export function parentsAlsoApplied(schools: readonly ListedSchool[], s: ListedSchool): ListedSchool[] {
  const skip = new Set([s.id, ...similarTo(schools, s).map((x) => x.id)])
  return schools.filter((x) => !skip.has(x.id)).sort((a, b) => seeded(s.id, a.id) - seeded(s.id, b.id)).slice(0, 9)
}

const TILE_GRADIENTS = [
  'from-[#1f5f86] to-[#2c4aa8]', 'from-[#1f7a4d] to-[#2a9d8f]', 'from-[#5b4a22] to-[#a3a32a]',
  'from-[#256d4f] to-[#1f9d78]', 'from-[#2a5d8f] to-[#3b49b5]',
] as const
export const tileGradient = (id: number): string => TILE_GRADIENTS[id % TILE_GRADIENTS.length] ?? TILE_GRADIENTS[0]

function buildFaqs(s: ListedSchool): readonly { q: string; a: string }[] {
  const boarding = s.type === 'Boarding School'
  const faqs: { q: string; a: string }[] = [
    { q: `What are the fees at ${s.name}?`, a: s.feeMax === 0 ? 'The school shares its fee structure on request. Use the Fee Structure section to ask for it.' : `The yearly fee is about ${annualFee(s)} for the ${s.session} session. The Fee Structure section shows each class; please confirm the latest figures with the school.` },
    { q: `How can I apply to ${s.name}?`, a: 'Use the Admissions section on this page to enquire about a class, or press Apply now. The school will guide you through forms, documents and dates.' },
    { q: `Which board does ${s.name} follow?`, a: s.boards.length > 0 ? `The school follows ${s.boards.join(', ')}.` : 'The school does not follow a formal board; it is an early-learning centre.' },
    { q: `Is ${s.name} co-ed?`, a: s.gender === 'Co-ed' ? 'Yes, the school is co-educational.' : `No. It is a ${s.gender === 'Boys' ? "boys'" : "girls'"} school.` },
    { q: `Does ${s.name} have a hostel?`, a: s.hostel ? 'Yes, the school has a hostel. Ask the school about seat availability and hostel fees.' : 'The school does not list a hostel. Please confirm with the school.' },
    { q: 'What is the student-teacher ratio?', a: 'The school has not published its student-teacher ratio here. Please ask the school when you enquire or visit.' },
    { q: 'What documents are needed?', a: "Usually the applicant's birth certificate and address proof, plus photos of the applicant and parent or guardian. The Admissions section lists the full set." },
    { q: 'When do admissions open?', a: s.admissionsOpen ? `Admissions are open for the ${s.session} session. The Admissions section shows the status of each class.` : 'Admissions are currently closed. Use Notify me in the Admissions section to hear when they reopen.' },
  ]
  if (boarding) {
    faqs.push(
      { q: 'What is the admission process for boarding schools?', a: 'Boarding admissions usually involve an application form, an entrance test or interview, and document checks before a seat is confirmed. Dates differ by school.' },
      { q: 'Which documents are needed for boarding admission?', a: "Along with the usual documents, boarding schools often ask for a medical certificate and the previous school's records." },
    )
  }
  return faqs
}
