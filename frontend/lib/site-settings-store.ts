/**
 * Unified store for Site Settings, Footer details, Legal pages, FAQs,
 * and Visitor Counselling Prompt settings.
 */

export interface FooterContact {
  phone: string
  email: string
  address: [string, string]
  socials: {
    facebook: string
    instagram: string
    youtube: string
    linkedin: string
    twitter: string
  }
}

export interface LegalPageContent {
  slug: 'privacy' | 'terms' | 'refund'
  title: string
  lastUpdated: string
  sections: Array<{ title: string; content: string }>
}

export interface FaqItem {
  id: string
  question: string
  answer: string
  category: string
  order: number
}

export interface RegisterPromptConfig {
  enabled: boolean
  heading: string
  subheading: string
  delaySeconds: number
  primaryBtnText: string
  secondaryBtnText: string
  showOnMobile: boolean
}

export interface ContentLimitsConfig {
  homepageVideoLimit: number
  homepageNewsLimit: number
  homepageStoriesLimit: number
}

export interface AboutBesideFaqContent {
  eyebrow: string
  title: string
  p1: string
  p2: string
  p3: string
}

export interface HomepageImagesConfig {
  counsellingImageUrl: string
  aboutImageUrl?: string
}

export interface UnansweredFaqQuery {
  id: string
  query: string
  count: number
  lastAskedAt: string
  status: 'pending' | 'resolved'
}

export interface AdmissionStepItem {
  step: string
  title: string
  desc: string
  icon?: string
}

export interface AdmissionProcessContent {
  eyebrow: string
  title: string
  subtitle: string
  steps: AdmissionStepItem[]
}

export interface OurStoryContent {
  wallpaperUrl: string
  eyebrow: string
  title: string
  titleHighlight: string
  subtitle: string
  primaryBtnText: string
  primaryBtnHref: string
  secondaryBtnText: string
  secondaryBtnHref: string
  statsMode?: 'automatic' | 'manual'
  stats: Array<{ value: string; label: string; note: string }>
  pillars: Array<{ icon: string; title: string; desc: string; href: string; linkText: string }>
}

export function getAutomaticPlatformStats(): Array<{ value: string; label: string; note: string }> {
  let verifiedCampusesCount = 1440
  let inquiriesCount = 50000
  let statesCount = 28

  if (typeof window !== 'undefined') {
    try {
      const regRaw = localStorage.getItem('school_registrations')
      if (regRaw) {
        const parsed = JSON.parse(regRaw)
        if (Array.isArray(parsed)) verifiedCampusesCount += parsed.length
      }
      const leadsRaw = localStorage.getItem('portal_leads')
      if (leadsRaw) {
        const parsed = JSON.parse(leadsRaw)
        if (Array.isArray(parsed)) inquiriesCount += parsed.length * 15
      }
      const schoolListRaw = localStorage.getItem('schools')
      if (schoolListRaw) {
        const parsed = JSON.parse(schoolListRaw)
        if (Array.isArray(parsed) && parsed.length > 0) {
          verifiedCampusesCount = Math.max(verifiedCampusesCount, parsed.length)
        }
      }
    } catch {}
  }

  return [
    { value: `${verifiedCampusesCount.toLocaleString('en-IN')}+`, label: 'Verified Campuses', note: 'Across Boarding, Day & Play' },
    { value: `${statesCount}`, label: 'Indian States Covered', note: 'From Dehradun to Ooty' },
    { value: `${inquiriesCount.toLocaleString('en-IN')}+`, label: 'Families Guided', note: 'Objective parent advisory' },
    { value: '100%', label: 'Neutral Scoring', note: 'Strict anti-sponsorship policy' },
  ]
}

