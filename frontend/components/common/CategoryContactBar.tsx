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

  if (placement === 'mobile_sticky') {
    return (
      <div className="fixed bottom-16 right-4 z-40 md:hidden">
        <a
          href={`tel:${data.phone.replace(/\s+/g, '')}`}
          aria-label={`Call ${data.phone}`}
          className="inline-flex items-center gap-2 rounded-full text-white px-4 py-2.5 text-xs font-extrabold shadow-[0_10px_24px_-6px_rgba(37,99,235,0.65)] border border-white/25"
          style={{ background: 'linear-gradient(135deg, #2563eb 0%, #173a96 100%)' }}
        >
          <span className="text-rose-300">📞</span>
          <span>{data.phone}</span>
        </a>
      </div>
    )
  }

  return (
    <a
      href={`tel:${data.phone.replace(/\s+/g, '')}`}
      className="mt-2 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-extrabold text-white shadow-sm border border-blue-400/30 hover:opacity-95 transition"
      style={{ background: 'linear-gradient(135deg, #2563eb 0%, #173a96 100%)' }}
    >
      <span className="text-rose-300">📞</span>
      <span>{data.label ? `${data.label}: ` : ''}{data.phone}</span>
    </a>
  )
}
