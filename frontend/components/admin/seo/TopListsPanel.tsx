'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { api } from '@/lib/admin-api'
import { buildScopedUrl } from '@/lib/scope'
import {
  DEFAULT_FORMULA,
  DEFAULT_SESSION,
  EXPERT_AUTHORS,
  generateMethodologyText,
  getStoredRankingSystem,
  normalizeRankingSystemConfig,
  saveStoredRankingSystem,
  type Author,
  type RankingFormulaConfig,
  type RankingPageConfig,
  type RankingSystemConfig,
  type SharedBlock,
} from '@/lib/ranking-system'
import { Card } from '@/components/admin/ui'

type TabKey = 'lists' | 'shared_blocks' | 'writing_queue' | 'formula' | 'authors'

export default function TopListsPanel() {
  const [activeTab, setActiveTab] = useState<TabKey>('lists')
  const [pages, setPages] = useState<RankingPageConfig[]>(() => getStoredRankingSystem().pages)
  const [session, setSession] = useState<string>(() => getStoredRankingSystem().session)
  const [editingPage, setEditingPage] = useState<RankingPageConfig | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [toast, setToast] = useState<{ text: string; isError?: boolean } | null>(null)
  const [loadingRemote, setLoadingRemote] = useState(true)
  const [saving, setSaving] = useState(false)

  // Formula state
  const [formula, setFormula] = useState<RankingFormulaConfig>(() => getStoredRankingSystem().formula)

  // Shared blocks state
  const [blocks, setBlocks] = useState<SharedBlock[]>(() => getStoredRankingSystem().blocks)
  const [editingBlock, setEditingBlock] = useState<SharedBlock | null>(null)

  // Authors state (editable & persisted to PostgreSQL)
  const [authors, setAuthors] = useState<Author[]>(() => getStoredRankingSystem().authors)
  const [editingAuthor, setEditingAuthor] = useState<Author | null>(null)
  const [isCreatingAuthor, setIsCreatingAuthor] = useState(false)

  // Quick New List Draft state
  const [draftPlace, setDraftPlace] = useState('Dehradun')
  const [draftType, setDraftType] = useState<'Boarding School' | 'Day School' | 'Play School'>('Boarding School')
  const [draftSize, setDraftSize] = useState<5 | 10 | 20>(10)
  const [draftPattern, setDraftPattern] = useState<'top_n' | 'best_in' | 'affordable'>('top_n')

  const showToast = (text: string, isError = false) => {
    setToast({ text, isError })
    setTimeout(() => setToast(null), 4000)
  }

  // Hydrate live saved configuration from PostgreSQL on mount
  useEffect(() => {
    let cancelled = false
    setLoadingRemote(true)
    api<{ data?: Partial<RankingSystemConfig> }>('/super-admin/ranking-system')
      .then((res) => {
        if (cancelled) return
        const remote = res?.data
        if (remote && Object.keys(remote).length > 0) {
          const normalized = normalizeRankingSystemConfig(remote)
          setPages(normalized.pages)
          setBlocks(normalized.blocks)
          setFormula(normalized.formula)
          setAuthors(normalized.authors)
          setSession(normalized.session)
          saveStoredRankingSystem(normalized)
        }
      })
      .catch(() => {
        // Keep local/default fallback if backend is unreachable
      })
      .finally(() => {
        if (!cancelled) setLoadingRemote(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const persistSystem = async (
    nextPartial: Partial<RankingSystemConfig>,
    successMsg: string,
  ): Promise<boolean> => {
    setSaving(true)
    const nextConfig: RankingSystemConfig = normalizeRankingSystemConfig({
      pages: nextPartial.pages ?? pages,
      blocks: nextPartial.blocks ?? blocks,
      formula: nextPartial.formula ?? formula,
      authors: nextPartial.authors ?? authors,
      session: nextPartial.session ?? session,
    })
    try {
      const res = await api<{ data?: Partial<RankingSystemConfig> }>(
        '/super-admin/ranking-system',
        'PUT',
        nextPartial,
      )
      const saved = normalizeRankingSystemConfig({
        ...nextConfig,
        ...(res?.data ?? {}),
      })
      setPages(saved.pages)
      setBlocks(saved.blocks)
      setFormula(saved.formula)
      setAuthors(saved.authors)
      setSession(saved.session)
      saveStoredRankingSystem(saved)
      showToast(successMsg)
      return true
    } catch (e) {
      saveStoredRankingSystem(nextConfig)
      showToast(
        e instanceof Error
          ? `Could not save to database: ${e.message}`
          : 'Could not save changes to database. Please try again.',
        true,
      )
      return false
    } finally {
      setSaving(false)
    }
  }

  const handleSavePage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingPage) return

    const updatedPage: RankingPageConfig = {
      ...editingPage,
      updatedAt: new Date().toISOString().slice(0, 10),
    }

    const next = isCreating
      ? [updatedPage, ...pages]
      : pages.map((p) => (p.id === updatedPage.id ? updatedPage : p))

    setPages(next)
    const ok = await persistSystem(
      { pages: next, session },
      isCreating
        ? 'New ranking list page created and saved to PostgreSQL.'
        : 'Ranking page settings saved to PostgreSQL.',
    )
    if (ok) {
      setEditingPage(null)
      setIsCreating(false)
    }
  }

  const handleDeletePage = async (id: string) => {
    if (!confirm('Are you sure you want to delete this ranking page?')) return
    const next = pages.filter((p) => p.id !== id)
    setPages(next)
    await persistSystem({ pages: next }, 'Ranking page removed and saved to PostgreSQL.')
  }

  const handleSaveSession = async () => {
    const clean = session.trim() || DEFAULT_SESSION
    setSession(clean)
    const updatedPages = pages.map((p) => ({ ...p, session: clean }))
    setPages(updatedPages)
    await persistSystem(
      { session: clean, pages: updatedPages },
      `Edition Year (${clean}) saved to PostgreSQL.`,
    )
  }

  const handleSaveBlock = async () => {
    if (!editingBlock) return
    const updatedBlock: SharedBlock = {
      ...editingBlock,
      title: editingBlock.title.trim() || 'Shared Editorial Block',
      badge: editingBlock.badge.trim() || 'Editorial',
      updatedAt: new Date().toISOString().slice(0, 10),
    }
    const next = blocks.map((b) => (b.id === updatedBlock.id ? updatedBlock : b))
    setBlocks(next)
    const ok = await persistSystem(
      { blocks: next },
      `Shared block "${updatedBlock.title}" saved to PostgreSQL.`,
    )
    if (ok) setEditingBlock(null)
  }

  const handleSaveFormula = async () => {
    if (formulaSum !== 100) {
      showToast(`Ranking formula weights must add up to 100% (currently ${formulaSum}%).`, true)
      return
    }
    const nextFormula: RankingFormulaConfig = {
      ...formula,
      updatedAt: new Date().toISOString().slice(0, 10),
    }
    setFormula(nextFormula)
    await persistSystem(
      { formula: nextFormula },
      'Ranking formula weights saved to PostgreSQL and live on public pages.',
    )
  }

  const handleCreateAuthorDraft = () => {
    const today = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
    setEditingAuthor({
      id: `author-${Date.now()}`,
      name: '',
      role: '',
      credentials: '',
      bio: '',
      avatar: '🎓',
      reviewedDate: today,
    })
    setIsCreatingAuthor(true)
  }

  const handleSaveAuthor = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingAuthor) return
    const cleanName = editingAuthor.name.trim()
    if (!cleanName) {
      showToast('Author name is required.', true)
      return
    }
    const slugId = isCreatingAuthor
      ? cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || editingAuthor.id
      : editingAuthor.id
    const normalizedAuthor: Author = {
      ...editingAuthor,
      id: isCreatingAuthor && authors.some((a) => a.id === slugId) ? `${slugId}-${Date.now().toString().slice(-4)}` : slugId,
      name: cleanName,
      role: editingAuthor.role.trim(),
      credentials: editingAuthor.credentials.trim(),
      bio: editingAuthor.bio.trim(),
      avatar: editingAuthor.avatar.trim() || '🎓',
      reviewedDate: editingAuthor.reviewedDate.trim() || new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
    }
    const next = isCreatingAuthor
      ? [...authors, normalizedAuthor]
      : authors.map((a) => (a.id === normalizedAuthor.id ? normalizedAuthor : a))
    setAuthors(next)
    const ok = await persistSystem(
      { authors: next },
      isCreatingAuthor
        ? `Expert author "${normalizedAuthor.name}" added and saved to PostgreSQL.`
        : `Expert author "${normalizedAuthor.name}" updated and saved to PostgreSQL.`,
    )
    if (ok) {
      setEditingAuthor(null)
      setIsCreatingAuthor(false)
    }
  }

  const handleDeleteAuthor = async (id: string) => {
    if (authors.length <= 1) {
      showToast('At least one expert author is required.', true)
      return
    }
    if (!confirm('Remove this expert author?')) return
    const next = authors.filter((a) => a.id !== id)
    setAuthors(next)
    await persistSystem({ authors: next }, 'Expert author removed and saved to PostgreSQL.')
  }

  const handleCreateDraft = () => {
    const slugBase = `${draftType === 'Boarding School' ? 'boarding' : draftType === 'Day School' ? 'day' : 'play'}-schools-in-${draftPlace.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
    const fullSlug = draftPattern === 'top_n' ? `top-${draftSize}-${slugBase}` : draftPattern === 'best_in' ? `best-${slugBase}` : `affordable-${slugBase}`
    const fullTitle =
      draftPattern === 'top_n'
        ? `Top ${draftSize} ${draftType}s in ${draftPlace} (${session}): Fees, Admissions & Verified Rankings`
        : draftPattern === 'best_in'
        ? `Best ${draftType}s in ${draftPlace} (${session})`
        : `Affordable ${draftType}s in ${draftPlace} Under ₹3 Lakh`

    const newPage: RankingPageConfig = {
      id: `custom-${Date.now()}`,
      slug: fullSlug,
      title: fullTitle,
      shortTitle: `${draftPattern === 'top_n' ? `Top ${draftSize}` : 'Best'} ${draftType}s in ${draftPlace}`,
      session,
      eyebrow: `Institutional Ranking Hub · ${session}`,
      template: 'standard',
      status: 'published',
      primaryKeyword: `${draftType}s in ${draftPlace}`,
      place: draftPlace,
      placeType: draftPlace.toLowerCase() === 'india' ? 'country' : 'city',
      schoolType: draftType,
      size: draftSize,
      rankingMode: 'auto',
      sortBy: 'score',
      pinnedSchoolIds: [],
      excludedSchoolIds: [],
      filters: {},
      subLists: [],
      introText: `Comparing ${draftType.toLowerCase()}s in ${draftPlace} requires analyzing verified board outcomes, teacher-student ratios, pastoral care infrastructure, and authentic fee breakdowns. Our ${session} institutional ranking provides zero-bias evaluation based on audited regulatory filings.`,
      readMoreIntro: `We independently review campus ground safety, residential wardens, dining infirmary infrastructure, and annual sports track records so parents have verifiable facts rather than marketing brochures.`,
      quickFacts: [
        { label: 'Evaluation Edition', value: `Session ${session}`, source: 'Academic Calendar' },
        { label: 'Location Covered', value: draftPlace, source: 'UDISE Census Data' },
        { label: 'Verification Standard', value: '100% Institutional Audit', source: 'Gurukul Compliance Desk' },
      ],
      whyPopular: {
        enabled: true,
        title: `Why Are Boarding & Day Schools in ${draftPlace} Highly Sought After?`,
        paragraphs: [
          `${draftPlace} has long maintained a distinguished legacy for holistic academic rigor, scenic pastoral campuses, and national entrance preparation.`,
        ],
        stats: [
          { stat: '98.4%', label: 'Average Board Pass Rate', source: 'CBSE & CISCE 2026' },
          { stat: '1:10', label: 'Pastoral Staff Ratio', source: 'Campus Audit' },
        ],
      },
      blocks: {
        showHighlightsTable: true,
        showQuickFacts: true,
        showSummaryTable: true,
        showRankedCards: true,
        showSubLists: true,
        showMostViewed: true,
        showWhyPopular: true,
        showAdmissionGuide: true,
        showHowToChoose: true,
        showMethodology: true,
        showDataVerification: true,
        showPlatformHelp: true,
        showAuthorBox: true,
        showReviews: true,
        showExploreHub: true,
      },
      authorId: authors[0]?.id || EXPERT_AUTHORS[0]!.id,
      faqs: [
        {
          question: `How are ${draftType.toLowerCase()}s in ${draftPlace} ranked?`,
          answer: 'Rankings are computed from profile completeness, verified parent ratings, academic pass rates, and teacher-student ratios. We never take sponsorship to modify positions.',
          source: 'Ranking Rubric',
        },
      ],
      seo: {
        metaTitle: `${draftPattern === 'top_n' ? `Top ${draftSize}` : 'Best'} ${draftType}s in ${draftPlace} ${session}`,
        metaDescription: `Discover and compare ${draftType.toLowerCase()}s in ${draftPlace}. Verified fees, admission deadlines, hostel safety ratings, and objective rankings.`,
      },
      schoolBlurbs: {},
      updatedAt: new Date().toISOString().slice(0, 10),
    }

    setEditingPage(newPage)
    setIsCreating(true)
  }

  const formulaSum =
    formula.profileCompleteness +
    formula.verifiedRating +
    formula.popularityViews +
    formula.academicPassRate +
    formula.facilitiesPastoral +
    formula.establishedHeritage

  return (
    <Card title="Curated Top 20 Ranking Pages System & List Builder">
      <div className="p-5 space-y-6">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-3">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'lists', label: 'Ranking Pages & Builder', icon: '📋' },
              { id: 'shared_blocks', label: 'Shared Editorial Blocks', icon: '📚' },
              { id: 'formula', label: 'Ranking Formula Settings', icon: '⚖️' },
              { id: 'authors', label: 'Expert Authors', icon: '✍️' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id as TabKey)}
                className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
                  activeTab === t.id
                    ? 'bg-[#3441d6] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <span>{t.icon}</span>
                <span>{t.label}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs font-bold text-slate-500">Edition Year:</label>
            <input
              type="text"
              value={session}
              onChange={(e) => setSession(e.target.value)}
              className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold text-[#0e1f4d] text-center"
            />
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSaveSession()}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-[#3441d6] hover:bg-blue-50 disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>

        {loadingRemote && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500">
            Syncing saved ranking configuration from database...
          </div>
        )}

        {toast && (
          <div
            className={`rounded-xl border p-3 text-xs font-semibold ${
              toast.isError
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            {toast.isError ? '⚠️' : '✓'} {toast.text}
          </div>
        )}

        {/* TAB 1: Ranking Lists & Builder */}
        {activeTab === 'lists' && (
          <div className="space-y-6">
            {/* Quick Generator Bar */}
            <div className="rounded-2xl border border-blue-100 bg-blue-50/50 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div>
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#3441d6]">
                  Page Builder &amp; Title Generator
                </h4>
                <p className="mt-1 text-xs text-slate-600">
                  Create Top 5, Top 10, Top 20, Best, or Affordable pages for any Indian city or state in 1 click.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <select
                  value={draftPattern}
                  onChange={(e) => setDraftPattern(e.target.value as 'top_n' | 'best_in' | 'affordable')}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-slate-800 font-semibold"
                >
                  <option value="top_n">Pattern: Top {'{N}'} Schools</option>
                  <option value="best_in">Pattern: Best Schools in {'{Place}'}</option>
                  <option value="affordable">Pattern: Affordable Under ₹3L</option>
                </select>

                <select
                  value={draftType}
                  onChange={(e) => setDraftType(e.target.value as 'Boarding School' | 'Day School' | 'Play School')}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-slate-800 font-semibold"
                >
                  <option value="Boarding School">Boarding School</option>
                  <option value="Day School">Day School</option>
                  <option value="Play School">Play School</option>
                </select>

                <select
                  value={draftSize}
                  onChange={(e) => setDraftSize(Number(e.target.value) as 5 | 10 | 20)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-slate-800 font-semibold"
                >
                  <option value={5}>Top 5</option>
                  <option value={10}>Top 10</option>
                  <option value={20}>Top 20</option>
                </select>

                <input
                  type="text"
                  value={draftPlace}
                  onChange={(e) => setDraftPlace(e.target.value)}
                  placeholder="City / State"
                  className="w-28 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-slate-800 font-semibold"
                />

                <button
                  type="button"
                  onClick={handleCreateDraft}
                  className="rounded-xl bg-[#3441d6] px-4 py-1.5 font-bold text-white shadow-xs hover:bg-[#2732ba] cursor-pointer"
                >
                  + Generate Page Draft
                </button>
              </div>
            </div>

            {/* Existing Pages Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-bold uppercase tracking-wider">
                    <th className="py-2.5 px-3">List Title</th>
                    <th className="py-2.5 px-3">Target URL</th>
                    <th className="py-2.5 px-3">Scope / Type</th>
                    <th className="py-2.5 px-3">Template</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {pages.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-3 font-bold text-[#0e1f4d]">
                        {p.shortTitle}
                        <span className="block text-[0.68rem] text-slate-400 font-normal truncate max-w-xs">{p.title}</span>
                      </td>
                      <td className="py-3 px-3 font-mono text-[0.7rem] text-slate-500">
                        /top-schools/{p.slug}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex flex-wrap gap-1">
                          <span className="rounded bg-blue-50 text-[#3441d6] px-1.5 py-0.5 text-[0.68rem]">{p.place}</span>
                          <span className="rounded bg-emerald-50 text-emerald-700 px-1.5 py-0.5 text-[0.68rem]">{p.schoolType}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[0.68rem] font-bold text-slate-600 uppercase">
                          {p.template}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span className={`rounded-full px-2 py-0.5 text-[0.68rem] font-bold ${
                          p.status === 'published' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'
                        }`}>
                          {p.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/top-schools/${p.slug}`}
                            target="_blank"
                            className="text-[#3441d6] hover:underline font-semibold"
                          >
                            Live ↗
                          </Link>
                          <Link
                            href={buildScopedUrl({
                              ...(p.placeType === 'state' ? { state: p.place } : p.placeType === 'city' ? { city: p.place } : {}),
                              type: p.schoolType,
                            })}
                            target="_blank"
                            className="text-emerald-700 hover:underline font-semibold"
                          >
                            Filtered ↗
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPage(p)
                              setIsCreating(false)
                            }}
                            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => void handleDeletePage(p.id)}
                            className="text-rose-600 hover:underline text-xs cursor-pointer disabled:opacity-50"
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
          </div>
        )}

        {/* TAB 2: Shared Editorial Blocks */}
        {activeTab === 'shared_blocks' && (
          <div className="space-y-4">
            <p className="text-xs text-slate-500">
              Shared blocks are curated, hand-written editorial frameworks reused across all ranking pillar pages. Saved changes update public Top Schools pages immediately.
            </p>

            <div className="grid gap-4 md:grid-cols-2">
              {blocks.map((b) => (
                <div key={b.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[0.7rem] font-bold text-[#3441d6]">
                      {b.badge}
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditingBlock({ ...b })}
                      className="text-xs font-semibold text-[#3441d6] hover:underline cursor-pointer"
                    >
                      Edit Content
                    </button>
                  </div>
                  <h4 className="font-bold text-[#0e1f4d] text-sm">{b.title}</h4>
                  <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed whitespace-pre-line">{b.content}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: Ranking Formula Settings */}
        {activeTab === 'formula' && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h4 className="font-bold text-[#0e1f4d] text-base">
                    Institutional Ranking Factor Weights
                  </h4>
                  <p className="text-xs text-slate-500">
                    The transparent 6-factor weight distribution. Total must equal 100%.
                  </p>
                </div>
                <div className={`rounded-xl px-3 py-1 text-xs font-extrabold ${
                  formulaSum === 100 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                }`}>
                  Sum: {formulaSum}% {formulaSum === 100 ? '✓ Balanced' : '⚠️ Adjust to 100%'}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                {[
                  { key: 'profileCompleteness', label: 'Profile Completeness & Audit', val: formula.profileCompleteness },
                  { key: 'verifiedRating', label: 'Verified Parent Rating', val: formula.verifiedRating },
                  { key: 'popularityViews', label: 'Search Engagement & Views', val: formula.popularityViews },
                  { key: 'academicPassRate', label: 'Academic Board Pass Rate', val: formula.academicPassRate },
                  { key: 'facilitiesPastoral', label: 'Facilities & Pastoral Care', val: formula.facilitiesPastoral },
                  { key: 'establishedHeritage', label: 'Established Heritage', val: formula.establishedHeritage },
                ].map((item) => (
                  <div key={item.key} className="rounded-xl border border-slate-200 p-3 bg-slate-50/60">
                    <label className="block font-bold text-slate-700">{item.label}</label>
                    <div className="mt-2 flex items-center gap-2">
                      <input
                        type="range"
                        min={0}
                        max={50}
                        value={item.val}
                        onChange={(e) => setFormula({ ...formula, [item.key]: Number(e.target.value) })}
                        className="flex-1"
                      />
                      <span className="font-mono font-bold text-[#0e1f4d] w-10 text-right">{item.val}%</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Generated Methodology Text Preview */}
              <div className="mt-4 rounded-xl bg-blue-50/60 p-4 border border-blue-200/70">
                <span className="text-[0.68rem] font-bold uppercase tracking-wider text-[#3441d6]">
                  Live Generated Methodology Statement (Shown on Public Pages):
                </span>
                <p className="mt-1 text-xs text-slate-700 leading-relaxed font-medium">
                  {generateMethodologyText(formula)}
                </p>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setFormula({ ...DEFAULT_FORMULA })}
                  className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Reset to Default
                </button>
                <button
                  type="button"
                  disabled={saving || formulaSum !== 100}
                  onClick={() => void handleSaveFormula()}
                  className="rounded-xl bg-[#3441d6] px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#2832ba] disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Formula Weights'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: Expert Authors */}
        {activeTab === 'authors' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-slate-500">
                Named authors and educational analysts attached to public ranking pages to satisfy EEAT criteria.
              </p>
              <button
                type="button"
                onClick={handleCreateAuthorDraft}
                className="rounded-xl bg-[#3441d6] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-[#2732ba] cursor-pointer"
              >
                + Add Expert Author
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {authors.map((a) => (
                <div key={a.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#0e1f4d] text-white font-bold text-sm">
                        {a.name.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-bold text-[#0e1f4d] text-xs truncate">{a.name}</h4>
                        <p className="text-[0.68rem] text-slate-500 line-clamp-2">{a.role}</p>
                      </div>
                    </div>
                    <p className="text-[0.72rem] text-slate-600 line-clamp-3 leading-relaxed">{a.bio}</p>
                  </div>
                  <div className="space-y-2 border-t border-slate-100 pt-2">
                    <div className="text-[0.68rem] text-slate-400">
                      <span>Credentials: {a.credentials}</span>
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAuthor({ ...a })
                          setIsCreatingAuthor(false)
                        }}
                        className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[0.7rem] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={saving || authors.length <= 1}
                        onClick={() => void handleDeleteAuthor(a.id)}
                        className="text-rose-600 hover:underline text-[0.7rem] font-semibold cursor-pointer disabled:opacity-40"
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
      </div>

      {/* Edit Page Modal */}
      {editingPage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#0e1f4d]">
                {isCreating ? 'Create Ranking Page' : `Edit: ${editingPage.shortTitle}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditingPage(null)}
                className="text-slate-400 hover:text-slate-600 text-lg p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={(e) => void handleSavePage(e)} className="space-y-4 text-xs">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block font-bold text-slate-700">Full H1 Title *</label>
                  <input
                    type="text"
                    required
                    value={editingPage.title}
                    onChange={(e) => setEditingPage({ ...editingPage, title: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700">Short Navigation Title *</label>
                  <input
                    type="text"
                    required
                    value={editingPage.shortTitle}
                    onChange={(e) => setEditingPage({ ...editingPage, shortTitle: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-slate-800"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="block font-bold text-slate-700">Slug (URL)</label>
                  <input
                    type="text"
                    required
                    value={editingPage.slug}
                    onChange={(e) => setEditingPage({ ...editingPage, slug: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-slate-800 font-mono text-[0.7rem]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700">Place (City/State)</label>
                  <input
                    type="text"
                    value={editingPage.place}
                    onChange={(e) => setEditingPage({ ...editingPage, place: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700">Template</label>
                  <select
                    value={editingPage.template}
                    onChange={(e) => setEditingPage({ ...editingPage, template: e.target.value as RankingPageConfig['template'] })}
                    className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-slate-800 font-semibold"
                  >
                    <option value="pillar">Pillar (All 13 Sections)</option>
                    <option value="standard">Standard (10 Sections)</option>
                    <option value="short">Short (Quick Top 5)</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block font-bold text-slate-700">Expert Author</label>
                  <select
                    value={editingPage.authorId}
                    onChange={(e) => setEditingPage({ ...editingPage, authorId: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-2.5 text-slate-800 font-semibold"
                  >
                    {authors.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} — {a.role}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700">Status</label>
                  <select
                    value={editingPage.status}
                    onChange={(e) => setEditingPage({ ...editingPage, status: e.target.value as RankingPageConfig['status'] })}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-2.5 text-slate-800 font-semibold"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="review">In Review</option>
                  </select>
                </div>
              </div>

              {/* Filter Criteria: Gender, Board, Place Scope, Max Fee */}
              <div className="grid gap-3 sm:grid-cols-4 rounded-2xl border border-indigo-100 bg-indigo-50/40 p-3.5">
                <div>
                  <label className="block font-bold text-slate-700">Gender Filter</label>
                  <select
                    value={editingPage.filters.gender ?? ''}
                    onChange={(e) => {
                      const val = e.target.value as '' | 'Girls' | 'Boys' | 'Co-ed'
                      const nextFilters = { ...editingPage.filters }
                      if (val) nextFilters.gender = val
                      else delete nextFilters.gender
                      setEditingPage({ ...editingPage, filters: nextFilters })
                    }}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-2 text-slate-800 font-semibold"
                  >
                    <option value="">All Genders</option>
                    <option value="Girls">Girls Only</option>
                    <option value="Boys">Boys Only</option>
                    <option value="Co-ed">Co-ed</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700">Board Filter</label>
                  <select
                    value={editingPage.filters.board ?? ''}
                    onChange={(e) => {
                      const val = e.target.value
                      const nextFilters = { ...editingPage.filters }
                      if (val) nextFilters.board = val
                      else delete nextFilters.board
                      setEditingPage({ ...editingPage, filters: nextFilters })
                    }}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-2 text-slate-800 font-semibold"
                  >
                    <option value="">All Boards</option>
                    <option value="CBSE">CBSE</option>
                    <option value="ICSE">ICSE</option>
                    <option value="IB">IB</option>
                    <option value="IGCSE">IGCSE</option>
                    <option value="State Board">State Board</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700">Place Scope</label>
                  <select
                    value={editingPage.placeType}
                    onChange={(e) => setEditingPage({ ...editingPage, placeType: e.target.value as 'country' | 'state' | 'city' })}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-2 text-slate-800 font-semibold"
                  >
                    <option value="country">All India (Country)</option>
                    <option value="state">State</option>
                    <option value="city">City</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700">Max Fee (₹/yr)</label>
                  <input
                    type="number"
                    placeholder="e.g. 300000"
                    value={editingPage.filters.feeMax ?? ''}
                    onChange={(e) => {
                      const num = Number(e.target.value)
                      const nextFilters = { ...editingPage.filters }
                      if (num > 0) nextFilters.feeMax = num
                      else delete nextFilters.feeMax
                      setEditingPage({ ...editingPage, filters: nextFilters })
                    }}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-2 text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700">Hand-Written Editorial Intro (100-150 words, No AI) *</label>
                <textarea
                  rows={4}
                  required
                  value={editingPage.introText}
                  onChange={(e) => setEditingPage({ ...editingPage, introText: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-slate-800 leading-relaxed"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block font-bold text-slate-700">SEO Meta Title</label>
                  <input
                    type="text"
                    value={editingPage.seo.metaTitle}
                    onChange={(e) =>
                      setEditingPage({
                        ...editingPage,
                        seo: { ...editingPage.seo, metaTitle: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700">SEO Meta Description</label>
                  <input
                    type="text"
                    value={editingPage.seo.metaDescription}
                    onChange={(e) =>
                      setEditingPage({
                        ...editingPage,
                        seo: { ...editingPage.seo, metaDescription: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-slate-800"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingPage(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#3441d6] px-5 py-2 font-bold text-white hover:bg-[#2b35b0] disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Saving...' : isCreating ? 'Create Page' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Shared Block Modal */}
      {editingBlock && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#0e1f4d]">
                Edit Shared Block: {editingBlock.title}
              </h3>
              <button
                type="button"
                onClick={() => setEditingBlock(null)}
                className="text-slate-400 hover:text-slate-600 text-lg p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block font-bold text-slate-700">Block Title</label>
                <input
                  type="text"
                  value={editingBlock.title}
                  onChange={(e) => setEditingBlock({ ...editingBlock, title: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-slate-800"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700">Badge Label</label>
                <input
                  type="text"
                  value={editingBlock.badge}
                  onChange={(e) => setEditingBlock({ ...editingBlock, badge: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-slate-800"
                />
              </div>
            </div>
            <div>
              <label className="block font-bold text-slate-700">Block Content</label>
              <textarea
                rows={8}
                value={editingBlock.content}
                onChange={(e) => setEditingBlock({ ...editingBlock, content: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-slate-800 leading-relaxed font-sans"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingBlock(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveBlock()}
                className="rounded-xl bg-[#3441d6] px-5 py-2 font-bold text-white hover:bg-[#2b35b0] disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Block'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Expert Author Modal */}
      {editingAuthor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#0e1f4d]">
                {isCreatingAuthor ? 'Add Expert Author' : `Edit Author: ${editingAuthor.name}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditingAuthor(null)}
                className="text-slate-400 hover:text-slate-600 text-lg p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>
            <form onSubmit={(e) => void handleSaveAuthor(e)} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block font-bold text-slate-700">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={editingAuthor.name}
                    onChange={(e) => setEditingAuthor({ ...editingAuthor, name: e.target.value })}
                    placeholder="e.g. Dr. Rajesh Sharma"
                    className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700">Role / Title *</label>
                  <input
                    type="text"
                    required
                    value={editingAuthor.role}
                    onChange={(e) => setEditingAuthor({ ...editingAuthor, role: e.target.value })}
                    placeholder="e.g. Senior Educational Analyst"
                    className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-slate-800"
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700">Credentials *</label>
                  <input
                    type="text"
                    required
                    value={editingAuthor.credentials}
                    onChange={(e) => setEditingAuthor({ ...editingAuthor, credentials: e.target.value })}
                    placeholder="e.g. M.Ed, Ph.D in Educational Leadership"
                    className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700">Avatar Emoji</label>
                  <input
                    type="text"
                    value={editingAuthor.avatar}
                    onChange={(e) => setEditingAuthor({ ...editingAuthor, avatar: e.target.value })}
                    placeholder="👨‍🏫"
                    className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-slate-800"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700">Last Reviewed Date</label>
                <input
                  type="text"
                  value={editingAuthor.reviewedDate}
                  onChange={(e) => setEditingAuthor({ ...editingAuthor, reviewedDate: e.target.value })}
                  placeholder="15 Nov 2026"
                  className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-slate-800"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700">Biography *</label>
                <textarea
                  rows={4}
                  required
                  value={editingAuthor.bio}
                  onChange={(e) => setEditingAuthor({ ...editingAuthor, bio: e.target.value })}
                  placeholder="Short editorial biography..."
                  className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-slate-800 leading-relaxed"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingAuthor(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#3441d6] px-5 py-2 font-bold text-white hover:bg-[#2b35b0] disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Saving...' : isCreatingAuthor ? 'Add Author' : 'Save Author'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Card>
  )
}
