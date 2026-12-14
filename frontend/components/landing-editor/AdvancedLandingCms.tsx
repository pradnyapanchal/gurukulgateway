'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '@/lib/admin-api'
import { RichTextEditor } from '@/components/ui/RichTextEditor'
import type {
  ContentTemplate,
  CustomFaqItem,
  DynamicLandingPage,
  LandingSection,
  SavedSchoolGroup,
  SeoConfig,
  SharedBelowContentEntry,
  SharedBelowContentMap,
} from '@/lib/landing-cms'
import { LandingSectionsRenderer } from './LandingSectionsRenderer'
import {
  FilterBuilderModal,
  type FilterConfigPayload,
  type FilterOptionsCatalog,
} from './FilterBuilderModal'
import {
  SECTION_TYPE_LABELS,
  SectionEditorPanel,
  type PickerBlogItem,
} from './SectionEditorPanel'

interface VersionRecord {
  id: string
  pageId: string
  pageName?: string
  urlPath: string
  action: string
  savedAt: string
  snapshot?: DynamicLandingPage
}

type HubTab = 'pages' | 'templates' | 'groups' | 'shared'
type PageTab = 'sections' | 'editor' | 'faqs' | 'seo' | 'preview' | 'history'

const EMPTY_SEO: SeoConfig = {
  seoTitle: '',
  metaDescription: '',
  h1: '',
  focusKeyword: '',
  secondaryKeywords: [],
  canonicalUrl: '',
  noIndex: false,
  noFollow: false,
  ogTitle: '',
  ogDescription: '',
  ogImage: '',
  schemaTypes: ['BreadcrumbList', 'ItemList', 'FAQPage'],
  includeInSitemap: true,
}

const EMPTY_SHARED: SharedBelowContentEntry = {
  overviewText: '',
  whyPopularText: '',
  admissionProcessText: '',
  howToChooseText: '',
  methodologyText: '',
  bottomText: '',
  authorName: '',
  authorRole: '',
  authorBio: '',
  sharedSections: [],
}

const SHARED_SCOPES = [
  { value: 'all', label: 'All Landing Pages (Global Fallback)' },
  { value: 'Boarding School', label: 'Boarding Schools' },
  { value: 'Day School', label: 'Day Schools' },
  { value: 'Day Boarding', label: 'Day Boarding Schools' },
  { value: 'Play School', label: 'Play Schools' },
  { value: 'PU College', label: 'PU / Junior Colleges' },
]