export const DEFAULT_OUR_STORY: OurStoryContent = {
  wallpaperUrl: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=2000&q=80',
  eyebrow: 'Empowering Families & Institutions Across India',
  title: 'Your Trusted Path to the',
  titleHighlight: 'Right School Education',
  subtitle:
    'GurukulGateway was founded with a single mission: to replace confusing school marketing with verified facts, honest fee structures, and transparent rankings for boarding, day, and play schools across India.',
  primaryBtnText: 'Explore Top Ranked Schools →',
  primaryBtnHref: '/top-schools',
  secondaryBtnText: '',
  secondaryBtnHref: '',
  statsMode: 'automatic',
  stats: [
    { value: '1,440+', label: 'Verified Campuses', note: 'Across Boarding, Day & Play' },
    { value: '28', label: 'Indian States Covered', note: 'From Dehradun to Ooty' },
    { value: '50,000+', label: 'Families Guided', note: 'Objective parent advisory' },
    { value: '100%', label: 'Neutral Scoring', note: 'Strict anti-sponsorship policy' },
  ],
  pillars: [
    {
      icon: '🗺️',
      title: 'Step-by-Step Admission Process',
      desc: 'Transparent, structured admission roadmap helping parents seamlessly navigate campus shortlisting, entrance assessments, document checklists, and seat confirmations with zero confusion.',
      href: '/admissions/process',
      linkText: 'View Admission Roadmap →',
    },
    {
      icon: '🏫',
      title: 'Curated School Exploration',
      desc: 'Explore India’s premier residential campuses, day schools, and early childhood centers filtered by authentic curriculum, fee structure, boarding facilities, and extracurricular excellence.',
      href: '/top-schools',
      linkText: 'Explore Top Ranked Schools →',
    },
    {
      icon: '👨‍🏫',
      title: 'Zero-Pressure Academic Counselling',
      desc: 'Our academic counsellors provide objective, child-centric advice tailored to boarding preferences, individual learning styles, pastoral safety, and realistic family budgets. Never driven by school commissions.',
      href: '/counselling',
      linkText: 'Book Free Counselling →',
    },
    {
      icon: '🤝',
      title: 'Direct Institution Admissions Connect',
      desc: 'We cut out middlemen and call center brokers. Parents can call or message official admissions desks directly, connect directly with admission coordinators, and track their application progress with zero hidden fees.',
      href: '/admissions',
      linkText: 'Admissions Desk Hub →',
    },
  ],
}

export const DEFAULT_ADMISSION_PROCESS: AdmissionProcessContent = {
  eyebrow: 'Admissions Roadmap',
  title: 'Step-by-Step School Admission Process',
  subtitle: 'A comprehensive, transparent roadmap guiding parents from school discovery through final seat confirmation across India.',
  steps: [
    {
      step: '01',
      title: 'Shortlisting & Curriculum Fit',
      desc: 'Evaluate schools based on child learning pace, curriculum goals (CBSE for national entrance, IB/Cambridge for global mobility, ICSE for languages/sciences), boarding vs day preference, and annual fee budgets.',
      icon: '🎯',
    },
    {
      step: '02',
      title: 'Direct Counselor Consultation',
      desc: 'Speak directly with admission counselors on GuruKul Gateway to verify real boarding facilities, hostel wardens, security systems, and student-teacher ratios without commercial bias.',
      icon: '💬',
    },
    {
      step: '03',
      title: 'Campus Tour & Interactive Visit',
      desc: 'Schedule a visit to inspect dining facilities, boarding rooms, science laboratories, and sports grounds. Meet the headmaster and housemasters.',
      icon: '🏫',
    },
    {
      step: '04',
      title: 'Application Submission & Documentation',
      desc: 'Submit official application forms along with birth certificate, previous report cards, transfer certificate (TC), and immunization records.',
      icon: '📄',
    },
    {
      step: '05',
      title: 'Interaction or Assessment',
      desc: 'Schools conduct age-appropriate readiness evaluations or informal parent-student interactions to understand child interests and behavioral readiness.',
      icon: '📝',
    },
    {
      step: '06',
      title: 'Fee Payment & Admission Confirmation',
      desc: 'Upon receipt of the official offer letter, complete the admission fee deposit directly to the school account to secure the allotted seat.',
      icon: '🎓',
    },
  ],
}

