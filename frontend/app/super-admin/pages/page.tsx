'use client'

import { useState, useEffect } from 'react'
import { Card, PageHeader } from '@/components/admin/ui'
import { getLegalPages, saveLegalPage, type LegalPageContent } from '@/lib/site-settings-store'

export default function SuperAdminLegalPages() {
  const [activeTab, setActiveTab] = useState<'privacy' | 'terms' | 'refund'>('privacy')
  const [editingContent, setEditingContent] = useState<LegalPageContent | null>(null)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    const loaded = getLegalPages()
    setEditingContent(loaded[activeTab] || null)
  }, [activeTab])

  const notify = (text: string) => {
    setMsg(text)
    setTimeout(() => setMsg(''), 3500)
  }

  const handleUpdateSection = (index: number, field: 'title' | 'content', value: string) => {
    if (!editingContent) return
    const updatedSections = [...editingContent.sections]
    const current = updatedSections[index]
    if (!current) return
    updatedSections[index] = { ...current, [field]: value }
    setEditingContent({ ...editingContent, sections: updatedSections })
  }

  const handleAddSection = () => {
    if (!editingContent) return
    const updatedSections = [
      ...editingContent.sections,
      { title: 'New Section Title', content: 'Detailed policy guidelines and requirements...' },
    ]
    setEditingContent({ ...editingContent, sections: updatedSections })
  }

  const handleRemoveSection = (index: number) => {
    if (!editingContent) return
    if (!confirm('Remove this section?')) return
    const updatedSections = editingContent.sections.filter((_, i) => i !== index)
    setEditingContent({ ...editingContent, sections: updatedSections })
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingContent) return
    saveLegalPage(activeTab, editingContent)
    notify(`Saved updates to ${editingContent.title} successfully!`)
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <PageHeader
          title="Pages & Legal Content Manager"
          subtitle="Directly control and update the Privacy Policy, Terms of Service, and Refund & Cancellation rules."
        />
        <div className="flex items-center gap-2">
          <a
            href={`/${activeTab}`}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            Preview Live /{activeTab} ↗
          </a>
        </div>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 shadow-2xs">
          ✓ {msg}
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-slate-200 text-xs font-bold gap-2">
        {(['privacy', 'terms', 'refund'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`pb-2.5 px-4 border-b-2 transition capitalize ${
              activeTab === tab ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {tab === 'privacy' ? 'Privacy Policy (/privacy)' : tab === 'terms' ? 'Terms of Service (/terms)' : 'Refund Policy (/refund)'}
          </button>
        ))}
      </div>

      {editingContent && (
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <Card>
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="space-y-1">
                <label className="block font-bold text-slate-700">Document Title</label>
                <input
                  type="text"
                  value={editingContent.title}
                  onChange={(e) => setEditingContent({ ...editingContent, title: e.target.value })}
                  className="rounded-xl border border-slate-300 p-2 text-sm font-bold text-slate-900 w-80 outline-none"
                />
              </div>
              <button
                type="button"
                onClick={handleAddSection}
                className="rounded-xl bg-slate-100 px-3.5 py-2 font-bold text-slate-700 hover:bg-slate-200 transition"
              >
                + Add Clause / Section
              </button>
            </div>

            <div className="space-y-4 pt-4">
              {editingContent.sections.map((sec, idx) => (
                <div key={idx} className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-500 text-[11px] uppercase tracking-wider">
                      Clause {idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSection(idx)}
                      className="text-rose-600 hover:underline font-semibold"
                    >
                      Delete Section
                    </button>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Clause Title</label>
                    <input
                      type="text"
                      value={sec.title}
                      onChange={(e) => handleUpdateSection(idx, 'title', e.target.value)}
                      className="w-full rounded-xl border border-slate-300 p-2 outline-none font-bold text-slate-900 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Clause Text / Policy Terms</label>
                    <textarea
                      rows={3}
                      value={sec.content}
                      onChange={(e) => handleUpdateSection(idx, 'content', e.target.value)}
                      className="w-full rounded-xl border border-slate-300 p-2.5 outline-none leading-relaxed text-slate-700 bg-white"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-100 mt-4">
              <button
                type="submit"
                className="rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 shadow-xs"
              >
                Save {editingContent.title} Changes
              </button>
            </div>
          </Card>
        </form>
      )}
    </div>
  )
}
