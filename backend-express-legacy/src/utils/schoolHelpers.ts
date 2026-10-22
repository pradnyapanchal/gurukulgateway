/** Helpers that derive the display fields the frontend expects (see components/schools/types.ts). */

const CLASS_ORDER = ['Toddler', 'Pre Nursery', 'Nursery', 'LKG', 'UKG', ...Array.from({ length: 12 }, (_, i) => `Class ${i + 1}`)]

export const LEVELS = {
  pre: 'Pre-primary', primary: 'Primary (1-5)', middle: 'Middle (6-8)',
  secondary: 'Secondary (9-10)', senior: 'Senior secondary (11-12)',
} as const

function classIndex(token: string): number {
  const t = token.trim()
  const name = /^\d+$/.test(t) ? `Class ${t}` : t
  return CLASS_ORDER.findIndex((c) => c.toLowerCase() === name.toLowerCase())
}

/** "Nursery - 12" -> ['Pre-primary', 'Primary (1-5)', ...] */
export function classLevelsFor(classes: string): string[] {
  const [a, b] = classes.split(/\s*[-–]\s*/)
  const from = classIndex(a ?? '')
  const to = classIndex(b ?? '')
  if (from < 0 || to < from) return []
  const levels = new Set<string>()
  for (let i = from; i <= to; i++) {
    if (i <= 4) levels.add(LEVELS.pre)
    else if (i <= 9) levels.add(LEVELS.primary)
    else if (i <= 12) levels.add(LEVELS.middle)
    else if (i <= 14) levels.add(LEVELS.secondary)
    else levels.add(LEVELS.senior)
  }
  return [...levels]
}

export function initialsFor(name: string): string {
  const words = name.replace(/[^A-Za-z0-9' ]/g, ' ').split(/\s+/).filter((w) => w && !/^(the|of|and)$/i.test(w))
  return (words.slice(0, 2).map((w) => w[0]).join('') || name.slice(0, 2)).toUpperCase()
}

export function slugify(text: string): string {
  return text.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

/** name + area + city, skipping the area when it is the same as the city. */
export function slugFor(name: string, area: string | undefined, city: string): string {
  const a = area && area.toLowerCase() !== city.toLowerCase() ? area : ''
  return slugify([name, a, city].filter(Boolean).join(' '))
}

function short(n: number): string {
  if (n >= 1000) return `${Number((n / 1000).toFixed(2))}K`
  return String(n)
}

/** Annual fee range in rupees -> "₹97.79K – 254K". 0 means "not disclosed". */
export function feeLabelFor(min: number, max: number): string {
  if (max === 0) return 'On request'
  return min === max ? `₹${short(max)}` : `₹${short(min)} – ${short(max)}`
}
