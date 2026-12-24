'use client'

import { useEffect, useState } from 'react'
import { fixMediaUrl } from '@/lib/api'

interface CoverImageProps {
  readonly src: string
  readonly alt: string
}

/**
 * Bright, crisp campus cover banner backdrop.
 * Preserves the natural brightness and colors of the school photo with a light,
 * balanced contrast scrim only where white text sits — never muddy or overly dark.
 */
export default function CoverImage({ src }: CoverImageProps) {
  const safeSrc = fixMediaUrl(src) || ''
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setLoaded(false)
    setFailed(false)
    if (!safeSrc) return
    const img = new Image()
    img.src = safeSrc
    img.onload = () => setLoaded(true)
    img.onerror = () => setFailed(true)
  }, [safeSrc])

  if (!safeSrc || failed) {
    return (
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-linear-to-br from-[#0f172a] via-[#1e293b] to-[#0f172a]"
      />
    )
  }

  return (
    <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden select-none pointer-events-none bg-[#0a1124]">
      {/* Background campus photo layer: vivid and visible so the frosted glass bar reflects true campus scenery */}
      <div
        className={`absolute inset-0 bg-cover bg-center brightness-105 contrast-105 transition-opacity duration-500 ${
          loaded ? 'opacity-90' : 'opacity-60'
        }`}
        style={{ backgroundImage: `url(${safeSrc})` }}
      />

      {/* Balanced directional scrim: protects hero text legibility while letting campus colors show through the glass bar */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg, rgba(8, 15, 33, 0.78) 0%, rgba(8, 15, 33, 0.60) 45%, rgba(8, 15, 33, 0.30) 75%, rgba(8, 15, 33, 0.15) 100%)',
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(to top, rgba(8, 15, 33, 0.70) 0%, rgba(8, 15, 33, 0.15) 50%, rgba(8, 15, 33, 0.35) 100%)',
        }}
      />
    </div>
  )
}
