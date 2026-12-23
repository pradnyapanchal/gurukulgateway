'use client'

import { useEffect, useState } from 'react'
import { getGgApiOrigin, resolveGGCategory } from '@/lib/listing-guide-defaults'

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
        const g = (guideRes?.data && typeof guideRes.data === 'object' ? guideRes.data : guideRes) as any
        const catKey = resolveGGCategory(category)
        const catCfg = g?.categories?.[catKey]

        if (g && (g.show_contact === false || catCfg?.show_contact === false)) {
          setData(null)
          return
        }

        const overridePhone = (catCfg?.contact_phone ?? g?.contact_phone ?? '').trim()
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
  }, [category, state, city, placement])

  if (!data || !data.visible || !data.phone) return null

  const cleanTel = data.phone.replace(/[^\d+]/g, '')

  if (placement === 'mobile_sticky') {
    return (
      <div className="fixed bottom-[88px] right-4 md:bottom-[96px] md:right-6 z-40">
        <a
          href={`tel:${cleanTel}`}
          aria-label={`Call ${data.phone}`}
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

  return (
    <div className="fixed bottom-[88px] right-4 md:bottom-[96px] md:right-6 z-40">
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
