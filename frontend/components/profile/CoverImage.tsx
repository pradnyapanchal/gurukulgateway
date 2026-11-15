'use client'

import { useEffect, useState } from 'react'

interface CoverImageProps {
  readonly src: string
  readonly alt: string
}

/**
 * High-fidelity cover banner backdrop handler matching Mount Carmel School reference.
 * If the cover image is smaller than the screen or viewport, it blends an edge-to-edge
 * ambient blur backdrop with warm natural lighting and balanced scrims.
 * Preserves the actual photo colors (campus greenery, architecture, sunlight) without
 * artificial navy/black tints or letterboxing under any resolution.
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
        className="absolute inset-0 -z-10 bg-slate-900"
      />
    )
  }

  return (
    <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden select-none pointer-events-none bg-slate-900">
      {/* Ambient Blurred Backdrop - Real campus photo blurred naturally with vivid colors */}
      <div
        className="absolute -inset-8 bg-cover bg-center filter blur-xl scale-125 opacity-90 transition-opacity duration-700"
        style={{ backgroundImage: `url(${src})` }}
      />

      {/* Natural sharp photo texture layer */}
      <div
        className={`absolute inset-0 bg-cover bg-center transition-opacity duration-700 ${
          loaded ? 'opacity-40' : 'opacity-25'
        }`}
        style={{ backgroundImage: `url(${src})` }}
      />

      {/* Balanced neutral scrims for contrast without turning dark black */}
      <div
        className="absolute inset-0"
        style={{
          background: 'linear-gradient(to top, rgba(15, 23, 42, 0.62) 0%, rgba(15, 23, 42, 0.28) 50%, rgba(15, 23, 42, 0.15) 100%)',
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background: 'linear-gradient(to right, rgba(15, 23, 42, 0.68) 0%, rgba(15, 23, 42, 0.32) 55%, transparent 100%)',
        }}
      />
    </div>
  )
}
