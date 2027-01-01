'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { DEFAULT_REGISTER_PROMPT, fetchPortalStore, getRegisterPromptConfig, type RegisterPromptConfig } from '@/lib/site-settings-store'
import { api } from '@/lib/admin-api'

const DISMISSED_KEY = 'gg_visitor_prompt_dismissed_v1'

export default function RegisterPrompt() {
  const [config, setConfig] = useState<RegisterPromptConfig | null>(null)
  const [visible, setVisible] = useState(false)
  const [parentName, setParentName] = useState('')
  const [phone, setPhone] = useState('')
  const [studentClass, setStudentClass] = useState('Class 6')
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [submitErr, setSubmitErr] = useState<string | null>(null)

  useEffect(() => {
    // Check if dismissed in this session
    try {
      if (sessionStorage.getItem(DISMISSED_KEY) === 'true') {
        return
      }
    } catch {}

    let active = true
    const fallbackCfg = getRegisterPromptConfig()
    setConfig(fallbackCfg)
    fetchPortalStore('register_prompt', DEFAULT_REGISTER_PROMPT).then((remote) => {
      if (active) setConfig(remote)
    }).catch(() => {})

    if (!fallbackCfg.enabled) return () => { active = false }

    let shown = false
    const tryShow = () => {
      if (shown) return
      // Only show once visitor scrolls past the hero search bar so it never obscures hero controls
      if (typeof window !== 'undefined' && window.scrollY > 360) {
        shown = true
        setVisible(true)
      }
    }
    const timer = setTimeout(tryShow, (fallbackCfg.delaySeconds || 5) * 1000)
    const onScroll = () => {
      if (!shown && window.scrollY > 420) {
        tryShow()
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      active = false
      clearTimeout(timer)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  const dismiss = () => {
    setVisible(false)
    try {
      sessionStorage.setItem(DISMISSED_KEY, 'true')
    } catch {}
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!phone || !parentName) return
    setLoading(true)
    setSubmitErr(null)

    try {
      await api('/leads/submit', 'POST', {
        parent_name: parentName,
        phone,
        class_seeking: studentClass,
        source: 'Visitor Prompt Modal',
        message: 'Prompt lead: requested callback for school admissions counselling',
      })
      setSubmitted(true)
      setTimeout(() => {
        dismiss()
      }, 3500)
    } catch (e: unknown) {
      setSubmitErr(e instanceof Error ? e.message : 'Unable to send request right now. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (!visible || !config || !config.enabled) return null

  return (
    <aside
      aria-label="Admissions counselling invitation"
      className="fixed bottom-5 left-5 sm:left-6 z-40 max-w-[360px] w-[calc(100vw-6rem)] sm:w-[360px] animate-in fade-in duration-200 shadow-2xl"
    >
      <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_12px_36px_rgba(14,34,80,.16)]">
        {/* Dismiss Button */}
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss prompt"
          className="absolute right-3 top-3 grid h-7 w-7 place-items-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 text-sm font-bold cursor-pointer"
        >
          <span className="sr-only">Close</span>
        </button>
        {submitErr && (
          <p className="mb-2 rounded-lg bg-rose-50 px-3 py-1.5 text-[11px] font-medium text-rose-700" role="alert">
            {submitErr}
          </p>
        )}

        {submitted ? (
          <div className="py-4 text-center">
            <span className="text-3xl">🎉</span>
            <h4 className="mt-2 text-base font-bold text-[#0e1f4d]">Thank you!</h4>
            <p className="mt-1 text-xs text-slate-600">
              An admissions advisor will connect with you at <b>{phone}</b> shortly.
            </p>
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-blue-50 text-base">
                🎓
              </span>
              <div>
                <h4 className="text-sm font-extrabold text-[#0e1f4d] leading-tight">
                  {config.heading}
                </h4>
                <p className="text-[11px] text-slate-500">{config.subheading}</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-3.5 space-y-2.5">
              <div>
                <input
                  type="text"
                  required
                  placeholder="Your Name (Parent / Guardian)"
                  value={parentName}
                  onChange={(e) => setParentName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-slate-50/50 px-3 py-2 text-xs text-slate-800 outline-none focus:bg-white focus:border-brand"
                />
              </div>

              <div className="flex gap-2">
                <input
                  type="tel"
                  required
                  placeholder="Mobile Number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-3/5 rounded-lg border border-slate-300 bg-slate-50/50 px-3 py-2 text-xs text-slate-800 outline-none focus:bg-white focus:border-brand"
                />
                <select
                  aria-label="Class applying for"
                  value={studentClass}
                  onChange={(e) => setStudentClass(e.target.value)}
                  className="w-2/5 rounded-lg border border-slate-300 bg-slate-50/50 px-2 py-2 text-xs text-slate-800 outline-none focus:bg-white focus:border-brand"
                >
                  {['Nursery', 'Class 1', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 11'].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="submit"
                  disabled={loading}
                  className="btn-shine flex-1 rounded-lg bg-brand py-2 text-xs font-bold text-white hover:bg-brand/90 transition shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {loading ? 'Submitting...' : config.primaryBtnText}
                </button>
                <button
                  type="button"
                  onClick={dismiss}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  {config.secondaryBtnText}
                </button>
              </div>
            </form>

            <div className="mt-2.5 flex items-center justify-between text-[10px] text-slate-400 border-t border-slate-100 pt-2">
              <span>🔒 100% Free & Confidential</span>
              <Link href="/counselling" className="text-brand hover:underline font-semibold">
                Full Form →
              </Link>
            </div>
          </div>
        )}
      </div>
    </aside>
  )
}
