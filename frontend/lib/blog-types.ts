export type BlogStatus = 'draft' | 'scheduled' | 'published' | 'archived' | 'trashed'
export type PostContentType = 'blog' | 'news' | 'announcement' | 'admission_update'

export const POST_TYPE_LABELS: Record<PostContentType, string> = {
  blog: 'Blog',
  news: 'News',
  announcement: 'Announcement',
  admission_update: 'Admission Update',
}

export interface BlogFaq {
  question: string
  answer: string
}

export interface BlogImage {
  id: string
  url: string
  alt: string
  caption: string
  filename: string
  width?: number
  height?: number
  sizeBytes?: number
  uploadedAt: string
  updatedAt?: string
}

export interface BlogCategory {
  id: string
  name: string
  slug: string
}

export interface BlogAuthor {
  id: string
  name: string
  role: string
  bio: string
}

export interface BlogTaxonomies {
  categories: BlogCategory[]
  tags: string[]
  authors: BlogAuthor[]
  trashPurgeDays: number
}

export interface BlogPost {
  id: string
  postType?: PostContentType
  title: string
  slug: string
  excerpt: string
  body: string
  faqs: BlogFaq[]
  coverImage: { url: string; alt: string; imageId?: string }
  socialImage: { url: string; alt: string }
  categoryId: string
  categoryName: string
  tags: string[]
  authorName: string
  linkedSchoolIds: number[]
  linkedCities: string[]
  linkedLandingUrls: string[]
  seo: {
    metaTitle: string
    metaDescription: string
    canonicalUrl: string
    noIndex: boolean
  }
  status: BlogStatus
  effectiveStatus?: BlogStatus
  goLiveAt: string | null
  displayDate: string | null
  publishedAt?: string | null
  createdAt: string
  updatedAt: string
  trashedAt?: string | null
  version: number
  previewToken?: string
  wordCount: number
  readingMinutes: number
  showDate?: boolean
  showReadingTime?: boolean
  warnings?: string[]
  isPreview?: boolean
  relatedPosts?: BlogPost[]
  relatedSchools?: Array<{
    id: number
    slug: string
    name: string
    city: string
    state: string
    type: string
    boards: string[]
    feeLabel: string
    image: string
    logo: string
  }>
}

export interface BlogRevision {
  id: string
  postId: string
  slug: string
  title: string
  savedAt: string
  actor: string
  note: string
  snapshot: BlogPost
}

export interface BlogAuditEntry {
  id: string
  at: string
  actor: string
  action: string
  target: string
  detail: Record<string, unknown>
}

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000

/** Convert a UTC ISO string into { date: 'YYYY-MM-DD', time: 'HH:MM' } in India Standard Time (IST). */
export function utcIsoToIstParts(iso?: string | null): { date: string; time: string } {
  if (!iso) return { date: '', time: '10:00' }
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return { date: '', time: '10:00' }
  const ist = new Date(d.getTime() + IST_OFFSET_MS)
  const y = ist.getUTCFullYear()
  const m = String(ist.getUTCMonth() + 1).padStart(2, '0')
  const day = String(ist.getUTCDate()).padStart(2, '0')
  const hh = String(ist.getUTCHours()).padStart(2, '0')
  const mm = String(ist.getUTCMinutes()).padStart(2, '0')
  return { date: `${y}-${m}-${day}`, time: `${hh}:${mm}` }
}

/** Convert IST date ('YYYY-MM-DD') + time ('HH:MM') into a UTC ISO string for reliable server storage. */
export function istPartsToUtcIso(dateStr: string, timeStr: string): string | null {
  if (!dateStr) return null
  const [y, m, d] = dateStr.split('-').map(Number)
  const [hh, mm] = (timeStr || '10:00').split(':').map(Number)
  if (!y || !m || !d) return null
  const utcMs = Date.UTC(y, m - 1, d, hh || 0, mm || 0, 0) - IST_OFFSET_MS
  return new Date(utcMs).toISOString()
}

export function formatIstDateTime(iso?: string | null): string {
  if (!iso) return 'Not set'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 'Not set'
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(d)
}

export function formatIstDateShort(iso?: string | null): string {
  if (!iso) return 'Not set'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 'Not set'
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d)
}
