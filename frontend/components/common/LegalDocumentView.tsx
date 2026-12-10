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

  useEffect(() => {
    const apiBase = (
      process.env.NEXT_PUBLIC_API_URL ??
      (typeof window !== 'undefined' && window.location.hostname === 'localhost'
        ? 'http://localhost:8000/api'
        : 'https://gurukul-backend-tgj8.onrender.com/api')
    ).replace(/\/+$/, '')

    fetch(`${apiBase}/legal-pages?_t=${Date.now()}`, { cache: 'no-store' })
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

  return (
    <main className="min-h-screen bg-white text-slate-900 pb-20">
      {/* Soft Light Blue Centered Header Banner */}
      <section className="bg-[#eaf2fb] border-b border-blue-100 py-14 sm:py-16 px-4 text-center">
        <div className="max-w-3xl mx-auto">
          <p className="text-xs sm:text-sm font-semibold text-[#1d4ed8] mb-2">
            {doc.title}
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
            {doc.title}
          </h1>
          {doc.subtitle && (
            <p className="mt-3 text-sm sm:text-base text-slate-500 max-w-2xl mx-auto leading-relaxed">
              {doc.subtitle}
            </p>
          )}
          <div className="mt-5 flex items-center justify-center gap-4 text-xs font-semibold text-slate-500">
            <Link href="/privacy" className={`hover:text-blue-700 ${slug === 'privacy' ? 'text-blue-700 underline underline-offset-4' : ''}`}>Privacy Policy</Link>
            <span>·</span>
            <Link href="/terms" className={`hover:text-blue-700 ${slug === 'terms' ? 'text-blue-700 underline underline-offset-4' : ''}`}>Terms of Service</Link>
            <span>·</span>
            <Link href="/refund" className={`hover:text-blue-700 ${slug === 'refund' ? 'text-blue-700 underline underline-offset-4' : ''}`}>Refund Policy</Link>
          </div>
        </div>
      </section>

      {/* Clean White Editorial Reading Column */}
      <div className="max-w-3xl mx-auto px-5 sm:px-6 pt-12 space-y-10">
        {doc.sections.map((s, i) => (
          <section key={i} className="space-y-3">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              {s.title}
            </h2>
            <div className="text-sm sm:text-[15px] text-slate-600 leading-7 whitespace-pre-line">
              {s.content}
            </div>
          </section>
        ))}
      </div>
    </main>
  )
}
