'use client'

import { useEffect } from 'react'

/** When someone opens /why-us directly (or refreshes), scroll to that section once the page is ready. */
export default function ScrollToSection({ id }: Readonly<{ id: string }>) {
  useEffect(() => {
    const go = () => document.getElementById(id)?.scrollIntoView({ behavior: 'auto', block: 'start' })
    const frame = requestAnimationFrame(go)
    // Images and fonts can shift the layout a little after first paint; correct once more.
    const timer = window.setTimeout(go, 400)
    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(timer)
    }
  }, [id])
  return null
}
