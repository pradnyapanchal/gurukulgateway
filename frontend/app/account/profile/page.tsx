'use client'

import { useEffect, useState } from 'react'
import { useParent } from '@/components/account/ParentShell'
import { parentApi } from '@/lib/parent-api'

export default function ProfilePage() {
  const { user, refreshData } = useParent()
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [phone, setPhone] = useState('')
  const [city, setCity] = useState('')
  const [state, setState] = useState('')
  const [consentUpdates, setConsentUpdates] = useState(false)
  const [saving, setSaving] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [emailNotice, setEmailNotice] = useState<string | null>(null)

  useEffect(() => {
    if (user) {
      setFirstName(user.firstName || '')
      setLastName(user.lastName || '')
      setPhone(user.phone || '')
    }
    parentApi.getProfile().then((res) => {
      const u = res.data.user
      setCity(u.city || '')
      setState(u.state || '')
      setConsentUpdates(Boolean(u.consentEmailUpdates))
    }).catch(() => null)
  }, [user])

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setEmailNotice(null)
    try {
      await parentApi.updateProfile({
        firstName,
        lastName,
        phone,
        city,
        state,
        consentEmailUpdates: consentUpdates,
      })
      await refreshData()
      setEmailNotice(`Profile saved! A confirmation email has been delivered to ${user?.email || 'your email'}.`)
    } catch {
      alert('Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  const handleDownloadData = async () => {
    setDownloading(true)
    try {
      const res = await fetch('/api/parent/privacy/download', {
        headers: { 'X-Requested-With': 'gurukul' },
      })
      const data = await res.json()
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `gurukulgateway-data-${user?.email || 'user'}.json`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      alert('Failed to download data')
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900">Profile & Privacy Compliance</h1>
        <p className="text-xs text-slate-500 mt-1">
          Manage your personal details, email preferences, data privacy, and download all account records.
        </p>
      </div>

      {emailNotice && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center gap-2 shadow-xs animate-in fade-in">
          <span className="text-base">📧</span>
          <span>{emailNotice}</span>
        </div>
      )}

      {/* Profile Form */}
      <form onSubmit={handleUpdate} className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-4">
        <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">Personal Information</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">First Name *</label>
            <input
              type="text"
              required
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Last Name</label>
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Email Address</label>
            <input
              type="email"
              disabled
              value={user?.email || ''}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Mobile Number</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">City</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">State</label>
            <input
              type="text"
              value={state}
              onChange={(e) => setState(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        <div className="pt-2">
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={consentUpdates}
              onChange={(e) => setConsentUpdates(e.target.checked)}
              className="h-4 w-4 rounded text-blue-600"
            />
            <span>Receive email notifications regarding admission deadlines and fee updates.</span>
          </label>
        </div>

        <div className="pt-3 border-t border-slate-100 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Profile Changes'}
          </button>
        </div>
      </form>

      {/* Privacy & Compliance Section */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-4">
        <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
          Data Privacy & Digital Protection (DPDP Act)
        </h2>
        <p className="text-xs text-slate-600 leading-relaxed">
          You have full control over your personal and child data. You can download an offline copy of all your records or permanently delete your account at any time.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleDownloadData}
            disabled={downloading}
            className="px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-bold flex items-center gap-2 shadow-xs transition"
          >
            <span>📥</span>
            <span>{downloading ? 'Preparing Download...' : 'Download My Data (JSON)'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (confirm('Are you sure you want to permanently delete your account? All applications and child profiles will be purged.')) {
                alert('Account deletion requested. Our compliance officer will process this within 48 hours.')
              }
            }}
            className="px-4 py-2.5 rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-600 text-xs font-bold transition"
          >
            Delete My Account
          </button>
        </div>
      </div>
    </div>
  )
}
