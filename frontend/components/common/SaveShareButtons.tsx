'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { api } from '@/lib/admin-api'
import { parentApi } from '@/lib/parent-api'
import { triggerGlobalToast } from './GlobalToast'

interface SavedCacheEntry {
  at: number
  authenticated: boolean
  bySchool: Map<number, string>
}

let _savedCache: SavedCacheEntry | null = null
let _savedInFlight: Promise<SavedCacheEntry> | null = null

export function resetSavedSnapshotCache() {
  _savedCache = null
}

export async function getSavedSnapshot(): Promise<SavedCacheEntry> {
  if (_savedCache && Date.now() - _savedCache.at < 15_000) {
    return _savedCache
  }
  if (_savedInFlight) return _savedInFlight
  _savedInFlight = (async () => {
    try {
      const me = await api<{ data: { id?: string } | null }>('/auth/me').catch(() => ({ data: null }))
      if (!me?.data) {
        _savedCache = { at: Date.now(), authenticated: false, bySchool: new Map() }
        return _savedCache
      }
      const res = await parentApi.getSaved()
      const map = new Map<number, string>()
      for (const item of res?.data?.saved || []) {
        map.set(Number(item.schoolId), item.id)
      }
      _savedCache = { at: Date.now(), authenticated: true, bySchool: map }
      return _savedCache
    } catch {
      _savedCache = { at: Date.now(), authenticated: false, bySchool: new Map() }
      return _savedCache
    } finally {
      _savedInFlight = null
    }
  })()
  return _savedInFlight
}

export interface SaveShareButtonsProps {
  schoolId?: number | string | undefined
  schoolName: string
  schoolCity?: string | undefined
  url?: string | undefined
  variant?: 'glass' | 'card' | 'hero' | 'minimal' | undefined
  size?: 'sm' | 'md' | 'lg' | undefined
  initialSaved?: boolean | undefined
  onSavedChange?: ((saved: boolean) => void) | undefined
  className?: string | undefined
}

