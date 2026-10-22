'use client'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Thin blue bar at the top of the page. It starts when a visitor clicks an internal link and
 * finishes when the new page has arrived. Needs no extra package.
 */
export default function TopProgressBar() {
  const pathname = usePathname()
  const [width, setWidth] = useState(0)
  const [visible, setVisible] = useState(false)
  const running = useRef(false)
  const trickle = useRef<ReturnType<typeof setInterval> | null>(null)
  const safety = useRef<ReturnType<typeof setTimeout> | null>(null)

  const clearTimers = () => {
    if (trickle.current) clearInterval(trickle.current)
    if (safety.current) clearTimeout(safety.current)
  }

  const finish = useCallback(() => {
    if (!running.current) return
    running.current = false
    clearTimers()
    setWidth(100)
    setTimeout(() => { setVisible(false); setWidth(0) }, 300)
  }, [])

  const start = useCallback(() => {
    if (running.current) return
    running.current = true
    setVisible(true)
    setWidth(8)
    trickle.current = setInterval(() => setWidth((w) => w + (90 - w) * 0.12), 200) // slows down as it nears 90%
    safety.current = setTimeout(finish, 10_000) // never get stuck, e.g. for links that do not change the path
  }, [finish])

  // A new page arrived.
  useEffect(() => { finish() }, [pathname, finish])

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return
      const url = new URL(a.href, window.location.href)
      if (url.origin !== window.location.origin) return
      if (url.pathname === window.location.pathname && url.search === window.location.search) return // same page or only a #hash
      start()
    }
    document.addEventListener('click', onClick, true)
    return () => { document.removeEventListener('click', onClick, true); clearTimers() }
  }, [start])

  return (
    <div className="gg-topbar" role="progressbar" aria-hidden={!visible} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(width)}>
      <i style={{ width: `${width}%`, opacity: visible ? 1 : 0 }} />
    </div>
  )
}
