'use client'

import { useState, useEffect } from 'react'
import { Card, PageHeader } from '@/components/admin/ui'
import { api } from '@/lib/admin-api'
import {
  getStoredFaqs,
  saveStoredFaqs,
  type FaqItem,
  getAboutBesideFaqContent,
  saveAboutBesideFaqContent,
  type AboutBesideFaqContent,
  DEFAULT_ABOUT_BESIDE_FAQ,
  getHomepageImagesConfig,
  saveHomepageImagesConfig,
  type HomepageImagesConfig,
  DEFAULT_HOMEPAGE_IMAGES,
  getUnansweredFaqs,
  deleteUnansweredFaq,
  resolveUnansweredFaq,
  clearUnansweredFaqs,
  type UnansweredFaqQuery,
} from '@/lib/site-settings-store'

const CATEGORIES = [
  'Admissions & Shortlisting',
  'Fees & Costs',
  'School Rankings',
  'School Owners',
  'Counselling & Support',
  'General',
]

const IMAGE_PRESETS = [
  {
    label: 'Modern Classroom (Default)',
    url: 'https://images.unsplash.com/photo-1577896851231-70ef18881754?auto=format&fit=crop&w=1000&q=80',
  },
  {
    label: 'Library & Study Hall',
    url: 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=1000&q=80',
  },
  {
    label: 'Science & Robotics Lab',
    url: 'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=1000&q=80',
  },
  {
    label: 'Campus Sports & Lawn',
    url: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1000&q=80',
  },
]

