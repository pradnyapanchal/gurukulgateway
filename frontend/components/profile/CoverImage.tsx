'use client'

import { useEffect, useState } from 'react'

interface CoverImageProps {
  readonly src: string
  readonly alt: string
}

/**
 * Intelligent cover banner image handler.
 * Provides a crisp, high-contrast, edge-to-edge backdrop for school profiles.
 * Never inserts floating overlapping elements into document flow.
 */
export default function CoverImage({ src }: CoverImageProps) {
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    if (!src) return
    const img = new Image()
    img.src = src
    img.onload = () => setLoaded(true)
  }, [src])

  if (!src) {
    return (
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-linear-to-br from-slate-900 via-[#0e1f4d] to-slate-950"
      />
    )
  }

  return (
    <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden">
      {/* Real Campus Cover Photo */}
      <div
        className={`absolute inset-0 bg-cover bg-center transition-opacity duration-700 ${
          loaded ? 'opacity-40' : 'opacity-25'
        }`}
        style={{ backgroundImage: `url(${src})` }}
      />
      {/* Deep Executive Gradient Overlay for Perfect Legibility */}
      <div className="absolute inset-0 bg-linear-to-t from-[#0e1f4d] via-[#0b1736]/90 to-[#060c1f]/85" />
      <div className="absolute inset-0 bg-linear-to-r from-[#060c1f]/95 via-transparent to-[#060c1f]/80" />
    </div>
  )
}
