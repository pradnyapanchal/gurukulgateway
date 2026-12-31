'use client'

import { useEffect, useState } from 'react'
import { useParent } from '@/components/account/ParentShell'
import { parentApi } from '@/lib/parent-api'
import AccountSecurityCard from '@/components/shared/AccountSecurityCard'

const CLASSES = [
  'Playgroup',
  'Nursery',
  'LKG',
  'UKG',
  ...Array.from({ length: 12 }, (_, i) => `Class ${i + 1}`),
]

const BOARDS = ['', 'CBSE', 'ICSE', 'IB', 'Cambridge / IGCSE', 'State Board', 'Open to Any']

export default function ProfilePage() {
  const { user, refreshData } = useParent()
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [phone, setPhone] = useState('')
  const [city, setCity] = useState('')
  const [state, setState] = useState('')
  const [emailVerified, setEmailVerified] = useState(false)
  const [phoneVerified, setPhoneVerified] = useState(false)

  // Academic & Admission preferences
  const [currentSchool, setCurrentSchool] = useState('')
  const [currentClass, setCurrentClass] = useState('')
  const [currentBoard, setCurrentBoard] = useState('')
  const [academicScore, setAcademicScore] = useState('')
  const [preferredClass, setPreferredClass] = useState('')
  const [preferredBoard, setPreferredBoard] = useState('')
  const [preferredLocation, setPreferredLocation] = useState('')
  const [admissionRequirements, setAdmissionRequirements] = useState('')

  // Communication preferences
  const [commEmail, setCommEmail] = useState(true)
  const [commSms, setCommSms] = useState(true)
  const [commWhatsapp, setCommWhatsapp] = useState(true)

  const [saving, setSaving] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    if (user) {
      setFirstName(user.firstName || '')
      setLastName(user.lastName || '')
      setPhone(user.phone || '')
    }
    parentApi
      .getProfile()
      .then((res) => {
        const u = res.data.user
        const p = u.preferences || res.data.preferences
        setFirstName(u.firstName || '')
        setLastName(u.lastName || '')
        setPhone(u.phone || '')
        setCity(u.city || '')
        setState(u.state || '')
        setEmailVerified(Boolean(u.emailVerified))
        setPhoneVerified(Boolean(u.phoneVerified))
        setCurrentSchool(p?.currentSchool || '')
        setCurrentClass(p?.currentClass || '')
        setCurrentBoard(p?.currentBoard || '')
        setAcademicScore(p?.academicScore || '')
        setPreferredClass(p?.preferredClass || u.classApplying || '')
        setPreferredBoard(p?.preferredBoard || '')
        setPreferredLocation(p?.preferredLocation || u.city || '')
        setAdmissionRequirements(p?.admissionRequirements || '')
        setCommEmail(p ? Boolean(p.commEmail) : Boolean(u.consentEmailUpdates))
        setCommSms(p ? Boolean(p.commSms) : Boolean(u.consentContact))
        setCommWhatsapp(p ? Boolean(p.commWhatsapp) : Boolean(u.consentContact))
      })
      .catch(() => null)
  }, [user])

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setNotice(null)
    try {
      await parentApi.updateProfile({
        firstName,
        lastName,
        phone,
        city,
        state,
        currentSchool,
        currentClass,
        currentBoard,
        academicScore,
        preferredClass,
        preferredBoard,
        preferredLocation,
        admissionRequirements,
        commEmail,
        commSms,
        commWhatsapp,
        consentEmailUpdates: commEmail,
        consentContact: commSms || commWhatsapp,
      })
      await refreshData()
      setNotice({
        type: 'success',
        text: `Profile, academic details & communication preferences saved permanently! Confirmation sent to ${user?.email || 'your email'}.`,
      })
    } catch (err: any) {
      setNotice({
        type: 'error',
        text: err?.message || 'Failed to update profile. Please verify your details and try again.',
      })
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
      setNotice({ type: 'error', text: 'Failed to download personal data.' })
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900">Student Profile &amp; Preferences</h1>
        <p className="text-xs text-slate-500 mt-1">
          Manage your personal details, academic profile, preferred board &amp; location, and communication settings. All updates are saved permanently.
        </p>
      </div>

      {notice && (
        <div
          className={`p-4 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
            notice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <span>{notice.type === 'success' ? '✓' : '⚠'}</span>
          <span>{notice.text}</span>
        </div>
      )}

      <form onSubmit={handleUpdate} className="space-y-6">
        {/* 1. Personal & Contact Information */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-4">
          <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
            1. Personal &amp; Contact Details
          </h2>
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
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700">Email Address</label>
                {emailVerified && (
                  <span className="rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[10px] font-bold">
                    ✓ Verified
                  </span>
                )}
              </div>
              <input
                type="email"
                disabled
                value={user?.email || ''}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-500"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700">Mobile Number</label>
                {phoneVerified && (
                  <span className="rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[10px] font-bold">
                    ✓ Verified
                  </span>
                )}
              </div>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit mobile number"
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
        </div>

        {/* 2. Current Academic Details & Admission Preferences */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-4">
          <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
            2. Academic Details &amp; Admission Preferences
          </h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Current School</label>
              <input
                type="text"
                value={currentSchool}
                onChange={(e) => setCurrentSchool(e.target.value)}
                placeholder="e.g. Delhi Public School"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Current Class</label>
              <select
                value={currentClass}
                onChange={(e) => setCurrentClass(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600"
              >
                <option value="">Select Current Class</option>
                {CLASSES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Current Board</label>
              <select
                value={currentBoard}
                onChange={(e) => setCurrentBoard(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600"
              >
                {BOARDS.map((b) => (
                  <option key={b || 'none'} value={b}>{b || 'Select Board'}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Last Academic Score / Grade</label>
              <input
                type="text"
                value={academicScore}
                onChange={(e) => setAcademicScore(e.target.value)}
                placeholder="e.g. 92% / A+"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Preferred Class for Admission</label>
              <select
                value={preferredClass}
                onChange={(e) => setPreferredClass(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600"
              >
                <option value="">Select Target Class</option>
                {CLASSES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Preferred Board</label>
              <select
                value={preferredBoard}
                onChange={(e) => setPreferredBoard(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600"
              >
                {BOARDS.map((b) => (
                  <option key={b || 'pref-none'} value={b}>{b || 'Select Preferred Board'}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Preferred School Location(s)</label>
              <input
                type="text"
                value={preferredLocation}
                onChange={(e) => setPreferredLocation(e.target.value)}
                placeholder="e.g. Dehradun, Bangalore, Pune, Mussoorie"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Admission Requirements &amp; Notes</label>
              <textarea
                rows={3}
                value={admissionRequirements}
                onChange={(e) => setAdmissionRequirements(e.target.value)}
                placeholder="Mention boarding type, scholarship need, sports/extracurricular priorities, or target academic session..."
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>
        </div>

        {/* 3. Communication Preferences */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
            3. Communication Preferences
          </h2>
          <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={commEmail}
              onChange={(e) => setCommEmail(e.target.checked)}
              className="h-4 w-4 rounded text-blue-600"
            />
            <span>Email alerts for enquiry responses, status updates, counselling schedules &amp; admission deadlines</span>
          </label>
          <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={commSms}
              onChange={(e) => setCommSms(e.target.checked)}
              className="h-4 w-4 rounded text-blue-600"
            />
            <span>SMS / phone callbacks from verified school admissions officers and counsellors</span>
          </label>
          <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={commWhatsapp}
              onChange={(e) => setCommWhatsapp(e.target.checked)}
              className="h-4 w-4 rounded text-blue-600"
            />
            <span>WhatsApp updates for important admission deadline reminders</span>
          </label>

          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Saving Profile...' : 'Save All Profile Changes'}
            </button>
          </div>
        </div>
      </form>

      {/* Account Security & Credentials */}
      <AccountSecurityCard email={user?.email || ''} onEmailUpdated={() => void refreshData()} />

      {/* Privacy & Compliance */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-4">
        <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
          Data Privacy &amp; Account Records (DPDP Act)
        </h2>
        <p className="text-xs text-slate-600 leading-relaxed">
          You have full control over your personal and student data. Download a complete offline copy of your profile, enquiries, and shortlists anytime.
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={handleDownloadData}
            disabled={downloading}
            className="px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-bold flex items-center gap-2 transition cursor-pointer"
          >
            <span>📥</span>
            <span>{downloading ? 'Preparing Download...' : 'Download My Data (JSON)'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
