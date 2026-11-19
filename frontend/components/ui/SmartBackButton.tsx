'use client'

import { useRouter } from 'next/navigation'

/**
 * Compact, reliable inline Back button.
 * Seamlessly returns to the previous page in history (such as Student Portal or prior search filters).
 * Falls back to portal or fallbackHref only if opened directly with no history.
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
      const hasHistory = window.history.length > 1
      const isInternalReferrer = Boolean(document.referrer && document.referrer.includes(window.location.host))
      if (hasHistory || isInternalReferrer) {
        window.history.back()
        return
      }
      const portalReturn = sessionStorage.getItem('last_portal_path')
      if (portalReturn) {
        router.push(portalReturn)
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
      aria-label="Go back to previous page"
      className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] sm:text-xs font-bold transition cursor-pointer ${tone} ${className}`}
    >
      ← Back
    </button>
  )
}

export { SmartBackButton }

