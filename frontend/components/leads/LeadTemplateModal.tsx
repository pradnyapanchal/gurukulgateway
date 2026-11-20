'use client'

import { useState } from 'react'
import Link from 'next/link'
import { api } from '@/lib/admin-api'
import type { LeadTemplateItem } from './types'

interface LeadTemplateModalProps {
  isOpen: boolean
  onClose: () => void
  templates: LeadTemplateItem[]
  onTemplatesChanged: () => void
  apiPrefix: '/api/super-admin' | '/api/owner'
  isFreePlan?: boolean
}

export default function LeadTemplateModal({
  isOpen,
  onClose,
  templates = [],
  onTemplatesChanged,
  apiPrefix,
  isFreePlan = false,
}: Readonly<LeadTemplateModalProps>) {
  const [busy, setBusy] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [channel] = useState<'email'>('email')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')

  if (!isOpen) return null

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !body.trim()) return

    setBusy(true)
    setErrorMsg(null)
    try {
      await api(`${apiPrefix}/leads/templates`, 'POST', {
        name: name.trim(),
        channel,
        subject: subject.trim() || undefined,
        body: body.trim(),
      })
      setName('')
      setSubject('')
      setBody('')
      onTemplatesChanged()
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save template')
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this template?')) return
    try {
      await api(`${apiPrefix}/leads/templates/${id}`, 'DELETE')
      onTemplatesChanged()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Could not delete')
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="w-full max-w-2xl rounded-3xl bg-white shadow-2xl p-6 sm:p-7 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="font-serif text-lg font-bold text-slate-900">Reply Templates</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">✕</button>
        </div>

        {errorMsg && (
          <p className="rounded-xl bg-rose-50 p-2.5 text-xs font-semibold text-rose-700">{errorMsg}</p>
        )}

        {/* Existing Templates */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Available Templates</h4>
          <div className="grid grid-cols-1 gap-2 max-h-56 overflow-y-auto pr-1">
            {(templates ?? []).map((t) => (
              <div
                key={t.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <strong className="text-slate-800">{t.name}</strong>
                    <span className="rounded bg-blue-100 px-1.5 py-0.2 text-[10px] font-bold text-blue-700 uppercase">
                      {t.channel}
                    </span>
                    {t.isSystem && (
                      <span className="rounded bg-slate-200 px-1.5 py-0.2 text-[10px] text-slate-600">
                        Default
                      </span>
                    )}
                  </div>
                  {!t.isSystem && (
                    <button
                      type="button"
                      onClick={() => handleDelete(t.id)}
                      className="text-rose-600 hover:underline text-[11px]"
                    >
                      Delete
                    </button>
                  )}
                </div>
                <p className="text-slate-600 font-mono text-[11px] line-clamp-2">{t.body}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Add Template Form */}
        <form onSubmit={handleCreate} className="space-y-3 border-t border-slate-100 pt-4 text-xs">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Add New Template</h4>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Template Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Campus Tour Reminder"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2 text-xs outline-none"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Channel</label>
              <select
                value="email"
                disabled
                className="w-full rounded-xl border border-slate-300 bg-slate-100 p-2 text-xs font-semibold text-slate-700 outline-none cursor-not-allowed"
              >
                <option value="email">Email</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Template Body (Placeholders: {'{parent}'}, {'{child}'}, {'{school}'}, {'{class}'})
            </label>
            <textarea
              rows={3}
              required
              placeholder="Dear {parent}, thank you for contacting {school} regarding admission for {child} in {class}..."
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono outline-none"
            />
          </div>

          {isFreePlan ? (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="font-semibold">
                🔒 Custom templates and outbound email messaging are available exclusively on Paid Plans.
              </span>
              <Link
                href="/owner/subscription"
                className="inline-block rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-700 transition shrink-0"
              >
                Upgrade to Paid Plan →
              </Link>
            </div>
          ) : (
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Done
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-[#2563eb] px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition"
              >
                {busy ? 'Saving...' : 'Add Template'}
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  )
}