export default function SaveShareButtons({
  schoolId,
  schoolName,
  schoolCity,
  url,
  variant = 'card',
  size = 'sm',
  initialSaved = false,
  onSavedChange,
  className = '',
}: Readonly<SaveShareButtonsProps>) {
  const [saved, setSaved] = useState(initialSaved)
  const [savedId, setSavedId] = useState<string | null>(null)
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false)
  const [showAuthPrompt, setShowAuthPrompt] = useState(false)
  const [animatingSave, setAnimatingSave] = useState(false)
  const [copied, setCopied] = useState(false)
  const [loading, setLoading] = useState(false)

  const numSchoolId = schoolId ? Number(schoolId) : null

  // Sync saved state from single shared authenticated backend snapshot (0 requests per extra card)
  useEffect(() => {
    if (!numSchoolId) return
    let alive = true
    getSavedSnapshot().then((snap) => {
      if (!alive) return
      setIsAuthenticated(snap.authenticated)
      const matchedId = snap.bySchool.get(numSchoolId) || null
      setSaved(Boolean(matchedId))
      setSavedId(matchedId)
    })
    return () => {
      alive = false
    }
  }, [numSchoolId])

  useEffect(() => {
    if (!numSchoolId) return
    const handleSync = (e: Event) => {
      resetSavedSnapshotCache()
      const custom = e as CustomEvent<{ schoolId: number; saved: boolean }>
      if (custom.detail?.schoolId === numSchoolId) {
        setSaved(custom.detail.saved)
      }
    }
    window.addEventListener('gurukul_saved_updated', handleSync)
    return () => window.removeEventListener('gurukul_saved_updated', handleSync)
  }, [numSchoolId])

  const handleSave = useCallback(
    async (e: React.MouseEvent) => {
      e.preventDefault()
      e.stopPropagation()
      if (loading || !numSchoolId) return

      // Enforce login for saving favourites — show clear modal prompt for guests
      if (!isAuthenticated) {
        setShowAuthPrompt(true)
        return
      }

      setAnimatingSave(true)
      setTimeout(() => setAnimatingSave(false), 500)

      const nextSaved = !saved
      setLoading(true)
      try {
        if (nextSaved) {
          const res = await parentApi.saveSchool(numSchoolId)
          setSaved(true)
          if (res?.data?.savedId) setSavedId(res.data.savedId)
          onSavedChange?.(true)
          window.dispatchEvent(
            new CustomEvent('gurukul_saved_updated', {
              detail: { schoolId: numSchoolId, saved: true },
            })
          )
          triggerGlobalToast({
            type: 'success',
            title: 'Saved to Favourites ❤️',
            description: `${schoolName} has been added to your saved schools.`,
          })
        } else {
          if (savedId) {
            await parentApi.removeSaved(savedId)
            setSavedId(null)
          } else {
            const res = await parentApi.getSaved().catch(() => null)
            const match = res?.data?.saved?.find((s) => Number(s.schoolId) === numSchoolId)
            if (match) await parentApi.removeSaved(match.id)
          }
          setSaved(false)
          onSavedChange?.(false)
          window.dispatchEvent(
            new CustomEvent('gurukul_saved_updated', {
              detail: { schoolId: numSchoolId, saved: false },
            })
          )
          triggerGlobalToast({
            type: 'info',
            title: 'Removed from Favourites',
            description: `${schoolName} has been removed from your saved schools.`,
          })
        }
      } catch {
        // Backend rejected with 401 or session expired -> prompt login cleanly
        setIsAuthenticated(false)
        setSaved(false)
        setShowAuthPrompt(true)
      } finally {
        setLoading(false)
      }
    },
    [saved, savedId, isAuthenticated, numSchoolId, schoolName, loading, onSavedChange]
  )

  const handleShare = useCallback(
    async (e: React.MouseEvent) => {
      e.preventDefault()
      e.stopPropagation()
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)

      const shareUrl =
        url || (typeof window !== 'undefined' ? window.location.href : 'https://gurukulgateway.com')
      const shareTitle = `${schoolName}${schoolCity ? ` - ${schoolCity}` : ''} | GurukulGateway`

      if (typeof navigator !== 'undefined' && navigator.share) {
        try {
          await navigator.share({
            title: shareTitle,
            text: `Explore admissions, fees, and campus profile for ${schoolName} on GurukulGateway:`,
            url: shareUrl,
          })
          return
        } catch {}
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        try {
          await navigator.clipboard.writeText(shareUrl)
        } catch {}
      }
    },
    [url, schoolName, schoolCity]
  )

  const sizeClasses = {
    sm: 'h-8 w-8 min-w-8 text-xs',
    md: 'h-9 w-9 min-w-9 text-sm',
    lg: 'h-10 w-10 min-w-10 text-base',
  }[size]

  const iconSizes = {
    sm: 'h-4 w-4',
    md: 'h-4.5 w-4.5',
    lg: 'h-5 w-5',
  }[size]

  const baseBtnClass =
    'relative grid place-items-center rounded-full transition-all duration-300 transform active:scale-90 cursor-pointer focus:outline-hidden select-none'

  const variantStyles = {
    glass: 'bg-slate-100/90 hover:bg-slate-200/90 text-slate-600 border border-slate-200/80 shadow-2xs',
    card: 'bg-white/95 hover:bg-white text-slate-700 border border-slate-200/70 shadow-sm',
    hero: 'bg-white/15 hover:bg-white/25 text-white border border-white/25 backdrop-blur-md',
    minimal: 'bg-transparent hover:bg-slate-100 text-slate-600',
  }[variant]

  const currentNext =
    typeof window !== 'undefined'
      ? encodeURIComponent(window.location.pathname + window.location.search)
      : encodeURIComponent('/explore-schools')

  return (
    <>
      <div className={`inline-flex items-center gap-1.5 ${className}`}>
        <button
          type="button"
          onClick={handleSave}
          disabled={loading}
          aria-label={saved ? 'Remove from favourites' : 'Save to favourites'}
          title={isAuthenticated ? (saved ? 'Saved in Favourites' : 'Save to Favourites') : 'Log in to save favourites'}
          className={`${baseBtnClass} ${sizeClasses} ${variantStyles} ${
            saved ? '!text-rose-600 !border-rose-200 !bg-rose-50' : ''
          } ${animatingSave ? 'scale-110' : ''}`}
        >
          <svg
            className={iconSizes}
            viewBox="0 0 24 24"
            fill={saved ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
          </svg>
        </button>

        <button
          type="button"
          onClick={handleShare}
          aria-label="Share school"
          title={copied ? 'Link copied!' : 'Share school'}
          className={`${baseBtnClass} ${sizeClasses} ${variantStyles}`}
        >
          {copied ? (
            <span className="text-[10px] font-black text-emerald-600">✓</span>
          ) : (
            <svg className={iconSizes} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="18" cy="5" r="3" />
              <circle cx="6" cy="12" r="3" />
              <circle cx="18" cy="19" r="3" />
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
              <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
            </svg>
          )}
        </button>
      </div>

      {/* Guest Favourite Auth Prompt Modal */}
      {showAuthPrompt && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            setShowAuthPrompt(false)
          }}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-4 text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="grid h-10 w-10 place-items-center rounded-2xl bg-rose-50 text-rose-600 text-lg">
                  ❤️
                </span>
                <div>
                  <h3 className="text-base font-black text-slate-900">Save to Favourites</h3>
                  <p className="text-[11px] font-semibold text-slate-500">{schoolName}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAuthPrompt(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <p className="text-sm text-slate-700 leading-relaxed font-medium">
              Please log in or create an account to save schools to your favourites.
            </p>
            <p className="text-xs text-slate-500">
              You can compare schools anytime without an account — logging in unlocks your permanent shortlist, enquiry tracking, and admission deadline reminders.
            </p>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowAuthPrompt(false)}
                className="rounded-xl px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Continue Browsing
              </button>
              <Link
                href={`/register?next=${currentNext}`}
                onClick={() => setShowAuthPrompt(false)}
                className="rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 px-4 py-2 text-xs font-bold text-blue-700 transition"
              >
                Register
              </Link>
              <Link
                href={`/login?next=${currentNext}`}
                onClick={() => setShowAuthPrompt(false)}
                className="rounded-xl bg-blue-600 hover:bg-blue-700 px-5 py-2 text-xs font-bold text-white shadow-sm transition"
              >
                Login
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
