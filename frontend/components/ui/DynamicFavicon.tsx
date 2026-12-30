'use client'

import { useEffect } from 'react'
import { useSiteBrand } from '@/components/home/SiteBrandContext'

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
  const brand = useSiteBrand()
  useEffect(() => {
    if (brand?.faviconUrl) applyFavicon(String(brand.faviconUrl))
  }, [brand?.faviconUrl])

  return null
}
