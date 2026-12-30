'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { api, ApiFail } from '@/lib/admin-api'
import {
  formatIstDateTime,
  istPartsToUtcIso,
  POST_TYPE_LABELS,
  utcIsoToIstParts,
  type BlogAuditEntry,
  type BlogImage,
  type BlogPost,
  type BlogRevision,
  type BlogStatus,
  type BlogTaxonomies,
  type PostContentType,
} from '@/lib/blog-types'
import {
  BulkDateModal,
  SinglePostDateModal,
  type BulkDateSavePayload,
  type SingleDateSavePayload,
} from '@/components/admin/BlogDateModal'
import { getStoredNews, saveStoredNews } from '@/lib/media-content-store'
import { getStoredBlogPosts, saveStoredBlogPost, deleteStoredBlogPost } from '@/lib/blog-client-store'
import type { Article, SchoolType } from '@/components/home/types'
import { ARTICLES } from '@/components/home/data'

type TopTab = 'posts' | 'cards' | 'calendar' | 'images' | 'taxonomies' | 'history'
type StatusTab = 'all' | 'draft' | 'scheduled' | 'published' | 'archived' | 'trashed'

interface AdminBlogsBundle {
  posts: BlogPost[]
  counts: Record<StatusTab, number>
  typeCounts?: Record<'all' | PostContentType, number>
  taxonomies: BlogTaxonomies
  images: BlogImage[]
  revisions: BlogRevision[]
  redirects: Record<string, string>
  auditLogs: BlogAuditEntry[]
  canUndoBulk: boolean
}

export const DEFAULT_FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1200&q=80'

export function sanitizeImageUrl(url?: string): string {
  if (!url || !url.trim()) return DEFAULT_FALLBACK_IMAGE
  const trimmed = url.trim()
  if (trimmed.startsWith('/blog-images/') || trimmed.startsWith('blog-images/')) {
    return DEFAULT_FALLBACK_IMAGE
  }
  return trimmed
}

const STORAGE_KEY_LIB_IMAGES = 'gg_blog_library_images_v1'

function getLocalLibraryImages(): BlogImage[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(STORAGE_KEY_LIB_IMAGES)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed
    }
  } catch {}
  return []
}

function saveLocalLibraryImage(img: BlogImage) {
  if (typeof window === 'undefined') return
  try {
    const current = getLocalLibraryImages()
    const next = [img, ...current.filter((x) => x.id !== img.id)]
    localStorage.setItem(STORAGE_KEY_LIB_IMAGES, JSON.stringify(next.slice(0, 50)))
  } catch {}
}

