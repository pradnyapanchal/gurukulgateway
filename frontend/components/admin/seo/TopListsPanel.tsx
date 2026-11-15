'use client'

import { useState } from 'react'
import Link from 'next/link'
import { TOP_LISTS, type TopListConfig } from '@/lib/top-schools-data'
import { Card } from '@/components/admin/ui'

export default function TopListsPanel() {
  const [lists, setLists] = useState<TopListConfig[]>(TOP_LISTS)
  const [session, setSession] = useState('2027-28')
  const [editingList, setEditingList] = useState<TopListConfig | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingList) return
    setLists((prev) => prev.map((l) => (l.slug === editingList.slug ? editingList : l)))
    setEditingList(null)
    setToast('Top list settings saved successfully.')
    setTimeout(() => setToast(null), 3000)
  }

  const actionControls = (
    <div className="flex items-center gap-2">
      <label className="text-xs font-bold text-slate-500">Global Session Edition:</label>
      <input
        type="text"
        value={session}
        onChange={(e) => setSession(e.target.value)}
        className="w-24 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-[#0e1f4d] text-center"
        placeholder="2027-28"
      />
    </div>
  )

  return (
    <Card title="Curated Top 20 & Top 10 Ranking Lists" action={actionControls}>
      <div className="p-5 space-y-6">
        <p className="text-xs text-slate-500">
          Control editorial titles, academic session editions, intros, and ranking filters for public /top-schools/* landing pages.
        </p>

      {toast && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs font-semibold text-emerald-800">
          ✓ {toast}
        </div>
      )}

      {/* Lists Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-bold uppercase tracking-wider">
              <th className="py-2.5 px-3">List Title</th>
              <th className="py-2.5 px-3">Slug</th>
              <th className="py-2.5 px-3">Filter Criteria</th>
              <th className="py-2.5 px-3">Session</th>
              <th className="py-2.5 px-3">Public Link</th>
              <th className="py-2.5 px-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
            {lists.map((l) => (
              <tr key={l.slug} className="hover:bg-slate-50/60 transition-colors">
                <td className="py-3 px-3 font-bold text-[#0e1f4d]">
                  {l.shortTitle}
                  <span className="block text-[0.68rem] text-slate-400 font-normal truncate max-w-xs">{l.eyebrow}</span>
                </td>
                <td className="py-3 px-3 font-mono text-[0.7rem] text-slate-500">{l.slug}</td>
                <td className="py-3 px-3">
                  <div className="flex flex-wrap gap-1">
                    {l.filterType && <span className="rounded bg-blue-50 text-[#3441d6] px-1.5 py-0.5 text-[0.68rem]">{l.filterType}</span>}
                    {l.filterCity && <span className="rounded bg-emerald-50 text-emerald-700 px-1.5 py-0.5 text-[0.68rem]">{l.filterCity}</span>}
                    {l.filterBoard && <span className="rounded bg-purple-50 text-purple-700 px-1.5 py-0.5 text-[0.68rem]">{l.filterBoard}</span>}
                    {l.filterGender && <span className="rounded bg-amber-50 text-amber-800 px-1.5 py-0.5 text-[0.68rem]">{l.filterGender}</span>}
                  </div>
                </td>
                <td className="py-3 px-3 font-semibold text-[#0e1f4d]">{session}</td>
                <td className="py-3 px-3">
                  <Link
                    href={`/top-schools/${l.slug}`}
                    target="_blank"
                    className="text-[#3441d6] hover:underline font-semibold"
                  >
                    View Live ↗
                  </Link>
                </td>
                <td className="py-3 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => setEditingList(l)}
                    className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 cursor-pointer"
                  >
                    Edit List
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Edit List Modal */}
      {editingList && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#0e1f4d]">
                Edit Ranking List: {editingList.shortTitle}
              </h3>
              <button
                type="button"
                onClick={() => setEditingList(null)}
                className="text-slate-400 hover:text-slate-600 text-lg p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700">Full H1 Title *</label>
                <input
                  type="text"
                  required
                  value={editingList.title}
                  onChange={(e) => setEditingList({ ...editingList, title: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-slate-800"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700">SEO Meta Title (Aim for ~60 chars)</label>
                <input
                  type="text"
                  value={editingList.metaTitle}
                  onChange={(e) => setEditingList({ ...editingList, metaTitle: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-slate-800"
                />
                <span className="text-[0.68rem] text-slate-400">{editingList.metaTitle.length} characters</span>
              </div>

              <div>
                <label className="block font-bold text-slate-700">SEO Meta Description (Aim for ~150 chars)</label>
                <textarea
                  rows={2}
                  value={editingList.metaDescription}
                  onChange={(e) => setEditingList({ ...editingList, metaDescription: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-slate-800"
                />
                <span className="text-[0.68rem] text-slate-400">{editingList.metaDescription.length} characters</span>
              </div>

              <div>
                <label className="block font-bold text-slate-700">Editorial Intro Text</label>
                <textarea
                  rows={3}
                  value={editingList.intro}
                  onChange={(e) => setEditingList({ ...editingList, intro: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-slate-800"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingList(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#3441d6] px-5 py-2 font-bold text-white hover:bg-[#2b35b0]"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      </div>
    </Card>
  )
}
