'use client'

import { useEffect, useState } from 'react'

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
        className="absolute inset-0 -z-10 bg-linear-to-br from-[#1b3678] via-[#254799] to-[#17306b]"
      />
    )
  }

  return (
    <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden select-none pointer-events-none bg-[#1d356b]">
      {/* Bright crisp campus photo layer */}
      <div
        className={`absolute inset-0 bg-cover bg-center brightness-105 contrast-105 transition-opacity duration-500 ${
          loaded ? 'opacity-100' : 'opacity-80'
        }`}
        style={{ backgroundImage: `url(${src})` }}
      />

      {/* Light, clean directional scrim ONLY for legible white hero text — keeps the right/center campus bright */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(95deg, rgba(15, 29, 64, 0.56) 0%, rgba(15, 29, 64, 0.34) 48%, rgba(15, 29, 64, 0.14) 100%)',
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(to top, rgba(15, 29, 64, 0.42) 0%, rgba(15, 29, 64, 0.08) 55%, rgba(15, 29, 64, 0.22) 100%)',
        }}
      />
    </div>
  )
}
