'use client'

import { useState } from 'react'
import { RichTextEditor } from '@/components/ui/RichTextEditor'
import type {
  CustomTableConfig,
  LandingSection,
  SavedSchoolGroup,
  TableColumnDef,
  TableRowDef,
} from '@/lib/landing-cms'
import {
  FilterBuilderModal,
  type FilterConfigPayload,
  type FilterOptionsCatalog,
} from './FilterBuilderModal'

export const SECTION_TYPE_LABELS: Record<string, string> = {
  top_schools_table: 'Top Schools with Fees Table',
  key_highlights: 'Key Highlights (Dynamic 2-Col)',
  quick_facts: 'Quick Facts Cards',
  top_popularity: 'Top Schools by Popularity (Real Views/Ratings)',
  school_category_table: 'School Category Table (Girls/Boys/Co-ed/CBSE/Intl/Affordable)',
  why_popular: 'Why Schools Here Are Popular',
  admission_process: 'Admission Process & Required Documents',
  how_to_choose: 'How to Choose the Right School',
  ranking_methodology: 'Ranking & Verification Methodology',
  editorial_desk: 'Expert Editorial & Research Desk',
  faqs: 'Dedicated FAQs Section',
  verified_reviews: 'Verified Parent Reviews (Genuine Approved)',
  interactive_comparison: 'Interactive School Comparison Table',
  related_blogs: 'Related Blogs & Guides',
  rich_text: 'Custom Rich Text / Editorial Section',
  custom_table: 'Custom Table Section',
}

const HIGHLIGHT_TOKENS = [
  { token: '{{total_schools}}', label: 'Total Verified Schools' },
  { token: '{{board_distribution}}', label: 'Board Distribution' },
  { token: '{{fee_breakdown}}', label: 'Fee Range Breakdown' },
  { token: '{{boarding_types}}', label: 'Boarding Types' },
  { token: '{{gender_counts}}', label: 'Gender Counts' },
  { token: '{{international_count}}', label: 'International Count' },
  { token: '{{top_schools}}', label: 'Top 5 School Names' },
]

export interface PickerBlogItem {
  id: string
  slug: string
  title: string
  category?: string
  publishedAt?: string
}

export interface SectionEditorPanelProps {
  section: LandingSection
  filterOptions: FilterOptionsCatalog
  dbFieldOptions: Record<string, string>
  sortOptions: { value: string; label: string }[]
  schoolGroups: SavedSchoolGroup[]
  blogsCatalog: PickerBlogItem[]
  onChange: (updated: LandingSection) => void
  onSaveAsTemplate?: (cfg: FilterConfigPayload, heading: string, sectionType: string) => void
  onSaveAsGroup?: (cfg: FilterConfigPayload, suggestedName: string) => void
  onBack?: () => void
}

function makeManualTable(idx: number): CustomTableConfig {
  return {
    id: `tbl-${Date.now()}-${idx}`,
    heading: `Custom Table ${idx + 1}`,
    description: '',
    note: '',
    visible: true,
    mode: 'manual',
    missingValueLabel: 'Not Available',
    columns: [
      { id: 'c1', label: 'School Name', field: 'name' },
      { id: 'c2', label: 'Board', field: 'boards' },
      { id: 'c3', label: 'Approx. Annual Fees', field: 'feeLabel' },
      { id: 'c4', label: 'Student-Teacher Ratio', field: 'studentTeacherRatio' },
      { id: 'c5', label: 'Year Est.', field: 'founded' },
    ],
    rows: [
      {
        id: `r-${Date.now()}`,
        cells: [
          { text: '', href: '' },
          { text: '', href: '' },
          { text: '', href: '' },
          { text: '', href: '' },
          { text: '', href: '' },
        ],
      },
    ],
  }
}

