'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const STORAGE_KEY = 'gg_welcome_seen_until'
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000

/**
 * First-visit welcome prompt for logged-out visitors.
 * Appears ~2 seconds after page load.
 * Desktop: centered dialog.
 * Mobile: bottom sheet.
 * Closable with Esc or "Continue browsing".
 * Remembers the decision in browser storage for 7 days.
 * Suppressed on login/register/admin/owner pages.
 */
export default function FirstVisitWelcome() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    // Suppress on auth and dashboard routes
    const isAuthOrAdmin =
      pathname.startsWith('/login') ||
      pathname.startsWith('/register') ||
      pathname.startsWith('/school/register') ||
      pathname.startsWith('/owner') ||
      pathname.startsWith('/super-admin')

    if (isAuthOrAdmin) return

    // Check if visitor already made a choice in the last 7 days
    try {
      const until = localStorage.getItem(STORAGE_KEY)
      if (until && Number(until) > Date.now()) {
        return
      }
    } catch {
      // Storage access blocked or restricted
    }

    const timer = setTimeout(() => {
      setOpen(true)
    }, 2000)

    return () => clearTimeout(timer)
  }, [pathname])

  // Esc key closes prompt
  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        dismiss()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  function dismiss() {
    setOpen(false)
    try {
      localStorage.setItem(STORAGE_KEY, String(Date.now() + SEVEN_DAYS_MS))
    } catch {
      // Ignore storage errors
    }
  }

  if (!open) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center sm:justify-center bg-black/40 backdrop-blur-xs transition-opacity duration-300 p-0 sm:p-4"
    >
      <div
        className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 animate-in fade-in slide-in-from-bottom-6 sm:slide-in-from-bottom-2 duration-300"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="grid size-10 place-items-center rounded-xl bg-blue-50 text-blue-700 font-black text-lg">
              G
            </span>
            <div>
              <h2 id="welcome-title" className="text-lg font-bold text-navy">
                Welcome to GurukulGateway
              </h2>
              <p className="text-xs text-slate-500">India&apos;s Trusted School Discovery Platform</p>
            </div>
          </div>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
          >
            ✕
          </button>
        </div>

        <p className="mt-3.5 text-xs text-slate-600 leading-relaxed">
          Find, compare, and connect with top CBSE, ICSE, Boarding, and Day schools across India. How would you like to get started?
        </p>

        <div className="mt-5 space-y-2.5">
          <Link
            href="/register"
            onClick={dismiss}
            className="flex items-center justify-between w-full rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-brand/95 transition"
          >
            <span>Register as Parent</span>
            <span className="text-xs opacity-80">Search & Apply →</span>
          </Link>

          <Link
            href="/school/register"
            onClick={dismiss}
            className="flex items-center justify-between w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-navy hover:bg-slate-100 transition"
          >
            <span>Register as School Owner</span>
            <span className="text-xs text-slate-500">List Your School →</span>
          </Link>

          <div className="flex items-center justify-between pt-1">
            <Link
              href="/login"
              onClick={dismiss}
              className="text-xs font-semibold text-brand hover:underline"
            >
              Already have an account? Sign In
            </Link>

            <button
              type="button"
              onClick={dismiss}
              className="text-xs font-medium text-slate-500 hover:text-slate-800 transition"
            >
              Continue browsing
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
