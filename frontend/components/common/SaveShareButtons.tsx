'use client'

import { useState, useEffect, useCallback } from 'react'
import { parentApi } from '@/lib/parent-api'
import { triggerGlobalToast } from './GlobalToast'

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
  const [animatingSave, setAnimatingSave] = useState(false)
  const [copied, setCopied] = useState(false)
  const [loading, setLoading] = useState(false)

  const numSchoolId = schoolId ? Number(schoolId) : null

  // Check saved state from localStorage or parentApi
  useEffect(() => {
    if (!numSchoolId) return

    // 1. Check local storage cache
    try {
      const local = JSON.parse(localStorage.getItem('gurukul_saved_schools_cache') || '[]')
      if (Array.isArray(local) && local.includes(numSchoolId)) {
        setSaved(true)
      }
    } catch {}

    // 2. Sync with parentApi
    parentApi
      .getSaved()
      .then((res) => {
        const list = res?.data?.saved || []
        const match = list.find((s) => Number(s.schoolId) === numSchoolId)
        if (match) {
          setSaved(true)
          setSavedId(match.id)
        }
      })
      .catch(() => null)
  }, [numSchoolId])

  // Listen for sync events across cards on the same page
  useEffect(() => {
    if (!numSchoolId) return
    const handleSync = (e: Event) => {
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
      if (loading) return

      // Trigger pop animation immediately
      setAnimatingSave(true)
      setTimeout(() => setAnimatingSave(false), 600)

      const nextSaved = !saved
      setSaved(nextSaved)
      onSavedChange?.(nextSaved)

      // Update local storage cache
      if (numSchoolId) {
        try {
          const local: number[] = JSON.parse(localStorage.getItem('gurukul_saved_schools_cache') || '[]')
          const updated = nextSaved ? Array.from(new Set([...local, numSchoolId])) : local.filter((id) => id !== numSchoolId)
          localStorage.setItem('gurukul_saved_schools_cache', JSON.stringify(updated))
          window.dispatchEvent(
            new CustomEvent('gurukul_saved_updated', {
              detail: { schoolId: numSchoolId, saved: nextSaved },
            })
          )
        } catch {}
      }

      // Backend sync
      if (numSchoolId) {
        setLoading(true)
        try {
          if (nextSaved) {
            const res = await parentApi.saveSchool(numSchoolId)
            if (res?.data?.savedId) setSavedId(res.data.savedId)
            triggerGlobalToast({
              type: 'success',
              title: 'Saved to Shortlist ❤️',
              description: `${schoolName} has been saved to your student panel shortlist.`,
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
            triggerGlobalToast({
              type: 'info',
              title: 'Removed from Shortlist',
              description: `${schoolName} has been removed from your saved schools.`,
            })
          }
        } catch {
          // Keep local state active even if offline / not logged in
          triggerGlobalToast({
            type: 'info',
            title: nextSaved ? 'Shortlisted locally ❤️' : 'Removed',
            description: nextSaved
              ? 'Log in to sync your shortlisted schools across devices.'
              : undefined,
          })
        } finally {
          setLoading(false)
        }
      }
    },
    [saved, savedId, numSchoolId, schoolName, loading, onSavedChange]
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
          triggerGlobalToast({
            type: 'success',
            title: 'Shared successfully!',
          })
          return
        } catch {
          // Closed share sheet, fallback to clipboard
        }
      }

      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        try {
          await navigator.clipboard.writeText(shareUrl)
          triggerGlobalToast({
            type: 'success',
            title: 'Link Copied to Clipboard! 🔗',
            description: `Share link for ${schoolName} is ready to paste.`,
          })
        } catch {
          triggerGlobalToast({
            type: 'info',
            title: 'Share link ready',
            description: shareUrl,
          })
        }
      }
    },
    [url, schoolName, schoolCity]
  )

  // Sizing definitions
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

  // Styling variants
  const baseBtnClass =
    'relative grid place-items-center rounded-full transition-all duration-300 transform active:scale-90 cursor-pointer focus:outline-hidden select-none'

  const variantStyles = {
    // Semi-transparent frosted glass for cards
    card: 'border border-white/30 bg-slate-950/65 text-white hover:bg-slate-900/90 hover:border-white/50 shadow-md backdrop-blur-md',
    // Ultra frosted glass for hero sections
    hero: 'border border-white/25 bg-white/10 text-white hover:bg-white/20 hover:border-white/40 shadow-xs backdrop-blur-md',
    // Solid light background
    glass: 'border border-slate-200/80 bg-white/90 text-slate-700 hover:bg-white hover:text-blue-600 shadow-sm backdrop-blur-xs',
    // Minimal borderless
    minimal: 'text-white hover:bg-white/20',
  }[variant]

  return (
    <div
      className={`inline-flex items-center gap-1.5 sm:gap-2 z-10 ${className}`}
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
      }}
    >
      {/* 1. ANIMATED SAVE (HEART) ICON BUTTON */}
      <button
        type="button"
        onClick={handleSave}
        disabled={loading}
        aria-label={saved ? 'Remove school from shortlist' : 'Save school to shortlist'}
        title={saved ? 'Saved to shortlist' : 'Save to shortlist'}
        className={`${baseBtnClass} ${sizeClasses} ${variantStyles} ${
          saved
            ? 'border-rose-400/80 bg-rose-500/20 text-rose-400 hover:bg-rose-500/30'
            : ''
        } ${animatingSave ? 'scale-125' : 'scale-100'}`}
      >
        {/* Ripple ping effect when clicked */}
        {animatingSave && (
          <span className="absolute inset-0 rounded-full bg-rose-500/40 animate-ping pointer-events-none" />
        )}

        <svg
          className={`${iconSizes} transition-transform duration-300 ${
            animatingSave ? 'scale-125' : 'scale-100'
          } ${saved ? 'fill-rose-500 text-rose-500 drop-shadow-[0_0_8px_rgba(244,63,94,0.6)]' : 'fill-none stroke-current'}`}
          viewBox="0 0 24 24"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
        </svg>
      </button>

      {/* 2. ANIMATED SHARE ICON BUTTON */}
      <button
        type="button"
        onClick={handleShare}
        aria-label="Share school link"
        title={copied ? 'Link Copied!' : 'Share school link'}
        className={`${baseBtnClass} ${sizeClasses} ${variantStyles} ${
          copied
            ? 'border-emerald-400/80 bg-emerald-500/30 text-emerald-300 scale-110 shadow-[0_0_12px_rgba(52,211,153,0.5)]'
            : 'hover:text-[#38bdf8]'
        }`}
      >
        {copied ? (
          /* Animated checkmark when clicked */
          <svg
            className={`${iconSizes} text-emerald-300 animate-in zoom-in duration-200 stroke-current`}
            viewBox="0 0 24 24"
            fill="none"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        ) : (
          /* Modern Share Network Icon */
          <svg
            className={`${iconSizes} stroke-current fill-none transition-transform duration-200 active:rotate-12`}
            viewBox="0 0 24 24"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="18" cy="5" r="3" />
            <circle cx="6" cy="12" r="3" />
            <circle cx="18" cy="19" r="3" />
            <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
            <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
          </svg>
        )}
      </button>
    </div>
  )
}
