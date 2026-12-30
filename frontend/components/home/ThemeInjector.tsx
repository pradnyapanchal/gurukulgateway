'use client'

import { useEffect, useState } from 'react'
import { DEFAULT_THEME, type ThemeConfig } from '@/lib/site-studio-defaults'

export default function ThemeInjector({ hasSsrTheme = false }: { hasSsrTheme?: boolean } = {}) {
  const [isDraftPreview, setIsDraftPreview] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    const preview = params.get('preview') === 'draft'
    setIsDraftPreview(preview)
    if (hasSsrTheme && !preview) return

    const apiBase =
      typeof window !== 'undefined'
        ? '/api'
        : (process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8005/api').replace(/\/+$/, '')
    fetch(`${apiBase}/site-brand${preview ? '?preview=draft' : ''}`, preview ? { cache: 'no-store' } : undefined)
      .then((r) => (r.ok ? r.json() : null))
      .then((raw) => {
        const data = raw?.data && typeof raw.data === 'object' ? raw.data : raw
        if (!data || typeof data !== 'object') return
        const t: ThemeConfig = { ...DEFAULT_THEME, ...(data.theme || {}) }
        const root = document.documentElement
        root.style.setProperty('--gg-primary', t.primary)
        root.style.setProperty('--gg-accent', t.accent)
        root.style.setProperty('--gg-hero-bg', t.heroBg)
        root.style.setProperty('--gg-topbar-bg', t.topbarBg)
        root.style.setProperty('--gg-topbar-text', t.topbarText)
        root.style.setProperty('--gg-header-bg', t.headerBg)
        root.style.setProperty('--gg-header-text', t.headerText)
        root.style.setProperty('--gg-page-bg', t.pageBg)
        root.style.setProperty('--gg-card-bg', t.cardBg)
        root.style.setProperty('--gg-heading-text', t.headingText)
        root.style.setProperty('--gg-body-text', t.bodyText)
        root.style.setProperty('--gg-footer-bg', t.footerBg)
        root.style.setProperty('--gg-footer-text', t.footerText)
        root.style.setProperty('--gg-btn-radius', t.btnRadius)
        root.style.setProperty('--gg-font-heading', t.headingFont)
        root.style.setProperty('--gg-font-body', t.bodyFont)

        if (data.seoTitle && (window.location.pathname === '/' || window.location.pathname === '/home')) {
          document.title = data.seoTitle
        }
        if (data.seoDescription && (window.location.pathname === '/' || window.location.pathname === '/home')) {
          let meta = document.querySelector("meta[name='description']") as HTMLMetaElement | null
          if (!meta) {
            meta = document.createElement('meta')
            meta.name = 'description'
            document.head.appendChild(meta)
          }
          meta.content = data.seoDescription
        }
      })
      .catch(() => {})
  }, [])

  if (!isDraftPreview) return null
  return (
    <div className="fixed bottom-4 left-4 z-50 rounded-full bg-amber-500 text-slate-950 px-3.5 py-1.5 text-xs font-bold shadow-lg border border-amber-300">
      Draft Preview Mode (Unpublished)
    </div>
  )
}