export const DEFAULT_ABOUT_BESIDE_FAQ: AboutBesideFaqContent = {
  eyebrow: 'About',
  title: 'Simplifying school admissions in India',
  p1: 'GuruKulGateway brings school discovery, comparison and admissions guidance together across 1,440+ verified institutions in India.',
  p2: 'Explore by city, board, school type, gender and fees, compare options side by side, and send enquiries from one place.',
  p3: 'Counselling support helps families understand age criteria, deadlines, documents and fee structures with verified clarity.',
}

export const DEFAULT_HOMEPAGE_IMAGES: HomepageImagesConfig = {
  counsellingImageUrl: 'https://images.unsplash.com/photo-1577896851231-70ef18881754?auto=format&fit=crop&w=1000&q=80',
  aboutImageUrl: '',
}

// Default initial states
export const DEFAULT_FOOTER_CONTACT: FooterContact = {
  phone: '+91 8828912891',
  email: 'support@gurukulgateway.com',
  address: ['Level 4, Gateway Towers, Shivaji Nagar, Pune – 411005', 'Maharashtra, India'],
  socials: {
    facebook: 'https://facebook.com/gurukulgateway',
    instagram: 'https://instagram.com/gurukulgateway',
    youtube: 'https://youtube.com/@gurukulgateway',
    linkedin: 'https://linkedin.com/company/gurukulgateway',
    twitter: 'https://x.com/gurukulgateway',
  },
}

export const DEFAULT_LEGAL_PAGES: Record<string, LegalPageContent> = {
  privacy: {
    slug: 'privacy',
    title: 'Privacy Policy',
    lastUpdated: 'November 2026',
    sections: [
      {
        title: 'Information We Collect',
        content: 'When parents or school owners use GurukulGateway, we collect names, verified mobile numbers, official email addresses, student grade preferences, and city of residence. For schools, we collect institutional registration certificates and official accreditation IDs.',
      },
      {
        title: 'Student & Child Data Protection',
        content: 'In compliance with child data privacy standards and the Digital Personal Data Protection Act, student profiles are never sold, rented, or broadcast to unauthorized third parties. Lead contact details (phone numbers and emails) are strictly masked on free school views and only released to verified schools when explicitly requested by parents.',
      },
      {
        title: 'Campus Photography & Media Integrity',
        content: 'All campus tour videos, photography, and brochures uploaded to the platform undergo EXIF metadata stripping and resolution optimization.',
      },
      {
        title: 'Security & User Rights',
        content: 'Users can request complete data export or account closure by emailing support@gurukulgateway.com.',
      },
    ],
  },
  terms: {
    slug: 'terms',
    title: 'Terms of Service',
    lastUpdated: 'November 2026',
    sections: [
      {
        title: 'Platform Role & Disclaimers',
        content: 'GurukulGateway is an independent educational discovery and admissions support directory. The platform does not guarantee admission or reserve seats in any institution. Final admission decisions rest exclusively with the respective school administration.',
      },
      {
        title: 'School Subscriptions & Plan Tiers',
        content: 'School profiles on the Free Starter tier receive parent interest summaries with masked contact information. Paid Growth and Paid Enterprise plans unmask direct contact channels for admissions teams during the active subscription period.',
      },
      {
        title: 'Acceptable Use & Direct Contact',
        content: 'School counselors and administrators agree to contact parents solely in connection with legitimate admission inquiries. Unsolicited marketing or sharing parent contacts with external coaching institutes is strictly prohibited and results in immediate account termination.',
      },
    ],
  },
  refund: {
    slug: 'refund',
    title: 'Refund & Cancellation Policy',
    lastUpdated: 'November 2026',
    sections: [
      {
        title: 'School Subscription Cancellations',
        content: 'School owners may cancel their paid subscription at any time. When cancelled, the account will transition to the Free Starter tier at the end of the current billing cycle, preserving all historic inquiries and notes.',
      },
      {
        title: 'Refund Requests & Processing',
        content: 'Refunds for annual school subscriptions are evaluated on a case-by-case basis within 7 days of initial payment if no contact unmasking has taken place. Approved refunds are credited back to the original bank account or UPI source within 5 to 7 business days.',
      },
      {
        title: 'Parent Application Fees',
        content: 'GurukulGateway does not collect mandatory school admission application fees on behalf of institutions. Any fees paid directly to schools for prospectuses or entrance assessments are governed exclusively by each school’s refund terms.',
      },
    ],
  },
}

