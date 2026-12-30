'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { parentApi, type ParentApplication } from '@/lib/parent-api'

const CHECKLIST = [
  { key: 'birth_cert', label: 'Birth Certificate (Municipal / Hospital Record)', required: true },
  { key: 'report_card', label: 'Previous Academic Report Card / Transcript', required: true },
  { key: 'transfer_cert', label: 'Transfer Certificate (TC) from Current School', required: false },
  { key: 'passport_photos', label: 'Passport Size Student & Guardian Photographs', required: true },
  { key: 'address_id', label: 'Parent Address Proof & Student Aadhaar / ID', required: true },
  { key: 'medical_fitness', label: 'Medical & Immunization Record (Mandatory for Boarding)', required: false },
]

export default function DocumentsVaultPage() {
  const [apps, setApps] = useState<ParentApplication[]>([])
  const [loading, setLoading] = useState(true)
  const [readyDocs, setReadyDocs] = useState<Record<string, boolean>>({})

  useEffect(() => {
    parentApi
      .getApplications()
      .then((res) => setApps(res?.data?.applications || []))
      .catch(() => setApps([]))
      .finally(() => setLoading(false))
    try {
      const saved = localStorage.getItem('gg_parent_doc_checklist')
      if (saved) setReadyDocs(JSON.parse(saved))
    } catch {}
  }, [])

  const toggleDoc = (key: string) => {
    setReadyDocs((prev) => {
      const next = { ...prev, [key]: !prev[key] }
      try {
        localStorage.setItem('gg_parent_doc_checklist', JSON.stringify(next))
      } catch {}
      return next
    })
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">Admission Document Vault</h1>
          <p className="text-xs text-slate-500 mt-1">
            Keep your admission checklist ready and jump directly to active application file uploads.
          </p>
        </div>
        <Link href="/account/applications" className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700">
          Open Applications →
        </Link>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-3">
        <h2 className="text-sm font-bold text-slate-900">Standard School Admission Document Checklist</h2>
        <div className="divide-y divide-slate-100">
          {CHECKLIST.map((doc) => {
            const checked = Boolean(readyDocs[doc.key])
            return (
              <label key={doc.key} className="flex items-center justify-between gap-3 py-3 cursor-pointer">
                <span className="flex items-center gap-3 text-xs font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleDoc(doc.key)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600"
                  />
                  <span className={checked ? 'line-through text-slate-400' : ''}>{doc.label}</span>
                </span>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${doc.required ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'}`}>
                  {doc.required ? 'Required' : 'If Applicable'}
                </span>
              </label>
            )
          })}
        </div>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-3">
        <h2 className="text-sm font-bold text-slate-900">Submitted Applications Requiring Documents</h2>
        {loading ? (
          <p className="text-xs text-slate-400 py-4">Loading applications...</p>
        ) : apps.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">
            No submitted applications yet. Add schools to your <Link href="/account/basket" className="text-blue-600 underline">Application Basket</Link> to apply.
          </p>
        ) : (
          <div className="space-y-2.5">
            {apps.map((a) => (
              <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 p-3.5">
                <div>
                  <p className="text-xs font-bold text-slate-900">{a.schoolName}</p>
                  <p className="text-[11px] text-slate-500">
                    {a.studentName} · {a.classApplying} · Status: <b>{a.status}</b>
                  </p>
                </div>
                <Link href="/account/applications" className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-100">
                  Manage Files →
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
