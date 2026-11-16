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

  // Enquiry Form Customizer State
  const [enquiryTitle, setEnquiryTitle] = useState('Enquire for Admission')
  const [enquirySubtitle, setEnquirySubtitle] = useState('Connect directly with our admissions team for campus visits, prospectus, and fee structure.')
  const [enquiryNoticeEmail, setEnquiryNoticeEmail] = useState('')
  const [enquiryWhatsapp, setEnquiryWhatsapp] = useState('')
  const [autoReplyText, setAutoReplyText] = useState('Thank you for your enquiry with our institution. Our admissions desk will call you within 24–48 hours.')
  const [enableBoardingChoice, setEnableBoardingChoice] = useState(true)

  // Status message
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  // Sync initial owner data
  useEffect(() => {
    if (owner) {
      setFullName([owner.firstName, owner.lastName].filter(Boolean).join(' ') || '')
      setEmail(owner.email || '')
      setPhone(owner.phone || '')
      setEnquiryNoticeEmail(owner.email || '')
      setEnquiryWhatsapp(owner.phone || '')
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
        'Leadership Profile & Enquiry Customization Update',
        `Updated leadership bio, designation (${designation}), trust affiliation, and enquiry preferences.`,
        {
          fullName,
          designation,
          bio,
          trustName,
          affiliationNo,
          enquiryConfig: {
            enquiryTitle,
            enquirySubtitle,
            enquiryNoticeEmail,
            enquiryWhatsapp,
            autoReplyText,
            enableBoardingChoice,
          },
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
        <div className="lg:col-span-6 space-y-6">
          {/* Card 1: Display Picture (DP) and Executive Avatar */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-6 shadow-2xs space-y-5">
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
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-6 shadow-2xs space-y-4">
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

        {/* Right Column: 6 Cols - Beautiful Enquiry Form Mockup & Settings */}
        <div className="lg:col-span-6 space-y-6">
          {/* Card 3: Live Enquiry Form Mockup (matches Gurukul Registration style) */}
          <div className="relative group">
            {/* Ambient backlight glow */}
            <div className="pointer-events-none absolute -inset-2 rounded-[28px] bg-gradient-to-tr from-blue-400/14 via-indigo-300/10 to-amber-200/14 blur-2xl opacity-75" />

            <div className="relative rounded-2xl md:rounded-[24px] border border-white/95 bg-white/[0.98] ring-1 ring-slate-900/[0.045] shadow-[0_24px_64px_-16px_rgba(14,31,77,0.13),0_8px_24px_-8px_rgba(14,31,77,0.06),0_1px_2px_rgba(0,0,0,0.03)] p-4 sm:p-5 space-y-4">
              {/* Sleek top edge ambient sheen */}
              <div className="pointer-events-none absolute inset-x-12 top-0 h-[2px] bg-gradient-to-r from-transparent via-blue-500/40 to-transparent rounded-t-full" />

              {/* Form Card Header */}
              <div className="text-center space-y-1">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50/90 px-2.5 py-0.5 border border-blue-200/70 text-[0.62rem] font-semibold tracking-wider text-blue-700 uppercase shadow-2xs">
                  <span className="size-1.5 rounded-full bg-blue-600 animate-pulse" />
                  <span>Verified Admissions Enquiry Form</span>
                </span>
                <h3 className="font-serif text-base sm:text-lg font-bold tracking-tight text-[#0e1f4d]">
                  {enquiryTitle}
                </h3>
                <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
                  {enquirySubtitle}
                </p>
                <div className="mx-auto mt-1.5 h-px w-20 bg-gradient-to-r from-transparent via-slate-200 to-transparent" />
              </div>

              {/* Form Fields Simulation */}
              <div className="space-y-2 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-700 mb-0.5">Student Name *</label>
                    <input
                      type="text"
                      readOnly
                      value="Aarav Sharma"
                      className="w-full h-8 rounded-lg border border-slate-200/90 bg-slate-50/40 px-2.5 text-xs text-[#0e1f4d] shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-700 mb-0.5">Parent / Guardian Name *</label>
                    <input
                      type="text"
                      readOnly
                      value="Vikram Sharma"
                      className="w-full h-8 rounded-lg border border-slate-200/90 bg-slate-50/40 px-2.5 text-xs text-[#0e1f4d] shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-700 mb-0.5">Parent Mobile *</label>
                    <div className="flex">
                      <span className="h-8 place-items-center rounded-l-lg border border-r-0 border-slate-200/90 bg-slate-50 px-2 text-[10px] font-semibold text-slate-600 flex items-center">
                        +91
                      </span>
                      <input
                        type="text"
                        readOnly
                        value="98765 43210"
                        className="w-full h-8 rounded-r-lg border border-slate-200/90 bg-slate-50/40 px-2 text-xs text-[#0e1f4d]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-700 mb-0.5">Parent Email *</label>
                    <input
                      type="text"
                      readOnly
                      value="parent@example.com"
                      className="w-full h-8 rounded-lg border border-slate-200/90 bg-slate-50/40 px-2.5 text-xs text-[#0e1f4d]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-700 mb-0.5">Class Applying For *</label>
                    <select disabled className="w-full h-8 rounded-lg border border-slate-200/90 bg-slate-50/40 px-2 text-xs text-[#0e1f4d]">
                      <option>Class 6 (Grade VI)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-700 mb-0.5">Boarding / Day</label>
                    <select disabled className="w-full h-8 rounded-lg border border-slate-200/90 bg-slate-50/40 px-2 text-xs text-[#0e1f4d]">
                      <option>Full Boarding (Residential)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-semibold text-slate-700 mb-0.5">Parent Message (Optional)</label>
                  <input
                    type="text"
                    readOnly
                    value="Interested in admission for academic session 2027-28."
                    className="w-full h-8 rounded-lg border border-slate-200/90 bg-slate-50/40 px-2.5 text-xs text-[#0e1f4d]"
                  />
                </div>

                {/* Submit button preview matching registration vibe */}
                <div className="pt-1">
                  <button
                    type="button"
                    className="w-full h-8.5 rounded-lg bg-gradient-to-r from-[#1d4ed8] via-[#2563eb] to-[#1e40af] text-white text-xs font-semibold shadow-xs flex items-center justify-center gap-1.5 cursor-default"
                  >
                    <span>Submit Admission Enquiry →</span>
                  </button>
                </div>

                <p className="text-[9.5px] text-center text-slate-400 italic pt-0.5">
                  Notice on form: The platform facilitates verified enquiries and never decides admission or promises a seat.
                </p>
              </div>
            </div>
          </div>

          {/* Card 4: Enquiry Form Configuration Settings */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-2xs space-y-4">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[#0e1f4d]">Enquiry Notification & Auto-Reply Rules</h2>
              <p className="text-xs text-slate-500">Configure how parent admissions enquiries are routed and acknowledged</p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Custom Form Heading for Parents
                </label>
                <input
                  type="text"
                  value={enquiryTitle}
                  onChange={(e) => setEnquiryTitle(e.target.value)}
                  className="w-full h-8.5 rounded-xl border border-slate-200/90 bg-slate-50/40 px-3 text-xs text-[#0e1f4d] outline-none transition focus:border-[#2563eb] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Sub-heading / Admission Instructions
                </label>
                <input
                  type="text"
                  value={enquirySubtitle}
                  onChange={(e) => setEnquirySubtitle(e.target.value)}
                  className="w-full h-8.5 rounded-xl border border-slate-200/90 bg-slate-50/40 px-3 text-xs text-[#0e1f4d] outline-none transition focus:border-[#2563eb] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Notification Alert Email
                  </label>
                  <input
                    type="email"
                    value={enquiryNoticeEmail}
                    onChange={(e) => setEnquiryNoticeEmail(e.target.value)}
                    placeholder="admissions@school.edu.in"
                    className="w-full h-8.5 rounded-xl border border-slate-200/90 bg-slate-50/40 px-3 text-xs text-[#0e1f4d] outline-none transition focus:border-[#2563eb] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Admissions Helpline / Contact Phone
                  </label>
                  <input
                    type="tel"
                    value={enquiryWhatsapp}
                    onChange={(e) => setEnquiryWhatsapp(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full h-8.5 rounded-xl border border-slate-200/90 bg-slate-50/40 px-3 text-xs text-[#0e1f4d] outline-none transition focus:border-[#2563eb] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Instant Auto-Reply Message for Parents
                </label>
                <textarea
                  rows={2}
                  value={autoReplyText}
                  onChange={(e) => setAutoReplyText(e.target.value)}
                  className="w-full rounded-xl border border-slate-200/90 bg-slate-50/40 p-2.5 text-xs text-[#0e1f4d] outline-none transition focus:border-[#2563eb] focus:bg-white"
                />
              </div>

              <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                <div>
                  <p className="text-[11px] font-semibold text-slate-700">Allow Boarding Type Preference</p>
                  <p className="text-[10px] text-slate-400">Let parents choose between Full Boarding and Day School</p>
                </div>
                <input
                  type="checkbox"
                  checked={enableBoardingChoice}
                  onChange={(e) => setEnableBoardingChoice(e.target.checked)}
                  className="size-4 rounded accent-[#2563eb] cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