export const DEFAULT_FAQS: FaqItem[] = [
  {
    id: 'faq-1',
    category: 'Admissions & Shortlisting',
    question: 'How does GurukulGateway help parents shortlist schools?',
    answer: 'Parents can compare schools across verified fee structures, student-teacher ratios, boarding amenities, and board curricula (CBSE, ICSE, IB, Cambridge). You can also request a free counselor call for a personalized shortlist matching your child’s needs.',
    order: 0,
  },
  {
    id: 'faq-2',
    category: 'Fees & Costs',
    question: 'Are boarding and day school fees verified on the platform?',
    answer: 'Yes. We track and verify disclosed annual tuition and residential boarding fees. When schools disclose fee bands, we present transparent breakdowns including admission fees and annual costs.',
    order: 1,
  },
  {
    id: 'faq-3',
    category: 'School Rankings',
    question: 'How are school rankings and ratings determined?',
    answer: 'Rankings are computed transparently based on campus infrastructure completeness, parent reviews, academic board results, student-teacher ratios, and facility certifications. No school can pay to artificially inflate their ranking position.',
    order: 2,
  },
  {
    id: 'faq-4',
    category: 'School Owners',
    question: 'What is the difference between Free and Paid school profiles?',
    answer: 'Free profiles include full directory presence and basic 5-field student interest inquiries. Paid Growth and Enterprise subscriptions unlock direct phone numbers and email addresses for immediate admissions contact, WhatsApp templates, and export tools.',
    order: 3,
  },
  {
    id: 'faq-5',
    category: 'Counselling & Support',
    question: 'Is parent counselling completely free?',
    answer: 'Yes! Our parent counselling service is 100% free of charge. Experienced academic counselors guide families through campus comparisons, entrance requirements, and application deadlines.',
    order: 4,
  },
]

export const DEFAULT_REGISTER_PROMPT: RegisterPromptConfig = {
  enabled: true,
  heading: 'Get Free Counselling for Your Child’s School Search',
  subheading: 'Register to get a certified counselor’s personalized shortlist, fee comparisons, and entrance exam dates.',
  delaySeconds: 12,
  primaryBtnText: 'Get Free Shortlist',
  secondaryBtnText: 'Maybe Later',
  showOnMobile: true,
}

export const DEFAULT_CONTENT_LIMITS: ContentLimitsConfig = {
  homepageVideoLimit: 3,
  homepageNewsLimit: 3,
  homepageStoriesLimit: 3,
}

const STORAGE_KEYS = {
  FOOTER: 'gurukul_footer_contact',
  LEGAL: 'gurukul_legal_pages',
  FAQS: 'gurukul_faqs_list',
  PROMPT: 'gurukul_register_prompt',
  LIMITS: 'gurukul_content_limits',
  ABOUT_FAQ: 'gurukul_about_faq_content',
  HOME_IMAGES: 'gurukul_home_images_config',
  UNANSWERED_FAQS: 'gurukul_unanswered_faqs_v1',
  ADMISSION_PROCESS: 'gurukul_admission_process_v1',
  OUR_STORY: 'gurukul_our_story_v1',
}

const _portalStoreInFlight = new Map<string, Promise<unknown>>()

export async function fetchPortalStore<T>(key: string, fallback: T): Promise<T> {
  if (typeof window === 'undefined') return fallback
  const existing = _portalStoreInFlight.get(key)
  if (existing) return existing as Promise<T>
  const job = (async () => {
    try {
      const res = await fetch(`/api/portal-store/${encodeURIComponent(key)}`, {
        credentials: 'include',
      })
      if (!res.ok) return fallback
      const body = (await res.json()) as { data?: { value?: T | null } }
      const val = body?.data?.value
      if (val && typeof val === 'object') {
        return Array.isArray(fallback) ? (val as T) : ({ ...fallback, ...val } as T)
      }
    } catch {}
    return fallback
  })()
  _portalStoreInFlight.set(key, job)
  return job
}

