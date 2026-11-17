'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useOwner } from '@/components/owner/OwnerContext'
import { api } from '@/lib/admin-api'
import { submitOwnerEdit } from '@/lib/approvals'

export default function OwnerProfilePage() {
  const { owner, primarySchool, reload } = useOwner()

  // Profile DP State
  const [dpPhoto, setDpPhoto] = useState<string | null>(null)
  const [bio, setBio] = useState(
    'Educator and institutional leader committed to holistic learning, academic excellence, and modern pastoral care. Overseeing campus admissions, faculty development, and student welfare.'
  )
  const [fullName, setFullName] = useState('')
  const [designation, setDesignation] = useState('Principal')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [trustName, setTrustName] = useState('')
  const [affiliationNo, setAffiliationNo] = useState('')

  // Status message
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  // Sync initial owner data
  useEffect(() => {
    if (owner) {
      setFullName([owner.firstName, owner.lastName].filter(Boolean).join(' ') || '')
      setEmail(owner.email || '')
      setPhone(owner.phone || '')
      setTrustName(owner.institutionName || '')
    }
    if (primarySchool) {
      setAffiliationNo(primarySchool.verification?.udiseCode || '')
    }

    try {
      const savedDp = localStorage.getItem('gurukul_owner_dp')
      if (savedDp) setDpPhoto(savedDp)
      const savedBio = localStorage.getItem('gurukul_owner_bio')
      if (savedBio) setBio(savedBio)
    } catch {}
  }, [owner, primarySchool])

  // Handle local DP photo file upload
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 3 * 1024 * 1024) {
      setMsg({ ok: false, text: 'Image file too large. Please select a photo under 3MB.' })
      return
    }

    const reader = new FileReader()
    reader.onload = (event) => {
      const result = event.target?.result as string
      setDpPhoto(result)
      try {
        localStorage.setItem('gurukul_owner_dp', result)
      } catch {}
      setMsg({ ok: true, text: 'Profile picture updated successfully.' })
    }
    reader.readAsDataURL(file)
  }

  const handleRemovePhoto = () => {
    setDpPhoto(null)
    try {
      localStorage.removeItem('gurukul_owner_dp')
    } catch {}
    setMsg({ ok: true, text: 'Profile picture removed.' })
  }

  const handleSaveProfile = async () => {
    setBusy(true)
    setMsg(null)
    try {
      // Save locally as owner draft
      localStorage.setItem('gurukul_owner_bio', bio)
      if (dpPhoto) localStorage.setItem('gurukul_owner_dp', dpPhoto)

      // Submit to approval system for Super Admin verification
      submitOwnerEdit(
        primarySchool?.id || '255',
        primarySchool?.name || owner?.institutionName || 'Your School',
        'Profile Details',
        'Leadership Profile & Institutional Credentials Update',
        `Updated leadership bio, designation (${designation}), trust affiliation (${trustName}), and contact credentials.`,
        {
          fullName,
          designation,
          bio,
          trustName,
          affiliationNo,
          phone,
          email,
        }
      )

      // Optionally sync to backend
      await api('/owner/institution', 'PUT', {
        trustName,
        description: bio,
      }).catch(() => null)

      setMsg({ ok: true, text: 'Profile changes submitted for Super Admin review and saved to local draft!' })
      await reload()
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : 'Failed to save profile' })
    } finally {
      setBusy(false)
      setTimeout(() => setMsg(null), 5000)
    }
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      <div className="flex items-center justify-between">
        <Link
          href="/owner/dashboard"
          className="text-xs font-semibold text-brand hover:underline inline-flex items-center gap-1"
        >
          ← Back to Dashboard
        </Link>
        <Link
          href="/owner/approvals"
          className="text-xs font-semibold text-slate-500 hover:text-navy hover:underline"
        >
          View Pending Approvals →
        </Link>
      </div>
      {/* Top Banner with Gurukul Inspiration Vibe */}
      <div className="relative overflow-hidden rounded-2xl md:rounded-3xl border border-blue-200/80 bg-gradient-to-br from-white via-blue-50/50 to-indigo-50/40 p-5 sm:p-7 shadow-[0_20px_50px_-15px_rgba(14,31,77,0.08),0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-blue-400/10 blur-2xl" />
        <div className="pointer-events-none absolute right-1/4 bottom-0 h-32 w-32 rounded-full bg-amber-400/10 blur-xl" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/90 px-3 py-1 text-xs font-bold text-[#2563eb] shadow-2xs">
              <span className="size-2 rounded-full bg-[#2563eb] animate-pulse" />
              <span>School Leadership Profile</span>
            </div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight text-[#0e1f4d]">
              Owner Profile & Enquiry Form
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl leading-relaxed">
              Manage your personal display picture, leadership biography, institutional credentials, and customize how the admission enquiry form appears to parents on your public profile.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={busy}
              onClick={handleSaveProfile}
              className="rounded-xl bg-[#2563eb] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#1d4ed8] transition cursor-pointer disabled:opacity-60"
            >
              {busy ? 'Saving…' : 'Save Changes →'}
            </button>
          </div>
        </div>

        {msg && (
          <div
            className={`mt-4 inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-semibold border ${
              msg.ok
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            <span className={`size-1.5 rounded-full ${msg.ok ? 'bg-emerald-600' : 'bg-rose-600'}`} />
            <span>{msg.text}</span>
          </div>
        )}
      </div>

      {/* Educational Explainer Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-blue-200 bg-white p-4.5 shadow-2xs space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-xl">📸</span>
            <h2 className="text-xs sm:text-sm font-bold text-[#0e1f4d]">What is Profile DP &amp; Leadership Bio?</h2>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Your Display Picture (DP) and biography introduce the school&apos;s Principal or Director to prospective families on Gurukul Gateway. It appears directly on your school profile, building leadership credibility and parental trust.
          </p>
        </div>

        <div className="rounded-2xl border border-indigo-200 bg-white p-4.5 shadow-2xs space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-xl">📩</span>
            <h2 className="text-xs sm:text-sm font-bold text-[#0e1f4d]">What is Enquiry Notification &amp; Auto-Reply?</h2>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            When parents click &quot;Enquire for Admission&quot; on your public school listing, Gurukul Gateway immediately forwards their enquiry to your designated official email/WhatsApp, and can dispatch an automated greeting message to the parent.
          </p>
        </div>
      </div>

      {/* Main Grid: Left Column (Profile & Bio) + Right Column (Enquiry Form Mockup & Settings) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: 6 Cols - Owner DP, Bio & Identity */}
        <div id="basic-info" className="lg:col-span-6 space-y-6 scroll-mt-6">
          {/* Card 1: Display Picture (DP) and Executive Avatar */}
          <div id="leadership" className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-6 shadow-2xs space-y-5 scroll-mt-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-[#0e1f4d]">Display Picture (DP)</h2>
                <p className="text-xs text-slate-500">Official avatar shown in the leadership section</p>
              </div>
              <span className="text-[11px] font-semibold text-slate-400">JPG, PNG or WebP</span>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-2xl border border-slate-200/80 bg-slate-50/50">
              {/* DP Avatar */}
              <div className="relative group shrink-0">
                <div className="size-24 sm:size-28 rounded-2xl overflow-hidden border-2 border-white shadow-md bg-gradient-to-tr from-[#0e1f4d] to-[#2563eb] flex items-center justify-center text-white">
                  {dpPhoto ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={dpPhoto} alt="Profile DP" className="size-full object-cover" />
                  ) : (
                    <span className="text-3xl font-bold font-serif">
                      {(fullName[0] || email[0] || 'O').toUpperCase()}
                    </span>
                  )}
                </div>
              </div>

              {/* Upload controls */}
              <div className="space-y-2 text-center sm:text-left flex-1">
                <p className="text-xs font-bold text-slate-800">
                  {fullName || 'School Owner / Principal'}
                </p>
                <p className="text-[11px] text-slate-500 leading-tight">
                  High-resolution square photos work best. Maximum file size: 3MB.
                </p>

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                  <label className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 cursor-pointer transition">
                    <span>Upload New Photo</span>
                    <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                  </label>

                  {dpPhoto && (
                    <button
                      type="button"
                      onClick={handleRemovePhoto}
                      className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Leadership Bio */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                Executive Leadership Biography / About
              </label>
              <textarea
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Share your educational vision, achievements, years of experience, and philosophy for parents..."
                className="w-full rounded-xl border border-slate-200/90 bg-slate-50/40 p-3 text-xs sm:text-sm text-[#0e1f4d] shadow-[0_1px_2px_rgba(0,0,0,0.03)] outline-none transition hover:border-slate-300 focus:border-[#2563eb] focus:bg-white focus:ring-3 focus:ring-[#2563eb]/15 placeholder:text-slate-400"
              />
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Featured on your school profile & parent communication</span>
                <span>{bio.length} characters</span>
              </div>
            </div>
          </div>

          {/* Card 2: Contact Details & Institutional Credentials */}
          <div id="credentials" className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-6 shadow-2xs space-y-4 scroll-mt-6">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-[#0e1f4d] flex items-center gap-2">
                  <span>Institutional &amp; Contact Credentials</span>
                  <span className="rounded-full bg-amber-100 border border-amber-300 text-amber-900 px-2.5 py-0.5 text-[10px] font-bold">
                    🔒 Moderation Protected
                  </span>
                </h2>
                <p className="text-xs text-slate-500">Official contact records for verified school governance</p>
              </div>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs text-amber-950 flex items-start gap-2">
              <span className="text-base leading-none">🛡️</span>
              <p>
                <strong>Strict Moderation Rule:</strong> Any change to institutional credentials (even a single space, typo fix, or affiliation number) requires Super Admin verification before updating live on the public directory.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Dr. Rajesh Sharma"
                  className="w-full h-8.5 rounded-xl border border-slate-200/90 bg-slate-50/40 px-3 text-xs text-[#0e1f4d] outline-none transition focus:border-[#2563eb] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Designation / Role</label>
                <input
                  type="text"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  placeholder="Principal / Director"
                  className="w-full h-8.5 rounded-xl border border-slate-200/90 bg-slate-50/40 px-3 text-xs text-[#0e1f4d] outline-none transition focus:border-[#2563eb] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Official School Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="principal@school.edu.in"
                  className="w-full h-8.5 rounded-xl border border-slate-200/90 bg-slate-50/40 px-3 text-xs text-[#0e1f4d] outline-none transition focus:border-[#2563eb] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Mobile Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full h-8.5 rounded-xl border border-slate-200/90 bg-slate-50/40 px-3 text-xs text-[#0e1f4d] outline-none transition focus:border-[#2563eb] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Trust / Society Name</label>
                <input
                  type="text"
                  value={trustName}
                  onChange={(e) => setTrustName(e.target.value)}
                  placeholder="e.g. DPS Educational Society"
                  className="w-full h-8.5 rounded-xl border border-slate-200/90 bg-slate-50/40 px-3 text-xs text-[#0e1f4d] outline-none transition focus:border-[#2563eb] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Board / CBSE Affiliation No.</label>
                <input
                  type="text"
                  value={affiliationNo}
                  onChange={(e) => setAffiliationNo(e.target.value)}
                  placeholder="e.g. CBSE/AFF/2130001"
                  className="w-full h-8.5 rounded-xl border border-slate-200/90 bg-slate-50/40 px-3 text-xs text-[#0e1f4d] outline-none transition focus:border-[#2563eb] focus:bg-white"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: 6 Cols - Live Leadership Preview & Settings Navigator */}
        <div className="lg:col-span-6 space-y-6">
          {/* Card 3: Live Preview of How Leadership Appears on Public School Profile */}
          <div className="rounded-2xl border border-blue-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="rounded-full bg-blue-50 text-blue-700 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                  Live Public Preview
                </span>
                <h3 className="text-sm font-bold text-navy mt-1">
                  How Leadership Appears to Parents
                </h3>
              </div>
              <span className="text-xs font-semibold text-emerald-600">✓ Verified Profile View</span>
            </div>

            {/* Profile Snippet Preview */}
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-3">
              <div className="flex items-center gap-3.5">
                <div className="size-14 rounded-2xl overflow-hidden bg-gradient-to-tr from-[#0e1f4d] to-[#2563eb] text-white flex items-center justify-center font-bold text-lg shrink-0 shadow-xs">
                  {dpPhoto ? (
                    <img src={dpPhoto} alt="DP" className="size-full object-cover" />
                  ) : (
                    (fullName[0] || 'P').toUpperCase()
                  )}
                </div>
                <div>
                  <h4 className="font-bold text-navy text-sm">{fullName || 'Dr. Sanjana Prajapati'}</h4>
                  <p className="text-xs text-blue-700 font-semibold">{designation || 'Principal / Institutional Leader'}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{primarySchool?.name || 'Gurukul Gateway Listed Institution'}</p>
                </div>
              </div>

              <div className="text-xs text-slate-700 leading-relaxed italic bg-white p-3 rounded-xl border border-slate-200">
                &ldquo;{bio}&rdquo;
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 pt-1">
                <div>
                  <strong>Trust / Society:</strong> {trustName || 'Official Society'}
                </div>
                <div>
                  <strong>Affiliation No:</strong> {affiliationNo || 'Affiliation on File'}
                </div>
              </div>
            </div>
          </div>

          {/* Card 4: Clear Settings Guidance: Instant vs Super Admin Review */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-navy flex items-center gap-2">
              <span>⚙️</span>
              <span>Settings Guidance: Instant vs Moderated</span>
            </h3>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 space-y-1">
                <strong className="block font-bold text-emerald-900">⚡ Instant Settings (No Waiting for Approval)</strong>
                <p className="text-[11px] text-emerald-900/85">
                  - <strong>Enquiry Notifications &amp; Auto-Reply:</strong> Configure official email, helpline phone, and parent greetings in{' '}
                  <Link href="/owner/leads" className="font-bold underline hover:text-emerald-700">
                    Leads &amp; Enquiries Settings →
                  </Link>
                </p>
                <p className="text-[11px] text-emerald-900/85">
                  - <strong>Workspace Appearance:</strong> Switch themes, accent colors, and custom card styling in{' '}
                  <Link href="/owner/appearance" className="font-bold underline hover:text-emerald-700">
                    Appearance &amp; Themes →
                  </Link>
                </p>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 space-y-1">
                <strong className="block font-bold text-amber-900">🔒 Moderated Settings (Super Admin Verification)</strong>
                <p className="text-[11px] text-amber-900/85">
                  Public profile content, affiliation records, school contact details, and leadership changes submitted on this page are reviewed by Super Admin to ensure directory authenticity.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
