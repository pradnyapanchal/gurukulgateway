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
      ? 'border-white/20 bg-white/10 text-white hover:bg-white/20 backdrop-blur-md shadow-xs hover:border-white/40'
      : 'border-slate-200/90 bg-white text-[#0e1f4d] hover:border-[#0e1f4d] hover:text-[#0e1f4d] shadow-xs hover:bg-slate-50'

  return (
    <button
      type="button"
      onClick={handleBack}
      aria-label="Go back to previous page"
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all duration-150 cursor-pointer active:scale-95 ${tone} ${className}`}
    >
      <span className="text-sm leading-none" aria-hidden="true">←</span>
      <span>Back</span>
    </button>
  )
}

export { SmartBackButton }