export async function savePortalStore(key: string, value: unknown): Promise<void> {
  if (typeof window === 'undefined') return
  _portalStoreInFlight.delete(key)
  try {
    await fetch(`/api/super-admin/portal-store/${encodeURIComponent(key)}`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'gurukul',
      },
      body: JSON.stringify({ value }),
    })
  } catch {}
}

// Helpers
export function getFooterContact(): FooterContact {
  if (typeof window === 'undefined') return DEFAULT_FOOTER_CONTACT
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.FOOTER)
    if (raw) return { ...DEFAULT_FOOTER_CONTACT, ...JSON.parse(raw) }
  } catch {}
  return DEFAULT_FOOTER_CONTACT
}

export function saveFooterContact(contact: FooterContact) {
  if (typeof window === 'undefined') return
  localStorage.setItem(STORAGE_KEYS.FOOTER, JSON.stringify(contact))
  void savePortalStore('footer_contact', contact)
}

export function getLegalPages(): Record<string, LegalPageContent> {
  if (typeof window === 'undefined') return DEFAULT_LEGAL_PAGES
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.LEGAL)
    if (raw) return { ...DEFAULT_LEGAL_PAGES, ...JSON.parse(raw) }
  } catch {}
  return DEFAULT_LEGAL_PAGES
}

export function saveLegalPage(slug: 'privacy' | 'terms' | 'refund', data: LegalPageContent) {
  if (typeof window === 'undefined') return
  const current = getLegalPages()
  current[slug] = data
  localStorage.setItem(STORAGE_KEYS.LEGAL, JSON.stringify(current))
}

export function getStoredFaqs(): FaqItem[] {
  if (typeof window === 'undefined') return DEFAULT_FAQS
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.FAQS)
    if (raw) return JSON.parse(raw)
  } catch {}
  return DEFAULT_FAQS
}

export function saveStoredFaqs(faqs: FaqItem[]) {
  if (typeof window === 'undefined') return
  localStorage.setItem(STORAGE_KEYS.FAQS, JSON.stringify(faqs))
}

export function getRegisterPromptConfig(): RegisterPromptConfig {
  if (typeof window === 'undefined') return DEFAULT_REGISTER_PROMPT
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PROMPT)
    if (raw) return { ...DEFAULT_REGISTER_PROMPT, ...JSON.parse(raw) }
  } catch {}
  return DEFAULT_REGISTER_PROMPT
}

export function saveRegisterPromptConfig(cfg: RegisterPromptConfig) {
  if (typeof window === 'undefined') return
  localStorage.setItem(STORAGE_KEYS.PROMPT, JSON.stringify(cfg))
  void savePortalStore('register_prompt', cfg)
}

export function getContentLimits(): ContentLimitsConfig {
  if (typeof window === 'undefined') return DEFAULT_CONTENT_LIMITS
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.LIMITS)
    if (raw) return { ...DEFAULT_CONTENT_LIMITS, ...JSON.parse(raw) }
  } catch {}
  return DEFAULT_CONTENT_LIMITS
}

export function saveContentLimits(limits: ContentLimitsConfig) {
  if (typeof window === 'undefined') return
  localStorage.setItem(STORAGE_KEYS.LIMITS, JSON.stringify(limits))
}

export function getAboutBesideFaqContent(): AboutBesideFaqContent {
  if (typeof window === 'undefined') return DEFAULT_ABOUT_BESIDE_FAQ
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ABOUT_FAQ)
    if (raw) return { ...DEFAULT_ABOUT_BESIDE_FAQ, ...JSON.parse(raw) }
  } catch {}
  return DEFAULT_ABOUT_BESIDE_FAQ
}

