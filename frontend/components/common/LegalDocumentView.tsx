'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

export interface LegalSection {
  title: string
  content: string
}

export interface LegalDoc {
  title: string
  subtitle?: string
  sections: LegalSection[]
}

export default function LegalDocumentView({
  slug,
  defaultDoc,
}: {
  slug: 'privacy' | 'terms' | 'refund'
  defaultDoc: LegalDoc
}) {
  const [doc, setDoc] = useState<LegalDoc>(defaultDoc)
  const [search, setSearch] = useState('')

  useEffect(() => {
    const apiBase = (
      process.env.NEXT_PUBLIC_API_URL ??
      (typeof window !== 'undefined' && window.location.hostname === 'localhost'
        ? 'http://localhost:8000/api'
        : 'https://gurukul-backend-tgj8.onrender.com/api')
    ).replace(/\/+$/, '')

    fetch(`${apiBase}/legal-pages`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((raw) => {
        const payload = raw?.data && typeof raw.data === 'object' ? raw.data : raw
        const remote = payload?.[slug]
        if (remote && Array.isArray(remote.sections) && remote.sections.length > 0) {
          setDoc({
            title: remote.title || defaultDoc.title,
            subtitle: remote.subtitle || defaultDoc.subtitle,
            sections: remote.sections,
          })
        }
      })
      .catch(() => {})
  }, [slug, defaultDoc.title, defaultDoc.subtitle])

  const filtered = doc.sections.filter(
    (s) =>
      !search.trim() ||
      s.title.toLowerCase().includes(search.toLowerCase()) ||
      s.content.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <main className="min-h-screen bg-[#f4f7fb] text-slate-900 pb-16">
      <section className="bg-linear-to-br from-[#0e2250] to-[#1a3f9c] text-white py-12 px-4">
        <div className="max-w-4xl mx-auto space-y-2">
          <div className="flex items-center gap-2 text-xs text-blue-200">
            <Link href="/" className="hover:underline">Home</Link>
            <span>/</span>
            <span>{doc.title}</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">{doc.title}</h1>
          {doc.subtitle && <p className="text-sm text-blue-100">{doc.subtitle}</p>}
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 -mt-5 space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search policy sections..."
            className="flex-1 min-w-[220px] rounded-xl border border-slate-300 px-3.5 py-2 text-xs"
          />
          <span className="text-xs font-semibold text-slate-500">{filtered.length} Section(s)</span>
        </div>

        {filtered.map((s, i) => (
          <div key={i} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-2">
            <div className="flex items-center gap-2.5">
              <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold">
                {String(i + 1).padStart(2, '0')}
              </span>
              <h2 className="text-base font-bold text-slate-900">{s.title}</h2>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{s.content}</p>
          </div>
        ))}
      </div>
    </main>
  )
}