function makeNewSection(type: string, order: number): LandingSection {
  const id = `sec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
  const base: LandingSection = {
    id,
    type,
    heading: SECTION_TYPE_LABELS[type] || 'New Content Section',
    intro: '',
    note: '',
    bodyHtml: '',
    visible: true,
    order,
    source: 'individual',
    tables: [],
    links: [],
  }
  if (type === 'top_schools_table' || type === 'school_category_table' || type === 'top_popularity' || type === 'custom_table') {
    base.tables = [
      {
        id: `tbl-${Date.now()}`,
        heading: base.heading,
        description: '',
        note: '',
        visible: true,
        mode: type === 'custom_table' ? 'manual' : 'dynamic',
        selectionMode: 'all_matching',
        filters: { combinator: 'AND' },
        sortBy: type === 'top_popularity' ? 'most_viewed' : 'highest_rated',
        limit: type === 'top_popularity' ? 5 : 10,
        missingValueLabel: 'Not Available',
        columns: [
          { id: 'c1', label: 'School Name', field: 'name' },
          { id: 'c2', label: 'Board', field: 'boards' },
          { id: 'c3', label: 'Approx. Annual Fees', field: 'feeLabel' },
          { id: 'c4', label: 'Student-Teacher Ratio', field: 'studentTeacherRatio' },
          { id: 'c5', label: 'Year Est.', field: 'founded' },
        ],
        rows: type === 'custom_table' ? [{ id: `r-${Date.now()}`, cells: [{ text: '' }, { text: '' }, { text: '' }, { text: '' }, { text: '' }] }] : [],
      },
    ]
  } else if (type === 'key_highlights') {
    base.highlightsRows = [
      { id: 'hl-1', category: 'Total Verified Schools', details: '{{total_schools}}' },
      { id: 'hl-2', category: 'Boards Available', details: '{{board_distribution}}' },
      { id: 'hl-3', category: 'Fee Range Breakdown', details: '{{fee_breakdown}}' },
      { id: 'hl-4', category: 'Boarding Options', details: '{{boarding_types}}' },
      { id: 'hl-5', category: 'Top Schools', details: '{{top_schools}}' },
    ]
  } else if (type === 'quick_facts') {
    base.quickFacts = [
      { id: 'qf-1', label: 'Admission Cycle', value: 'September – February', note: 'Varies by board' },
      { id: 'qf-2', label: 'Boards Offered', value: 'CBSE, ICSE, IB, IGCSE', note: 'Verified affiliations' },
    ]
  } else if (type === 'admission_process') {
    base.admissionSteps = [
      { id: 'st-1', stepNumber: 1, title: 'Shortlist & Enquiry', description: 'Compare fees, board, and distance before submitting enquiry.', timeline: 'Oct – Nov' },
      { id: 'st-2', stepNumber: 2, title: 'Campus Tour & Assessment', description: 'Schedule a school visit and student interaction session.', timeline: 'Nov – Jan' },
    ]
    base.documentsRequired = ['Birth Certificate', 'Previous Report Cards', 'Transfer Certificate', 'Passport Photos & ID Proof']
  } else if (type === 'editorial_desk') {
    base.editorialAuthor = {
      name: 'GurukulGateway Editorial & Research Desk',
      role: 'Admissions Data & School Verification Team',
      badge: 'Verified Research Desk',
      updatedDate: new Date().toISOString().slice(0, 10),
      bio: 'Data compiled from verified school profiles, official disclosures, and published parent reviews.',
    }
  } else if (type === 'interactive_comparison') {
    base.comparisonConfig = {
      selectionMode: 'all_matching',
      filters: { combinator: 'AND' },
      sortBy: 'highest_rated',
      limit: 30,
      enableSearch: true,
      enableBoardFilter: true,
      enableFeeFilter: true,
      enableSort: true,
    }
  } else if (type === 'verified_reviews') {
    base.maxReviews = 6
  } else if (type === 'faqs') {
    base.enableFaqSchema = true
  }
  return base
}

function sectionPreviewText(sec: LandingSection): string {
  if (sec.intro) return sec.intro.slice(0, 95)
  if (sec.bodyHtml) return sec.bodyHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 95)
  if (sec.highlightsRows?.length) return `${sec.highlightsRows.length} highlight rows`
  if (sec.quickFacts?.length) return `${sec.quickFacts.length} quick facts`
  if (sec.tables?.length) return `${sec.tables.length} table(s) · ${sec.tables.map((t) => t.mode).join(', ')}`
  return SECTION_TYPE_LABELS[sec.type] || sec.type
}

export function AdvancedLandingCms() {
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)
  const showToast = useCallback((kind: 'ok' | 'err', text: string) => {
    setToast({ kind, text })
    setTimeout(() => setToast((cur) => (cur?.text === text ? null : cur)), 4500)
  }, [])

  // Hub state
  const [hubTab, setHubTab] = useState<HubTab>('pages')
  const [pages, setPages] = useState<DynamicLandingPage[]>([])
  const [templates, setTemplates] = useState<ContentTemplate[]>([])
  const [schoolGroups, setSchoolGroups] = useState<SavedSchoolGroup[]>([])
  const [versions, setVersions] = useState<VersionRecord[]>([])
  const [sharedBelowMap, setSharedBelowMap] = useState<SharedBelowContentMap>({})
  const [filterOptions, setFilterOptions] = useState<FilterOptionsCatalog>({
    states: [],
    cities: [],
    localities: [],
    boards: [],
    categories: [],
    genders: [],
    classes: [],
    facilities: [],
    ownerships: [],
  })
  const [dbFieldOptions, setDbFieldOptions] = useState<Record<string, string>>({})
  const [sortOptions, setSortOptions] = useState<{ value: string; label: string }[]>([])
  const [blogsCatalog, setBlogsCatalog] = useState<PickerBlogItem[]>([])

  // Main table filters
  const [searchQ, setSearchQ] = useState('')
  const [filterCity, setFilterCity] = useState('')
  const [filterState, setFilterState] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [filterBoard, setFilterBoard] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  // Quick Create / Quick Rename modal
  const [pageMetaModal, setPageMetaModal] = useState<{
    mode: 'create' | 'rename'
    id?: string
    pageName: string
    urlPath: string
    liveHref: string
    city: string
    state: string
    type: string
    board: string
    status: 'published' | 'draft'
  } | null>(null)

  // Individual Page Editor workspace
  const [activePage, setActivePage] = useState<DynamicLandingPage | null>(null)
  const [pageTab, setPageTab] = useState<PageTab>('sections')
  const [workingSections, setWorkingSections] = useState<LandingSection[]>([])
  const [workingSeo, setWorkingSeo] = useState<SeoConfig>(EMPTY_SEO)
  const [workingFaqs, setWorkingFaqs] = useState<CustomFaqItem[]>([])
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null)
  const [draggedSectionId, setDraggedSectionId] = useState<string | null>(null)
  const [addSectionType, setAddSectionType] = useState<string>('top_schools_table')
  const [saving, setSaving] = useState(false)
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop')
  const [previewSections, setPreviewSections] = useState<LandingSection[]>([])
  const [previewLoading, setPreviewLoading] = useState(false)

  // Template / Group modals
  const [editingTemplate, setEditingTemplate] = useState<ContentTemplate | null>(null)
  const [applyTemplateModal, setApplyTemplateModal] = useState<{
    template: ContentTemplate
    targetMode: 'selected' | 'all' | 'matching'
    pageIds: string[]
    city: string
    state: string
    type: string
    board: string
    mode: 'add' | 'replace'
    preserveCustom: boolean
    dryRunResult: { matchedPages: number; wouldSkip: number; preview: Array<{ id: string; pageName: string; urlPath: string; action: string }> } | null
  } | null>(null)
  const [editingGroup, setEditingGroup] = useState<SavedSchoolGroup | null>(null)
  const [groupFilterModalOpen, setGroupFilterModalOpen] = useState(false)
  const [tplFilterModalOpen, setTplFilterModalOpen] = useState(false)

  // Shared Below Content state
  const [sharedScope, setSharedScope] = useState<string>('all')
  const [editingSharedSecId, setEditingSharedSecId] = useState<string | null>(null)

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [mainRes, blogsRes] = await Promise.all([
        api<{
          data?: {
            pages?: DynamicLandingPage[]
            versions?: VersionRecord[]
            sharedBelow?: SharedBelowContentMap
            templates?: ContentTemplate[]
            schoolGroups?: SavedSchoolGroup[]
            filterOptions?: FilterOptionsCatalog
            dbFieldOptions?: Record<string, string>
            sortOptions?: { value: string; label: string }[]
          }
        }>('/admin/landing-pages'),
        api<{ data?: { blogs?: PickerBlogItem[] } }>('/admin/landing-pages/blogs-picker').catch(() => null),
      ])
      const d = mainRes?.data
      if (d) {
        setPages(Array.isArray(d.pages) ? d.pages : [])
        setVersions(Array.isArray(d.versions) ? d.versions : [])
        setSharedBelowMap(d.sharedBelow && typeof d.sharedBelow === 'object' ? d.sharedBelow : {})
        setTemplates(Array.isArray(d.templates) ? d.templates : [])
        setSchoolGroups(Array.isArray(d.schoolGroups) ? d.schoolGroups : [])
        if (d.filterOptions) setFilterOptions(d.filterOptions)
        if (d.dbFieldOptions) setDbFieldOptions(d.dbFieldOptions)
        if (d.sortOptions) setSortOptions(d.sortOptions)
      }
      if (blogsRes?.data?.blogs) {
        setBlogsCatalog(blogsRes.data.blogs)
      }
    } catch (e: unknown) {
      showToast('err', e instanceof Error ? e.message : 'Failed to load Landing Page CMS data.')
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  // Open an individual landing page into full editor
  const openPageEditor = async (page: DynamicLandingPage) => {
    try {
      const res = await api<{ data?: { page?: DynamicLandingPage; resolvedSections?: LandingSection[] } }>(
        `/admin/landing-pages/${encodeURIComponent(page.id)}?draft=1`,
      )
      const full = res?.data?.page || page
      setActivePage(full)
      const secs = (full.draftSections && full.draftSections.length > 0 ? full.draftSections : full.sections) || []
      setWorkingSections(secs)
      setWorkingSeo(full.draftSeoConfig || full.seoConfig || {
        ...EMPTY_SEO,
        seoTitle: full.metaTitle || '',
        metaDescription: full.metaDescription || '',
        h1: full.h1 || full.pageName || '',
        canonicalUrl: full.canonicalUrl || '',
        noIndex: Boolean(full.noIndex),
      })
      setWorkingFaqs(full.customFaqs || [])
      setPreviewSections(res?.data?.resolvedSections || secs)
      setSelectedSectionId(secs[0]?.id || null)
      setPageTab('sections')
    } catch (e: unknown) {
      showToast('err', e instanceof Error ? e.message : 'Failed to load landing page details.')
    }
  }

  const refreshLivePreview = async (pageId: string) => {
    setPreviewLoading(true)
    try {
      const res = await api<{ data?: { resolvedSections?: LandingSection[] } }>(
        `/admin/landing-pages/${encodeURIComponent(pageId)}?draft=1`,
      )
      if (res?.data?.resolvedSections) {
        setPreviewSections(res.data.resolvedSections)
      }
    } catch {
      // fallback to workingSections
    } finally {
      setPreviewLoading(false)
    }
  }

  // Save Draft / Publish Live / Discard Draft
  const persistActivePage = async (cmsAction: 'save_draft' | 'publish' | 'discard_draft') => {
    if (!activePage) return
    setSaving(true)
    try {
      const orderedSections = workingSections.map((s, idx) => ({ ...s, order: idx + 1 }))
      const payload = {
        ...activePage,
        cmsAction,
        sections: orderedSections,
        seoConfig: workingSeo,
        metaTitle: workingSeo.seoTitle,
        metaDescription: workingSeo.metaDescription,
        h1: workingSeo.h1,
        canonicalUrl: workingSeo.canonicalUrl,
        noIndex: workingSeo.noIndex,
        customFaqs: workingFaqs.map((f, i) => ({ ...f, order: i + 1 })),
        status: cmsAction === 'publish' ? 'published' : activePage.status,
      }
      const res = await api<{ data?: { page?: DynamicLandingPage; pages?: DynamicLandingPage[]; versions?: VersionRecord[] } }>(
        '/admin/landing-pages',
        'POST',
        payload,
      )
      if (res?.data?.pages) setPages(res.data.pages)
      if (res?.data?.versions) setVersions(res.data.versions)
      if (res?.data?.page) {
        const p = res.data.page
        setActivePage(p)
        if (cmsAction === 'discard_draft') {
          setWorkingSections(p.sections || [])
          setWorkingSeo(p.seoConfig || EMPTY_SEO)
        }
        await refreshLivePreview(p.id)
      }
      showToast(
        'ok',
        cmsAction === 'publish'
          ? 'Published live! All sections, tables, FAQs, and SEO settings are now live.'
          : cmsAction === 'discard_draft'
            ? 'Draft changes discarded and reverted to live version.'
            : 'Draft saved safely (live website unchanged until you Publish).',
      )
    } catch (e: unknown) {
      showToast('err', e instanceof Error ? e.message : 'Failed to save landing page.')
    } finally {
      setSaving(false)
    }
  }

  // Quick Create / Rename / Slug Edit
  const savePageMetaModal = async () => {
    if (!pageMetaModal) return
    if (!pageMetaModal.urlPath.trim()) {
      showToast('err', 'URL slug is required.')
      return
    }
    setSaving(true)
    try {
      if (pageMetaModal.mode === 'rename' && pageMetaModal.id) {
        const res = await api<{ data?: { page?: DynamicLandingPage; pages?: DynamicLandingPage[] } }>(
          `/admin/landing-pages/${encodeURIComponent(pageMetaModal.id)}`,
          'PATCH',
          {
            pageName: pageMetaModal.pageName,
            urlPath: pageMetaModal.urlPath,
            liveHref: pageMetaModal.liveHref,
            city: pageMetaModal.city,
            state: pageMetaModal.state,
            type: pageMetaModal.type,
            board: pageMetaModal.board,
            status: pageMetaModal.status,
          },
        )
        if (res?.data?.pages) setPages(res.data.pages)
        showToast('ok', 'Landing page updated.')
      } else {
        const res = await api<{ data?: { page?: DynamicLandingPage; pages?: DynamicLandingPage[] } }>(
          '/admin/landing-pages',
          'POST',
          {
            cmsAction: 'publish',
            pageName: pageMetaModal.pageName,
            urlPath: pageMetaModal.urlPath,
            liveHref: pageMetaModal.liveHref || `/${pageMetaModal.urlPath.replace(/^\/+/, '')}`,
            city: pageMetaModal.city,
            state: pageMetaModal.state,
            type: pageMetaModal.type,
            board: pageMetaModal.board,
            status: pageMetaModal.status,
            h1: pageMetaModal.pageName,
            metaTitle: `${pageMetaModal.pageName} | Fees, Admissions & Reviews`,
            sections: [
              makeNewSection('top_schools_table', 1),
              makeNewSection('key_highlights', 2),
              makeNewSection('faqs', 3),
            ],
          },
        )
        if (res?.data?.pages) setPages(res.data.pages)
        showToast('ok', 'New landing page created! Open it to customize sections and tables.')
      }
      setPageMetaModal(null)
    } catch (e: unknown) {
      showToast('err', e instanceof Error ? e.message : 'Failed to save landing page.')
    } finally {
      setSaving(false)
    }
  }

  const duplicatePage = async (page: DynamicLandingPage) => {
    try {
      const res = await api<{ data?: { pages?: DynamicLandingPage[] } }>('/admin/landing-pages', 'POST', {
        cmsAction: 'duplicate',
        sourceId: page.id,
      })
      if (res?.data?.pages) setPages(res.data.pages)
      showToast('ok', `Duplicated "${page.pageName || page.h1 || page.urlPath}" as a draft copy.`)
    } catch (e: unknown) {
      showToast('err', e instanceof Error ? e.message : 'Duplicate failed.')
    }
  }

  const togglePublishStatus = async (page: DynamicLandingPage) => {
    const nextStatus = page.status === 'published' ? 'draft' : 'published'
    try {
      const res = await api<{ data?: { pages?: DynamicLandingPage[] } }>(
        `/admin/landing-pages/${encodeURIComponent(page.id)}`,
        'PATCH',
        { status: nextStatus },
      )
      if (res?.data?.pages) setPages(res.data.pages)
      showToast('ok', nextStatus === 'published' ? 'Landing page published.' : 'Landing page moved to Draft.')
    } catch (e: unknown) {
      showToast('err', e instanceof Error ? e.message : 'Status update failed.')
    }
  }

  const deletePage = async (pageId: string) => {
    try {
      const res = await api<{ data?: { pages?: DynamicLandingPage[]; versions?: VersionRecord[] } }>(
        `/admin/landing-pages/${encodeURIComponent(pageId)}`,
        'DELETE',
      )
      if (res?.data?.pages) setPages(res.data.pages)
      if (res?.data?.versions) setVersions(res.data.versions)
      setConfirmDeleteId(null)
      showToast('ok', 'Landing page deleted (snapshot saved in Revision History).')
    } catch (e: unknown) {
      showToast('err', e instanceof Error ? e.message : 'Delete failed.')
    }
  }

  // Section operations inside Individual Page Editor
  const addSectionToPage = (type: string) => {
    const sec = makeNewSection(type, workingSections.length + 1)
    setWorkingSections((prev) => [...prev, sec])
    setSelectedSectionId(sec.id)
    setPageTab('editor')
  }

  const applyTemplateToActivePage = (tpl: ContentTemplate) => {
    const sec: LandingSection = {
      id: `sec-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      type: tpl.sectionType || 'school_category_table',
      heading: tpl.heading || tpl.name,
      intro: tpl.intro || '',
      note: tpl.note || '',
      visible: true,
      order: workingSections.length + 1,
      source: 'individual',
      templateId: tpl.id,
      tables: [
        {
          id: `tbl-${Date.now()}`,
          heading: tpl.heading || tpl.name,
          visible: true,
          mode: tpl.tableMode || 'dynamic',
          selectionMode: tpl.selectionMode || 'all_matching',
          groupId: tpl.groupId || '',
          selectedSchoolIds: tpl.selectedSchoolIds || [],
          filters: tpl.filters || {},
          sortBy: tpl.sortBy || 'highest_rated',
          limit: tpl.limit || 10,
          missingValueLabel: tpl.missingValueLabel || 'Not Available',
          columns: tpl.columns || [],
        },
      ],
    }
    setWorkingSections((prev) => [...prev, sec])
    setSelectedSectionId(sec.id)
    showToast('ok', `Added section from template "${tpl.name}".`)
  }

  const moveSection = (idx: number, dir: -1 | 1) => {
    const target = idx + dir
    if (target < 0 || target >= workingSections.length) return
    setWorkingSections((prev) => {
      const next = [...prev]
      const [item] = next.splice(idx, 1)
      if (item) next.splice(target, 0, item)
      return next.map((s, i) => ({ ...s, order: i + 1 }))
    })
  }

  const handleSectionDrop = (targetId: string) => {
    if (!draggedSectionId || draggedSectionId === targetId) return
    setWorkingSections((prev) => {
      const fromIdx = prev.findIndex((s) => s.id === draggedSectionId)
      const toIdx = prev.findIndex((s) => s.id === targetId)
      if (fromIdx < 0 || toIdx < 0) return prev
      const next = [...prev]
      const [item] = next.splice(fromIdx, 1)
      if (item) next.splice(toIdx, 0, item)
      return next.map((s, i) => ({ ...s, order: i + 1 }))
    })
    setDraggedSectionId(null)
  }

  const duplicateSection = (sec: LandingSection) => {
    const clone: LandingSection = {
      ...JSON.parse(JSON.stringify(sec)),
      id: `sec-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      heading: `${sec.heading} (Copy)`,
      source: 'individual',
      sharedSourceId: undefined,
      order: workingSections.length + 1,
    }
    setWorkingSections((prev) => [...prev, clone])
    showToast('ok', 'Section duplicated.')
  }

  const restoreSharedSection = (sec: LandingSection) => {
    if (!sec.sharedSourceId) return
    const typeKey = activePage?.type || ''
    const pool = [
      ...(sharedBelowMap[typeKey]?.sharedSections || []),
      ...(sharedBelowMap['all']?.sharedSections || []),
    ]
    const original = pool.find((s) => s.id === sec.sharedSourceId)
    if (!original) {
      showToast('err', 'Original shared section not found.')
      return
    }
    setWorkingSections((prev) =>
      prev.map((s) =>
        s.id === sec.id
          ? { ...JSON.parse(JSON.stringify(original)), id: sec.id, sharedSourceId: original.id, source: 'shared', order: sec.order }
          : s,
      ),
    )
    showToast('ok', 'Restored section to shared default content.')
  }

  // Save as Template / Group directly from FilterBuilderModal
  const handleSaveAsTemplate = async (cfg: FilterConfigPayload, heading: string, sectionType: string) => {
    try {
      const res = await api<{ data?: { templates?: ContentTemplate[] } }>(
        '/admin/landing-pages/templates',
        'POST',
        {
          name: `${heading} Template`,
          description: 'Saved directly from Landing Page Section Filter Builder.',
          sectionType,
          heading,
          tableMode: 'dynamic',
          selectionMode: cfg.selectionMode,
          groupId: cfg.groupId,
          selectedSchoolIds: cfg.selectedSchoolIds,
          filters: cfg.filters,
          sortBy: cfg.sortBy,
          limit: cfg.limit,
          missingValueLabel: cfg.missingValueLabel,
          columns: cfg.columns,
        },
      )
      if (res?.data?.templates) setTemplates(res.data.templates)
      showToast('ok', 'Saved as reusable Content Template!')
    } catch (e: unknown) {
      showToast('err', e instanceof Error ? e.message : 'Failed to save template.')
    }
  }

  const handleSaveAsGroup = async (cfg: FilterConfigPayload, suggestedName: string) => {
    try {
      const res = await api<{ data?: { schoolGroups?: SavedSchoolGroup[] } }>(
        '/admin/landing-pages/groups',
        'POST',
        {
          name: suggestedName,
          description: 'Saved directly from Landing Page Filter Builder.',
          selectionMode: cfg.selectionMode === 'manual' ? 'manual' : 'all_matching',
          filters: cfg.filters,
          selectedSchoolIds: cfg.selectedSchoolIds,
        },
      )
      if (res?.data?.schoolGroups) setSchoolGroups(res.data.schoolGroups)
      showToast('ok', 'Saved as reusable Dynamic School Group!')
    } catch (e: unknown) {
      showToast('err', e instanceof Error ? e.message : 'Failed to save school group.')
    }
  }

  // Templates CRUD + Bulk Apply
  const saveTemplate = async (tpl: ContentTemplate) => {
    try {
      const res = await api<{ data?: { templates?: ContentTemplate[] } }>(
        '/admin/landing-pages/templates',
        'POST',
        tpl,
      )
      if (res?.data?.templates) setTemplates(res.data.templates)
      setEditingTemplate(null)
      showToast('ok', 'Template saved.')
    } catch (e: unknown) {
      showToast('err', e instanceof Error ? e.message : 'Failed to save template.')
    }
  }

  const deleteTemplate = async (id: string) => {
    try {
      const res = await api<{ data?: { templates?: ContentTemplate[] } }>(
        `/admin/landing-pages/templates/${encodeURIComponent(id)}`,
        'DELETE',
      )
      if (res?.data?.templates) setTemplates(res.data.templates)
      showToast('ok', 'Template deleted.')
    } catch (e: unknown) {
      showToast('err', e instanceof Error ? e.message : 'Delete failed.')
    }
  }

  const runBulkApplyTemplate = async (dryRun: boolean) => {
    if (!applyTemplateModal) return
    try {
      const res = await api<{ data?: any }>('/admin/landing-pages/templates/apply', 'POST', {
        templateId: applyTemplateModal.template.id,
        targetMode: applyTemplateModal.targetMode,
        pageIds: applyTemplateModal.pageIds,
        pageFilter: {
          city: applyTemplateModal.city,
          state: applyTemplateModal.state,
          type: applyTemplateModal.type,
          board: applyTemplateModal.board,
        },
        mode: applyTemplateModal.mode,
        preserveCustom: applyTemplateModal.preserveCustom,
        dryRun,
      })
      if (dryRun) {
        setApplyTemplateModal((m) => (m ? { ...m, dryRunResult: res?.data } : null))
      } else {
        if (res?.data?.pages) setPages(res.data.pages)
        if (res?.data?.versions) setVersions(res.data.versions)
        showToast('ok', `Template applied to ${res?.data?.appliedCount ?? 0} landing page(s).`)
        setApplyTemplateModal(null)
      }
    } catch (e: unknown) {
      showToast('err', e instanceof Error ? e.message : 'Bulk apply failed.')
    }
  }

  // School Groups CRUD
  const saveGroup = async (grp: SavedSchoolGroup) => {
    try {
      const res = await api<{ data?: { schoolGroups?: SavedSchoolGroup[] } }>(
        '/admin/landing-pages/groups',
        'POST',
        grp,
      )
      if (res?.data?.schoolGroups) setSchoolGroups(res.data.schoolGroups)
      setEditingGroup(null)
      showToast('ok', 'Saved school group updated.')
    } catch (e: unknown) {
      showToast('err', e instanceof Error ? e.message : 'Failed to save group.')
    }
  }

  const deleteGroup = async (id: string) => {
    try {
      const res = await api<{ data?: { schoolGroups?: SavedSchoolGroup[] } }>(
        `/admin/landing-pages/groups/${encodeURIComponent(id)}`,
        'DELETE',
      )
      if (res?.data?.schoolGroups) setSchoolGroups(res.data.schoolGroups)
      showToast('ok', 'School group deleted.')
    } catch (e: unknown) {
      showToast('err', e instanceof Error ? e.message : 'Delete failed.')
    }
  }

  // Shared Below Content & Shared Sections save
  const activeSharedEntry: SharedBelowContentEntry = sharedBelowMap[sharedScope] || EMPTY_SHARED
  const updateActiveShared = (partial: Partial<SharedBelowContentEntry>) => {
    setSharedBelowMap((prev) => ({
      ...prev,
      [sharedScope]: { ...(prev[sharedScope] || EMPTY_SHARED), ...partial },
    }))
  }

  const saveSharedBelow = async () => {
    setSaving(true)
    try {
      const res = await api<{ data?: { sharedBelow?: SharedBelowContentMap } }>(
        '/admin/landing-pages/shared-below',
        'POST',
        { scope: sharedScope, ...activeSharedEntry },
      )
      if (res?.data?.sharedBelow) setSharedBelowMap(res.data.sharedBelow)
      showToast('ok', `Saved Shared Content & Shared Sections for "${sharedScope}".`)
    } catch (e: unknown) {
      showToast('err', e instanceof Error ? e.message : 'Failed to save shared content.')
    } finally {
      setSaving(false)
    }
  }

  // Restore Version
  const restoreVersion = async (versionId: string) => {
    try {
      const res = await api<{ data?: { page?: DynamicLandingPage; pages?: DynamicLandingPage[] } }>(
        '/admin/landing-pages/restore-version',
        'POST',
        { versionId },
      )
      if (res?.data?.pages) setPages(res.data.pages)
      if (res?.data?.page) {
        await openPageEditor(res.data.page)
      }
      showToast('ok', 'Version restored successfully!')
    } catch (e: unknown) {
      showToast('err', e instanceof Error ? e.message : 'Restore failed.')
    }
  }

  // Filtered main pages list
  const filteredPages = useMemo(() => {
    const q = searchQ.trim().toLowerCase()
    return pages.filter((p) => {
      if (q && !`${p.pageName || ''} ${p.h1 || ''} ${p.urlPath} ${p.city} ${p.state} ${p.board} ${p.type}`.toLowerCase().includes(q)) {
        return false
      }
      if (filterCity && p.city.toLowerCase() !== filterCity.toLowerCase()) return false
      if (filterState && p.state.toLowerCase() !== filterState.toLowerCase()) return false
      if (filterCategory && p.type.toLowerCase() !== filterCategory.toLowerCase()) return false
      if (filterBoard && p.board.toLowerCase() !== filterBoard.toLowerCase()) return false
      if (filterStatus && p.status !== filterStatus) return false
      return true
    })
  }, [pages, searchQ, filterCity, filterState, filterCategory, filterBoard, filterStatus])

  const distinctPageCities = useMemo(() => Array.from(new Set(pages.map((p) => p.city).filter(Boolean))).sort(), [pages])
  const distinctPageStates = useMemo(() => Array.from(new Set(pages.map((p) => p.state).filter(Boolean))).sort(), [pages])
  const distinctPageTypes = useMemo(() => Array.from(new Set(pages.map((p) => p.type).filter(Boolean))).sort(), [pages])
  const distinctPageBoards = useMemo(() => Array.from(new Set(pages.map((p) => p.board).filter(Boolean))).sort(), [pages])

  const selectedSection = useMemo(
    () => workingSections.find((s) => s.id === selectedSectionId) || null,
    [workingSections, selectedSectionId],
  )

  const pageVersions = useMemo(
    () => (activePage ? versions.filter((v) => v.pageId === activePage.id || v.urlPath === activePage.urlPath) : []),
    [versions, activePage],
  )

  return (
    <div className="space-y-5">
      {/* Feedback Banner */}
      {toast && (
        <div
          className={`fixed right-5 top-20 z-50 flex items-center gap-3 rounded-xl border px-4 py-3 text-xs font-bold shadow-lg ${
            toast.kind === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          <span>{toast.kind === 'ok' ? '✓' : '⚠'}</span>
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)} className="ml-2 opacity-60 hover:opacity-100 cursor-pointer">
            ✕
          </button>
        </div>
      )}

      {/* ==================== INDIVIDUAL LANDING PAGE WORKSPACE ==================== */}
      {activePage ? (
        <div className="space-y-4">
          {/* Workspace Header */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActivePage(null)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  ← All Landing Pages
                </button>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-extrabold text-slate-900">
                      {activePage.pageName || activePage.h1 || activePage.urlPath}
                    </h2>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        activePage.status === 'published'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {activePage.status === 'published' ? 'Published' : 'Draft'}
                    </span>
                    {activePage.hasDraftChanges && (
                      <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-800">
                        Draft Changes Pending Publish
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono text-indigo-700">{activePage.liveHref || `/${activePage.urlPath}`}</span>
                    {activePage.city && <span>· {activePage.city}</span>}
                    {activePage.state && <span>· {activePage.state}</span>}
                    <span>· {workingSections.length} sections</span>
                    <span>· {workingFaqs.length} FAQs</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                {activePage.hasDraftChanges && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => persistActivePage('discard_draft')}
                    className="rounded-xl border border-rose-200 bg-white px-3 py-2 font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
                  >
                    Discard Draft
                  </button>
                )}
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => persistActivePage('save_draft')}
                  className="rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 font-bold text-indigo-800 hover:bg-indigo-100 disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Draft'}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => persistActivePage('publish')}
                  className="rounded-xl bg-emerald-600 px-4 py-2 font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Publishing...' : '✓ Publish Live'}
                </button>
                <a
                  href={activePage.liveHref || `/${activePage.urlPath}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold text-slate-700 hover:bg-slate-50"
                >
                  View Live ↗
                </a>
              </div>
            </div>

            {/* 6 Workspace Tabs */}
            <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
              {[
                { id: 'sections', label: `Sections Manager (${workingSections.length})` },
                { id: 'editor', label: 'Section & Table Builder' },
                { id: 'faqs', label: `FAQs Manager (${workingFaqs.length})` },
                { id: 'seo', label: 'SEO Settings (13 Fields)' },
                { id: 'preview', label: 'Responsive Live Preview' },
                { id: 'history', label: `Revision History (${pageVersions.length})` },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setPageTab(t.id as PageTab)
                    if (t.id === 'preview' && activePage) {
                      refreshLivePreview(activePage.id)
                    }
                  }}
                  className={`rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                    pageTab === t.id
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* TAB 1: SECTIONS MANAGER TABLE */}
          {pageTab === 'sections' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    All Content Sections (Drag rows or use ↑/↓ to reorder)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Add unlimited sections, attach custom manual or dynamic DB tables inside any section, rename, duplicate, or toggle visibility.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={addSectionType}
                    onChange={(e) => setAddSectionType(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800"
                  >
                    {Object.entries(SECTION_TYPE_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => addSectionToPage(addSectionType)}
                    className="rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
                  >
                    + Add New Section
                  </button>
                  {templates.length > 0 && (
                    <select
                      defaultValue=""
                      onChange={(e) => {
                        const tpl = templates.find((t) => t.id === e.target.value)
                        if (tpl) applyTemplateToActivePage(tpl)
                        e.currentTarget.value = ''
                      }}
                      className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-800"
                    >
                      <option value="">+ Apply Existing Template...</option>
                      {templates.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {workingSections.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
                  No custom sections yet on this page. Use <strong>+ Add New Section</strong> or <strong>+ Apply Existing Template</strong> above to start building!
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                        <th className="px-3 py-2.5">Order</th>
                        <th className="px-3 py-2.5">Section Heading</th>
                        <th className="px-3 py-2.5">Section Type</th>
                        <th className="px-3 py-2.5">Content Preview</th>
                        <th className="px-3 py-2.5 text-center">Tables</th>
                        <th className="px-3 py-2.5">Source</th>
                        <th className="px-3 py-2.5">Visibility</th>
                        <th className="px-3 py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {workingSections.map((sec, idx) => (
                        <tr
                          key={sec.id}
                          draggable
                          onDragStart={() => setDraggedSectionId(sec.id)}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={() => handleSectionDrop(sec.id)}
                          className="hover:bg-slate-50/80"
                        >
                          <td className="whitespace-nowrap px-3 py-2.5">
                            <div className="flex items-center gap-1">
                              <span className="cursor-grab text-slate-400" title="Drag to reorder">
                                ⠿
                              </span>
                              <span className="font-bold text-slate-700">{idx + 1}</span>
                              <button
                                type="button"
                                onClick={() => moveSection(idx, -1)}
                                className="rounded border border-slate-200 px-1 py-0.5 text-[10px] hover:bg-white cursor-pointer"
                              >
                                ↑
                              </button>
                              <button
                                type="button"
                                onClick={() => moveSection(idx, 1)}
                                className="rounded border border-slate-200 px-1 py-0.5 text-[10px] hover:bg-white cursor-pointer"
                              >
                                ↓
                              </button>
                            </div>
                          </td>
                          <td className="px-3 py-2.5">
                            <input
                              type="text"
                              value={sec.heading || ''}
                              onChange={(e) =>
                                setWorkingSections((prev) =>
                                  prev.map((s) =>
                                    s.id === sec.id ? { ...s, heading: e.target.value } : s,
                                  ),
                                )
                              }
                              className="w-full min-w-[200px] rounded border border-transparent bg-transparent px-1.5 py-1 font-bold text-slate-900 hover:border-slate-200 focus:border-indigo-400 focus:bg-white focus:outline-none"
                            />
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5">
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                              {SECTION_TYPE_LABELS[sec.type] || sec.type}
                            </span>
                          </td>
                          <td className="max-w-[240px] truncate px-3 py-2.5 text-slate-500">
                            {sectionPreviewText(sec)}
                          </td>
                          <td className="px-3 py-2.5 text-center font-bold text-indigo-700">
                            {sec.tables?.length || 0}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                sec.source === 'override'
                                  ? 'bg-amber-100 text-amber-800'
                                  : sec.source?.startsWith('shared')
                                    ? 'bg-sky-100 text-sky-800'
                                    : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {sec.source === 'override'
                                ? 'Override'
                                : sec.source?.startsWith('shared')
                                  ? 'Shared'
                                  : 'Individual'}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5">
                            <button
                              type="button"
                              onClick={() =>
                                setWorkingSections((prev) =>
                                  prev.map((s) =>
                                    s.id === sec.id ? { ...s, visible: s.visible === false } : s,
                                  ),
                                )
                              }
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold cursor-pointer ${
                                sec.visible !== false
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-slate-200 text-slate-600'
                              }`}
                            >
                              {sec.visible !== false ? 'Visible' : 'Hidden'}
                            </button>
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedSectionId(sec.id)
                                  setPageTab('editor')
                                }}
                                className="rounded-lg bg-indigo-50 px-2.5 py-1 font-bold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => duplicateSection(sec)}
                                className="rounded-lg border border-slate-200 px-2 py-1 font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                              >
                                Copy
                              </button>
                              {sec.sharedSourceId && (
                                <button
                                  type="button"
                                  onClick={() => restoreSharedSection(sec)}
                                  className="rounded-lg border border-sky-200 px-2 py-1 font-semibold text-sky-700 hover:bg-sky-50 cursor-pointer"
                                  title="Restore default shared content"
                                >
                                  Restore Shared
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  setWorkingSections((prev) => prev.filter((s) => s.id !== sec.id))
                                }
                                className="rounded-lg border border-rose-200 px-2 py-1 font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: SECTION & CUSTOM TABLE BUILDER */}
          {pageTab === 'editor' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="lg:col-span-3 rounded-2xl border border-slate-200 bg-white p-3 space-y-1.5 self-start">
                <div className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Page Sections ({workingSections.length})
                </div>
                {workingSections.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedSectionId(s.id)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition cursor-pointer ${
                      selectedSectionId === s.id
                        ? 'bg-indigo-600 font-bold text-white'
                        : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="truncate">
                      {idx + 1}. {s.heading || 'Untitled'}
                    </span>
                    {s.visible === false && <span className="text-[10px] opacity-75">Hidden</span>}
                  </button>
                ))}
              </div>
              <div className="lg:col-span-9 rounded-2xl border border-slate-200 bg-white p-5">
                {selectedSection ? (
                  <SectionEditorPanel
                    section={selectedSection}
                    filterOptions={filterOptions}
                    dbFieldOptions={dbFieldOptions}
                    sortOptions={sortOptions}
                    schoolGroups={schoolGroups}
                    blogsCatalog={blogsCatalog}
                    onChange={(updated) =>
                      setWorkingSections((prev) =>
                        prev.map((s) => (s.id === updated.id ? updated : s)),
                      )
                    }
                    onSaveAsTemplate={handleSaveAsTemplate}
                    onSaveAsGroup={handleSaveAsGroup}
                    onBack={() => setPageTab('sections')}
                  />
                ) : (
                  <div className="py-12 text-center text-xs text-slate-500">
                    Select a section on the left or add a new section from the Sections Manager tab.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: FAQS MANAGER */}
          {pageTab === 'faqs' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Dedicated Landing Page FAQs</h3>
                  <p className="text-slate-500">
                    Add, edit, reorder, enable/disable FAQs, and attach optional internal links. Outputs valid FAQPage schema.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setWorkingFaqs((prev) => [
                      ...prev,
                      {
                        id: `faq-${Date.now()}`,
                        question: '',
                        answer: '',
                        linkLabel: '',
                        linkHref: '',
                        status: 'active',
                        order: prev.length + 1,
                      },
                    ])
                  }
                  className="rounded-xl bg-indigo-600 px-3.5 py-2 font-bold text-white hover:bg-indigo-700 cursor-pointer"
                >
                  + Add New FAQ
                </button>
              </div>

              <div className="space-y-3">
                {workingFaqs.map((faq, idx) => (
                  <div key={faq.id || idx} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-indigo-700">FAQ #{idx + 1}</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setWorkingFaqs((prev) =>
                              prev.map((f, i) =>
                                i === idx ? { ...f, status: f.status === 'disabled' ? 'active' : 'disabled' } : f,
                              ),
                            )
                          }
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold cursor-pointer ${
                            faq.status !== 'disabled' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {faq.status !== 'disabled' ? 'Active' : 'Disabled'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (idx === 0) return
                            setWorkingFaqs((prev) => {
                              const next = [...prev]
                              const [it] = next.splice(idx, 1)
                              if (it) next.splice(idx - 1, 0, it)
                              return next
                            })
                          }}
                          className="rounded border border-slate-200 bg-white px-2 py-0.5 cursor-pointer"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (idx >= workingFaqs.length - 1) return
                            setWorkingFaqs((prev) => {
                              const next = [...prev]
                              const [it] = next.splice(idx, 1)
                              if (it) next.splice(idx + 1, 0, it)
                              return next
                            })
                          }}
                          className="rounded border border-slate-200 bg-white px-2 py-0.5 cursor-pointer"
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          onClick={() => setWorkingFaqs((prev) => prev.filter((_, i) => i !== idx))}
                          className="rounded border border-rose-200 bg-white px-2 py-0.5 text-rose-600 cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={faq.question}
                      onChange={(e) =>
                        setWorkingFaqs((prev) =>
                          prev.map((f, i) => (i === idx ? { ...f, question: e.target.value } : f)),
                        )
                      }
                      placeholder="Question..."
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-semibold text-slate-900"
                    />
                    <textarea
                      rows={3}
                      value={faq.answer}
                      onChange={(e) =>
                        setWorkingFaqs((prev) =>
                          prev.map((f, i) => (i === idx ? { ...f, answer: e.target.value } : f)),
                        )
                      }
                      placeholder="Answer (supports plain text or safe HTML)..."
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-700"
                    />
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        value={faq.linkLabel || ''}
                        onChange={(e) =>
                          setWorkingFaqs((prev) =>
                            prev.map((f, i) => (i === idx ? { ...f, linkLabel: e.target.value } : f)),
                          )
                        }
                        placeholder="Optional Link Label (e.g. Explore CBSE Schools)"
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5"
                      />
                      <input
                        type="text"
                        value={faq.linkHref || ''}
                        onChange={(e) =>
                          setWorkingFaqs((prev) =>
                            prev.map((f, i) => (i === idx ? { ...f, linkHref: e.target.value } : f)),
                          )
                        }
                        placeholder="Optional Link URL (/explore-schools?board=CBSE)"
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: SEO SETTINGS (13 INDEPENDENT FIELDS) */}
          {pageTab === 'seo' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 text-xs">
              <h3 className="text-sm font-bold text-slate-900">Complete Page SEO Settings</h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="font-bold text-slate-700">
                    SEO Title ({workingSeo.seoTitle.length} / 60 chars)
                  </label>
                  <input
                    type="text"
                    value={workingSeo.seoTitle}
                    onChange={(e) => setWorkingSeo((s) => ({ ...s, seoTitle: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">H1 Heading</label>
                  <input
                    type="text"
                    value={workingSeo.h1}
                    onChange={(e) => setWorkingSeo((s) => ({ ...s, h1: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="font-bold text-slate-700">
                    Meta Description ({workingSeo.metaDescription.length} / 160 chars)
                  </label>
                  <textarea
                    rows={2}
                    value={workingSeo.metaDescription}
                    onChange={(e) => setWorkingSeo((s) => ({ ...s, metaDescription: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">Focus Keyword</label>
                  <input
                    type="text"
                    value={workingSeo.focusKeyword}
                    onChange={(e) => setWorkingSeo((s) => ({ ...s, focusKeyword: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">Secondary Keywords (comma-separated)</label>
                  <input
                    type="text"
                    value={(workingSeo.secondaryKeywords || []).join(', ')}
                    onChange={(e) =>
                      setWorkingSeo((s) => ({
                        ...s,
                        secondaryKeywords: e.target.value
                          .split(',')
                          .map((x) => x.trim())
                          .filter(Boolean),
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">Canonical URL</label>
                  <input
                    type="text"
                    value={workingSeo.canonicalUrl}
                    onChange={(e) => setWorkingSeo((s) => ({ ...s, canonicalUrl: e.target.value }))}
                    placeholder="/explore-schools?city=Bengaluru"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">OG Image URL</label>
                  <input
                    type="text"
                    value={workingSeo.ogImage}
                    onChange={(e) => setWorkingSeo((s) => ({ ...s, ogImage: e.target.value }))}
                    placeholder="https://..."
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">Open Graph (OG) Title</label>
                  <input
                    type="text"
                    value={workingSeo.ogTitle}
                    onChange={(e) => setWorkingSeo((s) => ({ ...s, ogTitle: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">Open Graph (OG) Description</label>
                  <input
                    type="text"
                    value={workingSeo.ogDescription}
                    onChange={(e) => setWorkingSeo((s) => ({ ...s, ogDescription: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!workingSeo.noIndex}
                    onChange={(e) => setWorkingSeo((s) => ({ ...s, noIndex: !e.target.checked }))}
                  />
                  Indexable (Allow Search Engines)
                </label>
                <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!workingSeo.noFollow}
                    onChange={(e) => setWorkingSeo((s) => ({ ...s, noFollow: !e.target.checked }))}
                  />
                  Follow Links
                </label>
                <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={workingSeo.includeInSitemap !== false}
                    onChange={(e) => setWorkingSeo((s) => ({ ...s, includeInSitemap: e.target.checked }))}
                  />
                  Include in XML Sitemap
                </label>
              </div>

              <div>
                <div className="mb-1.5 font-bold text-slate-700">Structured Data Schema Types</div>
                <div className="flex flex-wrap gap-3">
                  {['BreadcrumbList', 'ItemList', 'FAQPage', 'WebPage', 'EducationalOrganization'].map((sch) => {
                    const checked = (workingSeo.schemaTypes || []).includes(sch)
                    return (
                      <label key={sch} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setWorkingSeo((s) => ({
                              ...s,
                              schemaTypes: checked
                                ? (s.schemaTypes || []).filter((x) => x !== sch)
                                : [...(s.schemaTypes || []), sch],
                            }))
                          }
                        />
                        {sch}
                      </label>
                    )
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: RESPONSIVE LIVE PREVIEW */}
          {pageTab === 'preview' && (
            <div className="rounded-2xl border border-slate-200 bg-slate-100 p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-bold text-slate-700">Device Viewport:</span>
                  {(['desktop', 'tablet', 'mobile'] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setPreviewDevice(d)}
                      className={`rounded-lg px-3 py-1.5 font-bold capitalize cursor-pointer ${
                        previewDevice === d ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => persistActivePage('save_draft')}
                  disabled={saving}
                  className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                >
                  {previewLoading || saving ? 'Refreshing Live Data...' : '↻ Save Draft & Refresh Dynamic Data'}
                </button>
              </div>
              <div
                className="mx-auto overflow-hidden rounded-2xl border border-slate-300 bg-slate-50 p-4 shadow-sm transition-all"
                style={{
                  maxWidth: previewDevice === 'mobile' ? 390 : previewDevice === 'tablet' ? 768 : '100%',
                }}
              >
                <h1 className="mb-4 text-2xl font-extrabold text-slate-900">
                  {workingSeo.h1 || activePage.pageName}
                </h1>
                <LandingSectionsRenderer
                  sections={previewSections.length ? previewSections : workingSections}
                  faqs={workingFaqs}
                  compact={previewDevice === 'mobile'}
                />
              </div>
            </div>
          )}

          {/* TAB 6: REVISION HISTORY */}
          {pageTab === 'history' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 text-xs">
              <h3 className="text-sm font-bold text-slate-900">Revision History & One-Click Restore</h3>
              {pageVersions.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-slate-500">
                  No revisions recorded for this page yet. Snapshots are created automatically on every Save Draft or Publish.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {pageVersions.map((v) => (
                    <div key={v.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                      <div>
                        <div className="font-bold text-slate-900">{v.action}</div>
                        <div className="text-[11px] text-slate-500">
                          {v.savedAt} · /{v.urlPath}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => restoreVersion(v.id)}
                        className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 font-bold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                      >
                        ↺ Restore Snapshot
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        /* ==================== HUB VIEW (4 TABS) ==================== */
        <div className="space-y-4">
          {/* Hub Top Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xs">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'pages', label: `All Landing Pages (${pages.length})` },
                { id: 'templates', label: `Content Templates (${templates.length})` },
                { id: 'groups', label: `Saved School Groups (${schoolGroups.length})` },
                { id: 'shared', label: 'Shared Below Content & Shared Sections' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setHubTab(t.id as HubTab)}
                  className={`rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
                    hubTab === t.id
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            {hubTab === 'pages' && (
              <button
                type="button"
                onClick={() =>
                  setPageMetaModal({
                    mode: 'create',
                    pageName: '',
                    urlPath: '',
                    liveHref: '',
                    city: '',
                    state: '',
                    type: '',
                    board: '',
                    status: 'draft',
                  })
                }
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
              >
                + Create New Landing Page
              </button>
            )}
          </div>

          {/* HUB TAB 1: MAIN LANDING PAGE MANAGEMENT TABLE */}
          {hubTab === 'pages' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-4">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-6 text-xs">
                <input
                  type="text"
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  placeholder="Search page name, URL, city..."
                  className="lg:col-span-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                />
                <select value={filterCity} onChange={(e) => setFilterCity(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2">
                  <option value="">All Cities</option>
                  {distinctPageCities.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <select value={filterState} onChange={(e) => setFilterState(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2">
                  <option value="">All States</option>
                  {distinctPageStates.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2">
                  <option value="">All Categories</option>
                  {distinctPageTypes.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <div className="flex gap-1.5">
                  <select value={filterBoard} onChange={(e) => setFilterBoard(e.target.value)} className="w-1/2 rounded-xl border border-slate-200 bg-slate-50 px-2 py-2">
                    <option value="">Board</option>
                    {distinctPageBoards.map((b) => <option key={b} value={b}>{b}</option>)}
                  </select>
                  <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="w-1/2 rounded-xl border border-slate-200 bg-slate-50 px-2 py-2">
                    <option value="">Status</option>
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
              </div>

              {loading ? (
                <div className="py-12 text-center text-xs text-slate-500">Loading landing pages from database...</div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                        <th className="px-3 py-2.5">Page Name</th>
                        <th className="px-3 py-2.5">Page URL</th>
                        <th className="px-3 py-2.5">City</th>
                        <th className="px-3 py-2.5">State</th>
                        <th className="px-3 py-2.5">Category</th>
                        <th className="px-3 py-2.5">Board</th>
                        <th className="px-3 py-2.5 text-center">Total Schools</th>
                        <th className="px-3 py-2.5">SEO Status</th>
                        <th className="px-3 py-2.5">Publication Status</th>
                        <th className="px-3 py-2.5">Last Updated</th>
                        <th className="px-3 py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredPages.map((pg) => (
                        <tr key={pg.id} className="hover:bg-slate-50/80">
                          <td className="px-3 py-2.5 font-bold text-slate-900">
                            <div>{pg.pageName || pg.h1 || pg.urlPath}</div>
                            {(pg.sections?.length || 0) > 0 && (
                              <div className="text-[10px] font-semibold text-indigo-600">
                                {pg.sections?.length} CMS Sections
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-2.5 font-mono text-[11px] text-indigo-700">
                            <a href={pg.liveHref || `/${pg.urlPath}`} target="_blank" rel="noopener noreferrer" className="hover:underline">
                              {pg.liveHref || `/${pg.urlPath}`}
                            </a>
                          </td>
                          <td className="px-3 py-2.5 text-slate-700">{pg.city || '—'}</td>
                          <td className="px-3 py-2.5 text-slate-700">{pg.state || '—'}</td>
                          <td className="px-3 py-2.5 text-slate-700">{pg.type || 'All'}</td>
                          <td className="px-3 py-2.5 text-slate-700">{pg.board || 'All'}</td>
                          <td className="px-3 py-2.5 text-center font-bold text-slate-800">
                            {pg.liveSchoolCount ?? pg.schoolCount ?? 0}
                          </td>
                          <td className="px-3 py-2.5">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                pg.seoStatus === 'complete'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : pg.seoStatus === 'partial'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-rose-100 text-rose-700'
                              }`}
                            >
                              {pg.seoStatus || (pg.metaTitle && pg.metaDescription ? 'complete' : 'partial')}
                            </span>
                          </td>
                          <td className="px-3 py-2.5">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                pg.status === 'published' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                              }`}
                            >
                              {pg.status}
                            </span>
                            {pg.hasDraftChanges && (
                              <span className="ml-1 rounded-full bg-indigo-100 px-1.5 py-0.5 text-[9px] font-bold text-indigo-700">
                                +Draft
                              </span>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 text-slate-500">{pg.updatedAt || '—'}</td>
                          <td className="whitespace-nowrap px-3 py-2.5 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openPageEditor(pg)}
                                className="rounded-lg bg-indigo-600 px-2.5 py-1 font-bold text-white hover:bg-indigo-700 cursor-pointer"
                              >
                                Manage Content
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setPageMetaModal({
                                    mode: 'rename',
                                    id: pg.id,
                                    pageName: pg.pageName || pg.h1 || '',
                                    urlPath: pg.urlPath,
                                    liveHref: pg.liveHref || `/${pg.urlPath}`,
                                    city: pg.city || '',
                                    state: pg.state || '',
                                    type: pg.type || '',
                                    board: pg.board || '',
                                    status: pg.status,
                                  })
                                }
                                className="rounded-lg border border-slate-200 px-2 py-1 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                              >
                                Rename / Slug
                              </button>
                              <button
                                type="button"
                                onClick={() => duplicatePage(pg)}
                                className="rounded-lg border border-slate-200 px-2 py-1 font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                              >
                                Duplicate
                              </button>
                              <button
                                type="button"
                                onClick={() => togglePublishStatus(pg)}
                                className="rounded-lg border border-slate-200 px-2 py-1 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                              >
                                {pg.status === 'published' ? 'Unpublish' : 'Publish'}
                              </button>
                              {confirmDeleteId === pg.id ? (
                                <span className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => deletePage(pg.id)}
                                    className="rounded-lg bg-rose-600 px-2 py-1 font-bold text-white cursor-pointer"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="rounded-lg border border-slate-200 px-1.5 py-1 cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(pg.id)}
                                  className="rounded-lg border border-rose-200 px-2 py-1 font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                                >
                                  Delete
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* HUB TAB 2: REUSABLE CONTENT TEMPLATES & BULK APPLY */}
          {hubTab === 'templates' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Reusable Content Templates</h3>
                  <p className="text-slate-500">
                    Define once and apply across 1, selected, or all matching landing pages with Dry-Run preview and custom-override protection.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setEditingTemplate({
                      id: '',
                      name: '',
                      description: '',
                      sectionType: 'school_category_table',
                      heading: '',
                      intro: '',
                      note: '',
                      tableMode: 'dynamic',
                      selectionMode: 'all_matching',
                      filters: { combinator: 'AND' },
                      sortBy: 'highest_rated',
                      limit: 10,
                      missingValueLabel: 'Not Available',
                      columns: [
                        { id: 'c1', label: 'School Name', field: 'name' },
                        { id: 'c2', label: 'Board', field: 'boards' },
                        { id: 'c3', label: 'Annual Fees', field: 'feeLabel' },
                        { id: 'c4', label: 'Student-Teacher Ratio', field: 'studentTeacherRatio' },
                      ],
                    })
                  }
                  className="rounded-xl bg-indigo-600 px-4 py-2 font-bold text-white hover:bg-indigo-700 cursor-pointer"
                >
                  + Create New Template
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {templates.map((tpl) => (
                  <div key={tpl.id} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-slate-900">{tpl.name}</div>
                        <div className="text-[11px] text-slate-500">{tpl.description}</div>
                      </div>
                      <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[10px] font-bold text-indigo-800">
                        {tpl.tableMode} · {tpl.limit || 10} rows
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-600">
                      <strong>Heading:</strong> {tpl.heading} · <strong>Columns:</strong>{' '}
                      {(tpl.columns || []).map((c) => c.label).join(', ')}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          setApplyTemplateModal({
                            template: tpl,
                            targetMode: 'selected',
                            pageIds: [],
                            city: '',
                            state: '',
                            type: '',
                            board: '',
                            mode: 'add',
                            preserveCustom: true,
                            dryRunResult: null,
                          })
                        }
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white hover:bg-emerald-700 cursor-pointer"
                      >
                        Bulk Apply to Pages
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingTemplate(tpl)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTemplate(tpl.id)}
                        className="rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 font-semibold text-rose-600 cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* HUB TAB 3: SAVED DYNAMIC SCHOOL GROUPS */}
          {hubTab === 'groups' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Saved Dynamic School Groups</h3>
                  <p className="text-slate-500">
                    Reusable school cohorts powered by live database queries or curated selections. Reference them in any table or section.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setEditingGroup({
                      id: '',
                      name: '',
                      description: '',
                      selectionMode: 'all_matching',
                      filters: { combinator: 'AND' },
                      selectedSchoolIds: [],
                    })
                  }
                  className="rounded-xl bg-indigo-600 px-4 py-2 font-bold text-white hover:bg-indigo-700 cursor-pointer"
                >
                  + Create School Group
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {schoolGroups.map((g) => (
                  <div key={g.id} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-slate-900">{g.name}</div>
                        <div className="text-[11px] text-slate-500">{g.description}</div>
                      </div>
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                        {g.matchingCount ?? 0} Live Schools
                      </span>
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setEditingGroup(g)}
                        className="rounded-lg border border-indigo-200 bg-white px-3 py-1.5 font-bold text-indigo-700 cursor-pointer"
                      >
                        Edit Filters / Schools
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteGroup(g.id)}
                        className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 font-semibold text-rose-600 cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* HUB TAB 4: SHARED BELOW CONTENT & SHARED SECTIONS */}
          {hubTab === 'shared' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Shared Below Content & Shared Sections</h3>
                  <p className="text-slate-500">
                    Shared content automatically cascades to matching landing pages unless an individual page overrides it.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={sharedScope}
                    onChange={(e) => {
                      setSharedScope(e.target.value)
                      setEditingSharedSecId(null)
                    }}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold text-slate-800"
                  >
                    {SHARED_SCOPES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={saveSharedBelow}
                    className="rounded-xl bg-emerald-600 px-4 py-2 font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                  >
                    {saving ? 'Saving...' : '✓ Save Shared Content'}
                  </button>
                </div>
              </div>

              {/* Shared Sections */}
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/30 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-900">
                      Shared Modular Sections ({activeSharedEntry.sharedSections?.length || 0})
                    </div>
                    <div className="text-[11px] text-slate-600">
                      Inherited automatically by every matching page unless overridden individually.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const sec = makeNewSection('rich_text', (activeSharedEntry.sharedSections?.length || 0) + 1)
                      sec.source = `shared:${sharedScope}`
                      updateActiveShared({ sharedSections: [...(activeSharedEntry.sharedSections || []), sec] })
                      setEditingSharedSecId(sec.id)
                    }}
                    className="rounded-xl bg-indigo-600 px-3 py-1.5 font-bold text-white cursor-pointer"
                  >
                    + Add Shared Section
                  </button>
                </div>
                {(activeSharedEntry.sharedSections || []).map((sec) => (
                  <div key={sec.id} className="rounded-xl border border-slate-200 bg-white p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">{sec.heading}</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingSharedSecId(editingSharedSecId === sec.id ? null : sec.id)}
                          className="rounded-lg bg-indigo-50 px-2.5 py-1 font-bold text-indigo-700 cursor-pointer"
                        >
                          {editingSharedSecId === sec.id ? 'Collapse' : 'Edit'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateActiveShared({
                              sharedSections: (activeSharedEntry.sharedSections || []).filter((s) => s.id !== sec.id),
                            })
                          }
                          className="rounded-lg border border-rose-200 px-2 py-1 text-rose-600 cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                    {editingSharedSecId === sec.id && (
                      <div className="mt-3 border-t border-slate-100 pt-3">
                        <SectionEditorPanel
                          section={sec}
                          filterOptions={filterOptions}
                          dbFieldOptions={dbFieldOptions}
                          sortOptions={sortOptions}
                          schoolGroups={schoolGroups}
                          blogsCatalog={blogsCatalog}
                          onChange={(updated) =>
                            updateActiveShared({
                              sharedSections: (activeSharedEntry.sharedSections || []).map((s) =>
                                s.id === updated.id ? updated : s,
                              ),
                            })
                          }
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Preserved Classic Shared Below Content Fields */}
              <div className="space-y-4">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Shared Overview Rich Text</label>
                  <RichTextEditor
                    value={activeSharedEntry.overviewText || ''}
                    onChange={(v) => updateActiveShared({ overviewText: v })}
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="font-bold text-slate-700">Shared Why Popular Section</label>
                    <textarea
                      rows={3}
                      value={activeSharedEntry.whyPopularText || ''}
                      onChange={(e) => updateActiveShared({ whyPopularText: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 p-2.5"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700">Shared Admission Process & Documents</label>
                    <textarea
                      rows={3}
                      value={activeSharedEntry.admissionProcessText || ''}
                      onChange={(e) => updateActiveShared({ admissionProcessText: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 p-2.5"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700">Shared How to Choose Guide</label>
                    <textarea
                      rows={3}
                      value={activeSharedEntry.howToChooseText || ''}
                      onChange={(e) => updateActiveShared({ howToChooseText: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 p-2.5"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700">Shared Ranking Methodology</label>
                    <textarea
                      rows={3}
                      value={activeSharedEntry.methodologyText || ''}
                      onChange={(e) => updateActiveShared({ methodologyText: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 p-2.5"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== MODALS ==================== */}
      {/* Create / Rename Landing Page Modal */}
      {pageMetaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl space-y-4 text-xs">
            <h3 className="text-base font-bold text-slate-900">
              {pageMetaModal.mode === 'create' ? 'Create New Landing Page' : 'Rename / Edit Landing Page URL'}
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="font-bold text-slate-700">Page Name *</label>
                <input
                  type="text"
                  value={pageMetaModal.pageName}
                  onChange={(e) => setPageMetaModal({ ...pageMetaModal, pageName: e.target.value })}
                  placeholder="e.g. Best Schools in Pune"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700">URL Slug *</label>
                <input
                  type="text"
                  value={pageMetaModal.urlPath}
                  onChange={(e) => setPageMetaModal({ ...pageMetaModal, urlPath: e.target.value })}
                  placeholder="schools-in-pune"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700">Live Website URL</label>
                <input
                  type="text"
                  value={pageMetaModal.liveHref}
                  onChange={(e) => setPageMetaModal({ ...pageMetaModal, liveHref: e.target.value })}
                  placeholder="/explore-schools?city=Pune"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700">City</label>
                <input
                  type="text"
                  value={pageMetaModal.city}
                  onChange={(e) => setPageMetaModal({ ...pageMetaModal, city: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700">State</label>
                <input
                  type="text"
                  value={pageMetaModal.state}
                  onChange={(e) => setPageMetaModal({ ...pageMetaModal, state: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700">Category</label>
                <input
                  type="text"
                  value={pageMetaModal.type}
                  onChange={(e) => setPageMetaModal({ ...pageMetaModal, type: e.target.value })}
                  placeholder="Boarding School / Day School"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700">Board</label>
                <input
                  type="text"
                  value={pageMetaModal.board}
                  onChange={(e) => setPageMetaModal({ ...pageMetaModal, board: e.target.value })}
                  placeholder="CBSE / ICSE / IB"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPageMetaModal(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={savePageMetaModal}
                className="rounded-xl bg-indigo-600 px-5 py-2 font-bold text-white cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Template Modal */}
      {editingTemplate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white p-5 shadow-2xl space-y-3 text-xs">
            <h3 className="text-base font-bold text-slate-900">
              {editingTemplate.id ? 'Edit Content Template' : 'Create Reusable Content Template'}
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="font-bold text-slate-700">Template Name *</label>
                <input
                  type="text"
                  value={editingTemplate.name}
                  onChange={(e) => setEditingTemplate({ ...editingTemplate, name: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="font-bold text-slate-700">Default Section Heading</label>
                <input
                  type="text"
                  value={editingTemplate.heading}
                  onChange={(e) => setEditingTemplate({ ...editingTemplate, heading: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="font-bold text-slate-700">Description</label>
                <input
                  type="text"
                  value={editingTemplate.description}
                  onChange={(e) => setEditingTemplate({ ...editingTemplate, description: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => setTplFilterModalOpen(true)}
              className="w-full rounded-xl border border-indigo-200 bg-indigo-50 py-2.5 font-bold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
            >
              ⚙ Configure Template Filters, Columns & Preview ({editingTemplate.columns?.length || 0} columns)
            </button>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingTemplate(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => saveTemplate(editingTemplate)}
                className="rounded-xl bg-indigo-600 px-5 py-2 font-bold text-white cursor-pointer"
              >
                Save Template
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Apply Template Modal */}
      {applyTemplateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl space-y-4 text-xs">
            <h3 className="text-base font-bold text-slate-900">
              Bulk Apply Template: {applyTemplateModal.template.name}
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="font-bold text-slate-700">Target Pages</label>
                <select
                  value={applyTemplateModal.targetMode}
                  onChange={(e) =>
                    setApplyTemplateModal({
                      ...applyTemplateModal,
                      targetMode: e.target.value as 'selected' | 'all' | 'matching',
                      dryRunResult: null,
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                >
                  <option value="selected">Selected Landing Pages</option>
                  <option value="matching">Pages Matching City / State / Category / Board</option>
                  <option value="all">All Landing Pages</option>
                </select>
              </div>
              <div>
                <label className="font-bold text-slate-700">Apply Mode</label>
                <select
                  value={applyTemplateModal.mode}
                  onChange={(e) =>
                    setApplyTemplateModal({
                      ...applyTemplateModal,
                      mode: e.target.value as 'add' | 'replace',
                      dryRunResult: null,
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                >
                  <option value="add">Add New Section (Non-Destructive)</option>
                  <option value="replace">Replace Matching Section Type</option>
                </select>
              </div>
            </div>

            {applyTemplateModal.targetMode === 'selected' && (
              <div className="max-h-40 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
                {pages.map((p) => {
                  const checked = applyTemplateModal.pageIds.includes(p.id)
                  return (
                    <label key={p.id} className="flex items-center gap-2 px-3 py-1.5 hover:bg-slate-50 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setApplyTemplateModal({
                            ...applyTemplateModal,
                            pageIds: checked
                              ? applyTemplateModal.pageIds.filter((x) => x !== p.id)
                              : [...applyTemplateModal.pageIds, p.id],
                            dryRunResult: null,
                          })
                        }
                      />
                      <span className="font-semibold">{p.pageName || p.h1 || p.urlPath}</span>
                      <span className="ml-auto font-mono text-[10px] text-slate-500">/{p.urlPath}</span>
                    </label>
                  )
                })}
              </div>
            )}

            {applyTemplateModal.targetMode === 'matching' && (
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="City filter (optional)"
                  value={applyTemplateModal.city}
                  onChange={(e) => setApplyTemplateModal({ ...applyTemplateModal, city: e.target.value, dryRunResult: null })}
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
                <input
                  type="text"
                  placeholder="State filter (optional)"
                  value={applyTemplateModal.state}
                  onChange={(e) => setApplyTemplateModal({ ...applyTemplateModal, state: e.target.value, dryRunResult: null })}
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
                <input
                  type="text"
                  placeholder="Category filter (optional)"
                  value={applyTemplateModal.type}
                  onChange={(e) => setApplyTemplateModal({ ...applyTemplateModal, type: e.target.value, dryRunResult: null })}
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
                <input
                  type="text"
                  placeholder="Board filter (optional)"
                  value={applyTemplateModal.board}
                  onChange={(e) => setApplyTemplateModal({ ...applyTemplateModal, board: e.target.value, dryRunResult: null })}
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
              </div>
            )}

            <label className="inline-flex items-center gap-2 font-bold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={applyTemplateModal.preserveCustom}
                onChange={(e) =>
                  setApplyTemplateModal({ ...applyTemplateModal, preserveCustom: e.target.checked, dryRunResult: null })
                }
              />
              Preserve existing customized content (skip pages that already have a customized section of this type)
            </label>

            {applyTemplateModal.dryRunResult && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 space-y-1.5">
                <div className="font-bold text-emerald-900">
                  Dry-Run Preview: {applyTemplateModal.dryRunResult.matchedPages} page(s) will be updated ·{' '}
                  {applyTemplateModal.dryRunResult.wouldSkip} skipped (preserved)
                </div>
                <div className="max-h-28 overflow-y-auto text-[11px] text-emerald-800">
                  {applyTemplateModal.dryRunResult.preview.map((item) => (
                    <div key={item.id}>
                      • {item.pageName} (/{item.urlPath}) → <strong>{item.action}</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setApplyTemplateModal(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => runBulkApplyTemplate(true)}
                className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 font-bold text-indigo-700 cursor-pointer"
              >
                ▶ Dry-Run Preview
              </button>
              <button
                type="button"
                onClick={() => runBulkApplyTemplate(false)}
                className="rounded-xl bg-emerald-600 px-5 py-2 font-bold text-white cursor-pointer"
              >
                ✓ Apply Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit School Group Modal */}
      {editingGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl space-y-3 text-xs">
            <h3 className="text-base font-bold text-slate-900">
              {editingGroup.id ? 'Edit Saved School Group' : 'Create Saved School Group'}
            </h3>
            <div>
              <label className="font-bold text-slate-700">Group Name *</label>
              <input
                type="text"
                value={editingGroup.name}
                onChange={(e) => setEditingGroup({ ...editingGroup, name: e.target.value })}
                placeholder="e.g. Bengaluru CBSE Affordable Schools"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700">Description</label>
              <input
                type="text"
                value={editingGroup.description}
                onChange={(e) => setEditingGroup({ ...editingGroup, description: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <button
              type="button"
              onClick={() => setGroupFilterModalOpen(true)}
              className="w-full rounded-xl border border-indigo-200 bg-indigo-50 py-2.5 font-bold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
            >
              ⚙ Configure Group Filters / Manual School Selection & Preview
            </button>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingGroup(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => saveGroup(editingGroup)}
                className="rounded-xl bg-indigo-600 px-5 py-2 font-bold text-white cursor-pointer"
              >
                Save Group
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filter Modal for Template */}
      {editingTemplate && (
        <FilterBuilderModal
          open={tplFilterModalOpen}
          title={`Template Filters & Columns — ${editingTemplate.name || 'New Template'}`}
          initialConfig={{
            selectionMode: editingTemplate.selectionMode || 'all_matching',
            filters: editingTemplate.filters || { combinator: 'AND' },
            selectedSchoolIds: editingTemplate.selectedSchoolIds || [],
            groupId: editingTemplate.groupId || '',
            sortBy: editingTemplate.sortBy || 'highest_rated',
            limit: editingTemplate.limit || 10,
            missingValueLabel: editingTemplate.missingValueLabel || 'Not Available',
            columns: editingTemplate.columns || [],
          }}
          filterOptions={filterOptions}
          dbFieldOptions={dbFieldOptions}
          sortOptions={sortOptions}
          schoolGroups={schoolGroups}
          onClose={() => setTplFilterModalOpen(false)}
          onApply={(cfg) => {
            setEditingTemplate((t) =>
              t
                ? {
                    ...t,
                    selectionMode: cfg.selectionMode,
                    filters: cfg.filters,
                    selectedSchoolIds: cfg.selectedSchoolIds,
                    groupId: cfg.groupId,
                    sortBy: cfg.sortBy,
                    limit: cfg.limit,
                    missingValueLabel: cfg.missingValueLabel,
                    columns: cfg.columns,
                  }
                : null,
            )
            setTplFilterModalOpen(false)
          }}
        />
      )}

      {/* Filter Modal for Group */}
      {editingGroup && (
        <FilterBuilderModal
          open={groupFilterModalOpen}
          title={`School Group Filters — ${editingGroup.name || 'New Group'}`}
          initialConfig={{
            selectionMode: editingGroup.selectionMode || 'all_matching',
            filters: editingGroup.filters || { combinator: 'AND' },
            selectedSchoolIds: editingGroup.selectedSchoolIds || [],
            groupId: '',
            sortBy: 'highest_rated',
            limit: 50,
            missingValueLabel: 'Not Available',
            columns: [],
          }}
          filterOptions={filterOptions}
          dbFieldOptions={dbFieldOptions}
          sortOptions={sortOptions}
          schoolGroups={schoolGroups}
          hideColumns
          onClose={() => setGroupFilterModalOpen(false)}
          onApply={(cfg) => {
            setEditingGroup((g) =>
              g
                ? {
                    ...g,
                    selectionMode: cfg.selectionMode === 'manual' ? 'manual' : 'all_matching',
                    filters: cfg.filters,
                    selectedSchoolIds: cfg.selectedSchoolIds,
                  }
                : null,
            )
            setGroupFilterModalOpen(false)
          }}
        />
      )}
    </div>
  )
}