export function saveAboutBesideFaqContent(content: AboutBesideFaqContent) {
  if (typeof window === 'undefined') return
  localStorage.setItem(STORAGE_KEYS.ABOUT_FAQ, JSON.stringify(content))
}

export function getHomepageImagesConfig(): HomepageImagesConfig {
  if (typeof window === 'undefined') return DEFAULT_HOMEPAGE_IMAGES
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.HOME_IMAGES)
    if (raw) return { ...DEFAULT_HOMEPAGE_IMAGES, ...JSON.parse(raw) }
  } catch {}
  return DEFAULT_HOMEPAGE_IMAGES
}

export function saveHomepageImagesConfig(cfg: HomepageImagesConfig) {
  if (typeof window === 'undefined') return
  localStorage.setItem(STORAGE_KEYS.HOME_IMAGES, JSON.stringify(cfg))
  void savePortalStore('homepage_images', cfg)
}

export function getUnansweredFaqs(): UnansweredFaqQuery[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.UNANSWERED_FAQS)
    if (raw) return JSON.parse(raw)
  } catch {}
  return []
}

export function saveUnansweredFaqs(items: UnansweredFaqQuery[]) {
  if (typeof window === 'undefined') return
  localStorage.setItem(STORAGE_KEYS.UNANSWERED_FAQS, JSON.stringify(items))
  window.dispatchEvent(new Event('gg-unanswered-faqs-updated'))
}

export function logUnansweredFaqQuery(query: string) {
  const q = query.trim()
  if (!q || q.length < 3) return
  if (typeof window === 'undefined') return

  const list = getUnansweredFaqs()
  const existing = list.find((item) => item.query.toLowerCase() === q.toLowerCase())
  const now = new Date().toISOString()

  let next: UnansweredFaqQuery[]
  if (existing) {
    next = list.map((item) =>
      item.id === existing.id
        ? { ...item, count: item.count + 1, lastAskedAt: now, status: 'pending' as const }
        : item
    )
  } else {
    next = [
      {
        id: `u-faq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        query: q,
        count: 1,
        lastAskedAt: now,
        status: 'pending',
      },
      ...list,
    ]
  }

  saveUnansweredFaqs(next)
}

export function resolveUnansweredFaq(id: string) {
  const list = getUnansweredFaqs()
  const next = list.map((item) => (item.id === id ? { ...item, status: 'resolved' as const } : item))
  saveUnansweredFaqs(next)
}

export function deleteUnansweredFaq(id: string) {
  const list = getUnansweredFaqs()
  const next = list.filter((item) => item.id !== id)
  saveUnansweredFaqs(next)
}

export function clearUnansweredFaqs() {
  saveUnansweredFaqs([])
}

export function getAdmissionProcessContent(): AdmissionProcessContent {
  if (typeof window === 'undefined') return DEFAULT_ADMISSION_PROCESS
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ADMISSION_PROCESS)
    if (raw) return { ...DEFAULT_ADMISSION_PROCESS, ...JSON.parse(raw) }
  } catch {}
  return DEFAULT_ADMISSION_PROCESS
}

export function saveAdmissionProcessContent(content: AdmissionProcessContent) {
  if (typeof window === 'undefined') return
  localStorage.setItem(STORAGE_KEYS.ADMISSION_PROCESS, JSON.stringify(content))
  void savePortalStore('admission_process', content)
  window.dispatchEvent(new Event('gg-admission-process-updated'))
}

export function getOurStoryContent(): OurStoryContent {
  if (typeof window === 'undefined') return DEFAULT_OUR_STORY
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.OUR_STORY)
    if (raw) return { ...DEFAULT_OUR_STORY, ...JSON.parse(raw) }
  } catch {}
  return DEFAULT_OUR_STORY
}

export function saveOurStoryContent(content: OurStoryContent) {
  if (typeof window === 'undefined') return
  localStorage.setItem(STORAGE_KEYS.OUR_STORY, JSON.stringify(content))
  void savePortalStore('our_story', content)
  window.dispatchEvent(new Event('gg-our-story-updated'))
}
