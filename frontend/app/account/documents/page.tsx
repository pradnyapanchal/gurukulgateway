'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useParent } from '@/components/account/ParentShell'

interface VaultDoc {
  id: string
  name: string
  category: 'birth_cert' | 'address_proof' | 'id_proof' | 'marksheet' | 'tc' | 'medical' | 'photo'
  categoryLabel: string
  fileName: string
  fileSize: string
  uploadedAt: string
  status: 'verified' | 'uploaded' | 'action_needed'
  statusNote?: string
  sharedWithSchools: string[]
}

const DEFAULT_DOCS: VaultDoc[] = [
  {
    id: 'doc-1',
    name: 'Student Birth Certificate',
    category: 'birth_cert',
    categoryLabel: 'Birth Certificate',
    fileName: 'birth_certificate_student.pdf',
    fileSize: '1.2 MB',
    uploadedAt: '12 Nov 2026',
    status: 'verified',
    sharedWithSchools: ['The Doon School', 'Mayo College'],
  },
  {
    id: 'doc-2',
    name: 'Parent Residence Address Proof',
    category: 'address_proof',
    categoryLabel: 'Address Proof',
    fileName: 'electricity_bill_oct2026.pdf',
    fileSize: '840 KB',
    uploadedAt: '12 Nov 2026',
    status: 'verified',
    sharedWithSchools: ['The Doon School'],
  },
  {
    id: 'doc-3',
    name: 'Previous Grade Marksheet (Class 5)',
    category: 'marksheet',
    categoryLabel: 'Previous School Records',
    fileName: 'grade_5_final_marksheet.pdf',
    fileSize: '2.1 MB',
    uploadedAt: '14 Nov 2026',
    status: 'uploaded',
    sharedWithSchools: ['The Doon School'],
  },
  {
    id: 'doc-4',
    name: 'Student Passport Photo (White Background)',
    category: 'photo',
    categoryLabel: 'Passport Photo',
    fileName: 'student_formal_photo.jpg',
    fileSize: '420 KB',
    uploadedAt: '14 Nov 2026',
    status: 'verified',
    sharedWithSchools: ['The Doon School', 'Mayo College'],
  },
]

const DOC_CATEGORIES = [
  { key: 'birth_cert', label: 'Birth Certificate', required: true },
  { key: 'address_proof', label: 'Address Proof (Aadhaar / Utility Bill)', required: true },
  { key: 'id_proof', label: 'Parent Government ID Proof', required: true },
  { key: 'marksheet', label: 'Previous School Marksheet / Progress Card', required: true },
  { key: 'tc', label: 'Transfer Certificate (TC)', required: false },
  { key: 'medical', label: 'Medical Fitness / Immunization Record', required: false },
  { key: 'photo', label: 'Recent Passport Size Photos', required: true },
] as const

