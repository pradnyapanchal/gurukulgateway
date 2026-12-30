'use client'

import { useEffect, useState } from 'react'
import { getGgApiOrigin, resolveEffectiveGuideConfig, resolveGGCategory, type ListingGuideConfig } from '@/lib/listing-guide-defaults'

interface PublicContactResp {
  visible: boolean
  category?: string
  label?: string
  phone?: string
}

export default function CategoryContactBar({
  category,
  state = '',
  city = '',
  placement = 'listing',
}: {
  category: string
  state?: string
  city?: string
  placement?: 'listing' | 'mobile_sticky' | 'detail'
}) {
  const [data, setData] = useState<PublicContactResp | null>(null)
  const [scrolledPastHeader, setScrolledPastHeader] = useState(false)

  useEffect(() => {
    const onScroll = () => {
      const next = window.scrollY > 280
      setScrolledPastHeader((prev) => (prev === next ? prev : next))
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const apiOrigin = getGgApiOrigin()
    const load = async () => {
      try {
        const [contactRes, guideRes] = await Promise.all([
          fetch(
            `${apiOrigin}/api/contact?category=${encodeURIComponent(category)}&state=${encodeURIComponent(state)}&city=${encodeURIComponent(city)}&placement=${placement}&_t=${Date.now()}`,
            { cache: 'no-store' }
          )
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
          fetch(`${apiOrigin}/api/listing-guide-config?_t=${Date.now()}`, { cache: 'no-store' })
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
        ])

        const d = (contactRes?.data && typeof contactRes.data === 'object' ? contactRes.data : contactRes) as PublicContactResp | null
        const g = (guideRes?.data && typeof guideRes.data === 'object' ? guideRes.data : guideRes) as ListingGuideConfig | null
        const catKey = resolveGGCategory(category)
        const pathname = typeof window !== 'undefined' ? window.location.pathname : ''
        const resolved = resolveEffectiveGuideConfig(g, catKey, pathname, city, state)

        if (g && !resolved.showPhone) {
          setData(null)
          return
        }

        const overridePhone = resolved.phone
        if (d && d.visible && d.phone) {
          setData({ ...d, phone: overridePhone || d.phone })
        } else if (overridePhone) {
          setData({ visible: true, label: 'Admissions Helpline', phone: overridePhone })
        } else {
          setData(null)
        }
      } catch {
        setData(null)
      }
    }
    void load()
    let ch: BroadcastChannel | null = null
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        ch = new BroadcastChannel('gg_listing_guide_sync')
        ch.onmessage = () => void load()
      }
    } catch {}
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'gg_listing_guide_ts') void load()
    }
    window.addEventListener('storage', onStorage)
    return () => {
      ch?.close()
      window.removeEventListener('storage', onStorage)
    }
  }, [category, state, city, placement])

  if (!data || !data.visible || !data.phone || !scrolledPastHeader) return null

  const cleanTel = data.phone.replace(/[^\d+]/g, '')

  if (placement === 'mobile_sticky') {
    return (
      <div className="md:hidden fixed bottom-[136px] right-4 z-40">
        <a
          href={`tel:${cleanTel}`}
          aria-label={`Call ${data.phone}`}
          style={{ color: '#ffffff' }}
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#059669] via-[#0d9488] to-[#1d4ed8] hover:brightness-110 !text-white px-4 py-2.5 text-xs font-extrabold tracking-wide shadow-[0_12px_30px_rgba(29,78,216,0.45)] ring-2 ring-white/95 whitespace-nowrap no-underline transition"
          title={data.label ? `${data.label}: ${data.phone}` : `Call ${data.phone}`}
        >
          <span aria-hidden="true">📞</span>
          <span>{data.phone}</span>
        </a>
      </div>
    )
  }

  return (
    <div className={`${placement === 'listing' ? 'hidden md:block' : ''} fixed bottom-[136px] right-4 md:bottom-[152px] md:right-6 z-40`}>
      <a
        href={`tel:${cleanTel}`}
        style={{ color: '#ffffff' }}
        className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#059669] via-[#0d9488] to-[#1d4ed8] hover:brightness-110 !text-white px-4 py-2.5 text-xs font-extrabold tracking-wide shadow-[0_12px_30px_rgba(29,78,216,0.45)] ring-2 ring-white/95 whitespace-nowrap no-underline transition"
        title={data.label ? `${data.label}: ${data.phone}` : `Call ${data.phone}`}
      >
        <span aria-hidden="true">📞</span>
        <span className="hidden sm:inline">{data.label ? `${data.label}: ` : ''}{data.phone}</span>
        <span className="sm:hidden">{data.phone}</span>
      </a>
    </div>
  )
}
