'use client'

import { useEffect, useState } from 'react'

interface CoverImageProps {
  readonly src: string
  readonly alt: string
}

/**
 * High-fidelity cover banner backdrop handler.
 * If the cover image is smaller than the screen or viewport, it blends a dual-layer
 * ambient blur backdrop with edge-to-edge cover framing, ensuring zero letterbox gaps
 * and pristine readability under all resolutions.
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
        className="absolute inset-0 -z-10 bg-linear-to-br from-slate-950 via-[#0e1f4d] to-slate-900"
      />
    )
  }

  return (
    <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden select-none pointer-events-none">
      {/* Layer 1: Ambient Blurred Backdrop to eliminate any letterbox or small image borders */}
      <div
        className="absolute -inset-4 bg-cover bg-center filter blur-2xl scale-110 opacity-60 transition-opacity duration-700"
        style={{ backgroundImage: `url(${src})` }}
      />

      {/* Layer 2: Sharp Edge-to-Edge Campus Cover Photo */}
      <div
        className={`absolute inset-0 bg-cover bg-center transition-opacity duration-700 ${
          loaded ? 'opacity-45' : 'opacity-25'
        }`}
        style={{ backgroundImage: `url(${src})` }}
      />

      {/* Layer 3: Deep Vignette & Contrast Overlays for maximum text clarity */}
      <div className="absolute inset-0 bg-linear-to-t from-[#0e1f4d] via-[#091538]/85 to-[#050b1f]/90" />
      <div className="absolute inset-0 bg-linear-to-r from-[#050b1f]/95 via-transparent to-[#050b1f]/85" />
    </div>
  )
}