export function SectionEditorPanel({
  section,
  filterOptions,
  dbFieldOptions,
  sortOptions,
  schoolGroups,
  blogsCatalog,
  onChange,
  onSaveAsTemplate,
  onSaveAsGroup,
  onBack,
}: SectionEditorPanelProps) {
  const [filterModalTarget, setFilterModalTarget] = useState<
    | { kind: 'table'; tableIndex: number }
    | { kind: 'comparison' }
    | { kind: 'section_filters' }
    | null
  >(null)

  const patch = (partial: Partial<LandingSection>) => {
    onChange({
      ...section,
      ...partial,
      source: section.sharedSourceId ? 'override' : section.source || 'individual',
    })
  }

  const tables = section.tables || []

  const updateTable = (idx: number, updater: (t: CustomTableConfig) => CustomTableConfig) => {
    const next = tables.map((t, i) => (i === idx ? updater(t) : t))
    patch({ tables: next })
  }

  const addTable = (mode: 'manual' | 'dynamic') => {
    const base = makeManualTable(tables.length)
    base.mode = mode
    if (mode === 'dynamic') {
      base.selectionMode = 'all_matching'
      base.filters = { combinator: 'AND' }
      base.sortBy = 'highest_rated'
      base.limit = 10
      base.rows = []
    }
    patch({ tables: [...tables, base] })
  }

  const moveTable = (idx: number, dir: -1 | 1) => {
    const target = idx + dir
    if (target < 0 || target >= tables.length) return
    const next = [...tables]
    const [item] = next.splice(idx, 1)
    if (item) next.splice(target, 0, item)
    patch({ tables: next })
  }

  const removeTable = (idx: number) => {
    patch({ tables: tables.filter((_, i) => i !== idx) })
  }

  // Manual table cell / column / row operations
  const addColumnToTable = (tIdx: number) => {
    updateTable(tIdx, (t) => {
      const nextCols: TableColumnDef[] = [
        ...(t.columns || []),
        { id: `c-${Date.now()}`, label: `Column ${(t.columns?.length || 0) + 1}`, field: 'city' },
      ]
      const nextRows: TableRowDef[] = (t.rows || []).map((r) => ({
        ...r,
        cells: [...(r.cells || []), { text: '', href: '' }],
      }))
      return { ...t, columns: nextCols, rows: nextRows }
    })
  }

  const renameColumnInTable = (tIdx: number, cIdx: number, label: string) => {
    updateTable(tIdx, (t) => ({
      ...t,
      columns: (t.columns || []).map((c, i) => (i === cIdx ? { ...c, label } : c)),
    }))
  }

  const moveColumnInTable = (tIdx: number, cIdx: number, dir: -1 | 1) => {
    updateTable(tIdx, (t) => {
      const cols = [...(t.columns || [])]
      const target = cIdx + dir
      if (target < 0 || target >= cols.length) return t
      const [col] = cols.splice(cIdx, 1)
      if (col) cols.splice(target, 0, col)
      const rows = (t.rows || []).map((r) => {
        const cells = [...(r.cells || [])]
        const [cell] = cells.splice(cIdx, 1)
        cells.splice(target, 0, cell || { text: '', href: '' })
        return { ...r, cells }
      })
      return { ...t, columns: cols, rows }
    })
  }

  const removeColumnFromTable = (tIdx: number, cIdx: number) => {
    updateTable(tIdx, (t) => ({
      ...t,
      columns: (t.columns || []).filter((_, i) => i !== cIdx),
      rows: (t.rows || []).map((r) => ({
        ...r,
        cells: (r.cells || []).filter((_, i) => i !== cIdx),
      })),
    }))
  }

  const addRowToTable = (tIdx: number) => {
    updateTable(tIdx, (t) => ({
      ...t,
      rows: [
        ...(t.rows || []),
        {
          id: `r-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          cells: (t.columns || []).map(() => ({ text: '', href: '' })),
        },
      ],
    }))
  }

  const moveRowInTable = (tIdx: number, rIdx: number, dir: -1 | 1) => {
    updateTable(tIdx, (t) => {
      const rows = [...(t.rows || [])]
      const target = rIdx + dir
      if (target < 0 || target >= rows.length) return t
      const [row] = rows.splice(rIdx, 1)
      if (row) rows.splice(target, 0, row)
      return { ...t, rows }
    })
  }

  const removeRowFromTable = (tIdx: number, rIdx: number) => {
    updateTable(tIdx, (t) => ({
      ...t,
      rows: (t.rows || []).filter((_, i) => i !== rIdx),
    }))
  }

  const updateCell = (tIdx: number, rIdx: number, cIdx: number, field: 'text' | 'href', val: string) => {
    updateTable(tIdx, (t) => ({
      ...t,
      rows: (t.rows || []).map((r, ri) => {
        if (ri !== rIdx) return r
        const cells = (t.columns || []).map((_, ci) => r.cells?.[ci] || { text: '', href: '' })
        const cur = cells[cIdx] ?? { text: '', href: '' }
        cells[cIdx] = { ...cur, [field]: val }
        return { ...r, cells }
      }),
    }))
  }

  const getInitialFilterModalConfig = (): FilterConfigPayload => {
    if (filterModalTarget?.kind === 'table') {
      const tbl = tables[filterModalTarget.tableIndex]
      return {
        selectionMode: tbl?.selectionMode || 'all_matching',
        filters: tbl?.filters || { combinator: 'AND' },
        selectedSchoolIds: tbl?.selectedSchoolIds || [],
        groupId: tbl?.groupId || '',
        sortBy: tbl?.sortBy || 'highest_rated',
        limit: tbl?.limit || 10,
        missingValueLabel: tbl?.missingValueLabel || 'Not Available',
        columns: tbl?.columns || [],
      }
    }
    if (filterModalTarget?.kind === 'comparison') {
      const cc = section.comparisonConfig || {}
      return {
        selectionMode: cc.selectionMode || 'all_matching',
        filters: cc.filters || { combinator: 'AND' },
        selectedSchoolIds: cc.selectedSchoolIds || [],
        groupId: cc.groupId || '',
        sortBy: cc.sortBy || 'highest_rated',
        limit: cc.limit || 30,
        missingValueLabel: 'Not Available',
        columns: [],
      }
    }
    return {
      selectionMode: 'all_matching',
      filters: section.filters || { combinator: 'AND' },
      selectedSchoolIds: [],
      groupId: '',
      sortBy: 'highest_rated',
      limit: 20,
      missingValueLabel: 'Not Available',
      columns: [],
    }
  }

  return (
    <div className="space-y-6 text-xs">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
            Editing Section · {SECTION_TYPE_LABELS[section.type] || section.type}
          </div>
          <h3 className="text-base font-bold text-slate-900">{section.heading || 'Untitled Section'}</h3>
        </div>
        <div className="flex items-center gap-2">
          <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={section.visible !== false}
              onChange={(e) => patch({ visible: e.target.checked })}
            />
            Visible on Page
          </label>
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              ← Back to Sections List
            </button>
          )}
        </div>
      </div>

      {/* Core Metadata */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="font-bold text-slate-700">Section Heading *</label>
          <input
            type="text"
            value={section.heading || ''}
            onChange={(e) => patch({ heading: e.target.value })}
            placeholder="e.g. Top 10 Schools in Bengaluru with Fees Structure (2027-28)"
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900"
          />
        </div>
        <div>
          <label className="font-bold text-slate-700">Section Type</label>
          <select
            value={section.type}
            onChange={(e) => patch({ type: e.target.value })}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
          >
            {Object.entries(SECTION_TYPE_LABELS).map(([k, lbl]) => (
              <option key={k} value={k}>
                {lbl}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="font-bold text-slate-700">Introductory Paragraph (shown below heading)</label>
          <textarea
            rows={2}
            value={section.intro || ''}
            onChange={(e) => patch({ intro: e.target.value })}
            placeholder="Short introductory summary for parents and search engines..."
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800"
          />
        </div>
      </div>

      {/* Type-Specific Editors */}
      {section.type === 'key_highlights' && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/30 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-bold text-slate-900">Key Highlights Rows (2-Column Dynamic Table)</div>
              <div className="text-[11px] text-slate-600">
                Use live DB tokens in Details — they automatically compute real counts on save/publish.
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFilterModalTarget({ kind: 'section_filters' })}
                className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50 cursor-pointer"
              >
                ⚙ Configure Stats Filters
              </button>
              <button
                type="button"
                onClick={() =>
                  patch({
                    highlightsRows: [
                      ...(section.highlightsRows || []),
                      { id: `hl-${Date.now()}`, category: 'New Highlight', details: '' },
                    ],
                  })
                }
                className="rounded-lg bg-indigo-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-indigo-700 cursor-pointer"
              >
                + Add Highlight Row
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1">
            {HIGHLIGHT_TOKENS.map((t) => (
              <span
                key={t.token}
                className="rounded-md border border-indigo-200 bg-white px-2 py-0.5 font-mono text-[10px] text-indigo-700"
                title={t.label}
              >
                {t.token}
              </span>
            ))}
          </div>

          <div className="space-y-2">
            {(section.highlightsRows || []).map((row, idx) => (
              <div key={row.id || idx} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                <input
                  type="text"
                  value={row.category}
                  onChange={(e) =>
                    patch({
                      highlightsRows: (section.highlightsRows || []).map((r, i) =>
                        i === idx ? { ...r, category: e.target.value } : r,
                      ),
                    })
                  }
                  placeholder="Category"
                  className="sm:col-span-4 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold"
                />
                <input
                  type="text"
                  value={row.details}
                  onChange={(e) =>
                    patch({
                      highlightsRows: (section.highlightsRows || []).map((r, i) =>
                        i === idx ? { ...r, details: e.target.value } : r,
                      ),
                    })
                  }
                  placeholder="Details or {{total_schools}} token"
                  className="sm:col-span-7 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5"
                />
                <button
                  type="button"
                  onClick={() =>
                    patch({
                      highlightsRows: (section.highlightsRows || []).filter((_, i) => i !== idx),
                    })
                  }
                  className="sm:col-span-1 rounded-lg border border-rose-200 bg-white text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {section.type === 'quick_facts' && (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="font-bold text-slate-900">Quick Facts Cards</div>
            <button
              type="button"
              onClick={() =>
                patch({
                  quickFacts: [
                    ...(section.quickFacts || []),
                    { id: `qf-${Date.now()}`, label: 'Fact Title', value: '', note: '' },
                  ],
                })
              }
              className="rounded-lg bg-indigo-600 px-3 py-1 text-[11px] font-bold text-white cursor-pointer"
            >
              + Add Quick Fact
            </button>
          </div>
          <div className="space-y-2">
            {(section.quickFacts || []).map((qf, idx) => (
              <div key={qf.id || idx} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                <input
                  type="text"
                  value={qf.label}
                  onChange={(e) =>
                    patch({
                      quickFacts: (section.quickFacts || []).map((x, i) =>
                        i === idx ? { ...x, label: e.target.value } : x,
                      ),
                    })
                  }
                  placeholder="Label (e.g. Admission Season)"
                  className="sm:col-span-3 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold"
                />
                <input
                  type="text"
                  value={qf.value}
                  onChange={(e) =>
                    patch({
                      quickFacts: (section.quickFacts || []).map((x, i) =>
                        i === idx ? { ...x, value: e.target.value } : x,
                      ),
                    })
                  }
                  placeholder="Value (e.g. Sept – Feb)"
                  className="sm:col-span-4 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5"
                />
                <input
                  type="text"
                  value={qf.note || ''}
                  onChange={(e) =>
                    patch({
                      quickFacts: (section.quickFacts || []).map((x, i) =>
                        i === idx ? { ...x, note: e.target.value } : x,
                      ),
                    })
                  }
                  placeholder="Optional note"
                  className="sm:col-span-4 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5"
                />
                <button
                  type="button"
                  onClick={() =>
                    patch({ quickFacts: (section.quickFacts || []).filter((_, i) => i !== idx) })
                  }
                  className="sm:col-span-1 rounded-lg border border-rose-200 bg-white text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {section.type === 'admission_process' && (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
          <div className="flex items-center justify-between">
            <div className="font-bold text-slate-900">Admission Steps</div>
            <button
              type="button"
              onClick={() =>
                patch({
                  admissionSteps: [
                    ...(section.admissionSteps || []),
                    {
                      id: `step-${Date.now()}`,
                      stepNumber: (section.admissionSteps?.length || 0) + 1,
                      title: 'New Step',
                      description: '',
                      timeline: '',
                    },
                  ],
                })
              }
              className="rounded-lg bg-indigo-600 px-3 py-1 text-[11px] font-bold text-white cursor-pointer"
            >
              + Add Step
            </button>
          </div>
          <div className="space-y-2">
            {(section.admissionSteps || []).map((st, idx) => (
              <div key={st.id || idx} className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-white p-3 sm:grid-cols-12">
                <input
                  type="text"
                  value={st.title}
                  onChange={(e) =>
                    patch({
                      admissionSteps: (section.admissionSteps || []).map((x, i) =>
                        i === idx ? { ...x, title: e.target.value } : x,
                      ),
                    })
                  }
                  placeholder="Step Title"
                  className="sm:col-span-4 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold"
                />
                <input
                  type="text"
                  value={st.timeline || ''}
                  onChange={(e) =>
                    patch({
                      admissionSteps: (section.admissionSteps || []).map((x, i) =>
                        i === idx ? { ...x, timeline: e.target.value } : x,
                      ),
                    })
                  }
                  placeholder="Timeline (e.g. Oct – Nov)"
                  className="sm:col-span-3 rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
                <input
                  type="text"
                  value={st.description}
                  onChange={(e) =>
                    patch({
                      admissionSteps: (section.admissionSteps || []).map((x, i) =>
                        i === idx ? { ...x, description: e.target.value } : x,
                      ),
                    })
                  }
                  placeholder="Step description"
                  className="sm:col-span-4 rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
                <button
                  type="button"
                  onClick={() =>
                    patch({
                      admissionSteps: (section.admissionSteps || []).filter((_, i) => i !== idx),
                    })
                  }
                  className="sm:col-span-1 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
          <div>
            <label className="font-bold text-slate-700">Required Documents (one per line)</label>
            <textarea
              rows={4}
              value={(section.documentsRequired || []).join('\n')}
              onChange={(e) =>
                patch({
                  documentsRequired: e.target.value
                    .split('\n')
                    .map((x) => x.trim())
                    .filter(Boolean),
                })
              }
              placeholder="Birth Certificate&#10;Previous Academic Report Cards&#10;Transfer Certificate"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
            />
          </div>
        </div>
      )}

      {section.type === 'editorial_desk' && (
        <div className="grid grid-cols-1 gap-3 rounded-xl border border-indigo-200 bg-indigo-50/30 p-4 sm:grid-cols-2">
          <div>
            <label className="font-bold text-slate-700">Author / Desk Name</label>
            <input
              type="text"
              value={section.editorialAuthor?.name || ''}
              onChange={(e) =>
                patch({
                  editorialAuthor: {
                    name: e.target.value,
                    role: section.editorialAuthor?.role || '',
                    badge: section.editorialAuthor?.badge || '',
                    updatedDate: section.editorialAuthor?.updatedDate || '',
                    bio: section.editorialAuthor?.bio || '',
                  },
                })
              }
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5"
            />
          </div>
          <div>
            <label className="font-bold text-slate-700">Role / Designation</label>
            <input
              type="text"
              value={section.editorialAuthor?.role || ''}
              onChange={(e) =>
                patch({
                  editorialAuthor: {
                    name: section.editorialAuthor?.name || '',
                    role: e.target.value,
                    badge: section.editorialAuthor?.badge || '',
                    updatedDate: section.editorialAuthor?.updatedDate || '',
                    bio: section.editorialAuthor?.bio || '',
                  },
                })
              }
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5"
            />
          </div>
          <div>
            <label className="font-bold text-slate-700">Verification Badge</label>
            <input
              type="text"
              value={section.editorialAuthor?.badge || ''}
              onChange={(e) =>
                patch({
                  editorialAuthor: {
                    name: section.editorialAuthor?.name || '',
                    role: section.editorialAuthor?.role || '',
                    badge: e.target.value,
                    updatedDate: section.editorialAuthor?.updatedDate || '',
                    bio: section.editorialAuthor?.bio || '',
                  },
                })
              }
              placeholder="e.g. Fact-Checked Editorial Desk"
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5"
            />
          </div>
          <div>
            <label className="font-bold text-slate-700">Updated Date</label>
            <input
              type="text"
              value={section.editorialAuthor?.updatedDate || ''}
              onChange={(e) =>
                patch({
                  editorialAuthor: {
                    name: section.editorialAuthor?.name || '',
                    role: section.editorialAuthor?.role || '',
                    badge: section.editorialAuthor?.badge || '',
                    updatedDate: e.target.value,
                    bio: section.editorialAuthor?.bio || '',
                  },
                })
              }
              placeholder="e.g. 2026-12-12"
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="font-bold text-slate-700">Author Bio / Research Note</label>
            <textarea
              rows={2}
              value={section.editorialAuthor?.bio || ''}
              onChange={(e) =>
                patch({
                  editorialAuthor: {
                    name: section.editorialAuthor?.name || '',
                    role: section.editorialAuthor?.role || '',
                    badge: section.editorialAuthor?.badge || '',
                    updatedDate: section.editorialAuthor?.updatedDate || '',
                    bio: e.target.value,
                  },
                })
              }
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5"
            />
          </div>
        </div>
      )}

      {section.type === 'interactive_comparison' && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/30 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-bold text-slate-900">Interactive Comparison Table Settings</div>
              <div className="text-[11px] text-slate-600">
                Visitors can search, filter by board & fee range, and sort schools live on the public page.
              </div>
            </div>
            <button
              type="button"
              onClick={() => setFilterModalTarget({ kind: 'comparison' })}
              className="rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
            >
              ⚙ Configure Included Schools & Filters
            </button>
          </div>
          <div className="flex flex-wrap gap-4">
            {[
              { key: 'enableSearch', label: 'Enable Live Search Bar' },
              { key: 'enableBoardFilter', label: 'Enable Board Filter' },
              { key: 'enableFeeFilter', label: 'Enable Fee Range Filter' },
              { key: 'enableSort', label: 'Enable Sort Dropdown' },
            ].map((opt) => (
              <label key={opt.key} className="inline-flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={(section.comparisonConfig as Record<string, unknown> | undefined)?.[opt.key] !== false}
                  onChange={(e) =>
                    patch({
                      comparisonConfig: {
                        ...(section.comparisonConfig || {}),
                        [opt.key]: e.target.checked,
                      },
                    })
                  }
                />
                {opt.label}
              </label>
            ))}
          </div>
        </div>
      )}

      {section.type === 'verified_reviews' && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-bold text-slate-900">Genuine Approved Parent Reviews</div>
            <div className="text-[11px] text-slate-600">
              Automatically pulls ONLY genuine approved reviews from the database. Displays &quot;No published parent reviews yet&quot; when none exist.
            </div>
          </div>
          <div className="flex items-center gap-2">
            <label className="font-semibold text-slate-700">Max Reviews:</label>
            <input
              type="number"
              min={1}
              max={20}
              value={section.maxReviews || 6}
              onChange={(e) => patch({ maxReviews: Math.max(1, Math.min(20, Number(e.target.value) || 6)) })}
              className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-center"
            />
            <button
              type="button"
              onClick={() => setFilterModalTarget({ kind: 'section_filters' })}
              className="rounded-lg border border-emerald-300 bg-white px-3 py-1.5 font-semibold text-emerald-700 hover:bg-emerald-50 cursor-pointer"
            >
              ⚙ Filter Schools Scope
            </button>
          </div>
        </div>
      )}

      {section.type === 'related_blogs' && (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
          <div className="font-bold text-slate-900">
            Select Published Guides & Blogs ({(section.selectedBlogIds || []).length} selected — leave empty for latest 4)
          </div>
          <div className="max-h-48 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 bg-white">
            {blogsCatalog.length === 0 ? (
              <div className="p-4 text-center text-slate-500">No published blogs found yet.</div>
            ) : (
              blogsCatalog.map((b) => {
                const checked = (section.selectedBlogIds || []).includes(b.id)
                return (
                  <label key={b.id} className="flex items-center gap-2.5 px-3 py-2 hover:bg-slate-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        const cur = section.selectedBlogIds || []
                        patch({
                          selectedBlogIds: checked ? cur.filter((x) => x !== b.id) : [...cur, b.id],
                        })
                      }}
                    />
                    <span className="font-semibold text-slate-800">{b.title}</span>
                    {b.category && (
                      <span className="ml-auto rounded bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600">
                        {b.category}
                      </span>
                    )}
                  </label>
                )
              })
            )}
          </div>
        </div>
      )}

      {section.type === 'faqs' && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/30 p-4 flex items-center justify-between">
          <div>
            <div className="font-bold text-slate-900">Dedicated FAQs Section</div>
            <div className="text-[11px] text-slate-600">
              Manage all questions, answers, links, and ordering in the <strong>FAQs Manager</strong> tab of this page.
            </div>
          </div>
          <label className="inline-flex items-center gap-1.5 font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={section.enableFaqSchema !== false}
              onChange={(e) => patch({ enableFaqSchema: e.target.checked })}
            />
            Include FAQPage JSON-LD Schema
          </label>
        </div>
      )}

      {/* Rich Text Body (Available on ANY section) */}
      <div>
        <label className="mb-1.5 block font-bold text-slate-700">
          Rich Text Body Content (optional — supports H2/H3, lists, bold, links, HTML mode)
        </label>
        <RichTextEditor
          value={section.bodyHtml || ''}
          onChange={(html) => patch({ bodyHtml: html })}
          placeholder="Write rich editorial content, bullet points, or guidance..."
        />
      </div>

      {/* CUSTOM TABLE BUILDER — Supported inside ANY Section! */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-sm font-bold text-slate-900">
              Section Tables ({tables.length})
            </div>
            <div className="text-[11px] text-slate-500">
              Add unlimited Manual or Dynamic Database tables inside this section. Edit headings, columns, rows, cells, and links freely.
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => addTable('dynamic')}
              className="rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
            >
              + Add Dynamic DB Table
            </button>
            <button
              type="button"
              onClick={() => addTable('manual')}
              className="rounded-xl border border-indigo-300 bg-white px-3.5 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-50 cursor-pointer"
            >
              + Add Manual Table
            </button>
          </div>
        </div>

        {tables.map((tbl, tIdx) => (
          <div key={tbl.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex flex-wrap items-center gap-2 flex-1">
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                  Table #{tIdx + 1}
                </span>
                <input
                  type="text"
                  value={tbl.heading || ''}
                  onChange={(e) => updateTable(tIdx, (t) => ({ ...t, heading: e.target.value }))}
                  placeholder="Table Heading"
                  className="min-w-[220px] flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-900"
                />
                <select
                  value={tbl.mode}
                  onChange={(e) =>
                    updateTable(tIdx, (t) => ({
                      ...t,
                      mode: e.target.value as 'manual' | 'dynamic',
                    }))
                  }
                  className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-bold text-indigo-800"
                >
                  <option value="dynamic">Dynamic (Live DB)</option>
                  <option value="manual">Manual Editable Rows</option>
                </select>
              </div>
              <div className="flex items-center gap-1.5">
                <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tbl.visible !== false}
                    onChange={(e) => updateTable(tIdx, (t) => ({ ...t, visible: e.target.checked }))}
                  />
                  Visible
                </label>
                <button
                  type="button"
                  onClick={() => moveTable(tIdx, -1)}
                  className="rounded border border-slate-200 px-2 py-1 hover:bg-slate-50 cursor-pointer"
                  title="Move table up"
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => moveTable(tIdx, 1)}
                  className="rounded border border-slate-200 px-2 py-1 hover:bg-slate-50 cursor-pointer"
                  title="Move table down"
                >
                  ↓
                </button>
                <button
                  type="button"
                  onClick={() => removeTable(tIdx)}
                  className="rounded border border-rose-200 px-2 py-1 text-rose-600 hover:bg-rose-50 cursor-pointer"
                  title="Delete table"
                >
                  Delete
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="text"
                value={tbl.description || ''}
                onChange={(e) => updateTable(tIdx, (t) => ({ ...t, description: e.target.value }))}
                placeholder="Optional table description (shown above table)"
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                value={tbl.note || ''}
                onChange={(e) => updateTable(tIdx, (t) => ({ ...t, note: e.target.value }))}
                placeholder="Optional note / disclaimer (shown below table)"
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
              />
            </div>

            {tbl.mode === 'dynamic' ? (
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="font-bold text-indigo-900">
                      Dynamic Mode · {tbl.selectionMode || 'all_matching'} · Limit {tbl.limit || 10} · Sort: {tbl.sortBy || 'highest_rated'}
                    </div>
                    <div className="text-[11px] text-slate-600">
                      Columns: {(tbl.columns || []).map((c) => c.label).join(', ') || 'Default'}
                      {typeof tbl.totalMatching === 'number' ? ` · Last preview/live match: ${tbl.totalMatching} schools` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFilterModalTarget({ kind: 'table', tableIndex: tIdx })}
                    className="rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
                  >
                    ⚙ Configure Filters, Columns & Preview
                  </button>
                </div>
              </div>
            ) : (
              /* Manual Editable Spreadsheet Grid */
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => addColumnToTable(tIdx)}
                    className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                  >
                    + Add Column
                  </button>
                  <button
                    type="button"
                    onClick={() => addRowToTable(tIdx)}
                    className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                  >
                    + Add Row
                  </button>
                </div>

                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50">
                        <th className="w-16 px-2 py-2 text-[10px] font-bold uppercase text-slate-500">Row</th>
                        {(tbl.columns || []).map((col, cIdx) => (
                          <th key={col.id} className="min-w-[165px] px-2 py-2 align-top">
                            <div className="flex items-center gap-1">
                              <input
                                type="text"
                                value={col.label}
                                onChange={(e) => renameColumnInTable(tIdx, cIdx, e.target.value)}
                                className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold"
                              />
                              <button
                                type="button"
                                onClick={() => moveColumnInTable(tIdx, cIdx, -1)}
                                className="rounded border border-slate-200 bg-white px-1 py-0.5 text-[10px] cursor-pointer"
                                title="Move column left"
                              >
                                ←
                              </button>
                              <button
                                type="button"
                                onClick={() => moveColumnInTable(tIdx, cIdx, 1)}
                                className="rounded border border-slate-200 bg-white px-1 py-0.5 text-[10px] cursor-pointer"
                                title="Move column right"
                              >
                                →
                              </button>
                              <button
                                type="button"
                                onClick={() => removeColumnFromTable(tIdx, cIdx)}
                                className="rounded border border-rose-200 bg-white px-1 py-0.5 text-[10px] text-rose-600 cursor-pointer"
                                title="Remove column"
                              >
                                ✕
                              </button>
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(tbl.rows || []).map((row, rIdx) => (
                        <tr key={row.id || rIdx}>
                          <td className="px-2 py-2 align-top">
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => moveRowInTable(tIdx, rIdx, -1)}
                                className="rounded border border-slate-200 px-1 py-0.5 text-[10px] cursor-pointer"
                              >
                                ↑
                              </button>
                              <button
                                type="button"
                                onClick={() => moveRowInTable(tIdx, rIdx, 1)}
                                className="rounded border border-slate-200 px-1 py-0.5 text-[10px] cursor-pointer"
                              >
                                ↓
                              </button>
                              <button
                                type="button"
                                onClick={() => removeRowFromTable(tIdx, rIdx)}
                                className="rounded border border-rose-200 px-1 py-0.5 text-[10px] text-rose-600 cursor-pointer"
                              >
                                ✕
                              </button>
                            </div>
                          </td>
                          {(tbl.columns || []).map((col, cIdx) => {
                            const cell = row.cells?.[cIdx] || { text: '', href: '' }
                            return (
                              <td key={`${row.id}-${col.id}`} className="px-2 py-2 align-top space-y-1">
                                <input
                                  type="text"
                                  value={cell.text || ''}
                                  onChange={(e) => updateCell(tIdx, rIdx, cIdx, 'text', e.target.value)}
                                  placeholder="Cell text..."
                                  className="w-full rounded border border-slate-200 px-2 py-1 text-xs"
                                />
                                <input
                                  type="text"
                                  value={cell.href || ''}
                                  onChange={(e) => updateCell(tIdx, rIdx, cIdx, 'href', e.target.value)}
                                  placeholder="Optional link (/schools/...)"
                                  className="w-full rounded border border-slate-100 bg-slate-50 px-2 py-0.5 text-[10px] text-indigo-700"
                                />
                              </td>
                            )
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Section Footnote & Action Links */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="font-bold text-slate-700">Section Footnote (optional)</label>
          <input
            type="text"
            value={section.note || ''}
            onChange={(e) => patch({ note: e.target.value })}
            placeholder="e.g. Fees are approximate for 2027-28 and subject to revision by school."
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
          />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label className="font-bold text-slate-700">Quick CTA / Internal Links</label>
            <button
              type="button"
              onClick={() =>
                patch({
                  links: [...(section.links || []), { label: 'Explore More Schools', href: '/explore-schools' }],
                })
              }
              className="text-[11px] font-semibold text-indigo-600 hover:underline cursor-pointer"
            >
              + Add Link
            </button>
          </div>
          <div className="mt-1 space-y-1.5">
            {(section.links || []).map((lk, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={lk.label}
                  onChange={(e) =>
                    patch({
                      links: (section.links || []).map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)),
                    })
                  }
                  placeholder="Link label"
                  className="w-1/2 rounded-lg border border-slate-200 px-2 py-1 text-xs"
                />
                <input
                  type="text"
                  value={lk.href}
                  onChange={(e) =>
                    patch({
                      links: (section.links || []).map((x, i) => (i === idx ? { ...x, href: e.target.value } : x)),
                    })
                  }
                  placeholder="/explore-schools?..."
                  className="w-1/2 rounded-lg border border-slate-200 px-2 py-1 text-xs"
                />
                <button
                  type="button"
                  onClick={() => patch({ links: (section.links || []).filter((_, i) => i !== idx) })}
                  className="rounded border border-rose-200 px-1.5 py-1 text-rose-600 cursor-pointer"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Independent Per-Section Filter Builder Modal */}
      <FilterBuilderModal
        open={filterModalTarget !== null}
        title={
          filterModalTarget?.kind === 'table'
            ? `Dynamic Table Filter & Column Builder — ${tables[filterModalTarget.tableIndex]?.heading || 'Table'}`
            : filterModalTarget?.kind === 'comparison'
              ? 'Interactive Comparison Table — Schools & Filters'
              : `Section Scope Filters — ${section.heading}`
        }
        initialConfig={getInitialFilterModalConfig()}
        filterOptions={filterOptions}
        dbFieldOptions={dbFieldOptions}
        sortOptions={sortOptions}
        schoolGroups={schoolGroups}
        hideColumns={filterModalTarget?.kind !== 'table'}
        onClose={() => setFilterModalTarget(null)}
        onApply={(cfg, preview) => {
          if (filterModalTarget?.kind === 'table') {
            updateTable(filterModalTarget.tableIndex, (t) => ({
              ...t,
              mode: 'dynamic',
              selectionMode: cfg.selectionMode,
              filters: cfg.filters,
              selectedSchoolIds: cfg.selectedSchoolIds,
              groupId: cfg.groupId,
              sortBy: cfg.sortBy,
              limit: cfg.limit,
              missingValueLabel: cfg.missingValueLabel,
              columns: cfg.columns,
              ...(preview
                ? {
                    resolvedRows: preview.rows,
                    totalMatching: preview.totalMatching,
                    missingWarnings: preview.missingWarnings,
                  }
                : {}),
            }))
          } else if (filterModalTarget?.kind === 'comparison') {
            patch({
              comparisonConfig: {
                ...(section.comparisonConfig || {}),
                selectionMode: cfg.selectionMode,
                filters: cfg.filters,
                selectedSchoolIds: cfg.selectedSchoolIds,
                groupId: cfg.groupId,
                sortBy: cfg.sortBy,
                limit: cfg.limit,
              },
            })
          } else {
            patch({ filters: cfg.filters })
          }
          setFilterModalTarget(null)
        }}
        {...(onSaveAsTemplate
          ? {
              onSaveAsTemplate: (cfg: FilterConfigPayload) => {
                onSaveAsTemplate(cfg, section.heading || 'Custom Section Template', section.type)
                setFilterModalTarget(null)
              },
            }
          : {})}
        {...(onSaveAsGroup
          ? {
              onSaveAsGroup: (cfg: FilterConfigPayload) => {
                onSaveAsGroup(cfg, `${section.heading || 'Custom'} Group`)
                setFilterModalTarget(null)
              },
            }
          : {})}
      />
    </div>
  )
}
