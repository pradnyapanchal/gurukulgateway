'use client'

import React, { createContext, useContext, useState, useEffect, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import type { ListedSchool } from '@/components/schools/types'
import { api } from '@/lib/admin-api'
import { parentApi } from '@/lib/parent-api'
import EnquiryModal from '@/components/common/EnquiryModal'

interface AdmissionsModalContextType {
  openApply: () => void
  closeApply: () => void
  openCounselling: () => void
  closeCounselling: () => void
  openEnquiry: (initialClass?: string) => void
  closeEnquiry: () => void
  enquiryOpen: boolean
}

const AdmissionsModalContext = createContext<AdmissionsModalContextType>({
  openApply: () => {},
  closeApply: () => {},
  openCounselling: () => {},
  closeCounselling: () => {},
  openEnquiry: () => {},
  closeEnquiry: () => {},
  enquiryOpen: false,
})

export const useAdmissionsModal = () => useContext(AdmissionsModalContext)

const CLASSES = [
  'Playgroup',
  'Nursery',
  'LKG',
  'UKG',
  'Class 1',
  'Class 2',
  'Class 3',
  'Class 4',
  'Class 5',
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
  'Class 11',
  'Class 12',
]

const BOARDS = ['CBSE', 'ICSE', 'IB', 'Cambridge (IGCSE)', 'State Board', 'Any / Open']

export function AdmissionsModalProvider({
  school,
  children,
}: {
  school: ListedSchool
  children: ReactNode
}) {
  const router = useRouter()
  const [applyOpen, setApplyOpen] = useState(false)
  const [counselOpen, setCounselOpen] = useState(false)
  const [enquiryOpen, setEnquiryOpen] = useState(false)
  const [enquiryClass, setEnquiryClass] = useState('Class 1')

  useEffect(() => {
    if (typeof window === 'undefined') return
    const sp = new URLSearchParams(window.location.search)
    if (sp.get('counselling') === '1' || window.location.hash === '#counselling') {
      setCounselDone(false)
      setCounselError('')
      setCounselOpen(true)
    }
  }, [school.id])

  const openEnquiry = (initialClass?: string) => {
    if (initialClass) setEnquiryClass(initialClass)
    setEnquiryOpen(true)
  }
  const closeEnquiry = () => setEnquiryOpen(false)

  // Student / Parent Apply & Registration state
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [parentName, setParentName] = useState('')
  const [parentEmail, setParentEmail] = useState('')
  const [parentPhone, setParentPhone] = useState('')
  const [childName, setChildName] = useState('')
  const [applyingClass, setApplyingClass] = useState('Class 1')
  const [password, setPassword] = useState('Gurukul@2026')
  const [addToFavorites, setAddToFavorites] = useState(true)
  const [applyBusy, setApplyBusy] = useState(false)
  const [applyMsg, setApplyMsg] = useState<{ ok: boolean; text: string } | null>(null)

  // Detect logged in parent session and pre-fill / lock information
  useEffect(() => {
    let active = true

    // 1. Check quick local storage cache
    try {
      const stored = localStorage.getItem('gurukul_parent_user')
      if (stored) {
        const u = JSON.parse(stored)
        if (u && (u.email || u.name)) {
          setIsLoggedIn(true)
          if (u.name) setParentName(u.name)
          if (u.email) setParentEmail(u.email)
          if (u.phone) setParentPhone(u.phone)
          if (u.childName) setChildName(u.childName)
          if (u.classApplying) setApplyingClass(u.classApplying)
          // Also set counselling defaults
          if (u.name) setCounselParent(u.name)
          if (u.email) setCounselEmail(u.email)
          if (u.phone) setCounselPhone(u.phone)
          if (u.childName) setCounselStudent(u.childName)
        }
      }
    } catch {}

    // 2. Fetch authenticated user from backend
    api<{ data: any }>('/auth/me')
      .then((meRes) => {
        if (!active) return
        const u = meRes?.data
        if (u && u.email) {
          setIsLoggedIn(true)
          const fullName = `${u.first_name || ''} ${u.last_name || ''}`.trim() || u.email
          setParentName(fullName)
          setParentEmail(u.email)
          if (u.phone) setParentPhone(u.phone)
          setCounselParent(fullName)
          setCounselEmail(u.email)
          if (u.phone) setCounselPhone(u.phone)
          if ((u as any).city) setCounselCity((u as any).city)
          else if ((u as any).location) setCounselCity((u as any).location)

          // Also fetch children profile if available
          parentApi
            .getChildren()
            .then((chRes) => {
              if (!active) return
              const activeId = chRes?.data?.activeChildId
              const children = chRes?.data?.children || []
              const activeChild = children.find((c) => c.id === activeId) || children[0]
              if (activeChild) {
                if (activeChild.name) {
                  setChildName(activeChild.name)
                  setCounselStudent(activeChild.name)
                }
                if (activeChild.classApplying) {
                  setApplyingClass(activeChild.classApplying)
                  setCounselClass(activeChild.classApplying)
                }
              }
            })
            .catch(() => null)
        }
      })
      .catch(() => {
        // Fallback to parentApi profile
        parentApi
          .getProfile()
          .then((pRes) => {
            if (!active) return
            const u = pRes?.data?.user
            if (u && u.email) {
              setIsLoggedIn(true)
              const fullName = `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email
              setParentName(fullName)
              setParentEmail(u.email)
              if (u.phone) setParentPhone(u.phone)
              setCounselParent(fullName)
              setCounselEmail(u.email)
              if (u.phone) setCounselPhone(u.phone)
              if ((u as any).city) setCounselCity((u as any).city)
              else if ((u as any).location) setCounselCity((u as any).location)
            }
          })
          .catch(() => {
            // Not logged in
          })
      })

    return () => {
      active = false
    }
  }, [applyOpen])

  // Counselling Form state
  const [counselParent, setCounselParent] = useState('')
  const [counselPhone, setCounselPhone] = useState('')
  const [counselEmail, setCounselEmail] = useState('')
  const [counselStudent, setCounselStudent] = useState('')
  const [counselClass, setCounselClass] = useState('Class 6')
  const [counselBoard, setCounselBoard] = useState(school.boards?.[0] || 'CBSE')
  const [counselCity, setCounselCity] = useState(
    typeof window !== 'undefined'
      ? localStorage.getItem('gurukul_user_city') || ''
      : ''
  )
  const [counselMessage, setCounselMessage] = useState('')
  const [counselBusy, setCounselBusy] = useState(false)
  const [counselDone, setCounselDone] = useState(false)
  const [counselError, setCounselError] = useState('')

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!parentName.trim() || !parentPhone.trim() || !parentEmail.trim()) {
      setApplyMsg({ ok: false, text: 'Please fill in your name, email, and contact number.' })
      return
    }
    if (!isLoggedIn && !password.trim()) {
      setApplyMsg({ ok: false, text: 'Please choose a portal password to complete registration.' })
      return
    }

    setApplyBusy(true)
    setApplyMsg(null)

    try {
      // 1. Submit lead intake - routes directly to school owner and super admin
      const res = await api<{
        success: boolean
        id?: string
        leadId?: string
        message?: string
        user?: { id: string; name: string; email: string; phone?: string }
      }>('/leads/submit', 'POST', {
        school_id: school.id,
        school_name: school.name,
        parent_name: parentName.trim(),
        email: parentEmail.trim().toLowerCase(),
        phone: parentPhone.trim(),
        student_name: childName.trim() || 'Student Applicant',
        class_seeking: applyingClass,
        password: password,
        source: 'enquiry',
        city: school.city,
        state: school.state,
        country: 'India',
        message: `Admission enquiry submitted for ${school.name} (Class: ${applyingClass}). Shortlist: ${addToFavorites}`,
      })

      // 2. Register / login parent session locally
      const parentUser = {
        id: res?.user?.id || `parent_${Date.now()}`,
        name: parentName.trim(),
        email: parentEmail.trim().toLowerCase(),
        phone: parentPhone.trim(),
        childName: childName.trim() || 'Student Applicant',
        classApplying: applyingClass,
      }
      localStorage.setItem('gurukul_parent_user', JSON.stringify(parentUser))
      setIsLoggedIn(true)

      // 3. Shortlist / favorite the school in saved schools
      if (addToFavorites) {
        const savedKey = 'gurukul_parent_saved'
        const existing = JSON.parse(localStorage.getItem(savedKey) || '[]')
        const alreadyIn = existing.some((b: any) => b.schoolId === school.id)
        if (!alreadyIn) {
          const item = {
            id: `s_${Date.now()}`,
            schoolId: school.id,
            schoolName: school.name,
            city: school.city,
            state: school.state,
            schoolType: school.type,
            board: school.boards?.[0] || 'CBSE',
            addedAt: new Date().toISOString(),
          }
          localStorage.setItem(savedKey, JSON.stringify([item, ...existing]))
        }
      }

      setApplyMsg({
        ok: true,
        text: res?.message || `Admission enquiry submitted for ${school.name}! Redirecting to your Student Portal...`,
      })

      setTimeout(() => {
        setApplyOpen(false)
        router.push('/account')
      }, 1200)
    } catch (err: any) {
      setApplyMsg({
        ok: false,
        text: err?.message || 'Could not submit enquiry. Please check your connection and try again.',
      })
    } finally {
      setApplyBusy(false)
    }
  }

  const handleCounselSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!counselParent.trim() || !counselPhone.trim()) {
      setCounselError('Parent name and phone number are required.')
      return
    }

    setCounselBusy(true)
    setCounselError('')

    try {
      const res = await api<{ success?: boolean; message?: string }>('/leads/submit', 'POST', {
        school_id: school.id,
        school_name: school.name,
        parent_name: counselParent.trim(),
        phone: counselPhone.trim(),
        email: counselEmail.trim() || undefined,
        student_name: counselStudent.trim() || undefined,
        class_seeking: counselClass,
        city: counselCity.trim() || undefined,
        boarding_type: school.type,
        source: 'counselling',
        message: `Board: ${counselBoard}. Notes: ${counselMessage || 'Requested free expert counselling session.'}`,
      })
      if (res && res.success === false) {
        setCounselError(res.message || 'Could not submit counselling request. Please check your details.')
        return
      }
      setCounselDone(true)
    } catch (err: any) {
      setCounselError(err?.message || 'Could not submit counselling request. Please try again.')
    } finally {
      setCounselBusy(false)
    }
  }

  return (
    <AdmissionsModalContext.Provider
      value={{
        openApply: () => {
          setApplyMsg(null)
          setApplyOpen(true)
        },
        closeApply: () => setApplyOpen(false),
        openCounselling: () => {
          setCounselDone(false)
          setCounselError('')
          setCounselOpen(true)
        },
        closeCounselling: () => setCounselOpen(false),
        openEnquiry,
        closeEnquiry,
        enquiryOpen,
      }}
    >
      {children}

      {/* 1. Student / Parent Apply & Portal Registration Modal */}
      {applyOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg rounded-3xl bg-white shadow-2xl overflow-hidden border border-slate-200">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-[#0e1f4d] via-[#162f75] to-[#2563eb] p-5 sm:p-6 text-white">
              <button
                type="button"
                onClick={() => setApplyOpen(false)}
                className="absolute top-4 right-4 grid size-8 place-items-center rounded-full bg-white/10 hover:bg-white/20 text-white transition text-sm cursor-pointer"
                aria-label="Close modal"
              >
                ✕
              </button>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/90 px-3 py-0.5 text-[11px] font-bold text-[#0e1f4d]">
                Student &amp; Parent Admission Portal
              </span>
              <h2 className="mt-2 text-lg sm:text-xl font-bold tracking-tight">
                Apply to {school.name}
              </h2>
              <p className="mt-1 text-xs text-white/80 leading-relaxed">
                Create your student/parent account to submit admission applications, shortlist and compare schools, track test slots, and receive dedicated counselling.
              </p>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 max-h-[75vh] overflow-y-auto space-y-4">
              {/* Logged in locked indicator vs unregistered registration notice */}
              {isLoggedIn ? (
                <div className="rounded-2xl border border-emerald-300 bg-emerald-50/90 p-3.5 text-xs text-emerald-950 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-2xs">
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-6 place-items-center rounded-full bg-emerald-600 text-white font-bold text-xs shrink-0">
                      🔒
                    </span>
                    <div>
                      <p className="font-bold">
                        Logged in as: {parentName || 'Verified Parent'} {parentEmail ? `(${parentEmail})` : ''}
                      </p>
                      <p className="text-[11px] text-emerald-700">
                        Information locked from your profile. Your enquiry is directly routed to {school.name} &amp; Super Admin.
                      </p>
                    </div>
                  </div>
                  <span className="self-start sm:self-center shrink-0 rounded-full bg-emerald-200/90 border border-emerald-300 px-2.5 py-0.5 text-[10px] font-bold text-emerald-900 uppercase tracking-wide">
                    Locked &amp; Verified
                  </span>
                </div>
              ) : (
                <div className="rounded-2xl border border-amber-300 bg-amber-50/90 p-3.5 text-xs text-amber-950 flex items-start gap-2.5 shadow-2xs">
                  <span className="text-base leading-none mt-0.5">⚠️</span>
                  <div className="space-y-0.5">
                    <p className="font-bold text-amber-950">Parent Registration Required Before Enquiry</p>
                    <p className="text-[11px] text-amber-800 leading-relaxed">
                      Please enter your details and choose a portal password below to register your account. Once registered, your profile will be locked for future enquiries and your request will be delivered immediately to <strong>{school.name}</strong>.
                    </p>
                  </div>
                </div>
              )}

              {applyMsg && (
                <div
                  className={`rounded-2xl p-3 text-xs font-semibold ${
                    applyMsg.ok
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-rose-50 text-rose-800 border border-rose-200'
                  }`}
                >
                  {applyMsg.text}
                </div>
              )}

              <form onSubmit={handleApplySubmit} className="space-y-3.5 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="flex items-center justify-between font-semibold text-slate-700 mb-1">
                      <span>Parent / Guardian Name *</span>
                      {isLoggedIn && (
                        <span className="text-[10px] text-emerald-800 font-bold bg-emerald-100 border border-emerald-200 px-1.5 py-0.2 rounded">
                          🔒 Locked
                        </span>
                      )}
                    </label>
                    <input
                      required
                      readOnly={isLoggedIn}
                      type="text"
                      placeholder="e.g. Ramesh Sharma"
                      value={parentName}
                      onChange={(e) => setParentName(e.target.value)}
                      className={`w-full rounded-xl border px-3 py-2 text-xs text-slate-900 focus:outline-hidden ${
                        isLoggedIn
                          ? 'bg-slate-100/90 border-slate-300 text-slate-700 cursor-not-allowed select-none font-medium'
                          : 'border-slate-300 focus:border-blue-600 bg-white'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="flex items-center justify-between font-semibold text-slate-700 mb-1">
                      <span>Mobile Number (WhatsApp) *</span>
                      {isLoggedIn && Boolean(parentPhone) && (
                        <span className="text-[10px] text-emerald-800 font-bold bg-emerald-100 border border-emerald-200 px-1.5 py-0.2 rounded">
                          🔒 Locked
                        </span>
                      )}
                    </label>
                    <input
                      required
                      readOnly={isLoggedIn && Boolean(parentPhone)}
                      type="tel"
                      placeholder="e.g. 9876543210"
                      value={parentPhone}
                      onChange={(e) => setParentPhone(e.target.value)}
                      className={`w-full rounded-xl border px-3 py-2 text-xs text-slate-900 focus:outline-hidden ${
                        isLoggedIn && Boolean(parentPhone)
                          ? 'bg-slate-100/90 border-slate-300 text-slate-700 cursor-not-allowed select-none font-medium'
                          : 'border-slate-300 focus:border-blue-600 bg-white'
                      }`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="flex items-center justify-between font-semibold text-slate-700 mb-1">
                      <span>Parent Email Address *</span>
                      {isLoggedIn && (
                        <span className="text-[10px] text-emerald-800 font-bold bg-emerald-100 border border-emerald-200 px-1.5 py-0.2 rounded">
                          🔒 Locked
                        </span>
                      )}
                    </label>
                    <input
                      required
                      readOnly={isLoggedIn}
                      type="email"
                      placeholder="parent@example.com"
                      value={parentEmail}
                      onChange={(e) => setParentEmail(e.target.value)}
                      className={`w-full rounded-xl border px-3 py-2 text-xs text-slate-900 focus:outline-hidden ${
                        isLoggedIn
                          ? 'bg-slate-100/90 border-slate-300 text-slate-700 cursor-not-allowed select-none font-medium'
                          : 'border-slate-300 focus:border-blue-600 bg-white'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="flex items-center justify-between font-semibold text-slate-700 mb-1">
                      <span>Student Full Name</span>
                      {isLoggedIn && Boolean(childName) && (
                        <span className="text-[10px] text-emerald-800 font-bold bg-emerald-100 border border-emerald-200 px-1.5 py-0.2 rounded">
                          🔒 Locked
                        </span>
                      )}
                    </label>
                    <input
                      readOnly={isLoggedIn && Boolean(childName)}
                      type="text"
                      placeholder="e.g. Aarav Sharma"
                      value={childName}
                      onChange={(e) => setChildName(e.target.value)}
                      className={`w-full rounded-xl border px-3 py-2 text-xs text-slate-900 focus:outline-hidden ${
                        isLoggedIn && Boolean(childName)
                          ? 'bg-slate-100/90 border-slate-300 text-slate-700 cursor-not-allowed select-none font-medium'
                          : 'border-slate-300 focus:border-blue-600 bg-white'
                      }`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Class Seeking Admission *
                    </label>
                    <select
                      value={applyingClass}
                      onChange={(e) => setApplyingClass(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 bg-white focus:border-blue-600 focus:outline-hidden"
                    >
                      {CLASSES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  {isLoggedIn ? (
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Account Authentication
                      </label>
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-2 text-xs text-emerald-900 flex items-center gap-2">
                        <span className="grid size-5 place-items-center rounded-full bg-emerald-600 text-white font-bold text-[10px] shrink-0">✓</span>
                        <span className="text-[11px] text-emerald-800 font-medium">
                          Active Parent Session. Password verified.
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Portal Password *
                      </label>
                      <input
                        required
                        type="password"
                        placeholder="Choose password for portal login"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-hidden bg-white"
                      />
                    </div>
                  )}
                </div>

                {/* Shortlist & Compare Checkbox */}
                <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3 flex items-start gap-2.5">
                  <input
                    id="fav-check"
                    type="checkbox"
                    checked={addToFavorites}
                    onChange={(e) => setAddToFavorites(e.target.checked)}
                    className="mt-0.5 rounded text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="fav-check" className="text-xs text-slate-700 cursor-pointer">
                    <strong>Shortlist {school.name} in my Student Panel</strong>
                    <span className="block text-[11px] text-slate-500">
                      Instantly adds this school to your compare shortlist and saved schools.
                    </span>
                  </label>
                </div>

                <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <button
                    type="submit"
                    disabled={applyBusy}
                    className="w-full sm:w-auto flex-1 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 py-3 px-5 text-center text-xs font-bold text-white shadow-md hover:from-blue-700 hover:to-indigo-700 transition cursor-pointer disabled:opacity-60"
                  >
                    {applyBusy
                      ? 'Submitting Enquiry…'
                      : isLoggedIn
                      ? 'Submit Admission Enquiry & Apply →'
                      : 'Complete Registration & Apply →'}
                  </button>
                  {isLoggedIn ? (
                    <button
                      type="button"
                      onClick={() => {
                        setApplyOpen(false)
                        router.push('/account')
                      }}
                      className="text-xs font-semibold text-blue-600 hover:text-blue-800 text-center"
                    >
                      Go to Student Portal ↗
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setApplyOpen(false)
                        const cur = typeof window !== 'undefined' ? window.location.pathname : '/explore-schools'
                        router.push(`/login?next=${encodeURIComponent(cur)}`)
                      }}
                      className="text-xs font-semibold text-slate-500 hover:text-blue-600 text-center"
                    >
                      Already have an account? Log in
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* 2. Free Admissions Counselling Modal */}
      {counselOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg rounded-3xl bg-white shadow-2xl overflow-hidden border border-slate-200">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-emerald-800 via-teal-800 to-emerald-600 p-5 sm:p-6 text-white">
              <button
                type="button"
                onClick={() => setCounselOpen(false)}
                className="absolute top-4 right-4 grid size-8 place-items-center rounded-full bg-white/10 hover:bg-white/20 text-white transition text-sm cursor-pointer"
                aria-label="Close modal"
              >
                ✕
              </button>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-300 px-3 py-0.5 text-[11px] font-bold text-emerald-950">
                💬 100% Free Expert Admissions Guidance
              </span>
              <h2 className="mt-2 text-lg sm:text-xl font-bold tracking-tight">
                Get Free Counselling for {school.name}
              </h2>
              <p className="mt-1 text-xs text-white/85 leading-relaxed">
                Connect directly with our senior educational advisors for seat vacancy, fee concessions, scholarship criteria, and entrance interview coaching.
              </p>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 max-h-[75vh] overflow-y-auto">
              {counselDone ? (
                <div className="py-8 text-center space-y-3">
                  <span className="grid size-14 place-items-center rounded-full bg-emerald-100 text-emerald-600 text-2xl mx-auto">
                    ✓
                  </span>
                  <h3 className="text-base font-bold text-navy">
                    Counselling Request Confirmed!
                  </h3>
                  <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
                    Thank you, <strong>{counselParent}</strong>. A dedicated senior admissions counselor specializing in <strong>{school.name}</strong> will contact you on <strong>{counselPhone}</strong> within 24 hours.
                  </p>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => setCounselOpen(false)}
                      className="rounded-xl bg-emerald-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 transition"
                    >
                      Close Window
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleCounselSubmit} className="space-y-3.5 text-xs">
                  {counselError && (
                    <div className="rounded-xl bg-rose-50 p-2.5 text-xs font-semibold text-rose-800 border border-rose-200">
                      {counselError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Parent / Guardian Name *
                      </label>
                      <input
                        required
                        type="text"
                        placeholder="e.g. Priya Patel"
                        value={counselParent}
                        onChange={(e) => setCounselParent(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-hidden"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Contact Phone (WhatsApp) *
                      </label>
                      <input
                        required
                        type="tel"
                        placeholder="e.g. 9876543210"
                        value={counselPhone}
                        onChange={(e) => setCounselPhone(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-hidden"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Email Address (Optional)
                      </label>
                      <input
                        type="email"
                        placeholder="parent@example.com"
                        value={counselEmail}
                        onChange={(e) => setCounselEmail(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-hidden"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Student Name
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Rohan Patel"
                        value={counselStudent}
                        onChange={(e) => setCounselStudent(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-hidden"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Class Seeking Admission
                      </label>
                      <select
                        value={counselClass}
                        onChange={(e) => setCounselClass(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 bg-white focus:border-emerald-600 focus:outline-hidden"
                      >
                        {CLASSES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Board Curriculum Preference
                      </label>
                      <select
                        value={counselBoard}
                        onChange={(e) => setCounselBoard(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 bg-white focus:border-emerald-600 focus:outline-hidden"
                      >
                        {BOARDS.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Current City / Location
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Mumbai, Pune, Bangalore"
                      value={counselCity}
                      onChange={(e) => setCounselCity(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Specific Questions or Guidance Required
                    </label>
                    <textarea
                      rows={2}
                      placeholder="e.g. Inquiring about hostel facilities, annual boarding fees, sports coaching, and admission test dates."
                      value={counselMessage}
                      onChange={(e) => setCounselMessage(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-emerald-600 focus:outline-hidden"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={counselBusy}
                    className="w-full rounded-xl bg-emerald-600 py-3 text-center text-xs font-bold text-white shadow-md hover:bg-emerald-700 transition cursor-pointer disabled:opacity-60"
                  >
                    {counselBusy ? 'Submitting Request…' : 'Book Free Expert Call →'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3. Direct School Admission Enquiry Modal */}
      <EnquiryModal
        isOpen={enquiryOpen}
        onClose={closeEnquiry}
        schoolId={Number(school.id)}
        schoolName={school.name}
        schoolCity={school.city}
        initialClass={enquiryClass}
      />
    </AdmissionsModalContext.Provider>
  )
}