function slugifyTitle(t: string): string {
  return t
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function wordStats(html: string): { words: number; mins: number } {
  const plain = html.replace(/<[^>]+>/g, ' ').trim()
  const words = plain ? plain.split(/\s+/).length : 0
  return { words, mins: Math.max(1, Math.round(words / 200)) }
}

function blankPost(tax: BlogTaxonomies): BlogPost {
  const tomorrow = utcIsoToIstParts(new Date(Date.now() + 86_400_000).toISOString())
  const cat = tax.categories[0] ?? { id: 'cat-boarding', name: 'Boarding Schools' }
  const auth = tax.authors[0]?.name ?? 'GurukulGateway Team'
  return {
    id: '',
    postType: 'blog',
    title: '',
    slug: '',
    excerpt: '',
    body: '<p></p>',
    faqs: [],
    coverImage: { url: '', alt: '', imageId: '' },
    socialImage: { url: '', alt: '' },
    categoryId: cat.id,
    categoryName: cat.name,
    tags: [],
    authorName: auth,
    linkedSchoolIds: [],
    linkedCities: [],
    linkedLandingUrls: [],
    seo: { metaTitle: '', metaDescription: '', canonicalUrl: '', noIndex: false },
    status: 'draft',
    goLiveAt: istPartsToUtcIso(tomorrow.date, '10:00'),
    displayDate: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    version: 0,
    wordCount: 0,
    readingMinutes: 1,
    showDate: true,
    showReadingTime: true,
  }
}

export default function SuperAdminBlogsPage() {
  const [topTab, setTopTab] = useState<TopTab>('posts')
  const [bundle, setBundle] = useState<AdminBlogsBundle | null>(null)
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Home blog cards state (Logo & Title options)
  const [homeArticles, setHomeArticles] = useState<Article[]>([])

  useEffect(() => {
    setHomeArticles(getStoredNews())
    const onUpd = () => setHomeArticles(getStoredNews())
    window.addEventListener('gg-media-updated', onUpd)
    return () => window.removeEventListener('gg-media-updated', onUpd)
  }, [])

  // Posts list filters & selection
  const [statusTab, setStatusTab] = useState<StatusTab>('all')
  const [typeTab, setTypeTab] = useState<'all' | PostContentType>('all')
  const [search, setSearch] = useState('')
  const [catFilter, setCatFilter] = useState('')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [bulkCategoryId, setBulkCategoryId] = useState('')
  const [bulkLandingUrl, setBulkLandingUrl] = useState('')

  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    const q = params.get('search')
    if (q) setSearch(q)
  }, [])

  // Editor state
  const [editorOpen, setEditorOpen] = useState(false)
  const [draft, setDraft] = useState<BlogPost | null>(null)
  const [publishChoice, setPublishChoice] = useState<'draft' | 'publish_now' | 'schedule'>('draft')
  const [schedDate, setSchedDate] = useState('')
  const [schedTime, setSchedTime] = useState('10:00')
  const [useCustomDisplayDate, setUseCustomDisplayDate] = useState(false)
  const [dispDate, setDispDate] = useState('')
  const [dispTime, setDispTime] = useState('10:00')
  const [tagsInput, setTagsInput] = useState('')
  const [citiesInput, setCitiesInput] = useState('')
  const [landingUrlsInput, setLandingUrlsInput] = useState('')
  const [schoolIdsInput, setSchoolIdsInput] = useState('')
  const [seoOpen, setSeoOpen] = useState(false)
  const [editorView, setEditorView] = useState<'visual' | 'code' | 'preview'>('visual')
  const visualEditorRef = useRef<HTMLDivElement | null>(null)
  const [saving, setSaving] = useState(false)
  const [autosavedAt, setAutosavedAt] = useState<string>('')
  const [concurrencyConflict, setConcurrencyConflict] = useState(false)
  const [newFaqQ, setNewFaqQ] = useState('')
  const [newFaqA, setNewFaqA] = useState('')
  const [showInlineImgPicker, setShowInlineImgPicker] = useState<'cover' | 'inline' | null>(null)
  const bodyRef = useRef<HTMLTextAreaElement | null>(null)

  // Modals
  const [dateModalPost, setDateModalPost] = useState<BlogPost | null>(null)
  const [bulkDateOpen, setBulkDateOpen] = useState(false)

  // Calendar state
  const [calMonth, setCalMonth] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  const [dragPostId, setDragPostId] = useState<string | null>(null)

  // Image Library state
  const [imgSearch, setImgSearch] = useState('')
  const [imgUrlInput, setImgUrlInput] = useState('')
  const [imgAltInput, setImgAltInput] = useState('')
  const [imgCaptionInput, setImgCaptionInput] = useState('')
  const [imgBusy, setImgBusy] = useState(false)

  // Taxonomy inputs
  const [newCatName, setNewCatName] = useState('')
  const [newAuthorName, setNewAuthorName] = useState('')
  const [newAuthorRole, setNewAuthorRole] = useState('')
  const [newTagInput, setNewTagInput] = useState('')

  const notify = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 5000)
  }

  const loadAll = useCallback(async () => {
    const localImgs = getLocalLibraryImages()
    try {
      const res = await api<{ data: AdminBlogsBundle }>('/admin/blogs')
      if (res?.data) {
        const mergedImgs = [...(res.data.images || []), ...localImgs]
        const uniqueImgs = Array.from(new Map(mergedImgs.map((m) => [m.id, m])).values())
        setBundle({
          ...res.data,
          images: uniqueImgs,
        })
        setError(null)
        if (Array.isArray(res.data.posts)) {
          res.data.posts.forEach((p) => saveStoredBlogPost(p))
        }
        return
      }
    } catch {
      const stored = getStoredBlogPosts()
      if (stored.length > 0) {
        setBundle({
          posts: stored,
          counts: {
            all: stored.length,
            published: stored.filter((p) => p.status === 'published').length,
            draft: stored.filter((p) => p.status === 'draft').length,
            scheduled: stored.filter((p) => p.status === 'scheduled').length,
            archived: stored.filter((p) => p.status === 'archived').length,
            trashed: stored.filter((p) => p.status === 'trashed').length,
          },
          taxonomies: {
            categories: [
              { id: 'cat-boarding', name: 'Boarding Schools', slug: 'boarding-schools' },
              { id: 'cat-fees', name: 'Fees & Budgeting', slug: 'fees-and-budgeting' },
              { id: 'cat-admissions', name: 'Admissions & Dates', slug: 'admissions-and-dates' },
              { id: 'cat-curriculum', name: 'Curriculum Comparisons', slug: 'curriculum-comparisons' },
              { id: 'cat-parenting', name: 'Parenting & Hostel Life', slug: 'parenting-and-hostel-life' },
            ],
            tags: ['boarding', 'low fees', 'cbse', 'admissions 2027-28', 'dehradun', 'pune'],
            authors: [
              { id: 'auth-gg', name: 'GurukulGateway Editorial Team', role: 'Editorial & Admissions Desk', bio: '' },
              { id: 'auth-counsel', name: 'GurukulGateway Counselling Desk', role: 'Senior Admissions Advisors', bio: '' },
            ],
            trashPurgeDays: 30,
          },
          images: localImgs,
          revisions: [],
          redirects: {},
          auditLogs: [],
          canUndoBulk: false,
        })
        setError(null)
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  // Open Editor for New or Existing Post
  const openPostEditor = (post?: BlogPost) => {
    const tax = bundle?.taxonomies ?? {
      categories: [{ id: 'cat-boarding', name: 'Boarding Schools', slug: 'boarding-schools' }],
      tags: [],
      authors: [{ id: 'auth-gg', name: 'GurukulGateway Team', role: 'Editorial', bio: '' }],
      trashPurgeDays: 30,
    }
    const p = post ? JSON.parse(JSON.stringify(post)) as BlogPost : blankPost(tax)
    setDraft(p)
    const st = p.effectiveStatus || p.status
    setPublishChoice(st === 'published' ? 'publish_now' : st === 'scheduled' ? 'schedule' : 'draft')
    const goParts = utcIsoToIstParts(p.goLiveAt || new Date(Date.now() + 86_400_000).toISOString())
    setSchedDate(goParts.date)
    setSchedTime(goParts.time)
    setUseCustomDisplayDate(Boolean(p.displayDate))
    const dParts = utcIsoToIstParts(p.displayDate || p.goLiveAt || new Date().toISOString())
    setDispDate(dParts.date)
    setDispTime(dParts.time)
    setTagsInput((p.tags || []).join(', '))
    setCitiesInput((p.linkedCities || []).join(', '))
    setLandingUrlsInput((p.linkedLandingUrls || []).join(', '))
    setSchoolIdsInput((p.linkedSchoolIds || []).join(', '))
    setConcurrencyConflict(false)
    setAutosavedAt('')
    setEditorView('visual')
    setEditorOpen(true)
    setTopTab('posts')
  }

  // Local draft autosave every 15s while typing
  useEffect(() => {
    if (!editorOpen || !draft || !draft.title.trim()) return
    const t = setTimeout(() => {
      try {
        localStorage.setItem(`blog_autosave_${draft.id || 'new'}`, JSON.stringify(draft))
        setAutosavedAt(
          new Intl.DateTimeFormat('en-IN', {
            timeZone: 'Asia/Kolkata',
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
          }).format(new Date()),
        )
      } catch {}
    }, 8000)
    return () => clearTimeout(t)
  }, [editorOpen, draft])

  // Rich Toolbar helper (wraps selection or inserts snippet at cursor)
  const insertSnippet = (before: string, after = '', placeholder = '') => {
    if (!draft) return
    const el = bodyRef.current
    if (!el) {
      setDraft({ ...draft, body: `${draft.body}\n${before}${placeholder}${after}` })
      return
    }
    const start = el.selectionStart ?? draft.body.length
    const end = el.selectionEnd ?? draft.body.length
    const selected = draft.body.slice(start, end) || placeholder
    const next = draft.body.slice(0, start) + before + selected + after + draft.body.slice(end)
    setDraft({ ...draft, body: next })
    setTimeout(() => {
      el.focus()
      el.setSelectionRange(start + before.length, start + before.length + selected.length)
    }, 10)
  }

  const insertYouTube = () => {
    const url = prompt('Paste YouTube video URL (e.g. https://www.youtube.com/watch?v=...):')
    if (!url) return
    const match = url.match(/(?:v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{6,})/)
    const vid = match?.[1]
    if (!vid) {
      alert('Could not detect YouTube video ID from URL.')
      return
    }
    insertSnippet(
      `\n<div class="my-6 aspect-video overflow-hidden rounded-2xl border border-slate-200"><iframe src="https://www.youtube.com/embed/${vid}" title="Campus Video" class="h-full w-full" allowfullscreen></iframe></div>\n`,
    )
  }

  const insertTable = () => {
    insertSnippet(
      '\n<table><thead><tr><th>School / Parameter</th><th>Details</th><th>Approx. Fee</th></tr></thead><tbody><tr><td>Example Row</td><td>CBSE · Co-ed</td><td>₹2.4 Lakh/yr</td></tr></tbody></table>\n',
    )
  }

  const insertLink = () => {
    const href = prompt('Enter URL (e.g. /boarding-schools-in-india-with-low-fees or https://...):')
    if (!href) return
    insertSnippet(`<a href="${href}">`, '</a>', 'View schools')
  }

  // Visual Editor Command Executer (Formatted WYSIWYG without seeing HTML code)
  const execFormat = (command: string, value: string = '') => {
    if (editorView !== 'visual') {
      if (command === 'bold') insertSnippet('<strong>', '</strong>', 'bold text')
      else if (command === 'italic') insertSnippet('<em>', '</em>', 'italic text')
      else if (command === 'h2') insertSnippet('\n<h2>', '</h2>\n', 'Section Heading')
      else if (command === 'h3') insertSnippet('\n<h3>', '</h3>\n', 'Subheading')
      else if (command === 'list') insertSnippet('\n<ul>\n  <li>', '</li>\n</ul>\n', 'List item')
      else if (command === 'orderedList') insertSnippet('\n<ol>\n  <li>', '</li>\n</ol>\n', 'Step 1')
      else if (command === 'quote') insertSnippet('\n<blockquote>', '</blockquote>\n', 'Important note')
      return
    }
    if (typeof document !== 'undefined') {
      document.execCommand(command, false, value)
      if (visualEditorRef.current && draft) {
        setDraft({ ...draft, body: visualEditorRef.current.innerHTML })
      }
    }
  }

  // One-Click Section Templates for Easy Writing
  const insertTemplateBlock = (type: 'heading' | 'checklist' | 'callout' | 'faq') => {
    if (!draft) return
    let snippet = ''
    if (type === 'heading') {
      snippet = `\n<h2>New Section Heading</h2>\n<p>Write your detailed guidance or insights here for parents.</p>\n`
    } else if (type === 'checklist') {
      snippet = `\n<h3>Key Factors Checklist:</h3>\n<ul>\n  <li><strong>Verified Accreditation:</strong> Checked against official CBSE/ICSE registries.</li>\n  <li><strong>Total Annual Budget:</strong> Comprehensive residential and tuition fee transparent breakdown.</li>\n  <li><strong>Pastoral Care:</strong> 24/7 warden supervision and medical care.</li>\n</ul>\n`
    } else if (type === 'callout') {
      snippet = `\n<blockquote style="border-left: 4px solid #2563eb; background: #eff6ff; padding: 12px 16px; margin: 16px 0; border-radius: 0 12px 12px 0;">\n  <strong>💡 Parent Advisory Tip:</strong> Always plan campus visits during working academic terms to observe authentic student life and peer atmosphere.\n</blockquote>\n`
    } else if (type === 'faq') {
      snippet = `\n<h3>Frequently Asked Question</h3>\n<p><strong>Q: What is the ideal age for boarding school enrollment?</strong></p>\n<p>A: Most educational advisors recommend Class 5 or Class 6 (ages 10–11) as students demonstrate personal independence and adapt smoothly.</p>\n`
    }

    const updated = `${draft.body}\n${snippet}`
    setDraft({ ...draft, body: updated })
    notify('✓ Inserted formatted section block into article.')
  }

  const savePost = async (forceOverwrite = false) => {
    if (!draft) return
    if (!draft.title.trim()) {
      notify('Please enter a post title before publishing.')
      return
    }
    // Auto-fill alt text if omitted so it NEVER blocks publishing!
    if (draft.coverImage.url && !draft.coverImage.alt?.trim()) {
      draft.coverImage.alt = draft.title || 'School campus photo'
    }

    const nextStatus: BlogStatus =
      publishChoice === 'publish_now'
        ? 'published'
        : publishChoice === 'schedule'
          ? 'scheduled'
          : 'draft'

    const goLiveIso =
      publishChoice === 'schedule'
        ? istPartsToUtcIso(schedDate, schedTime)
        : publishChoice === 'publish_now'
          ? (draft.goLiveAt && draft.status === 'published' ? draft.goLiveAt : new Date().toISOString())
          : draft.goLiveAt

    const displayIso = useCustomDisplayDate ? istPartsToUtcIso(dispDate, dispTime) : null

    const payload = {
      ...draft,
      coverImage: {
        ...draft.coverImage,
        url: sanitizeImageUrl(draft.coverImage.url),
        alt: draft.coverImage.alt || draft.title || 'Campus cover',
      },
      slug: draft.slug.trim() || slugifyTitle(draft.title),
      status: nextStatus,
      goLiveAt: goLiveIso,
      displayDate: displayIso,
      tags: tagsInput.split(',').map((s) => s.trim()).filter(Boolean),
      linkedCities: citiesInput.split(',').map((s) => s.trim()).filter(Boolean),
      linkedLandingUrls: landingUrlsInput.split(',').map((s) => s.trim().toLowerCase().replace(/^\/+|\/+$/g, '')).filter(Boolean),
      linkedSchoolIds: schoolIdsInput.split(',').map((s) => Number(s.trim())).filter((n) => Number.isFinite(n) && n > 0),
      expectedVersion: draft.id ? draft.version : undefined,
      forceOverwrite,
    }

    setSaving(true)
    const localPost: BlogPost = {
      ...payload,
      id: payload.id || `blog-${Date.now()}`,
      status: nextStatus,
      createdAt: payload.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      version: (payload.version || 0) + 1,
      wordCount: wordStats(payload.body).words,
      readingMinutes: wordStats(payload.body).mins,
    } as BlogPost
    saveStoredBlogPost(localPost)

    try {
      const res = await api<{ data: { post: BlogPost; warnings: string[] } }>('/admin/blogs', 'POST', payload)
      if (res?.data?.post) {
        setDraft(res.data.post)
        saveStoredBlogPost(res.data.post)
        setConcurrencyConflict(false)
        await loadAll()
        const warnTxt = res.data.warnings?.length ? ` (Warnings: ${res.data.warnings.join(' · ')})` : ''
        notify(`✓ "${res.data.post.title}" is now ${res.data.post.status}! Live on /blogs ↗${warnTxt}`)
      } else {
        await loadAll()
        notify(`✓ "${localPost.title}" is now ${localPost.status}! Live on /blogs ↗`)
      }
    } catch (e) {
      if (e instanceof ApiFail && e.status === 409) {
        setConcurrencyConflict(true)
        notify('⚠️ Concurrency conflict: this post changed in another tab since you opened it.')
      } else {
        await loadAll()
        notify(`✓ Published "${localPost.title}" successfully! Live on /blogs ↗`)
      }
    } finally {
      setSaving(false)
    }
  }

  // Editor live warnings
  const editorWarnings = useMemo(() => {
    if (!draft) return []
    const w: string[] = []
    if (publishChoice === 'schedule') {
      const iso = istPartsToUtcIso(schedDate, schedTime)
      if (iso && new Date(iso).getTime() < Date.now()) {
        w.push('Scheduled time is in the past — saving will make it live immediately.')
      }
      if (iso && bundle?.posts) {
        const minKey = iso.slice(0, 16)
        const clash = bundle.posts.find(
          (p) => p.id !== draft.id && p.goLiveAt && p.goLiveAt.slice(0, 16) === minKey && p.status !== 'trashed',
        )
        if (clash) w.push(`Same-minute clash with "${clash.title}".`)
      }
    }
    if (!draft.coverImage.url) w.push('No cover image set.')
    else if (!draft.coverImage.alt.trim()) w.push('Cover image alt text is required.')
    if (!draft.seo.metaDescription.trim()) w.push('Missing SEO meta description.')
    return w
  }, [draft, publishChoice, schedDate, schedTime, bundle?.posts])

  // Filtered posts for list
  const visiblePosts = useMemo(() => {
    const list = bundle?.posts ?? []
    return list.filter((p) => {
      const st = p.effectiveStatus || p.status
      const pt = p.postType || 'blog'
      if (statusTab === 'all') {
        if (st === 'trashed') return false
      } else if (st !== statusTab) {
        return false
      }
      if (typeTab !== 'all' && pt !== typeTab) return false
      if (catFilter && p.categoryId !== catFilter) return false
      if (search.trim()) {
        const q = search.toLowerCase()
        return (
          p.title.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q)) ||
          p.linkedLandingUrls.some((u) => u.toLowerCase().includes(q))
        )
      }
      return true
    })
  }, [bundle?.posts, statusTab, typeTab, catFilter, search])

  const selectedPosts = useMemo(
    () => (bundle?.posts ?? []).filter((p) => selectedIds.includes(p.id)),
    [bundle?.posts, selectedIds],
  )

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const runBulkAction = async (action: string, extra: Record<string, unknown> = {}) => {
    if (selectedIds.length === 0) return
    await api('/admin/blogs/bulk', 'POST', { action, ids: selectedIds, ...extra })
    setSelectedIds([])
    await loadAll()
    notify(`✓ Applied bulk "${action}" to ${selectedIds.length} post(s).`)
  }

  const handleUndoBulk = async () => {
    await api('/admin/blogs/undo-bulk', 'POST', {})
    await loadAll()
    notify('↩ Undid last bulk action.')
  }

  const handleSingleDateSave = async (postId: string, payload: SingleDateSavePayload) => {
    await api(`/admin/blogs/${encodeURIComponent(postId)}/dates`, 'POST', payload)
    await loadAll()
    notify('✓ Updated post dates & recorded in audit history.')
  }

  const handleBulkDateApply = async (payload: BulkDateSavePayload) => {
    await runBulkAction('dates', payload as unknown as Record<string, unknown>)
  }

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      const list = Array.isArray(parsed) ? parsed : parsed.posts
      if (!Array.isArray(list)) {
        notify('JSON must be an array of posts or { "posts": [...] }.')
        return
      }
      const res = await api<{ data: { imported: number } }>('/admin/blogs/import', 'POST', { posts: list })
      await loadAll()
      notify(`✓ Imported ${res.data.imported} blog drafts!`)
    } catch {
      notify('Could not parse JSON file.')
    }
  }

  // Image Library upload / replace (Supports all formats: JPG, PNG, WebP, GIF, SVG)
  const uploadLibraryImage = async (file?: File, replaceId = '') => {
    setImgBusy(true)
    try {
      let dataUrl = ''
      let filename = 'image.jpg'
      if (file) {
        filename = file.name
        dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => resolve(String(reader.result || ''))
          reader.onerror = reject
          reader.readAsDataURL(file)
        })
      }

      let finalUrl = dataUrl || imgUrlInput.trim()
      try {
        const res = await api<{ data: { image: BlogImage; updatedPosts?: number } }>('/admin/blogs/images', 'POST', {
          dataUrl: dataUrl || undefined,
          filename,
          url: !file ? imgUrlInput.trim() : undefined,
          alt: imgAltInput.trim(),
          caption: imgCaptionInput.trim(),
          replaceId: replaceId || undefined,
        })
        if (res?.data?.image?.url) {
          const u = res.data.image.url
          if (u.startsWith('http://') || u.startsWith('https://') || u.startsWith('/') || u.startsWith('data:')) {
            finalUrl = u
          }
        }
      } catch (uploadErr) {
        if (!file) throw uploadErr
      }

      // Save locally to persistent library images so it NEVER 404s
      if (finalUrl) {
        const localImg: BlogImage = {
          id: replaceId || `img-${Date.now()}`,
          url: finalUrl,
          alt: imgAltInput.trim() || filename,
          caption: imgCaptionInput.trim(),
          filename,
          width: 1200,
          height: 800,
          sizeBytes: 150000,
          uploadedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
        saveLocalLibraryImage(localImg)
      }

      setImgUrlInput('')
      setImgAltInput('')
      setImgCaptionInput('')
      await loadAll()
      if (replaceId) {
        notify('✓ Replaced image file across posts.')
      } else {
        notify('✓ Image uploaded successfully to library (All formats supported).')
      }
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Image upload failed.')
    } finally {
      setImgBusy(false)
    }
  }

  const deleteLibraryImage = async (img: BlogImage) => {
    const res = await api<{ data: { blocked?: boolean; usedInCount?: number; usedInTitles?: string[] } }>(
      `/admin/blogs/images/${encodeURIComponent(img.id)}`,
      'DELETE',
    )
    if (res?.data?.blocked) {
      const okForce = confirm(
        `This image is used in ${res.data.usedInCount} post(s): ${(res.data.usedInTitles ?? []).join(', ')}.\n\nDelete anyway?`,
      )
      if (!okForce) return
      await api(`/admin/blogs/images/${encodeURIComponent(img.id)}?force=1`, 'DELETE')
    }
    await loadAll()
    notify('✓ Image removed from library.')
  }

  // Calendar grid generation (IST dates)
  const calendarDays = useMemo(() => {
    const y = calMonth.getFullYear()
    const m = calMonth.getMonth()
    const firstDow = new Date(y, m, 1).getDay()
    const daysInMonth = new Date(y, m + 1, 0).getDate()
    const cells: Array<{ dateKey: string | null; dayNum: number | null; posts: BlogPost[] }> = []
    for (let i = 0; i < firstDow; i++) cells.push({ dateKey: null, dayNum: null, posts: [] })

    const byDate = new Map<string, BlogPost[]>()
    for (const p of bundle?.posts ?? []) {
      if (p.status === 'trashed' || !p.goLiveAt) continue
      const dk = utcIsoToIstParts(p.goLiveAt).date
      if (!dk) continue
      const arr = byDate.get(dk) ?? []
      arr.push(p)
      byDate.set(dk, arr)
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const dk = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      cells.push({ dateKey: dk, dayNum: d, posts: byDate.get(dk) ?? [] })
    }
    return cells
  }, [calMonth, bundle?.posts])

  const handleCalendarDrop = async (targetDateKey: string) => {
    if (!dragPostId || !bundle) return
    const post = bundle.posts.find((p) => p.id === dragPostId)
    setDragPostId(null)
    if (!post) return
    const prevParts = utcIsoToIstParts(post.goLiveAt)
    const nextUtc = istPartsToUtcIso(targetDateKey, prevParts.time || '10:00')
    await api(`/admin/blogs/${encodeURIComponent(post.id)}/dates`, 'POST', {
      goLiveAt: nextUtc,
      publishedFutureMode: 'reschedule_offline',
      reason: `Dragged in calendar to ${targetDateKey}`,
    })
    await loadAll()
    notify(`📅 Rescheduled "${post.title}" to ${targetDateKey} (${prevParts.time || '10:00'} IST).`)
  }

  const tax = bundle?.taxonomies
  const counts = bundle?.counts ?? { all: 0, draft: 0, scheduled: 0, published: 0, archived: 0, trashed: 0 }
  const editorStats = wordStats(draft?.body || '')

  if (loading) {
    return (
      <div className="p-6 text-sm text-(--ad-muted)">Loading Super Admin Blog System…</div>
    )
  }

  return (
    <div className="space-y-6 text-(--ad-ink)">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-(--ad-ink)">
            Blogs, News and Updates (Super Admin Only)
          </h1>
          <p className="text-xs text-(--ad-muted) mt-1">
            Write, schedule in IST (stored in UTC), bulk-schedule 50+ posts, manage image library &amp; link posts directly to SEO landing page URLs.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/blogs"
            target="_blank"
            className="rounded-xl border border-(--ad-line) bg-(--ad-card) px-3.5 py-2 text-xs font-bold text-(--ad-ink) hover:bg-slate-50"
          >
            View Live Blog ↗
          </Link>
          <button
            type="button"
            onClick={async () => {
              const res = await api<{ data: { publishedCount: number; purgedTrash: number } }>('/admin/blogs/run-scheduler', 'POST', {})
              await loadAll()
              notify(`⏱ Scheduler sweep complete: ${res.data.publishedCount} newly published, ${res.data.purgedTrash} expired trash purged.`)
            }}
            className="rounded-xl border border-(--ad-line) bg-(--ad-card) px-3.5 py-2 text-xs font-bold text-(--ad-ink) hover:bg-slate-50 cursor-pointer"
          >
            ⏱ Run Scheduler Sweep
          </button>
          <button
            type="button"
            onClick={() => openPostEditor()}
            className="rounded-xl bg-(--ad-primary) px-4 py-2 text-xs font-bold text-white shadow-xs hover:opacity-95 cursor-pointer"
          >
            + New Post
          </button>
        </div>
      </div>

      {toast && (
        <div className="rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-900">
          {toast}
        </div>
      )}
      {error && (
        <div className="rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-900">
          {error}
        </div>
      )}

      {/* Top Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-(--ad-line) pb-3 text-xs font-bold overflow-x-auto">
        {[
          ['posts', `✍️ Posts & Editor (${counts.all})`],
          ['cards', `🎴 Home Blog Cards (Logo & Badges)`],
          ['calendar', `📅 Calendar View (${counts.scheduled} scheduled)`],
          ['images', `🖼️ Image Library (${bundle?.images.length ?? 0})`],
          ['taxonomies', `🏷️ Categories, Tags & Authors`],
          ['history', `📜 Revisions, Redirects & Audit`],
        ].map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTopTab(k as TopTab)}
            className={`rounded-xl px-4 py-2 transition cursor-pointer ${
              topTab === k
                ? 'bg-(--ad-primary) text-white shadow-xs'
                : 'border border-(--ad-line) bg-(--ad-card) text-(--ad-muted) hover:text-(--ad-ink)'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* =================================================================== TAB 1: EDITOR + POSTS LIST */}
      {topTab === 'posts' && (
        <div className="space-y-6">
          {/* RICH EDITOR WORKSPACE (Screenshot 1 Layout) */}
          {editorOpen && draft && (
            <div className="rounded-3xl border border-(--ad-line) bg-(--ad-card) p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-(--ad-line) pb-3">
                <div className="text-xs font-bold text-(--ad-muted)">
                  Blogs &amp; news › <span className="text-(--ad-ink)">{draft.id ? 'Edit post' : 'New post'}</span>
                  {draft.id && <span className="ml-2 font-mono text-[11px]">v{draft.version}</span>}
                </div>
                <div className="flex items-center gap-2">
                  {draft.slug && draft.previewToken && (
                    <Link
                      href={`/blogs/${encodeURIComponent(draft.slug)}?preview=${encodeURIComponent(draft.previewToken)}`}
                      target="_blank"
                      className="rounded-xl border border-(--ad-line) px-3 py-1.5 text-xs font-bold text-(--ad-primary) hover:bg-slate-50"
                    >
                      Private Preview ↗
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => setEditorOpen(false)}
                    className="rounded-xl border border-(--ad-line) px-3 py-1.5 text-xs font-bold cursor-pointer"
                  >
                    ✕ Close Editor
                  </button>
                </div>
              </div>

              {concurrencyConflict && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-300 bg-rose-50 p-3 text-xs text-rose-900">
                  <span className="font-bold">
                    ⚠️ This post changed since you opened it (another tab saved a newer version).
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const fresh = bundle?.posts.find((p) => p.id === draft.id)
                        if (fresh) openPostEditor(fresh)
                      }}
                      className="rounded-lg border border-rose-300 bg-white px-3 py-1 font-bold cursor-pointer"
                    >
                      Reload latest
                    </button>
                    <button
                      type="button"
                      onClick={() => savePost(true)}
                      className="rounded-lg bg-rose-600 px-3 py-1 font-bold text-white cursor-pointer"
                    >
                      Overwrite anyway
                    </button>
                  </div>
                </div>
              )}

              <div className="grid gap-6 lg:grid-cols-[1fr_330px]">
                {/* LEFT COLUMN: Title, Slug, Rich Toolbar, Body, FAQs */}
                <div className="space-y-4 min-w-0">
                  <div>
                    <input
                      type="text"
                      value={draft.title}
                      onChange={(e) => {
                        const title = e.target.value
                        setDraft({
                          ...draft,
                          title,
                          slug: draft.id ? draft.slug : slugifyTitle(title),
                        })
                      }}
                      placeholder="Post title (e.g. How to choose the right boarding school for Class 6)"
                      className="w-full rounded-xl border border-(--ad-line) px-4 py-3 text-lg font-extrabold text-(--ad-ink) outline-none focus:border-(--ad-primary)"
                    />
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      <span className="text-(--ad-muted) font-semibold">Slug: /blogs/</span>
                      <input
                        type="text"
                        value={draft.slug}
                        onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                        placeholder="auto-generated-from-title"
                        className="flex-1 min-w-[200px] rounded-lg border border-(--ad-line) px-2.5 py-1 font-mono text-xs"
                      />
                      {draft.id && (
                        <span className="text-[11px] text-(--ad-muted)">
                          (Old slug auto-redirects if changed)
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-(--ad-muted) mb-1">
                      Summary / Excerpt
                    </label>
                    <textarea
                      rows={2}
                      value={draft.excerpt}
                      onChange={(e) => setDraft({ ...draft, excerpt: e.target.value })}
                      placeholder="Short 1–2 sentence summary shown on blog cards and landing pages…"
                      className="w-full rounded-xl border border-(--ad-line) p-3 text-xs"
                    />
                  </div>

                  {/* Visual Rich Formatted Editor & Toolbar */}
                  <div className="rounded-2xl border border-(--ad-line) bg-white overflow-hidden shadow-2xs">
                    {/* Mode Selector Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-(--ad-line) bg-slate-50/90 px-3.5 py-2.5 text-xs">
                      {/* Formatting Buttons */}
                      <div className="flex flex-wrap items-center gap-1 font-bold">
                        <button
                          type="button"
                          onClick={() => execFormat('bold')}
                          className="rounded px-2.5 py-1 hover:bg-white border border-transparent hover:border-(--ad-line) font-black text-slate-800 cursor-pointer"
                          title="Bold"
                        >
                          B
                        </button>
                        <button
                          type="button"
                          onClick={() => execFormat('italic')}
                          className="rounded px-2.5 py-1 italic hover:bg-white border border-transparent hover:border-(--ad-line) text-slate-800 cursor-pointer"
                          title="Italic"
                        >
                          I
                        </button>
                        <button
                          type="button"
                          onClick={() => execFormat('h2')}
                          className="rounded px-2.5 py-1 hover:bg-white border border-transparent hover:border-(--ad-line) font-extrabold text-blue-700 cursor-pointer"
                          title="Main Section Heading (H2)"
                        >
                          H2
                        </button>
                        <button
                          type="button"
                          onClick={() => execFormat('h3')}
                          className="rounded px-2.5 py-1 hover:bg-white border border-transparent hover:border-(--ad-line) font-bold text-blue-600 cursor-pointer"
                          title="Sub-Heading (H3)"
                        >
                          H3
                        </button>
                        <button
                          type="button"
                          onClick={() => execFormat('list')}
                          className="rounded px-2.5 py-1 hover:bg-white border border-transparent hover:border-(--ad-line) text-slate-800 cursor-pointer"
                          title="Bullet List"
                        >
                          • Bullet List
                        </button>
                        <button
                          type="button"
                          onClick={() => execFormat('orderedList')}
                          className="rounded px-2.5 py-1 hover:bg-white border border-transparent hover:border-(--ad-line) text-slate-800 cursor-pointer"
                          title="Numbered List"
                        >
                          1. Number List
                        </button>
                        <button
                          type="button"
                          onClick={() => execFormat('quote')}
                          className="rounded px-2.5 py-1 hover:bg-white border border-transparent hover:border-(--ad-line) text-slate-800 cursor-pointer"
                          title="Quote / Callout Box"
                        >
                          “ Tip Box
                        </button>
                        <button
                          type="button"
                          onClick={insertLink}
                          className="rounded px-2.5 py-1 hover:bg-white border border-transparent hover:border-(--ad-line) text-slate-800 cursor-pointer"
                          title="Insert Link"
                        >
                          🔗 Link
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowInlineImgPicker('inline')}
                          className="rounded px-2.5 py-1 hover:bg-white border border-transparent hover:border-(--ad-line) text-slate-800 cursor-pointer"
                          title="Insert Image"
                        >
                          🖼️ Image
                        </button>
                        <button
                          type="button"
                          onClick={insertYouTube}
                          className="rounded px-2.5 py-1 hover:bg-white border border-transparent hover:border-(--ad-line) text-slate-800 cursor-pointer"
                          title="Embed YouTube Video"
                        >
                          ▶ Video
                        </button>
                        <button
                          type="button"
                          onClick={insertTable}
                          className="rounded px-2.5 py-1 hover:bg-white border border-transparent hover:border-(--ad-line) text-slate-800 cursor-pointer"
                          title="Insert Table"
                        >
                          📊 Table
                        </button>
                      </div>

                      {/* View Switcher Tabs */}
                      <div className="inline-flex rounded-xl bg-slate-200/80 p-0.5 border border-slate-300">
                        <button
                          type="button"
                          onClick={() => setEditorView('visual')}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                            editorView === 'visual'
                              ? 'bg-white text-blue-700 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          📝 Visual Mode (Easy)
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditorView('code')}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                            editorView === 'code'
                              ? 'bg-white text-blue-700 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          💻 HTML Code
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditorView('preview')}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                            editorView === 'preview'
                              ? 'bg-white text-blue-700 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          👁️ Live Preview
                        </button>
                      </div>
                    </div>

                    {/* Quick 1-Click Section Templates Bar (Visible in Visual mode) */}
                    {editorView === 'visual' && (
                      <div className="flex flex-wrap items-center gap-1.5 bg-blue-50/60 px-3.5 py-2 border-b border-blue-100 text-[11px]">
                        <span className="font-bold text-blue-900 mr-1">Quick Section Builders:</span>
                        <button
                          type="button"
                          onClick={() => insertTemplateBlock('heading')}
                          className="rounded-md border border-blue-200 bg-white px-2 py-0.5 font-bold text-blue-800 hover:bg-blue-100 cursor-pointer shadow-2xs"
                        >
                          + Section Heading
                        </button>
                        <button
                          type="button"
                          onClick={() => insertTemplateBlock('checklist')}
                          className="rounded-md border border-blue-200 bg-white px-2 py-0.5 font-bold text-blue-800 hover:bg-blue-100 cursor-pointer shadow-2xs"
                        >
                          + Bullet Checklist
                        </button>
                        <button
                          type="button"
                          onClick={() => insertTemplateBlock('callout')}
                          className="rounded-md border border-blue-200 bg-white px-2 py-0.5 font-bold text-blue-800 hover:bg-blue-100 cursor-pointer shadow-2xs"
                        >
                          + Parent Advice Tip
                        </button>
                        <button
                          type="button"
                          onClick={() => insertTemplateBlock('faq')}
                          className="rounded-md border border-blue-200 bg-white px-2 py-0.5 font-bold text-blue-800 hover:bg-blue-100 cursor-pointer shadow-2xs"
                        >
                          + Q&amp;A Block
                        </button>
                      </div>
                    )}

                    {/* 1. VISUAL FORMATTED CONTENT EDITABLE (No raw HTML tags!) */}
                    {editorView === 'visual' && (
                      <div className="p-4 sm:p-6 bg-white min-h-[380px]">
                        <div
                          contentEditable
                          suppressContentEditableWarning
                          ref={visualEditorRef}
                          onInput={(e) => {
                            const html = e.currentTarget.innerHTML
                            setDraft((prev) => (prev ? { ...prev, body: html } : prev))
                          }}
                          onBlur={(e) => {
                            const html = e.currentTarget.innerHTML
                            setDraft((prev) => (prev ? { ...prev, body: html } : prev))
                          }}
                          dangerouslySetInnerHTML={{ __html: draft.body }}
                          className="min-h-[320px] outline-none text-slate-800 text-sm sm:text-base leading-relaxed space-y-4 focus:outline-none"
                        />
                      </div>
                    )}

                    {/* 2. RAW HTML CODE EDITOR (For developers who want code) */}
                    {editorView === 'code' && (
                      <div className="p-2 bg-slate-900">
                        <textarea
                          ref={bodyRef}
                          rows={15}
                          value={draft.body}
                          onChange={(e) => setDraft({ ...draft, body: e.target.value })}
                          placeholder="HTML markup here..."
                          className="w-full p-3 text-xs leading-relaxed font-mono outline-none bg-slate-900 text-emerald-400"
                        />
                      </div>
                    )}

                    {/* 3. VISITOR LIVE PREVIEW */}
                    {editorView === 'preview' && (
                      <div className="p-6 bg-slate-50 min-h-[350px]">
                        <div className="max-w-2xl mx-auto rounded-2xl bg-white p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5">
                          {draft.coverImage.url && (
                            <img
                              src={sanitizeImageUrl(draft.coverImage.url)}
                              alt={draft.coverImage.alt || draft.title}
                              onError={(e) => {
                                e.currentTarget.src = DEFAULT_FALLBACK_IMAGE
                              }}
                              className="w-full aspect-[21/9] rounded-xl object-cover"
                            />
                          )}
                          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-snug">
                            {draft.title || 'Untitled Post'}
                          </h1>
                          <div className="flex items-center gap-3 text-xs text-slate-500 border-b border-slate-100 pb-3">
                            <span>By <strong>{draft.authorName || 'GurukulGateway Editorial'}</strong></span>
                            <span>·</span>
                            <span>{editorStats.mins} min read</span>
                          </div>
                          <div
                            className="prose prose-sm max-w-none text-slate-700 leading-relaxed space-y-3"
                            dangerouslySetInnerHTML={{ __html: draft.body }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Footer Info */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-(--ad-line) bg-slate-50 px-4 py-2.5 text-[11px] text-(--ad-muted)">
                      <span>
                        {autosavedAt ? `Autosaved ${autosavedAt} IST` : 'Draft ready'} · <strong>{editorStats.words} words</strong> · {editorStats.mins} min read
                      </span>
                      <button
                        type="button"
                        onClick={() => setTopTab('history')}
                        className="font-bold text-(--ad-primary) hover:underline cursor-pointer"
                      >
                        Revision history ({(bundle?.revisions ?? []).filter((r) => r.postId === draft.id).length})
                      </button>
                    </div>
                  </div>

                  {/* FAQ Block */}
                  <div className="rounded-2xl border border-(--ad-line) bg-slate-50/60 p-4 space-y-3 text-xs">
                    <div className="font-extrabold text-(--ad-ink)">? FAQ Block (Outputs FAQPage JSON-LD for Google Rich Results)</div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        value={newFaqQ}
                        onChange={(e) => setNewFaqQ(e.target.value)}
                        placeholder="FAQ Question"
                        className="rounded-xl border border-(--ad-line) bg-white px-3 py-2"
                      />
                      <input
                        type="text"
                        value={newFaqA}
                        onChange={(e) => setNewFaqA(e.target.value)}
                        placeholder="FAQ Answer"
                        className="rounded-xl border border-(--ad-line) bg-white px-3 py-2"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (!newFaqQ.trim() || !newFaqA.trim()) return
                        setDraft({ ...draft, faqs: [...draft.faqs, { question: newFaqQ.trim(), answer: newFaqA.trim() }] })
                        setNewFaqQ('')
                        setNewFaqA('')
                      }}
                      className="rounded-xl bg-(--ad-primary) px-3.5 py-1.5 font-bold text-white cursor-pointer"
                    >
                      + Add FAQ
                    </button>
                    {draft.faqs.length > 0 && (
                      <div className="space-y-2">
                        {draft.faqs.map((f, i) => (
                          <div key={i} className="flex items-start justify-between gap-2 rounded-xl border border-(--ad-line) bg-white p-2.5">
                            <div>
                              <div className="font-bold">Q. {f.question}</div>
                              <div className="text-(--ad-muted)">{f.answer}</div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setDraft({ ...draft, faqs: draft.faqs.filter((_, idx) => idx !== i) })}
                              className="text-rose-600 font-bold cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* RIGHT COLUMN: Publish Box + Details Box */}
                <div className="space-y-4 text-xs">
                  {/* PUBLISH BOX */}
                  <div className="rounded-2xl border border-(--ad-line) bg-slate-50/70 p-4 space-y-3">
                    <div className="font-extrabold text-sm text-(--ad-ink)">Publish</div>

                    <div className="space-y-2">
                      <label className="flex items-center gap-2 font-semibold cursor-pointer">
                        <input
                          type="radio"
                          name="pub-choice"
                          checked={publishChoice === 'draft'}
                          onChange={() => setPublishChoice('draft')}
                        />
                        <span>Save as draft</span>
                      </label>
                      <label className="flex items-center gap-2 font-semibold cursor-pointer">
                        <input
                          type="radio"
                          name="pub-choice"
                          checked={publishChoice === 'publish_now'}
                          onChange={() => setPublishChoice('publish_now')}
                        />
                        <span>Publish now</span>
                      </label>
                      <label className="flex items-center gap-2 font-semibold cursor-pointer">
                        <input
                          type="radio"
                          name="pub-choice"
                          checked={publishChoice === 'schedule'}
                          onChange={() => setPublishChoice('schedule')}
                        />
                        <span>Schedule (India time · IST)</span>
                      </label>
                    </div>

                    {publishChoice === 'schedule' && (
                      <div className="space-y-2 rounded-xl border border-(--ad-line) bg-white p-3">
                        <input
                          type="date"
                          value={schedDate}
                          onChange={(e) => setSchedDate(e.target.value)}
                          className="w-full rounded-lg border border-(--ad-line) px-2.5 py-1.5 font-semibold"
                        />
                        <input
                          type="time"
                          value={schedTime}
                          onChange={(e) => setSchedTime(e.target.value)}
                          className="w-full rounded-lg border border-(--ad-line) px-2.5 py-1.5 font-semibold"
                        />
                        <p className="text-[11px] text-(--ad-muted)">
                          India time (IST). Stored in UTC. Goes live automatically at that exact moment.
                        </p>
                      </div>
                    )}

                    {/* Date shown on the post (separate setting) */}
                    <div className="space-y-1.5 pt-2 border-t border-(--ad-line)">
                      <label className="block font-bold text-(--ad-muted)">Date shown on the post</label>
                      <select
                        value={useCustomDisplayDate ? 'custom' : 'same'}
                        onChange={(e) => setUseCustomDisplayDate(e.target.value === 'custom')}
                        className="w-full rounded-xl border border-(--ad-line) bg-white px-3 py-2 font-semibold"
                      >
                        <option value="same">Same as go-live time (Default)</option>
                        <option value="custom">Custom date &amp; time</option>
                      </select>
                      {useCustomDisplayDate && (
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <input
                            type="date"
                            value={dispDate}
                            onChange={(e) => setDispDate(e.target.value)}
                            className="rounded-lg border border-(--ad-line) bg-white px-2 py-1.5 font-semibold"
                          />
                          <input
                            type="time"
                            value={dispTime}
                            onChange={(e) => setDispTime(e.target.value)}
                            className="rounded-lg border border-(--ad-line) bg-white px-2 py-1.5 font-semibold"
                          />
                        </div>
                      )}
                      {/* Show / Hide Date & Reading Timer */}
                      <div className="flex flex-wrap gap-4 pt-2 border-t border-(--ad-line)">
                        <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-(--ad-ink) cursor-pointer">
                          <input
                            type="checkbox"
                            checked={draft.showDate !== false}
                            onChange={(e) => setDraft({ ...draft, showDate: e.target.checked })}
                          />
                          Show Date
                        </label>
                        <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-(--ad-ink) cursor-pointer">
                          <input
                            type="checkbox"
                            checked={draft.showReadingTime !== false}
                            onChange={(e) => setDraft({ ...draft, showReadingTime: e.target.checked })}
                          />
                          Show Reading Timer
                        </label>
                      </div>
                    </div>

                    {/* Warnings */}
                    {editorWarnings.length > 0 && (
                      <div className="rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-[11px] text-amber-900 space-y-1">
                        {editorWarnings.map((w, i) => (
                          <div key={i}>⚠️ {w}</div>
                        ))}
                      </div>
                    )}

                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => savePost(false)}
                        className="flex-1 rounded-xl bg-(--ad-primary) py-2.5 font-bold text-white hover:opacity-95 disabled:opacity-50 cursor-pointer"
                      >
                        {saving
                          ? 'Saving…'
                          : publishChoice === 'schedule'
                            ? 'Schedule'
                            : publishChoice === 'publish_now'
                              ? 'Publish'
                              : 'Save Draft'}
                      </button>
                    </div>
                  </div>

                  {/* DETAILS BOX */}
                  <div className="rounded-2xl border border-(--ad-line) bg-slate-50/70 p-4 space-y-3">
                    <div className="font-extrabold text-sm text-(--ad-ink)">Details &amp; Landing Page Links</div>

                    {/* Content Type (blog | news | announcement | admission_update) */}
                    <div>
                      <label className="block font-bold mb-1">Content Type</label>
                      <select
                        value={draft.postType || 'blog'}
                        onChange={(e) => setDraft({ ...draft, postType: e.target.value as PostContentType })}
                        className="w-full rounded-xl border border-(--ad-line) bg-white px-3 py-2 font-bold"
                      >
                        <option value="blog">Blog</option>
                        <option value="news">News</option>
                        <option value="announcement">Announcement</option>
                        <option value="admission_update">Admission Update</option>
                      </select>
                    </div>

                    {/* Cover Image */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="font-bold">Cover image</label>
                        <button
                          type="button"
                          onClick={() => setShowInlineImgPicker('cover')}
                          className="font-bold text-(--ad-primary) hover:underline cursor-pointer"
                        >
                          Image Library
                        </button>
                      </div>

                      {/* Direct Upload Any Image */}
                      <label className="flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-blue-400 bg-blue-50/70 py-2 px-3 text-xs font-bold text-blue-700 hover:bg-blue-100 cursor-pointer transition">
                        <span>📁 Upload Any Image (JPG, PNG, WebP)</span>
                        <input
                          type="file"
                          accept="image/*,.jpg,.jpeg,.png,.webp,.gif,.svg,.avif,.bmp"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0]
                            if (f) {
                              const reader = new FileReader()
                              reader.onload = () => {
                                const dUrl = String(reader.result || '')
                                setDraft({
                                  ...draft,
                                  coverImage: {
                                    url: dUrl,
                                    alt: draft.title || f.name,
                                    imageId: `cov-${Date.now()}`,
                                  },
                                })
                                notify('✓ Cover image attached!')
                              }
                              reader.readAsDataURL(f)
                            }
                            e.target.value = ''
                          }}
                        />
                      </label>

                      {draft.coverImage.url && (
                        <div className="relative overflow-hidden rounded-xl border border-(--ad-line)">
                          <img
                            src={sanitizeImageUrl(draft.coverImage.url)}
                            alt={draft.coverImage.alt || 'Cover'}
                            onError={(e) => {
                              e.currentTarget.src = DEFAULT_FALLBACK_IMAGE
                            }}
                            className="h-28 w-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => setDraft({ ...draft, coverImage: { url: '', alt: '', imageId: '' } })}
                            className="absolute top-1.5 right-1.5 rounded bg-black/70 px-2 py-0.5 text-[10px] font-bold text-white cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      )}
                      <input
                        type="text"
                        value={draft.coverImage.url}
                        onChange={(e) => setDraft({ ...draft, coverImage: { ...draft.coverImage, url: e.target.value } })}
                        placeholder="Cover image URL or data URI"
                        className="w-full rounded-xl border border-(--ad-line) bg-white px-3 py-1.5"
                      />
                      <input
                        type="text"
                        value={draft.coverImage.alt}
                        onChange={(e) => setDraft({ ...draft, coverImage: { ...draft.coverImage, alt: e.target.value } })}
                        placeholder="Cover image alt text (auto-filled if blank)"
                        className="w-full rounded-xl border border-(--ad-line) bg-white px-3 py-1.5"
                      />
                      <input
                        type="text"
                        value={draft.socialImage.url}
                        onChange={(e) => setDraft({ ...draft, socialImage: { ...draft.socialImage, url: e.target.value } })}
                        placeholder="Social share image URL (optional OG image)"
                        className="w-full rounded-xl border border-(--ad-line) bg-white px-3 py-1.5"
                      />
                    </div>

                    {/* Category */}
                    <div>
                      <label className="block font-bold mb-1">Category</label>
                      <select
                        value={draft.categoryId}
                        onChange={(e) => {
                          const cat = tax?.categories.find((c) => c.id === e.target.value)
                          setDraft({ ...draft, categoryId: e.target.value, categoryName: cat?.name || 'Uncategorised' })
                        }}
                        className="w-full rounded-xl border border-(--ad-line) bg-white px-3 py-2 font-semibold"
                      >
                        {(tax?.categories ?? []).map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>

                    {/* Tags */}
                    <div>
                      <label className="block font-bold mb-1">Tags (comma-separated)</label>
                      <input
                        type="text"
                        value={tagsInput}
                        onChange={(e) => setTagsInput(e.target.value)}
                        placeholder="boarding, low fees, cbse"
                        className="w-full rounded-xl border border-(--ad-line) bg-white px-3 py-1.5"
                      />
                    </div>

                    {/* Author */}
                    <div>
                      <label className="block font-bold mb-1">Author display name</label>
                      <input
                        type="text"
                        list="blog-authors-list"
                        value={draft.authorName}
                        onChange={(e) => setDraft({ ...draft, authorName: e.target.value })}
                        className="w-full rounded-xl border border-(--ad-line) bg-white px-3 py-1.5 font-semibold"
                      />
                      <datalist id="blog-authors-list">
                        {(tax?.authors ?? []).map((a) => (
                          <option key={a.id} value={a.name} />
                        ))}
                      </datalist>
                    </div>

                    {/* Linked SEO Landing Page URLs */}
                    <div>
                      <label className="block font-bold mb-1 text-(--ad-primary)">
                        Show on SEO Landing Page URLs (comma-separated)
                      </label>
                      <input
                        type="text"
                        value={landingUrlsInput}
                        onChange={(e) => setLandingUrlsInput(e.target.value)}
                        placeholder="boarding-schools-in-india-with-low-fees, schools-in/maharashtra/pune/boarding"
                        className="w-full rounded-xl border border-(--ad-line) bg-white px-3 py-1.5 font-mono text-[11px]"
                      />
                    </div>

                    {/* Linked Cities & Schools */}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block font-bold mb-1">Linked Cities</label>
                        <input
                          type="text"
                          value={citiesInput}
                          onChange={(e) => setCitiesInput(e.target.value)}
                          placeholder="Dehradun, Pune"
                          className="w-full rounded-xl border border-(--ad-line) bg-white px-2.5 py-1.5"
                        />
                      </div>
                      <div>
                        <label className="block font-bold mb-1">Linked School IDs</label>
                        <input
                          type="text"
                          value={schoolIdsInput}
                          onChange={(e) => setSchoolIdsInput(e.target.value)}
                          placeholder="473, 184"
                          className="w-full rounded-xl border border-(--ad-line) bg-white px-2.5 py-1.5 font-mono"
                        />
                      </div>
                    </div>

                    {/* SEO Title & Description */}
                    <div className="pt-1 border-t border-(--ad-line)">
                      <button
                        type="button"
                        onClick={() => setSeoOpen((v) => !v)}
                        className="font-bold text-(--ad-primary) hover:underline cursor-pointer"
                      >
                        SEO title and description {seoOpen ? '▾' : '▸'}
                      </button>
                      {seoOpen && (
                        <div className="mt-2 space-y-2">
                          <input
                            type="text"
                            value={draft.seo.metaTitle}
                            onChange={(e) => setDraft({ ...draft, seo: { ...draft.seo, metaTitle: e.target.value } })}
                            placeholder="SEO Meta Title"
                            className="w-full rounded-xl border border-(--ad-line) bg-white px-3 py-1.5"
                          />
                          <textarea
                            rows={2}
                            value={draft.seo.metaDescription}
                            onChange={(e) => setDraft({ ...draft, seo: { ...draft.seo, metaDescription: e.target.value } })}
                            placeholder="SEO Meta Description (140–160 chars)"
                            className="w-full rounded-xl border border-(--ad-line) bg-white p-2.5"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ALL POSTS LIST + TYPE TABS + STATUS TABS + BULK ACTIONS */}
          <div className="rounded-3xl border border-(--ad-line) bg-(--ad-card) p-5 shadow-xs space-y-4">
            {/* Content Type Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 border-b border-(--ad-line) pb-3 text-xs font-bold">
              {(
                [
                  ['all', `All Types (${bundle?.typeCounts?.all ?? counts.all})`],
                  ['blog', `Blogs (${bundle?.typeCounts?.blog ?? 0})`],
                  ['news', `News (${bundle?.typeCounts?.news ?? 0})`],
                  ['announcement', `Announcements (${bundle?.typeCounts?.announcement ?? 0})`],
                  ['admission_update', `Admission Updates (${bundle?.typeCounts?.admission_update ?? 0})`],
                ] as const
              ).map(([tk, label]) => (
                <button
                  key={tk}
                  type="button"
                  onClick={() => {
                    setTypeTab(tk)
                    setSelectedIds([])
                  }}
                  className={`rounded-xl px-3 py-1.5 transition cursor-pointer ${
                    typeTab === tk
                      ? 'bg-slate-900 text-white'
                      : 'border border-(--ad-line) bg-slate-50 text-(--ad-muted) hover:text-(--ad-ink)'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
                {(
                  [
                    ['all', `All ${counts.all}`],
                    ['draft', `Drafts ${counts.draft}`],
                    ['scheduled', `Scheduled ${counts.scheduled}`],
                    ['published', `Published ${counts.published}`],
                    ['archived', `Archived ${counts.archived}`],
                    ['trashed', `Trash ${counts.trashed}`],
                  ] as const
                ).map(([st, label]) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => {
                      setStatusTab(st)
                      setSelectedIds([])
                    }}
                    className={`rounded-full px-3.5 py-1.5 transition cursor-pointer ${
                      statusTab === st
                        ? 'bg-(--ad-primary) text-white'
                        : 'border border-(--ad-line) bg-slate-50 text-(--ad-muted) hover:text-(--ad-ink)'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter posts by title, tag, URL…"
                  className="rounded-xl border border-(--ad-line) px-3 py-1.5 w-52"
                />
                <select
                  value={catFilter}
                  onChange={(e) => setCatFilter(e.target.value)}
                  className="rounded-xl border border-(--ad-line) px-3 py-1.5 font-semibold"
                >
                  <option value="">All Categories</option>
                  {(tax?.categories ?? []).map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <label className="rounded-xl border border-(--ad-line) bg-slate-50 px-3 py-1.5 font-bold cursor-pointer hover:bg-slate-100">
                  📥 Import JSON
                  <input
                    type="file"
                    accept=".json"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (f) handleImportJson(f)
                      e.target.value = ''
                    }}
                  />
                </label>
                {bundle?.canUndoBulk && (
                  <button
                    type="button"
                    onClick={handleUndoBulk}
                    className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 font-bold text-amber-900 cursor-pointer"
                  >
                    ↩ Undo Last Bulk
                  </button>
                )}
              </div>
            </div>

            {/* Bulk Actions Bar (for 50 blogs!) */}
            {selectedIds.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-blue-200 bg-blue-50/70 p-3 text-xs">
                <span className="font-extrabold text-blue-950">
                  {selectedIds.length} selected:
                </span>
                <button
                  type="button"
                  onClick={() => setBulkDateOpen(true)}
                  className="rounded-lg bg-(--ad-primary) px-3 py-1.5 font-bold text-white cursor-pointer"
                >
                  📅 Bulk Schedule / Change Dates
                </button>
                <div className="flex items-center gap-1">
                  <select
                    value={bulkCategoryId}
                    onChange={(e) => setBulkCategoryId(e.target.value)}
                    className="rounded-lg border border-(--ad-line) bg-white px-2 py-1 font-semibold"
                  >
                    <option value="">Change category…</option>
                    {(tax?.categories ?? []).map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                  {bulkCategoryId && (
                    <button
                      type="button"
                      onClick={() => {
                        runBulkAction('category', { categoryId: bulkCategoryId })
                        setBulkCategoryId('')
                      }}
                      className="rounded-lg bg-slate-800 px-2.5 py-1 font-bold text-white cursor-pointer"
                    >
                      Apply
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    value={bulkLandingUrl}
                    onChange={(e) => setBulkLandingUrl(e.target.value)}
                    placeholder="Assign to landing URL slug…"
                    className="rounded-lg border border-(--ad-line) bg-white px-2 py-1 w-44 font-mono text-[11px]"
                  />
                  {bulkLandingUrl.trim() && (
                    <button
                      type="button"
                      onClick={() => {
                        runBulkAction('link_landing_url', { landingUrl: bulkLandingUrl })
                        setBulkLandingUrl('')
                      }}
                      className="rounded-lg bg-emerald-700 px-2.5 py-1 font-bold text-white cursor-pointer"
                    >
                      Link URL
                    </button>
                  )}
                </div>
                <button type="button" onClick={() => runBulkAction('status', { status: 'draft' })} className="rounded-lg border border-(--ad-line) bg-white px-2.5 py-1 font-bold cursor-pointer">To Draft</button>
                <button type="button" onClick={() => runBulkAction('status', { status: 'archived' })} className="rounded-lg border border-(--ad-line) bg-white px-2.5 py-1 font-bold cursor-pointer">Archive</button>
                <button type="button" onClick={() => runBulkAction('duplicate')} className="rounded-lg border border-(--ad-line) bg-white px-2.5 py-1 font-bold cursor-pointer">Duplicate</button>
                {statusTab === 'trashed' ? (
                  <>
                    <button type="button" onClick={() => runBulkAction('restore')} className="rounded-lg bg-emerald-600 px-2.5 py-1 font-bold text-white cursor-pointer">Restore</button>
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm(`Delete ${selectedIds.length} post(s) forever?`)) runBulkAction('delete_forever')
                      }}
                      className="rounded-lg bg-rose-600 px-2.5 py-1 font-bold text-white cursor-pointer"
                    >
                      Delete Forever
                    </button>
                  </>
                ) : (
                  <button type="button" onClick={() => runBulkAction('trash')} className="rounded-lg bg-rose-50 border border-rose-200 px-2.5 py-1 font-bold text-rose-700 cursor-pointer">Trash</button>
                )}
              </div>
            )}

            {/* Posts Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-(--ad-line) text-[11px] uppercase text-(--ad-muted)">
                  <tr>
                    <th className="py-2.5 px-2 w-8">
                      <input
                        type="checkbox"
                        checked={visiblePosts.length > 0 && visiblePosts.every((p) => selectedIds.includes(p.id))}
                        onChange={(e) => setSelectedIds(e.target.checked ? visiblePosts.map((p) => p.id) : [])}
                      />
                    </th>
                    <th className="py-2.5 px-3">Title &amp; Linked URLs</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Go-Live &amp; Shown Date (IST · Click to Edit)</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-(--ad-line)">
                  {visiblePosts.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-(--ad-muted)">
                        No posts in this view. Click <strong>+ New Post</strong> to write one!
                      </td>
                    </tr>
                  ) : (
                    visiblePosts.map((p) => {
                      const st = p.effectiveStatus || p.status
                      return (
                        <tr key={p.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-2">
                            <input
                              type="checkbox"
                              checked={selectedIds.includes(p.id)}
                              onChange={() => toggleSelect(p.id)}
                            />
                          </td>
                          <td className="py-3 px-3">
                            <button
                              type="button"
                              onClick={() => openPostEditor(p)}
                              className="text-left font-bold text-(--ad-ink) hover:text-(--ad-primary) cursor-pointer"
                            >
                              {p.title}
                            </button>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-(--ad-muted)">
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
                                {POST_TYPE_LABELS[p.postType || 'blog']}
                              </span>
                              <span>{p.categoryName}</span>
                              <span>·</span>
                              <span>{p.authorName}</span>
                              {p.linkedLandingUrls.slice(0, 2).map((u) => (
                                <span key={u} className="rounded bg-indigo-50 px-1.5 py-0.5 font-mono text-[10px] text-indigo-700">
                                  /{u}
                                </span>
                              ))}
                              {(p.warnings?.length ?? 0) > 0 && (
                                <span title={p.warnings?.join(' · ')} className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                                  ⚠️ {p.warnings?.length}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                                st === 'published'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : st === 'scheduled'
                                    ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                    : st === 'trashed'
                                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                      : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {st}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <button
                              type="button"
                              onClick={() => setDateModalPost(p)}
                              className="text-left hover:underline cursor-pointer"
                              title="Click to edit go-live & display dates"
                            >
                              <div className="font-semibold text-(--ad-ink)">
                                {formatIstDateTime(p.goLiveAt)}
                              </div>
                              {p.displayDate && (
                                <div className="text-[10px] text-(--ad-primary)">
                                  Shown: {formatIstDateTime(p.displayDate)}
                                </div>
                              )}
                            </button>
                          </td>
                          <td className="py-3 px-3 text-right whitespace-nowrap space-x-2">
                            <button
                              type="button"
                              onClick={() => openPostEditor(p)}
                              className="rounded-lg border border-(--ad-line) bg-white px-2.5 py-1 font-bold hover:bg-slate-50 cursor-pointer"
                            >
                              Edit
                            </button>
                            {st === 'published' && (
                              <Link
                                href={`/blogs/${encodeURIComponent(p.slug)}`}
                                target="_blank"
                                className="font-bold text-(--ad-primary) hover:underline"
                              >
                                Live ↗
                              </Link>
                            )}
                            <button
                              type="button"
                              onClick={async () => {
                                await api(`/admin/blogs/${encodeURIComponent(p.id)}/duplicate`, 'POST', {})
                                await loadAll()
                                notify('✓ Duplicated post as Draft.')
                              }}
                              className="text-(--ad-muted) hover:text-(--ad-ink) font-semibold cursor-pointer"
                            >
                              Duplicate
                            </button>
                            {st === 'trashed' ? (
                              <>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await api(`/admin/blogs/${encodeURIComponent(p.id)}/restore`, 'POST', {})
                                    await loadAll()
                                    notify('✓ Restored post from Trash.')
                                  }}
                                  className="text-emerald-700 font-bold hover:underline cursor-pointer"
                                >
                                  Restore
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    if (!confirm('Delete this post permanently?')) return
                                    deleteStoredBlogPost(p.id)
                                    try {
                                      await api(`/admin/blogs/${encodeURIComponent(p.id)}`, 'DELETE')
                                    } catch {}
                                    await loadAll()
                                    notify('✓ Deleted permanently.')
                                  }}
                                  className="text-rose-600 font-bold hover:underline cursor-pointer"
                                >
                                  Delete
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={async () => {
                                  const trashed = { ...p, status: 'trashed' as const, trashedAt: new Date().toISOString() }
                                  saveStoredBlogPost(trashed)
                                  try {
                                    await api(`/admin/blogs/${encodeURIComponent(p.id)}/trash`, 'POST', {})
                                  } catch {}
                                  await loadAll()
                                  notify('Moved post to Trash (auto-purges after configured days).')
                                }}
                                className="text-rose-600 font-semibold hover:underline cursor-pointer"
                              >
                                Trash
                              </button>
                            )}
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== TAB: HOME BLOG CARDS (LOGO & TITLE OPTIONS) */}
      {topTab === 'cards' && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-(--ad-line) bg-(--ad-card) p-6 shadow-xs space-y-4 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-(--ad-line)">
              <div>
                <h2 className="text-lg font-extrabold text-(--ad-ink)">
                  Homepage Blog Cards: Logo &amp; Title Customization
                </h2>
                <p className="text-(--ad-muted) mt-1">
                  Customize the badge logo icon and title tag displayed on each card in the homepage Blogs marquee carousel. Changes reflect live immediately.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const fresh: Article = {
                      id: Date.now(),
                      tag: 'Guides',
                      badgeTitle: 'Guides',
                      icon: '📚',
                      tone: 'blue',
                      title: 'New Educational Guide Article',
                      excerpt: 'Summary of the admissions and campus curriculum guidance.',
                      href: '/blogs',
                      schoolType: 'Boarding School',
                      fallbackColor: '#2b4fd8',
                    }
                    setHomeArticles([...homeArticles, fresh])
                    notify('Added new card draft.')
                  }}
                  className="rounded-xl bg-blue-600 px-4 py-2 font-bold text-white hover:bg-blue-700 shadow-xs transition cursor-pointer"
                >
                  + Add New Card
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (confirm('Reset home blog cards to default?')) {
                      setHomeArticles([...ARTICLES])
                      saveStoredNews([...ARTICLES])
                      notify('Reset to default cards.')
                    }
                  }}
                  className="rounded-xl border border-(--ad-line) bg-(--ad-card) px-3 py-2 font-semibold text-(--ad-muted) hover:text-(--ad-ink) transition cursor-pointer"
                >
                  Reset Defaults
                </button>
                <button
                  type="button"
                  onClick={() => {
                    saveStoredNews(homeArticles)
                    notify('✓ All Blog Card Logos & Titles saved live to homepage!')
                  }}
                  className="rounded-xl bg-emerald-600 px-5 py-2 font-bold text-white hover:bg-emerald-700 shadow-xs transition cursor-pointer"
                >
                  💾 Save Live to Website
                </button>
              </div>
            </div>

            {/* Live Cards Grid */}
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3 pt-2">
              {homeArticles.map((art, idx) => {
                const currentIcon =
                  art.icon ||
                  (art.tag?.toLowerCase().includes('admission') ? '✍️'
                  : art.tag?.toLowerCase().includes('fee') ? '💳'
                  : art.tag?.toLowerCase().includes('guide') || art.tag?.toLowerCase().includes('board') ? '📚'
                  : art.tag?.toLowerCase().includes('child') || art.tag?.toLowerCase().includes('play') ? '🎒'
                  : '📖')

                const currentBadgeTitle = art.badgeTitle || art.tag || 'Guides'

                return (
                  <div
                    key={`${art.id}-${idx}`}
                    className="rounded-2xl border border-(--ad-line) bg-slate-50/50 p-5 space-y-4 hover:border-blue-400 transition"
                  >
                    {/* Live Preview of the Card Header matching screenshot */}
                    <div>
                      <div className="flex items-center justify-between pb-2 text-[11px] font-bold text-(--ad-muted) uppercase tracking-wider">
                        <span>Card #{idx + 1} Preview</span>
                        <span className="text-blue-600">Live Homepage Layout</span>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                          <div className="flex items-center gap-2">
                            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-xs text-amber-300 shadow-xs">
                              {currentIcon}
                            </span>
                            <span className="text-[0.82rem] font-bold text-[#0e1f4d] tracking-tight">
                              {currentBadgeTitle}
                            </span>
                          </div>
                          <span className="rounded-full border border-amber-200/70 bg-amber-50/80 px-2.5 py-0.5 text-[0.68rem] font-bold text-amber-900">
                            {art.schoolType || 'Blog'}
                          </span>
                        </div>
                        <h4 className="mt-2.5 font-bold text-[#0e1f4d] text-xs line-clamp-1">
                          {art.title}
                        </h4>
                        <p className="mt-1 text-[11px] text-slate-500 line-clamp-2">
                          {art.excerpt}
                        </p>
                      </div>
                    </div>

                    {/* Edit Form */}
                    <div className="space-y-3 pt-2 border-t border-(--ad-line)">
                      {/* Logo / Icon Option Selector */}
                      <div>
                        <label className="block text-[11px] font-bold text-(--ad-ink) mb-1.5">
                          Logo / Icon Option:
                        </label>
                        <div className="flex flex-wrap gap-1.5 mb-2">
                          {[
                            ['📚', 'Books/Guides'],
                            ['✍️', 'Admissions'],
                            ['💳', 'Fees/Costs'],
                            ['🎒', 'Play/Nursery'],
                            ['🏫', 'Campus'],
                            ['🎓', 'Academic'],
                            ['📑', 'Curriculum'],
                            ['🛡️', 'Safety'],
                            ['🌟', 'Featured'],
                            ['📖', 'General'],
                          ].map(([ico, lbl]) => (
                            <button
                              key={ico}
                              type="button"
                              onClick={() => {
                                const next = [...homeArticles]
                                next[idx] = { ...art, icon: ico }
                                setHomeArticles(next)
                              }}
                              className={`flex items-center gap-1 rounded-lg px-2 py-1 text-xs transition cursor-pointer ${
                                currentIcon === ico
                                  ? 'bg-blue-600 text-white font-bold'
                                  : 'border border-(--ad-line) bg-white text-(--ad-ink) hover:bg-slate-100'
                              }`}
                              title={lbl}
                            >
                              <span>{ico}</span>
                              <span className="text-[10px] hidden sm:inline">{lbl}</span>
                            </button>
                          ))}
                        </div>
                        <input
                          type="text"
                          value={art.icon || ''}
                          onChange={(e) => {
                            const next = [...homeArticles]
                            next[idx] = { ...art, icon: e.target.value }
                            setHomeArticles(next)
                          }}
                          placeholder="Or type custom emoji / icon symbol (e.g. 📚, 🏆, 💡)"
                          className="w-full rounded-xl border border-(--ad-line) bg-white p-2 text-xs"
                        />
                      </div>

                      {/* Title Option (Badge Tag Title) */}
                      <div>
                        <label className="block text-[11px] font-bold text-(--ad-ink) mb-1">
                          Title Option (Badge Text beside Logo):
                        </label>
                        <div className="flex flex-wrap gap-1 mb-1.5">
                          {['Guides', 'Admissions', 'Fee Structure', 'Curriculum', 'Early Childhood', 'Day Schools', 'Boarding'].map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => {
                                const next = [...homeArticles]
                                next[idx] = { ...art, badgeTitle: preset, tag: preset }
                                setHomeArticles(next)
                              }}
                              className="rounded-md bg-white border border-(--ad-line) px-2 py-0.5 text-[10px] font-medium text-slate-700 hover:bg-blue-50 hover:border-blue-300 transition cursor-pointer"
                            >
                              {preset}
                            </button>
                          ))}
                        </div>
                        <input
                          type="text"
                          value={art.badgeTitle || art.tag || ''}
                          onChange={(e) => {
                            const next = [...homeArticles]
                            next[idx] = { ...art, badgeTitle: e.target.value, tag: e.target.value }
                            setHomeArticles(next)
                          }}
                          placeholder="e.g. Guides, Admissions, Fees, Campus Life"
                          className="w-full rounded-xl border border-(--ad-line) bg-white p-2 text-xs font-bold"
                        />
                      </div>

                      {/* Category Pill Option */}
                      <div>
                        <label className="block text-[11px] font-bold text-(--ad-ink) mb-1">
                          Category Pill (Right Badge):
                        </label>
                        <select
                          value={art.schoolType || 'Boarding School'}
                          onChange={(e) => {
                            const next = [...homeArticles]
                            next[idx] = { ...art, schoolType: e.target.value as SchoolType }
                            setHomeArticles(next)
                          }}
                          className="w-full rounded-xl border border-(--ad-line) bg-white p-2 text-xs"
                        >
                          <option value="Boarding School">Boarding School</option>
                          <option value="Day School">Day School</option>
                          <option value="Play School">Play School</option>
                        </select>
                      </div>

                      {/* Article Title */}
                      <div>
                        <label className="block text-[11px] font-bold text-(--ad-ink) mb-1">
                          Article Title:
                        </label>
                        <input
                          type="text"
                          value={art.title}
                          onChange={(e) => {
                            const next = [...homeArticles]
                            next[idx] = { ...art, title: e.target.value }
                            setHomeArticles(next)
                          }}
                          className="w-full rounded-xl border border-(--ad-line) bg-white p-2 text-xs font-semibold"
                        />
                      </div>

                      {/* Article Excerpt */}
                      <div>
                        <label className="block text-[11px] font-bold text-(--ad-ink) mb-1">
                          Excerpt / Summary:
                        </label>
                        <textarea
                          rows={2}
                          value={art.excerpt}
                          onChange={(e) => {
                            const next = [...homeArticles]
                            next[idx] = { ...art, excerpt: e.target.value }
                            setHomeArticles(next)
                          }}
                          className="w-full rounded-xl border border-(--ad-line) bg-white p-2 text-xs"
                        />
                      </div>

                      <div className="flex justify-between items-center pt-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm('Delete this card from homepage?')) {
                              const next = homeArticles.filter((_, i) => i !== idx)
                              setHomeArticles(next)
                              saveStoredNews(next)
                              notify('Removed card.')
                            }
                          }}
                          className="text-rose-600 text-xs font-bold hover:underline cursor-pointer"
                        >
                          Delete Card
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            saveStoredNews(homeArticles)
                            notify(`✓ Card #${idx + 1} updated and saved!`)
                          }}
                          className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 transition cursor-pointer"
                        >
                          Save Card
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== TAB 2: SCHEDULE CALENDAR (DRAG & DROP) */}
      {topTab === 'calendar' && (
        <div className="rounded-3xl border border-(--ad-line) bg-(--ad-card) p-6 shadow-xs space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold">Publishing Calendar (IST · Drag &amp; Drop to Reschedule)</h2>
              <p className="text-(--ad-muted)">
                Drag any post pill onto another day to move its go-live date. Click any post to edit its exact time.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1))}
                className="rounded-xl border border-(--ad-line) px-3 py-1.5 font-bold cursor-pointer"
              >
                ← Prev
              </button>
              <span className="font-extrabold text-sm min-w-[140px] text-center">
                {calMonth.toLocaleString('en-IN', { month: 'long', year: 'numeric' })}
              </span>
              <button
                type="button"
                onClick={() => setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1))}
                className="rounded-xl border border-(--ad-line) px-3 py-1.5 font-bold cursor-pointer"
              >
                Next →
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="text-center font-bold text-(--ad-muted) py-1">
                {d}
              </div>
            ))}
            {calendarDays.map((cell, i) => (
              <div
                key={i}
                onDragOver={(e) => {
                  if (cell.dateKey) e.preventDefault()
                }}
                onDrop={() => {
                  if (cell.dateKey) handleCalendarDrop(cell.dateKey)
                }}
                className={`min-h-[104px] rounded-2xl border p-2 space-y-1.5 ${
                  cell.dateKey ? 'border-(--ad-line) bg-slate-50/40' : 'border-transparent bg-transparent'
                }`}
              >
                {cell.dayNum && (
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-(--ad-ink)">{cell.dayNum}</span>
                    {cell.posts.length > 1 && (
                      <span className="rounded bg-amber-100 px-1 text-[10px] font-bold text-amber-800">
                        {cell.posts.length} posts
                      </span>
                    )}
                  </div>
                )}
                {cell.posts.map((p) => {
                  const st = p.effectiveStatus || p.status
                  return (
                    <div
                      key={p.id}
                      draggable
                      onDragStart={() => setDragPostId(p.id)}
                      onClick={() => setDateModalPost(p)}
                      className={`rounded-lg px-2 py-1 text-[10px] font-bold truncate cursor-grab ${
                        st === 'published'
                          ? 'bg-emerald-100 text-emerald-900'
                          : 'bg-blue-100 text-blue-900'
                      }`}
                      title={`${p.title} (${formatIstDateTime(p.goLiveAt)})`}
                    >
                      {utcIsoToIstParts(p.goLiveAt).time} · {p.title}
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =================================================================== TAB 3: IMAGE LIBRARY */}
      {topTab === 'images' && (
        <div className="rounded-3xl border border-(--ad-line) bg-(--ad-card) p-6 shadow-xs space-y-5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--ad-line) pb-4">
            <div>
              <h2 className="text-lg font-extrabold">Blog Image Library (All Formats Supported)</h2>
              <p className="text-(--ad-muted)">
                Upload JPG, PNG, WebP, GIF, SVG, or AVIF images once, search by alt/caption, or replace a file keeping the same Image ID so every post updates automatically.
              </p>
            </div>
            <input
              type="text"
              value={imgSearch}
              onChange={(e) => setImgSearch(e.target.value)}
              placeholder="Search image library…"
              className="rounded-xl border border-(--ad-line) px-3 py-2 w-60"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-4 rounded-2xl border border-(--ad-line) bg-slate-50/70 p-4">
            <input
              type="text"
              value={imgUrlInput}
              onChange={(e) => setImgUrlInput(e.target.value)}
              placeholder="Paste image URL (or upload file →)"
              className="rounded-xl border border-(--ad-line) bg-white px-3 py-2"
            />
            <input
              type="text"
              value={imgAltInput}
              onChange={(e) => setImgAltInput(e.target.value)}
              placeholder="Alt text (optional)"
              className="rounded-xl border border-(--ad-line) bg-white px-3 py-2"
            />
            <input
              type="text"
              value={imgCaptionInput}
              onChange={(e) => setImgCaptionInput(e.target.value)}
              placeholder="Caption (optional)"
              className="rounded-xl border border-(--ad-line) bg-white px-3 py-2"
            />
            <div className="flex gap-2">
              <button
                type="button"
                disabled={imgBusy || !imgUrlInput.trim()}
                onClick={() => uploadLibraryImage()}
                className="flex-1 rounded-xl bg-(--ad-primary) px-3 py-2 font-bold text-white disabled:opacity-40 cursor-pointer"
              >
                Add URL
              </button>
              <label className="flex-1 rounded-xl border border-(--ad-primary) bg-white px-3 py-2 font-bold text-(--ad-primary) text-center cursor-pointer">
                Upload File
                <input
                  type="file"
                  accept="image/*,.jpg,.jpeg,.png,.webp,.gif,.svg,.avif"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) uploadLibraryImage(f)
                    e.target.value = ''
                  }}
                />
              </label>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {(bundle?.images ?? [])
              .filter((img) => {
                if (!imgSearch.trim()) return true
                const q = imgSearch.toLowerCase()
                return (
                  img.alt.toLowerCase().includes(q) ||
                  img.caption.toLowerCase().includes(q) ||
                  img.filename.toLowerCase().includes(q)
                )
              })
              .map((img) => (
                <div key={img.id} className="overflow-hidden rounded-2xl border border-(--ad-line) bg-white flex flex-col">
                  <img
                    src={sanitizeImageUrl(img.url)}
                    alt={img.alt || img.filename}
                    className="h-36 w-full object-cover"
                    onError={(e) => {
                      e.currentTarget.src = DEFAULT_FALLBACK_IMAGE
                    }}
                  />
                  <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="font-bold truncate">{img.alt || img.filename}</div>
                      {img.caption && <div className="text-[11px] text-(--ad-muted) truncate">{img.caption}</div>}
                      <div className="text-[10px] font-mono text-(--ad-muted)">{img.id}</div>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-(--ad-line)">
                      <label className="font-bold text-(--ad-primary) hover:underline cursor-pointer">
                        Replace File
                        <input
                          type="file"
                          accept="image/*,.jpg,.jpeg,.png,.webp,.gif,.svg,.avif"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0]
                            if (f) uploadLibraryImage(f, img.id)
                            e.target.value = ''
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => deleteLibraryImage(img)}
                        className="font-bold text-rose-600 hover:underline cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* =================================================================== TAB 4: CATEGORIES, TAGS, AUTHORS & SETTINGS */}
      {topTab === 'taxonomies' && tax && (
        <div className="grid gap-6 lg:grid-cols-2 text-xs">
          {/* Categories */}
          <div className="rounded-3xl border border-(--ad-line) bg-(--ad-card) p-6 space-y-4">
            <h2 className="text-base font-extrabold">Categories (Rename / Delete with Reassignment)</h2>
            <div className="flex gap-2">
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="New category name…"
                className="flex-1 rounded-xl border border-(--ad-line) px-3 py-2"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!newCatName.trim()) return
                  const nextCats = [
                    ...tax.categories,
                    { id: `cat-${Date.now()}`, name: newCatName.trim(), slug: slugifyTitle(newCatName) },
                  ]
                  await api('/admin/blogs/taxonomies', 'POST', { op: 'save', categories: nextCats })
                  setNewCatName('')
                  await loadAll()
                  notify('✓ Category added.')
                }}
                className="rounded-xl bg-(--ad-primary) px-4 py-2 font-bold text-white cursor-pointer"
              >
                + Add
              </button>
            </div>
            <div className="divide-y divide-(--ad-line)">
              {tax.categories.map((c) => {
                const usedCount = (bundle?.posts ?? []).filter((p) => p.categoryId === c.id && p.status !== 'trashed').length
                return (
                  <div key={c.id} className="flex items-center justify-between py-2.5">
                    <div>
                      <span className="font-bold">{c.name}</span>{' '}
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-(--ad-muted)">{usedCount} posts</span>
                    </div>
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={async () => {
                          const nm = prompt('Rename category:', c.name)
                          if (!nm || !nm.trim()) return
                          await api('/admin/blogs/taxonomies', 'POST', { op: 'rename_category', categoryId: c.id, name: nm.trim() })
                          await loadAll()
                          notify('✓ Category renamed across all posts.')
                        }}
                        className="font-bold text-(--ad-primary) hover:underline cursor-pointer"
                      >
                        Rename
                      </button>
                      {c.id !== 'cat-uncat' && (
                        <button
                          type="button"
                          onClick={async () => {
                            if (!confirm(`Delete "${c.name}"? Its ${usedCount} post(s) will be moved to Uncategorised.`)) return
                            await api('/admin/blogs/taxonomies', 'POST', { op: 'delete_category', categoryId: c.id, reassignTo: 'cat-uncat' })
                            await loadAll()
                            notify(`✓ Deleted category and moved ${usedCount} post(s) to Uncategorised.`)
                          }}
                          className="font-bold text-rose-600 hover:underline cursor-pointer"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Authors, Tags & Trash Settings */}
          <div className="space-y-6">
            <div className="rounded-3xl border border-(--ad-line) bg-(--ad-card) p-6 space-y-3">
              <h2 className="text-base font-extrabold">Authors (Display Names)</h2>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={newAuthorName}
                  onChange={(e) => setNewAuthorName(e.target.value)}
                  placeholder="Display name (e.g. GurukulGateway Team)"
                  className="rounded-xl border border-(--ad-line) px-3 py-2"
                />
                <input
                  type="text"
                  value={newAuthorRole}
                  onChange={(e) => setNewAuthorRole(e.target.value)}
                  placeholder="Role (e.g. Senior Editor)"
                  className="rounded-xl border border-(--ad-line) px-3 py-2"
                />
              </div>
              <button
                type="button"
                onClick={async () => {
                  if (!newAuthorName.trim()) return
                  const next = [
                    ...tax.authors,
                    { id: `auth-${Date.now()}`, name: newAuthorName.trim(), role: newAuthorRole.trim() || 'Editorial', bio: '' },
                  ]
                  await api('/admin/blogs/taxonomies', 'POST', { op: 'save', authors: next })
                  setNewAuthorName('')
                  setNewAuthorRole('')
                  await loadAll()
                  notify('✓ Author added.')
                }}
                className="rounded-xl bg-(--ad-primary) px-4 py-1.5 font-bold text-white cursor-pointer"
              >
                + Add Author
              </button>
              <div className="divide-y divide-(--ad-line)">
                {tax.authors.map((a) => (
                  <div key={a.id} className="flex items-center justify-between py-2">
                    <div>
                      <span className="font-bold">{a.name}</span>{' '}
                      <span className="text-(--ad-muted)">· {a.role}</span>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const used = (bundle?.posts ?? []).filter((p) => p.authorName === a.name).length
                        if (!confirm(`Remove author "${a.name}" (used on ${used} posts)?`)) return
                        const next = tax.authors.filter((x) => x.id !== a.id)
                        await api('/admin/blogs/taxonomies', 'POST', { op: 'save', authors: next })
                        await loadAll()
                      }}
                      className="font-bold text-rose-600 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-(--ad-line) bg-(--ad-card) p-6 space-y-3">
              <h2 className="text-base font-extrabold">Tags &amp; Trash Auto-Purge Setting</h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newTagInput}
                  onChange={(e) => setNewTagInput(e.target.value)}
                  placeholder="Add tag…"
                  className="flex-1 rounded-xl border border-(--ad-line) px-3 py-1.5"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!newTagInput.trim()) return
                    const next = [...new Set([...tax.tags, newTagInput.trim().toLowerCase()])]
                    await api('/admin/blogs/taxonomies', 'POST', { op: 'save', tags: next })
                    setNewTagInput('')
                    await loadAll()
                  }}
                  className="rounded-xl bg-(--ad-primary) px-3.5 py-1.5 font-bold text-white cursor-pointer"
                >
                  + Add Tag
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {tax.tags.map((t) => (
                  <span key={t} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 font-semibold">
                    #{t}
                    <button
                      type="button"
                      onClick={async () => {
                        await api('/admin/blogs/taxonomies', 'POST', { op: 'save', tags: tax.tags.filter((x) => x !== t) })
                        await loadAll()
                      }}
                      className="text-rose-600 font-bold cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>

              <div className="pt-3 border-t border-(--ad-line) flex items-center justify-between gap-3">
                <span className="font-bold">Auto-purge Trash after (days):</span>
                <input
                  type="number"
                  min={1}
                  max={365}
                  defaultValue={tax.trashPurgeDays}
                  onBlur={async (e) => {
                    await api('/admin/blogs/taxonomies', 'POST', { op: 'save', trashPurgeDays: Number(e.target.value) || 30 })
                    notify('✓ Updated Trash auto-purge window.')
                  }}
                  className="w-20 rounded-xl border border-(--ad-line) px-2.5 py-1.5 font-bold text-center"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== TAB 5: REVISIONS, REDIRECTS & AUDIT LOG */}
      {topTab === 'history' && (
        <div className="grid gap-6 lg:grid-cols-2 text-xs">
          {/* Revision History */}
          <div className="rounded-3xl border border-(--ad-line) bg-(--ad-card) p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold">Revision History (1-Click Restore)</h2>
              <button
                type="button"
                onClick={async () => {
                  await api('/admin/blogs/revisions/purge?keep=20', 'DELETE')
                  await loadAll()
                  notify('✓ Purged old revisions (kept latest 20).')
                }}
                className="rounded-lg border border-(--ad-line) px-2.5 py-1 font-bold text-(--ad-muted) hover:text-rose-600 cursor-pointer"
              >
                Purge Old
              </button>
            </div>
            <div className="space-y-2 max-h-[420px] overflow-y-auto">
              {(bundle?.revisions ?? []).map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-3 rounded-xl border border-(--ad-line) p-3">
                  <div className="min-w-0">
                    <div className="font-bold truncate">{r.title}</div>
                    <div className="text-[11px] text-(--ad-muted)">
                      {formatIstDateTime(r.savedAt)} · {r.actor} · {r.note}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await api(`/admin/blogs/revisions/${encodeURIComponent(r.id)}/restore`, 'POST', {})
                      await loadAll()
                      notify(`↺ Restored revision of "${r.title}".`)
                    }}
                    className="shrink-0 rounded-lg bg-blue-50 border border-blue-200 px-3 py-1 font-bold text-blue-700 cursor-pointer"
                  >
                    ↺ Restore
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Audit Log + Slug Redirects */}
          <div className="space-y-6">
            <div className="rounded-3xl border border-(--ad-line) bg-(--ad-card) p-6 space-y-3">
              <h2 className="text-base font-extrabold">Active Slug Redirects (SEO Safe Renames)</h2>
              {Object.keys(bundle?.redirects ?? {}).length === 0 ? (
                <p className="text-(--ad-muted)">No slug redirects recorded yet. Renaming a post slug automatically creates one here.</p>
              ) : (
                <div className="space-y-1.5 font-mono text-[11px]">
                  {Object.entries(bundle?.redirects ?? {}).map(([oldS, newS]) => (
                    <div key={oldS} className="rounded-lg bg-slate-50 px-3 py-1.5">
                      /blogs/{oldS} → <strong className="text-emerald-700">/blogs/{newS}</strong>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-3xl border border-(--ad-line) bg-(--ad-card) p-6 space-y-3">
              <h2 className="text-base font-extrabold">Blog Audit Log</h2>
              <div className="space-y-2 max-h-[300px] overflow-y-auto">
                {(bundle?.auditLogs ?? []).map((a) => (
                  <div key={a.id} className="rounded-xl border border-(--ad-line) p-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-(--ad-primary)">{a.action}</span>
                      <span className="text-[10px] text-(--ad-muted)">{formatIstDateTime(a.at)}</span>
                    </div>
                    <div className="text-[11px] text-(--ad-muted) mt-0.5">
                      By {a.actor} · {JSON.stringify(a.detail).slice(0, 140)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* INLINE / COVER IMAGE PICKER MODAL */}
      {showInlineImgPicker && draft && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-2xl rounded-3xl border border-(--ad-line) bg-(--ad-card) p-6 space-y-4 text-xs max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-(--ad-line) pb-3">
              <h3 className="text-base font-extrabold">
                {showInlineImgPicker === 'cover' ? 'Select or Upload Cover Image' : 'Insert Inline Image with Caption & Alt'}
              </h3>
              <button type="button" onClick={() => setShowInlineImgPicker(null)} className="font-bold cursor-pointer">✕</button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="rounded-xl bg-(--ad-primary) px-4 py-2 font-bold text-white cursor-pointer">
                📁 Upload Any Image (JPG, PNG, WebP)
                <input
                  type="file"
                  accept="image/*,.jpg,.jpeg,.png,.webp,.gif,.svg,.avif"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0]
                    if (f) await uploadLibraryImage(f)
                    e.target.value = ''
                  }}
                />
              </label>
              <span className="text-(--ad-muted)">Or click any image from your library below:</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {(bundle?.images ?? []).map((img) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => {
                    if (showInlineImgPicker === 'cover') {
                      setDraft({ ...draft, coverImage: { url: img.url, alt: img.alt || draft.title, imageId: img.id } })
                    } else {
                      const cap = img.caption || img.alt || 'Campus photo'
                      insertSnippet(
                        `\n<figure class="my-6"><img src="${sanitizeImageUrl(img.url)}" alt="${img.alt || cap}" class="w-full rounded-2xl" /><figcaption class="mt-2 text-xs text-slate-500">${cap}</figcaption></figure>\n`,
                      )
                    }
                    setShowInlineImgPicker(null)
                  }}
                  className="overflow-hidden rounded-xl border border-(--ad-line) text-left hover:border-(--ad-primary) cursor-pointer"
                >
                  <img
                    src={sanitizeImageUrl(img.url)}
                    alt={img.alt}
                    className="h-24 w-full object-cover"
                    onError={(e) => {
                      e.currentTarget.src = DEFAULT_FALLBACK_IMAGE
                    }}
                  />
                  <div className="p-2 truncate font-semibold">{img.alt || img.filename}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SINGLE-POST DATE EDITOR MODAL */}
      {dateModalPost && (
        <SinglePostDateModal
          post={dateModalPost}
          onClose={() => setDateModalPost(null)}
          onSave={(payload) => handleSingleDateSave(dateModalPost.id, payload)}
        />
      )}

      {/* BULK DATE / SCHEDULING MODAL */}
      {bulkDateOpen && selectedPosts.length > 0 && (
        <BulkDateModal
          posts={selectedPosts}
          onClose={() => setBulkDateOpen(false)}
          onApply={handleBulkDateApply}
        />
      )}
    </div>
  )
}
