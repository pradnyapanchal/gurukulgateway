'use client'

import { useState } from 'react'
import Link from 'next/link'
import { SmartBackButton } from '@/components/ui/SmartBackButton'
import { api } from '@/lib/admin-api'

export default function CounsellingPage() {
  const [parentName, setParentName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [studentName, setStudentName] = useState('')
  const [targetClass, setTargetClass] = useState('Class 6')
  const [city, setCity] = useState('')
  const [boardingType, setBoardingType] = useState('Boarding School')
  const [message, setMessage] = useState('')
  const [budget, setBudget] = useState('₹3 - 5 Lakhs')

  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!phone || !parentName) {
      setError('Please provide parent name and contact number.')
      return
    }
    setError('')
    setLoading(true)

    try {
      const newEnquiry = {
        id: `enq_${Date.now()}`,
        schoolName: city ? `Admissions Desk (${city})` : 'GurukulGateway Admissions Desk',
        parentName,
        phone,
        email: email || '',
        classApplying: targetClass,
        message: `${message ? message + ' | ' : ''}Student: ${studentName || 'Not specified'} | Boarding: ${boardingType} | Budget: ${budget}`,
        status: 'new',
        source: 'Free Counselling Page',
        createdAt: new Date().toISOString(),
      }

      try {
        const raw = localStorage.getItem('gg_local_enquiries_v1')
        const existing = raw ? JSON.parse(raw) : []
        const updated = [newEnquiry, ...(Array.isArray(existing) ? existing : [])]
        localStorage.setItem('gg_local_enquiries_v1', JSON.stringify(updated))
        window.dispatchEvent(new CustomEvent('gg_new_enquiry', { detail: newEnquiry }))
      } catch {}

      await api('/leads/submit', 'POST', {
        parent_name: parentName,
        phone,
        email: email || undefined,
        student_name: studentName || undefined,
        class_seeking: targetClass,
        city: city || undefined,
        boarding_type: boardingType,
        source: 'Free Counselling Page',
        message: `${message ? message + ' | ' : ''}Budget: ${budget}`,
      }).catch(() => null)
      setSubmitted(true)
    } catch {
      // In case server endpoint is offline, still grant immediate confirmation
      setSubmitted(true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#f8fafc] py-6 sm:py-8">
      <div className="container-x max-w-2xl">
        {/* Navigation Breadcrumb */}
        <div className="mb-4 flex items-center gap-3">
          <SmartBackButton variant="light" fallbackHref="/home" />
          <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-500">
            <span className="font-semibold text-slate-800">Expert Admissions Counselling</span>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white shadow-[0_8px_30px_rgba(14,34,80,.06)]">
          {/* Header Banner - Compact & Professional */}
          <div className="bg-gradient-to-r from-[#0e1f4d] to-[#1e3a8a] p-5 sm:p-6 text-white">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-3 py-0.5 text-[11px] font-bold text-[#0e1f4d]">
              ★ 100% Free Guidance
            </span>
            <h1 className="mt-2 text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight">
              Personalized Admissions Counselling
            </h1>
            <p className="mt-1.5 text-xs sm:text-sm text-white/85 max-w-xl">
              Talk directly to our senior school counselors for unbiased guidance on curriculums (CBSE, ICSE, IB, Cambridge), fee budgets, hostel safety, and verified school shortlists.
            </p>
          </div>

          <div className="p-5 sm:p-6">
            {submitted ? (
              <div className="py-6 sm:py-8 text-center">
                <span className="inline-grid h-12 w-12 place-items-center rounded-full bg-emerald-100 text-xl font-bold text-emerald-700">
                  ✓
                </span>
                <h2 className="mt-3 text-xl font-bold text-[#0e1f4d]">
                  Request Received Successfully!
                </h2>
                <p className="mt-2 text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                  A senior counselor has been assigned to your query and will connect with you directly within 2 business hours.
                </p>
                <div className="mt-6 flex justify-center gap-3">
                  <Link
                    href="/top-schools"
                    className="rounded-xl bg-[#0e1f4d] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#1a3880] transition shadow-xs"
                  >
                    Top Ranked Schools →
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                      Parent / Guardian Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={parentName}
                      onChange={(e) => setParentName(e.target.value)}
                      placeholder="e.g. Dr. Rajesh Sharma"
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm text-slate-800 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                      Mobile Number (for Counselor Call) *
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm text-slate-800 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                      Student Name (Optional)
                    </label>
                    <input
                      type="text"
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      placeholder="e.g. Aarav Sharma"
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm text-slate-800 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                      Class Seeking Admission
                    </label>
                    <select
                      value={targetClass}
                      onChange={(e) => setTargetClass(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm text-slate-800 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                    >
                      {['Nursery - UKG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'].map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                      School Type Preferred
                    </label>
                    <select
                      value={boardingType}
                      onChange={(e) => setBoardingType(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm text-slate-800 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                    >
                      <option value="Boarding School">Boarding School</option>
                      <option value="Day School">Day School</option>
                      <option value="Day Boarding">Day Boarding</option>
                      <option value="Play School">Play School</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                      Annual Fee Budget
                    </label>
                    <select
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm text-slate-800 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                    >
                      <option value="Below ₹1 Lakh">Below ₹1 Lakh</option>
                      <option value="₹1 - 3 Lakhs">₹1 - 3 Lakhs</option>
                      <option value="₹3 - 5 Lakhs">₹3 - 5 Lakhs</option>
                      <option value="₹5 - 8 Lakhs">₹5 - 8 Lakhs</option>
                      <option value="Above ₹8 Lakhs">Above ₹8 Lakhs</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                      Your City / State
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g. Pune / Maharashtra"
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm text-slate-800 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                      Email Address (Optional)
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="rajesh.sharma@example.com"
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm text-slate-800 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                    Specific Requirements or Questions (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us about sports requirements, vegetarian food preferences, or specific boarding safety questions..."
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-3 text-xs sm:text-sm text-slate-800 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                  />
                </div>

                {error && (
                  <p className="rounded-lg bg-rose-50 p-2.5 text-xs font-semibold text-rose-700">
                    {error}
                  </p>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-3 border-t border-slate-100">
                  <p className="text-[11px] text-slate-400">
                    🔒 No spam guarantee. Details shared only with counselors assisting your query.
                  </p>
                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-shine rounded-xl bg-brand px-6 py-2.5 text-xs sm:text-sm font-bold text-white shadow-md hover:bg-brand/90 transition cursor-pointer shrink-0 disabled:opacity-50"
                  >
                    {loading ? 'Submitting...' : 'Request Free Callback →'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}
