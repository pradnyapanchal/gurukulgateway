'use client'

import { useState, useEffect } from 'react'
import { Card, PageHeader } from '@/components/admin/ui'
import { api } from '@/lib/admin-api'
import { pushPanelNotification } from '@/components/ui/NotificationBell'
import { getLegalPages, saveLegalPage, type LegalPageContent } from '@/lib/site-settings-store'

export default function SuperAdminLegalPages() {
  const [activeTab, setActiveTab] = useState<'privacy' | 'terms' | 'refund'>('privacy')
  const [allRemote, setAllRemote] = useState<Record<string, LegalPageContent>>({})
  const [editingContent, setEditingContent] = useState<LegalPageContent | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api<{ data?: Record<string, LegalPageContent> }>('/super-admin/legal-pages')
      .then((res) => {
        const remote = res?.data && typeof res.data === 'object' ? res.data : {}
        setAllRemote(remote)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    const loaded = getLegalPages()
    setEditingContent(allRemote[activeTab] || loaded[activeTab] || null)
  }, [activeTab, allRemote])

  const notify = (text: string) => {
    pushPanelNotification('Legal Pages', text, '/super-admin/pages')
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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingContent) return
    setSaving(true)
    saveLegalPage(activeTab, editingContent)
    try {
      const res = await api<{ data?: Record<string, LegalPageContent> }>('/super-admin/legal-pages', 'PUT', {
        slug: activeTab,
        doc: editingContent,
      })
      if (res?.data) setAllRemote(res.data)
      notify(`Saved updates to ${editingContent.title} live!`)
    } catch {
      notify(`Saved ${editingContent.title} locally (backend sync pending).`)
    } finally {
      setSaving(false)
    }
  }

  const handleReset = async () => {
    if (!confirm(`Reset ${activeTab} policy to default?`)) return
    const defaults = getLegalPages()
    const def = defaults[activeTab]
    if (!def) return
    setEditingContent(def)
    setSaving(true)
    try {
      const res = await api<{ data?: Record<string, LegalPageContent> }>('/super-admin/legal-pages', 'PUT', {
        slug: activeTab,
        doc: def,
      })
      if (res?.data) setAllRemote(res.data)
      notify(`Reset ${def.title} to default!`)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <PageHeader
          title="Pages & Legal Content Manager"
          subtitle="Directly control and update the Privacy Policy, Terms of Service, and Refund & Cancellation rules."
        />
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={handleReset}
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition cursor-pointer"
          >
            Reset to Default
          </button>
          <a
            href={`/${activeTab}`}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl border border-(--ad-line) bg-(--ad-card) px-4 py-2 text-xs font-semibold text-(--ad-ink) hover:border-(--ad-primary) hover:text-(--ad-primary) hover:bg-(--ad-primary-soft)/30 transition shadow-xs cursor-pointer"
          >
            Preview Live /{activeTab} ↗
          </a>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-(--ad-line) text-xs font-bold gap-2">
        {(['privacy', 'terms', 'refund'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`pb-2.5 px-4 border-b-2 transition capitalize cursor-pointer ${
              activeTab === tab
                ? 'border-(--ad-primary) text-(--ad-primary)'
                : 'border-transparent text-(--ad-muted) hover:text-(--ad-ink)'
            }`}
          >
            {tab === 'privacy' ? 'Privacy Policy (/privacy)' : tab === 'terms' ? 'Terms of Service (/terms)' : 'Refund Policy (/refund)'}
          </button>
        ))}
      </div>

      {editingContent && (
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <Card>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-(--ad-line)">
              <div className="space-y-1">
                <label className="block font-bold text-(--ad-ink)">Document Title</label>
                <input
                  type="text"
                  value={editingContent.title}
                  onChange={(e) => setEditingContent({ ...editingContent, title: e.target.value })}
                  className="rounded-xl border border-(--ad-line) bg-(--ad-bg) p-2 text-sm font-bold text-(--ad-ink) w-80 outline-none focus:border-(--ad-primary)"
                />
              </div>
              <button
                type="button"
                onClick={handleAddSection}
                className="rounded-xl border border-(--ad-line) bg-(--ad-card) px-4 py-2 font-bold text-(--ad-ink) hover:border-(--ad-primary) hover:text-(--ad-primary) hover:bg-(--ad-primary-soft)/30 transition cursor-pointer shadow-xs"
              >
                + Add Clause / Section
              </button>
            </div>

            <div className="space-y-4 pt-4">
              {editingContent.sections.map((sec, idx) => (
                <div key={idx} className="rounded-2xl border border-(--ad-line) bg-(--ad-card) p-4 space-y-2.5 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-(--ad-muted) text-[11px] uppercase tracking-wider">
                      Clause {idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSection(idx)}
                      className="text-rose-500 hover:text-rose-600 dark:text-rose-400 font-semibold cursor-pointer"
                    >
                      Delete Section
                    </button>
                  </div>
                  <div>
                    <label className="block font-semibold text-(--ad-ink) mb-1">Clause Title</label>
                    <input
                      type="text"
                      value={sec.title}
                      onChange={(e) => handleUpdateSection(idx, 'title', e.target.value)}
                      className="w-full rounded-xl border border-(--ad-line) bg-(--ad-bg) p-2 outline-none font-bold text-(--ad-ink) focus:border-(--ad-primary)"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-(--ad-ink) mb-1">Clause Text / Policy Terms</label>
                    <textarea
                      rows={3}
                      value={sec.content}
                      onChange={(e) => handleUpdateSection(idx, 'content', e.target.value)}
                      className="w-full rounded-xl border border-(--ad-line) bg-(--ad-bg) p-2.5 outline-none leading-relaxed text-(--ad-ink) focus:border-(--ad-primary)"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-4 border-t border-(--ad-line) mt-4">
              <button
                type="submit"
                className="rounded-xl bg-(--ad-primary) px-6 py-2.5 text-xs font-semibold text-white hover:brightness-110 shadow-xs cursor-pointer transition"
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