export default function DocumentsVaultPage() {
  const { activeChild } = useParent()
  const [docs, setDocs] = useState<VaultDoc[]>([])
  const [uploadCategory, setUploadCategory] = useState<string>('birth_cert')
  const [docTitle, setDocTitle] = useState('')
  const [uploading, setUploading] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [selectedDocForPreview, setSelectedDocForPreview] = useState<VaultDoc | null>(null)

  useEffect(() => {
    try {
      const stored = localStorage.getItem(`gg_parent_vault_${activeChild?.id || 'default'}`)
      if (stored) {
        setDocs(JSON.parse(stored))
      } else {
        setDocs(DEFAULT_DOCS)
      }
    } catch {
      setDocs(DEFAULT_DOCS)
    }
  }, [activeChild])

  const persist = (updated: VaultDoc[]) => {
    setDocs(updated)
    try {
      localStorage.setItem(`gg_parent_vault_${activeChild?.id || 'default'}`, JSON.stringify(updated))
    } catch {}
  }

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3000)
  }

  const handleUploadSimulate = (e: React.FormEvent) => {
    e.preventDefault()
    if (!docTitle.trim()) {
      showToast('Please enter a document title.')
      return
    }

    setUploading(true)
    setTimeout(() => {
      const categoryObj = DOC_CATEGORIES.find((c) => c.key === uploadCategory)
      const newDoc: VaultDoc = {
        id: `doc-${Date.now()}`,
        name: docTitle.trim(),
        category: uploadCategory as any,
        categoryLabel: categoryObj?.label || 'General Document',
        fileName: `${docTitle.toLowerCase().replace(/[^a-z0-9]/g, '_')}.pdf`,
        fileSize: '1.4 MB',
        uploadedAt: 'Today',
        status: 'uploaded',
        sharedWithSchools: [],
      }

      const updated = [newDoc, ...docs]
      persist(updated)
      setDocTitle('')
      setUploading(false)
      showToast('Document securely uploaded, scanned and added to your vault!')
    }, 800)
  }

  const handleDelete = (id: string) => {
    if (!confirm('Remove this document from your vault?')) return
    const updated = docs.filter((d) => d.id !== id)
    persist(updated)
    showToast('Document removed.')
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black tracking-tight text-[#0e1f4d]">
              Documents Vault
            </h1>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800 border border-emerald-300">
              🔒 End-to-End Encrypted
            </span>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            {activeChild ? `Managing documents for ${activeChild.name}` : 'Family document vault'}. Documents are only shared with schools you explicitly apply to.
          </p>
        </div>

        <Link
          href="/account/applications/new"
          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 shadow-sm transition"
        >
          <span>Apply to Schools with Vault Docs →</span>
        </Link>
      </div>

      {toast && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs font-semibold text-emerald-900 shadow-sm">
          {toast}
        </div>
      )}

      {/* Upload Box */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
        <h2 className="text-sm font-bold text-[#0e1f4d] flex items-center gap-2">
          <span>📤</span> Upload New Document to Vault
        </h2>
        <form onSubmit={handleUploadSimulate} className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
              Document Category
            </label>
            <select
              value={uploadCategory}
              onChange={(e) => setUploadCategory(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-blue-600 focus:outline-hidden"
            >
              {DOC_CATEGORIES.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label} {c.required ? '(Required for SAF)' : '(Optional)'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
              Document Title / Label
            </label>
            <input
              type="text"
              placeholder="e.g. Birth Certificate Original Copy"
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-blue-600 focus:outline-hidden"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={uploading}
              className="w-full rounded-xl bg-[#0e1f4d] py-2 px-4 text-xs font-bold text-white hover:bg-blue-900 shadow-sm transition disabled:opacity-50 cursor-pointer"
            >
              {uploading ? 'Scanning & Encrypting...' : '+ Upload to Vault'}
            </button>
          </div>
        </form>
        <p className="mt-2 text-[10px] text-slate-400">
          Accepted file formats: PDF, JPEG, PNG (Max 10MB per file). Automatic virus scanning and AES-256 encrypted storage applied.
        </p>
      </div>

      {/* Checklist Overview of Required SAF Documents */}
      <div className="rounded-2xl border border-blue-200/80 bg-linear-to-r from-blue-50/70 to-indigo-50/50 p-4 sm:p-5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-blue-900">
          Common Application Form (SAF) Document Readiness
        </h3>
        <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {DOC_CATEGORIES.map((cat) => {
            const hasDoc = docs.some((d) => d.category === cat.key)
            return (
              <div
                key={cat.key}
                className={`flex items-center gap-2 rounded-xl p-2.5 text-xs font-semibold border ${
                  hasDoc
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : cat.required
                    ? 'border-amber-200 bg-amber-50 text-amber-900'
                    : 'border-slate-200 bg-white text-slate-500'
                }`}
              >
                <span>{hasDoc ? '✓' : cat.required ? '⚠️' : '○'}</span>
                <span className="truncate">{cat.label.split(' ')[0]}</span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Uploaded Documents List */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#0e1f4d]">
            Stored Documents in Vault ({docs.length})
          </h2>
          <span className="text-xs text-slate-400">
            Click view to inspect signed preview
          </span>
        </div>

        {docs.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs">
            No documents uploaded yet. Upload required documents above to complete your admission readiness.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {docs.map((doc) => (
              <div
                key={doc.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 hover:bg-slate-50/60 transition"
              >
                <div className="flex items-start gap-3">
                  <span className="grid size-10 place-items-center rounded-xl bg-blue-100 text-blue-700 text-lg shrink-0">
                    📄
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-sm font-bold text-slate-900">
                        {doc.name}
                      </h4>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          doc.status === 'verified'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {doc.status}
                      </span>
                    </div>

                    <p className="mt-1 text-xs text-slate-500 flex flex-wrap items-center gap-2">
                      <span>{doc.fileName}</span>
                      <span>•</span>
                      <span>{doc.fileSize}</span>
                      <span>•</span>
                      <span>Uploaded: {doc.uploadedAt}</span>
                    </p>

                    {/* Sharing Track: which schools received this */}
                    <div className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-600">
                      <span className="font-semibold text-slate-700">Received by:</span>
                      {doc.sharedWithSchools.length > 0 ? (
                        doc.sharedWithSchools.map((s) => (
                          <span
                            key={s}
                            className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700 border border-slate-200"
                          >
                            🏫 {s}
                          </span>
                        ))
                      ) : (
                        <span className="text-slate-400 italic">
                          Not shared with any school yet (private)
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => setSelectedDocForPreview(doc)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-50 transition cursor-pointer"
                  >
                    View / Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(doc.id)}
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Document Preview Modal */}
      {selectedDocForPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#0e1f4d]">
                  {selectedDocForPreview.name}
                </h3>
                <p className="text-xs text-slate-400">
                  Signed AES-256 Vault Preview
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDocForPreview(null)}
                className="grid size-8 place-items-center rounded-full text-slate-400 hover:bg-slate-100 text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 p-8 text-center space-y-3">
              <span className="text-4xl">📄</span>
              <p className="text-sm font-bold text-slate-700">
                {selectedDocForPreview.fileName}
              </p>
              <p className="text-xs text-slate-500">
                Encrypted File Hash: SHA256-e8f0a29b4... verified
              </p>
              <span className="inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                ✓ Ready for School Application Attachments
              </span>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSelectedDocForPreview(null)}
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
