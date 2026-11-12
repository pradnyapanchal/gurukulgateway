/** Shared loading pieces. Server-safe (no hooks), so they work in loading.tsx files too. */

export function Skeleton({ className = '' }: Readonly<{ className?: string }>) {
  return <div className={`gg-sk ${className}`} aria-hidden="true" />
}

/** Small spinner for buttons. Takes the button's text colour. */
export function Spinner({ className = '' }: Readonly<{ className?: string }>) {
  return <span className={`gg-spin ${className}`} role="status" aria-label="Loading" />
}

/** Branded loader: logo with an orbiting ring, plus shimmering placeholder blocks. */
export function PageLoader({ label = 'Getting things ready', minHeight = 'calc(100vh - 140px)', blocks = true }: Readonly<{ label?: string; minHeight?: string; blocks?: boolean }>) {
  return (
    <div className="gg-loader flex flex-col items-center justify-center gap-5 px-4 py-10" style={{ minHeight }} role="status" aria-live="polite">
      <div className="gg-orbit">
        <div className="gg-ring" /><div className="gg-arc" />
        <div className="gg-logo">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 9l9-5 9 5-9 5-9-5z" /><path d="M7 11.5V16c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5v-4.5M21 9v6" /></svg>
        </div>
      </div>
      <div className="text-center">
        <p className="text-base font-semibold text-[#0e1f4d]">GurukulGateway</p>
        <p className="mt-1 text-[0.82rem] text-slate-500">{label}<span className="gg-dot ml-1.5" /><span className="gg-dot" style={{ animationDelay: '0.2s' }} /><span className="gg-dot" style={{ animationDelay: '0.4s' }} /></p>
      </div>
      {blocks && (
        <div className="mt-2 grid w-full max-w-md grid-cols-3 gap-3" aria-hidden="true">
          <Skeleton className="h-16" /><Skeleton className="h-16" /><Skeleton className="h-16" />
        </div>
      )}
    </div>
  )
}

export default PageLoader