export default function SuperAdminFaqsPage() {
  const [activeTab, setActiveTab] = useState<'faqs' | 'unanswered' | 'about' | 'images'>('faqs')
  const [faqs, setFaqs] = useState<FaqItem[]>([])
  const [unanswered, setUnanswered] = useState<UnansweredFaqQuery[]>([])
  const [editingFaq, setEditingFaq] = useState<Partial<FaqItem> | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [msg, setMsg] = useState('')
  const [activeCategory, setActiveCategory] = useState('All')

  // About beside FAQ state
  const [aboutForm, setAboutForm] = useState<AboutBesideFaqContent>(DEFAULT_ABOUT_BESIDE_FAQ)

  // Homepage Images state
  const [imagesConfig, setImagesConfig] = useState<HomepageImagesConfig>(DEFAULT_HOMEPAGE_IMAGES)

  const syncUnanswered = () => setUnanswered(getUnansweredFaqs())

  useEffect(() => {
    setFaqs(getStoredFaqs())
    setAboutForm(getAboutBesideFaqContent())
    setImagesConfig(getHomepageImagesConfig())
    syncUnanswered()
    window.addEventListener('gg-unanswered-faqs-updated', syncUnanswered)

    api<{ data?: { faqs?: FaqItem[]; about?: AboutBesideFaqContent } }>('/admin/site/faqs')
      .then((res) => {
        if (res?.data?.faqs && res.data.faqs.length > 0) setFaqs(res.data.faqs)
        if (res?.data?.about && res.data.about.title) setAboutForm(res.data.about)
      })
      .catch(() => {})

    return () => {
      window.removeEventListener('gg-unanswered-faqs-updated', syncUnanswered)
    }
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

  const handleSaveFaq = (e: React.FormEvent) => {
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
    api('/admin/site/faqs', 'POST', { faqs: updated }).catch(() => {})
    setEditingFaq(null)
  }

  const handleDeleteFaq = (id: string) => {
    if (!confirm('Are you sure you want to remove this FAQ?')) return
    const updated = faqs.filter((f) => f.id !== id)
    setFaqs(updated)
    saveStoredFaqs(updated)
    api('/admin/site/faqs', 'POST', { faqs: updated }).catch(() => {})
    notify('FAQ removed from live Home Page.')
  }

  const handleSaveAbout = (e: React.FormEvent) => {
    e.preventDefault()
    saveAboutBesideFaqContent(aboutForm)
    api('/admin/site/faqs', 'POST', { about: aboutForm }).catch(() => {})
    notify('About Section beside FAQ updated live!')
  }

  const handleSaveImages = (e: React.FormEvent) => {
    e.preventDefault()
    saveHomepageImagesConfig(imagesConfig)
    notify('Homepage and Counselling arch photo updated live!')
  }

  const filtered = activeCategory === 'All' ? faqs : faqs.filter((f) => f.category === activeCategory)

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <PageHeader
          title="FAQs, About & Homepage Media"
          subtitle="Manage website FAQs, the About description beside FAQ, and Counselling section hero photo."
        />
        {activeTab === 'faqs' && (
          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-[#2563eb] px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition"
          >
            + Add New Question
          </button>
        )}
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 shadow-2xs">
          ✓ {msg}
        </div>
      )}

      {/* Main Tabs */}
      <div className="flex border-b border-slate-200 gap-6">
        <button
          type="button"
          onClick={() => setActiveTab('faqs')}
          className={`pb-3 text-sm font-semibold transition ${
            activeTab === 'faqs'
              ? 'border-b-2 border-blue-600 text-blue-600'
              : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          Frequently Asked Questions ({faqs.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('unanswered')}
          className={`pb-3 text-sm font-semibold transition flex items-center gap-1.5 ${
            activeTab === 'unanswered'
              ? 'border-b-2 border-blue-600 text-blue-600'
              : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <span>Parent Searches &amp; Unanswered</span>
          {unanswered.filter((u) => u.status === 'pending').length > 0 && (
            <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white shadow-2xs">
              {unanswered.filter((u) => u.status === 'pending').length}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('about')}
          className={`pb-3 text-sm font-semibold transition ${
            activeTab === 'about'
              ? 'border-b-2 border-blue-600 text-blue-600'
              : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          About beside FAQ
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('images')}
          className={`pb-3 text-sm font-semibold transition ${
            activeTab === 'images'
              ? 'border-b-2 border-blue-600 text-blue-600'
              : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          Counselling Photo &amp; Images
        </button>
      </div>

      {/* TAB 1: FAQS */}
      {activeTab === 'faqs' && (
        <div className="space-y-4">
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
                          onClick={() => handleDeleteFaq(item.id)}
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
        </div>
      )}

      {/* TAB: UNANSWERED PARENT SEARCHES */}
      {activeTab === 'unanswered' && (
        <div className="space-y-4">
          <Card>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <h3 className="font-serif text-base font-bold text-(--ad-ink)">
                  Parent Search Queries &amp; Unanswered FAQ Requests
                </h3>
                <p className="text-xs text-(--ad-muted) mt-0.5">
                  When parents search the FAQ knowledge base and find no results, their questions are automatically recorded here so you can analyze search intent and add official answers.
                </p>
              </div>
              {unanswered.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (confirm('Clear all logged search queries?')) {
                      clearUnansweredFaqs()
                      notify('Cleared all search queries.')
                    }
                  }}
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition cursor-pointer self-start sm:self-auto shrink-0"
                >
                  Clear All Logs
                </button>
              )}
            </div>

            <div className="pt-4">
              {unanswered.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  <span className="text-2xl block mb-2">🎉</span>
                  No unanswered parent searches! Whenever a parent searches for something not in your FAQs, it will appear here instantly.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {unanswered.map((u) => (
                    <div key={u.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/60 p-2 rounded-xl transition">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[#0e1f4d] text-sm">&ldquo;{u.query}&rdquo;</span>
                          <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 border border-blue-200/60">
                            Asked {u.count} {u.count === 1 ? 'time' : 'times'}
                          </span>
                          {u.status === 'resolved' && (
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200/60">
                              ✓ Answered
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400">
                          Last searched: {new Date(u.lastAskedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setIsNew(true)
                            setEditingFaq({
                              id: `faq-${Date.now()}`,
                              category: CATEGORIES[0] ?? 'Admissions & Shortlisting',
                              question: u.query.charAt(0).toUpperCase() + u.query.slice(1),
                              answer: '',
                              order: faqs.length,
                            })
                            resolveUnansweredFaq(u.id)
                          }}
                          className="rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-blue-700 shadow-2xs transition cursor-pointer"
                        >
                          + Add as FAQ
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            deleteUnansweredFaq(u.id)
                            notify('Removed query log.')
                          }}
                          className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
                        >
                          Dismiss
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </div>
      )}

      {/* TAB 2: ABOUT BESIDE FAQ */}
      {activeTab === 'about' && (
        <Card>
          <form onSubmit={handleSaveAbout} className="space-y-4">
            <div>
              <h3 className="font-serif text-base font-bold text-(--ad-ink)">
                Edit About Section (Beside FAQs on Homepage)
              </h3>
              <p className="text-xs text-(--ad-muted) mt-0.5">
                These paragraphs render opposite the FAQ accordion on the home page.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-(--ad-ink) mb-1">Section Eyebrow</label>
                <input
                  type="text"
                  value={aboutForm.eyebrow}
                  onChange={(e) => setAboutForm({ ...aboutForm, eyebrow: e.target.value })}
                  className="w-full rounded-xl border border-(--ad-line) bg-(--ad-bg) text-(--ad-ink) p-2.5 text-xs outline-none focus:border-(--ad-primary)"
                  placeholder="e.g. About"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-(--ad-ink) mb-1">Main Heading</label>
                <input
                  type="text"
                  value={aboutForm.title}
                  onChange={(e) => setAboutForm({ ...aboutForm, title: e.target.value })}
                  className="w-full rounded-xl border border-(--ad-line) bg-(--ad-bg) text-(--ad-ink) p-2.5 text-xs outline-none focus:border-(--ad-primary) font-bold"
                  placeholder="e.g. Simplifying school admissions in India"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-(--ad-ink) mb-1">Paragraph 1 (Platform Intro)</label>
              <textarea
                rows={3}
                value={aboutForm.p1}
                onChange={(e) => setAboutForm({ ...aboutForm, p1: e.target.value })}
                className="w-full rounded-xl border border-(--ad-line) bg-(--ad-bg) text-(--ad-ink) p-2.5 text-xs outline-none focus:border-(--ad-primary) leading-relaxed"
                placeholder="Platform description..."
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-(--ad-ink) mb-1">Paragraph 2 (Features & Exploration)</label>
              <textarea
                rows={3}
                value={aboutForm.p2}
                onChange={(e) => setAboutForm({ ...aboutForm, p2: e.target.value })}
                className="w-full rounded-xl border border-(--ad-line) bg-(--ad-bg) text-(--ad-ink) p-2.5 text-xs outline-none focus:border-(--ad-primary) leading-relaxed"
                placeholder="Explore by city, board, fees..."
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-(--ad-ink) mb-1">Paragraph 3 (Counselling & Support)</label>
              <textarea
                rows={3}
                value={aboutForm.p3}
                onChange={(e) => setAboutForm({ ...aboutForm, p3: e.target.value })}
                className="w-full rounded-xl border border-(--ad-line) bg-(--ad-bg) text-(--ad-ink) p-2.5 text-xs outline-none focus:border-(--ad-primary) leading-relaxed"
                placeholder="Counselling support..."
              />
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="rounded-xl bg-(--ad-primary) px-6 py-2.5 text-xs font-semibold text-white shadow-xs hover:brightness-110 transition cursor-pointer"
              >
                Save About Section
              </button>
            </div>
          </form>
        </Card>
      )}

      {/* TAB 3: HOMEPAGE IMAGES & COUNSELLING ARCH */}
      {activeTab === 'images' && (
        <Card>
          <form onSubmit={handleSaveImages} className="space-y-5">
            <div>
              <h3 className="font-serif text-base font-bold text-(--ad-ink)">
                Counselling Section Arch Photo
              </h3>
              <p className="text-xs text-(--ad-muted) mt-0.5">
                Set or change the photograph shown inside the semicircular arch in the Free Counselling section.
              </p>
            </div>

            {/* Live Preview */}
            <div className="flex flex-col sm:flex-row items-center gap-6 p-4 rounded-2xl bg-(--ad-bg) border border-(--ad-line)">
              <div className="relative h-44 w-36 overflow-hidden rounded-t-full shadow-md bg-slate-200 shrink-0">
                <img
                  src={imagesConfig.counsellingImageUrl || DEFAULT_HOMEPAGE_IMAGES.counsellingImageUrl}
                  alt="Arch preview"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="space-y-1.5 text-xs">
                <p className="font-bold text-(--ad-ink)">Arch Photo Preview</p>
                <p className="text-(--ad-muted) text-[11px] leading-relaxed">
                  This photo is framed in the arch next to the Free Counselling registration form on the homepage.
                </p>
                <p className="text-(--ad-muted) text-[10px] break-all opacity-80">
                  Current URL: {imagesConfig.counsellingImageUrl}
                </p>
              </div>
            </div>

            {/* Presets */}
            <div>
              <label className="block text-xs font-semibold text-(--ad-ink) mb-2">
                Choose from Presets:
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {IMAGE_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setImagesConfig({ ...imagesConfig, counsellingImageUrl: preset.url })}
                    className={`text-left p-2.5 rounded-xl border text-xs transition cursor-pointer ${
                      imagesConfig.counsellingImageUrl === preset.url
                        ? 'border-(--ad-primary) bg-(--ad-primary-soft)/40 font-bold text-(--ad-ink) ring-2 ring-(--ad-primary)/30'
                        : 'border-(--ad-line) bg-(--ad-card) hover:border-(--ad-primary) text-(--ad-ink)'
                    }`}
                  >
                    <div className="h-16 w-full rounded-lg overflow-hidden mb-1.5 bg-slate-100">
                      <img src={preset.url} alt={preset.label} className="h-full w-full object-cover" />
                    </div>
                    <span className="text-[11px] truncate block">{preset.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Custom URL Input */}
            <div>
              <label className="block text-xs font-semibold text-(--ad-ink) mb-1">
                Or Enter Custom Image URL:
              </label>
              <input
                type="url"
                value={imagesConfig.counsellingImageUrl}
                onChange={(e) => setImagesConfig({ ...imagesConfig, counsellingImageUrl: e.target.value })}
                className="w-full rounded-xl border border-(--ad-line) bg-(--ad-bg) text-(--ad-ink) p-2.5 text-xs outline-none focus:border-(--ad-primary)"
                placeholder="https://example.com/school-students.jpg"
              />
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="rounded-xl bg-(--ad-primary) px-6 py-2.5 text-xs font-semibold text-white shadow-xs hover:brightness-110 transition cursor-pointer"
              >
                Save Arch Photo
              </button>
            </div>
          </form>
        </Card>
      )}

      {/* Edit / Create FAQ Modal */}
      {editingFaq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl bg-(--ad-card) border border-(--ad-line) shadow-2xl p-6 sm:p-7 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-(--ad-line) pb-3">
              <h3 className="font-serif text-lg font-bold text-(--ad-ink)">
                {isNew ? 'Create New FAQ' : 'Edit Question & Answer'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingFaq(null)}
                className="text-(--ad-muted) hover:text-(--ad-ink) text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveFaq} className="space-y-3.5">
              <div>
                <label className="block font-medium text-(--ad-ink) mb-1">Category *</label>
                <select
                  value={editingFaq.category || CATEGORIES[0]}
                  onChange={(e) => setEditingFaq({ ...editingFaq, category: e.target.value })}
                  className="w-full rounded-xl border border-(--ad-line) bg-(--ad-bg) text-(--ad-ink) p-2.5 outline-none focus:border-(--ad-primary)"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-medium text-(--ad-ink) mb-1">Question *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. How can parents apply through GurukulGateway?"
                  value={editingFaq.question || ''}
                  onChange={(e) => setEditingFaq({ ...editingFaq, question: e.target.value })}
                  className="w-full rounded-xl border border-(--ad-line) bg-(--ad-bg) text-(--ad-ink) p-2.5 outline-none font-semibold focus:border-(--ad-primary)"
                />
              </div>

              <div>
                <label className="block font-medium text-(--ad-ink) mb-1">Answer *</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Comprehensive helpful answer for parents..."
                  value={editingFaq.answer || ''}
                  onChange={(e) => setEditingFaq({ ...editingFaq, answer: e.target.value })}
                  className="w-full rounded-xl border border-(--ad-line) bg-(--ad-bg) text-(--ad-ink) p-2.5 outline-none leading-relaxed focus:border-(--ad-primary)"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-(--ad-line)">
                <button
                  type="button"
                  onClick={() => setEditingFaq(null)}
                  className="rounded-xl border border-(--ad-line) bg-(--ad-card) px-4 py-2 font-semibold text-(--ad-ink) hover:bg-(--ad-primary-soft)/30 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-(--ad-primary) px-5 py-2 font-semibold text-white hover:brightness-110 transition cursor-pointer"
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
