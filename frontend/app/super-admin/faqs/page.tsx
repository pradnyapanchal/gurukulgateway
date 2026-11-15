'use client'

import { useState, useEffect } from 'react'
import { Card, PageHeader } from '@/components/admin/ui'
import { getStoredFaqs, saveStoredFaqs, type FaqItem } from '@/lib/site-settings-store'

const CATEGORIES = [
  'Admissions & Shortlisting',
  'Fees & Costs',
  'School Rankings',
  'School Owners',
  'Counselling & Support',
  'General',
]

export default function SuperAdminFaqsPage() {
  const [faqs, setFaqs] = useState<FaqItem[]>([])
  const [editingFaq, setEditingFaq] = useState<Partial<FaqItem> | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [msg, setMsg] = useState('')
  const [activeCategory, setActiveCategory] = useState('All')

  useEffect(() => {
    setFaqs(getStoredFaqs())
  }, [])

  const notify = (text: string) => {
    setMsg(text)
    setTimeout(() => setMsg(''), 3500)
  }

  const handleOpenCreate = () => {
    setIsNew(true)
    setEditingFaq({
      id: `faq-${Date.now()}`,
      category: CATEGORIES[0] ?? 'Admissions & Shortlisting',
      question: '',
      answer: '',
      order: faqs.length,
    })
  }

  const handleOpenEdit = (item: FaqItem) => {
    setIsNew(false)
    setEditingFaq({ ...item })
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingFaq?.question || !editingFaq?.answer) {
      alert('Question and answer are required.')
      return
    }

    let updated: FaqItem[] = []
    if (isNew) {
      updated = [...faqs, editingFaq as FaqItem]
      notify('New FAQ added successfully!')
    } else {
      updated = faqs.map((f) => (f.id === editingFaq.id ? (editingFaq as FaqItem) : f))
      notify('FAQ updated successfully!')
    }

    setFaqs(updated)
    saveStoredFaqs(updated)
    setEditingFaq(null)
  }

  const handleDelete = (id: string) => {
    if (!confirm('Are you sure you want to remove this FAQ?')) return
    const updated = faqs.filter((f) => f.id !== id)
    setFaqs(updated)
    saveStoredFaqs(updated)
    notify('FAQ removed.')
  }

  const filtered = activeCategory === 'All' ? faqs : faqs.filter((f) => f.category === activeCategory)

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <PageHeader
          title="FAQs Manager"
          subtitle="Add, edit, and organize frequently asked questions across parent help, fees, and admissions."
        />
        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-[#2563eb] px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition"
        >
          + Add New Question
        </button>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 shadow-2xs">
          ✓ {msg}
        </div>
      )}

      {/* Category Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {['All', ...CATEGORIES].map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setActiveCategory(c)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              activeCategory === c
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-300'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* FAQ Items Card */}
      <Card>
        <div className="space-y-3">
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400 italic">No FAQs in this category.</p>
          ) : (
            filtered.map((item, idx) => (
              <div
                key={item.id || idx}
                className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 space-y-2 hover:bg-slate-50 transition"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="inline-block rounded-md bg-blue-100 text-blue-800 px-2 py-0.5 text-[10px] font-bold uppercase mb-1">
                      {item.category}
                    </span>
                    <h4 className="font-bold text-slate-900 text-sm">{item.question}</h4>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(item)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-bold text-slate-700 hover:border-blue-400 hover:text-blue-600"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-bold text-rose-700 hover:bg-rose-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed pl-1">{item.answer}</p>
              </div>
            ))
          )}
        </div>
      </Card>

      {/* Edit / Create Modal */}
      {editingFaq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl bg-white shadow-2xl p-6 sm:p-7 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-serif text-lg font-bold text-slate-900">
                {isNew ? 'Create New FAQ' : 'Edit Question & Answer'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingFaq(null)}
                className="text-slate-400 hover:text-slate-600 text-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3.5">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Category *</label>
                <select
                  value={editingFaq.category || CATEGORIES[0]}
                  onChange={(e) => setEditingFaq({ ...editingFaq, category: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 bg-white p-2.5 outline-none focus:border-blue-500"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Question *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. How can parents apply through GurukulGateway?"
                  value={editingFaq.question || ''}
                  onChange={(e) => setEditingFaq({ ...editingFaq, question: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 p-2.5 outline-none font-semibold text-slate-900"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Answer *</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Comprehensive helpful answer for parents..."
                  value={editingFaq.answer || ''}
                  onChange={(e) => setEditingFaq({ ...editingFaq, answer: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 p-2.5 outline-none leading-relaxed text-slate-700"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingFaq(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-blue-600 px-5 py-2 font-semibold text-white hover:bg-blue-700"
                >
                  Save Question
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
