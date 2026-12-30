'use client'

import { useEffect } from 'react'

function applyFavicon(url: string) {
  if (!url || typeof document === 'undefined') return
  let link = document.querySelector("link[rel~='icon']") as HTMLLinkElement | null
  if (!link) {
    link = document.createElement('link')
    link.rel = 'icon'
    document.head.appendChild(link)
  }
  link.href = url
  let shortcut = document.querySelector("link[rel='shortcut icon']") as HTMLLinkElement | null
  if (!shortcut) {
    shortcut = document.createElement('link')
    shortcut.rel = 'shortcut icon'
    document.head.appendChild(shortcut)
  }
  shortcut.href = url
}

export default function DynamicFavicon() {
  useEffect(() => {
    const apiBase =
      typeof window !== 'undefined'
        ? '/api'
        : (process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8005/api').replace(/\/+$/, '')
    fetch(`${apiBase}/site-brand`)
      .then((r) => (r.ok ? r.json() : null))
      .then((raw) => {
        const d = raw?.data && typeof raw.data === 'object' ? raw.data : raw
        if (d?.faviconUrl) applyFavicon(d.faviconUrl)
      })
      .catch(() => {})
  }, [])

  return null
}
