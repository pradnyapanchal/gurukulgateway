'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { api } from '@/lib/admin-api'
import { parentApi, type ParentApplication } from '@/lib/parent-api'

const CHECKLIST = [
  { key: 'birth_cert', label: 'Birth Certificate (Municipal / Hospital Record)', required: true },
  { key: 'report_card', label: 'Previous Academic Report Card / Transcript', required: true },
  { key: 'transfer_cert', label: 'Transfer Certificate (TC) from Current School', required: false },
  { key: 'passport_photos', label: 'Passport Size Student & Guardian Photographs', required: true },
  { key: 'address_id', label: 'Parent Address Proof & Student Aadhaar / ID', required: true },
  { key: 'medical_fitness', label: 'Medical & Immunization Record (Mandatory for Boarding)', required: false },
]

interface StoredDocFile {
  id: string
  docType: string
  title: string
  fileUrl: string
  uploadedAt?: string
}

export default function DocumentsVaultPage() {
  const [apps, setApps] = useState<ParentApplication[]>([])
  const [loading, setLoading] = useState(true)
  const [readyDocs, setReadyDocs] = useState<Record<string, boolean>>({})
  const [files, setFiles] = useState<StoredDocFile[]>([])
  const [docType, setDocType] = useState('Academic Report Card')
  const [docTitle, setDocTitle] = useState('')
  const [docUrl, setDocUrl] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    Promise.all([
      parentApi.getApplications().catch(() => ({ data: { applications: [] } })),
      api<{ data?: { checklist?: Record<string, boolean>; files?: StoredDocFile[] } }>('/parent/documents').catch(() => null),
    ])
      .then(([appRes, docRes]) => {
        setApps(appRes?.data?.applications || [])
        const d = docRes?.data
        if (d) {
          setReadyDocs(d.checklist || {})
          setFiles(Array.isArray(d.files) ? d.files : [])
        }
      })
      .finally(() => setLoading(false))
  }, [])

  const toggleDoc = async (key: string) => {
    const optimistic = { ...readyDocs, [key]: !readyDocs[key] }
    setReadyDocs(optimistic)
    try {
      const res = await api<{ data?: { checklist?: Record<string, boolean>; files?: StoredDocFile[] } }>('/parent/documents', 'POST', { toggleKey: key })
      if (res?.data?.checklist) setReadyDocs(res.data.checklist)
    } catch {}
  }

  const handleAddFile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!docUrl.trim() || saving) return
    setSaving(true)
    try {
      const res = await api<{ data?: { checklist?: Record<string, boolean>; files?: StoredDocFile[] } }>('/parent/documents', 'POST', {
        docType,
        title: docTitle.trim() || docType,
        fileUrl: docUrl.trim(),
      })
      if (res?.data?.files) setFiles(res.data.files)
      setDocTitle('')
      setDocUrl('')
    } finally {
      setSaving(false)
    }
  }

  const handleRemoveFile = async (id: string) => {
    try {
      const res = await api<{ data?: { files?: StoredDocFile[] } }>(`/parent/documents?id=${encodeURIComponent(id)}`, 'DELETE')
      if (res?.data?.files) setFiles(res.data.files)
    } catch {}
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">Admission Document Vault</h1>
          <p className="text-xs text-slate-500 mt-1">
            Keep your admission checklist synced to your account and store document links/URLs across devices.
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
                    onChange={() => void toggleDoc(doc.key)}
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

      <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <h2 className="text-sm font-bold text-slate-900">Saved Documents ({files.length})</h2>
        <form onSubmit={handleAddFile} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <select value={docType} onChange={(e) => setDocType(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-2 bg-white">
            <option>Academic Report Card</option>
            <option>Birth Certificate</option>
            <option>Transfer Certificate (TC)</option>
            <option>ID / Address Proof</option>
            <option>Medical Record</option>
          </select>
          <input
            type="text"
            value={docTitle}
            onChange={(e) => setDocTitle(e.target.value)}
            placeholder="Title (e.g. Class 8 Term-2 Marksheet)"
            className="rounded-xl border border-slate-300 px-3 py-2"
          />
          <div className="flex gap-2">
            <input
              type="url"
              required
              value={docUrl}
              onChange={(e) => setDocUrl(e.target.value)}
              placeholder="Document URL (Drive / PDF link)"
              className="flex-1 min-w-0 rounded-xl border border-slate-300 px-3 py-2"
            />
            <button type="submit" disabled={saving} className="rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 font-bold text-white shrink-0 cursor-pointer">
              {saving ? '...' : 'Save'}
            </button>
          </div>
        </form>
        {files.length > 0 && (
          <div className="space-y-2">
            {files.map((f) => (
              <div key={f.id} className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 p-3 text-xs">
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 truncate">{f.title} <span className="text-[10px] text-blue-700">[{f.docType}]</span></div>
                  <a href={f.fileUrl} target="_blank" rel="noopener noreferrer" className="text-[11px] text-blue-600 hover:underline truncate block">{f.fileUrl}</a>
                </div>
                <button type="button" onClick={() => void handleRemoveFile(f.id)} className="rounded-lg border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer shrink-0">
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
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
                  Manage Application →
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
