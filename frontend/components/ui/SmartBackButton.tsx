'use client'

import { useRouter } from 'next/navigation'

/**
 * Compact, reliable inline Back button.
 * Goes back in browser history when the user navigated from within this site;
 * falls back to `fallbackHref` (default "/home") when opened directly in a new tab so it ALWAYS works.
 */
export default function SmartBackButton({
  fallbackHref = '/home',
  variant = 'light',
  className = '',
}: Readonly<{
  fallbackHref?: string
  variant?: 'light' | 'dark'
  className?: string
}>) {
  const router = useRouter()

  const handleBack = () => {
    if (typeof window !== 'undefined') {
      const sameOriginReferrer =
        Boolean(document.referrer) &&
        document.referrer.startsWith(window.location.origin)
      if (sameOriginReferrer && window.history.length > 1) {
        router.back()
        return
      }
    }
    router.push(fallbackHref)
  }

  const tone =
    variant === 'dark'
      ? 'border-white/25 bg-white/10 text-white hover:bg-white/20 backdrop-blur-xs'
      : 'border-slate-200 bg-white text-[#0e1f4d] hover:border-[#3441d6] hover:text-[#3441d6]'

  return (
    <button
      type="button"
      onClick={handleBack}
      aria-label="Go back"
      className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] sm:text-xs font-bold transition cursor-pointer ${tone} ${className}`}
    >
      ← Back
    </button>
  )
}
