export interface ThemeOption {
  id: string
  name: string
  desc: string
  bg: string
  card: string
  accent: string
  accentDark: string
  accentSoft: string
  ink: string
  line: string
  side: string
  side2: string
  tag: string
}

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'executive-light',
    name: 'Executive Light',
    desc: 'Crisp corporate workspace with high-contrast slate surfaces and royal sapphire accents.',
    bg: '#f4f6fa',
    card: '#ffffff',
    accent: '#2563eb',
    accentDark: '#1d4ed8',
    accentSoft: '#eff6ff',
    ink: '#0f172a',
    line: '#cbd5e1',
    side: '#0f172a',
    side2: '#1e293b',
    tag: 'Default Corporate',
  },
  {
    id: 'cool-sky-slate',
    name: 'Cool Sky Slate',
    desc: 'Airy cool-sky porcelain atmosphere with oceanic cerulean accents and crystal contrast.',
    bg: '#e6eff8',
    card: '#ffffff',
    accent: '#0284c7',
    accentDark: '#0369a1',
    accentSoft: '#e0f2fe',
    ink: '#082f49',
    line: '#bae6fd',
    side: '#0c223d',
    side2: '#143763',
    tag: 'Sky Modern',
  },
  {
    id: 'warm-ivory',
    name: 'Warm Heritage Ivory',
    desc: 'Noticeably warm parchment cream background with amber gold and bronze accents.',
    bg: '#fef7e8',
    card: '#ffffff',
    accent: '#d97706',
    accentDark: '#b45309',
    accentSoft: '#fef3c7',
    ink: '#451a03',
    line: '#fde68a',
    side: '#271708',
    side2: '#3d250d',
    tag: 'Warm Ivory',
  },
  {
    id: 'royal-lavender',
    name: 'Royal Lavender & Lilac',
    desc: 'Delicate soft lavender pearl background with vibrant royal amethyst purple highlights.',
    bg: '#f5eeff',
    card: '#ffffff',
    accent: '#7c3aed',
    accentDark: '#6d28d9',
    accentSoft: '#f3e8ff',
    ink: '#2e1065',
    line: '#e9d5ff',
    side: '#1e0d36',
    side2: '#32155c',
    tag: 'Lavender Bloom',
  },
  {
    id: 'sage-mint',
    name: 'Fresh Sage & Emerald',
    desc: 'Crisp botanical mint atmosphere with deep emerald green typography and accents.',
    bg: '#eaf7ef',
    card: '#ffffff',
    accent: '#059669',
    accentDark: '#047857',
    accentSoft: '#ecfdf5',
    ink: '#022c22',
    line: '#a7f3d0',
    side: '#09261c',
    side2: '#133e2f',
    tag: 'Clean Sage',
  },
  {
    id: 'peach-coral',
    name: 'Peach Coral & Rose',
    desc: 'Lively warm peach-rose porcelain with vibrant coral highlights.',
    bg: '#fff1f2',
    card: '#ffffff',
    accent: '#f43f5e',
    accentDark: '#e11d48',
    accentSoft: '#ffe4e6',
    ink: '#4c0519',
    line: '#fecdd3',
    side: '#2d0711',
    side2: '#4a0e1e',
    tag: 'Peach Coral',
  },
  {
    id: 'tuscan-sandalwood',
    name: 'Tuscan Sandalwood & Earth',
    desc: 'Rich earthy sandalwood and warm terracotta cream with amber-brown accents.',
    bg: '#faf0ea',
    card: '#ffffff',
    accent: '#c2410c',
    accentDark: '#9a3412',
    accentSoft: '#ffedd5',
    ink: '#431407',
    line: '#fed7aa',
    side: '#2b0e06',
    side2: '#46190c',
    tag: 'Tuscan Earth',
  },
  {
    id: 'midnight-navy',
    name: 'Midnight Navy Studio',
    desc: 'Deep midnight navy console workspace with electric sapphire accents.',
    bg: '#080f21',
    card: '#101c38',
    accent: '#38bdf8',
    accentDark: '#0ea5e9',
    accentSoft: '#0f2942',
    ink: '#f8fafc',
    line: '#1e3056',
    side: '#050a16',
    side2: '#0b1429',
    tag: 'Dark Executive',
  },
]

export function getThemeById(id: string): ThemeOption {
  // Aliases for backwards compatibility with earlier IDs
  const aliasMap: Record<string, string> = {
    'slate-charcoal': 'cool-sky-slate',
    'slate-obsidian': 'cool-sky-slate',
    'warm-indigo': 'warm-ivory',
    'royal-navy': 'warm-ivory',
    'plum-amethyst': 'royal-lavender',
    'forest-slate': 'sage-mint',
    'emerald-twilight': 'sage-mint',
    'navy-coral': 'peach-coral',
    'executive-navy': 'peach-coral',
    'tuscan-brown': 'tuscan-sandalwood',
    'executive-dark': 'midnight-navy',
  }
  const resolved = aliasMap[id] || id
  return THEME_OPTIONS.find((t) => t.id === resolved) ?? THEME_OPTIONS[0]!
}

export function applyThemeToDom(
  theme: ThemeOption,
  overrides?: {
    bg?: string | undefined
    card?: string | undefined
    ink?: string | undefined
    line?: string | undefined
    primary?: string | undefined
  }
) {
  if (typeof document === 'undefined') return
  const root = document.documentElement

  root.style.setProperty('--ad-bg', overrides?.bg || theme.bg)
  root.style.setProperty('--ad-card', overrides?.card || theme.card)
  root.style.setProperty('--ad-ink', overrides?.ink || theme.ink)
  root.style.setProperty('--ad-line', overrides?.line || theme.line)
  root.style.setProperty('--ad-primary', overrides?.primary || theme.accent)
  root.style.setProperty('--ad-primary-dark', overrides?.primary || theme.accentDark)
  root.style.setProperty('--ad-primary-soft', theme.accentSoft)
  root.style.setProperty('--ad-side', theme.side)
  root.style.setProperty('--ad-side-2', theme.side2)

  root.setAttribute('data-admin-theme', theme.id)
  document.querySelectorAll('[data-admin-theme]').forEach((el) => el.setAttribute('data-admin-theme', theme.id))
}
