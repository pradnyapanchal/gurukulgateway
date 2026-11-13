'use client'

import { useEffect, useState } from 'react'

interface CoverImageProps {
  readonly src: string
  readonly alt: string
}

/**
 * Intelligent cover banner image handler.
 * Large images (>= 1200px wide): Full-width edge-to-edge crisp cover.
 * Small / narrow images (< 1200px wide):
 *  - Background: blurred, darkened copy filling the hero banner (never stretched awkwardly).
 *  - Desktop: displays the un-stretched, sharp original image inside an elegant rounded card on the right.
 *  - Mobile: clean blurred ambient backdrop with text overlay, preventing awkward mobile distortion.
 */
export default function CoverImage({ src, alt }: CoverImageProps) {
  const [isSmall, setIsSmall] = useState(false)

  useEffect(() => {
    if (!src) return
    const img = new Image()
    img.src = src
    img.onload = () => {
      // If natural width is under ~1200px, treat as small cover
      if (img.naturalWidth > 0 && img.naturalWidth < 1200) {
        setIsSmall(true)
      } else {
        setIsSmall(false)
      }
    }
  }, [src])

  if (!src) {
    return (
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-700"
      />
    )
  }

  if (isSmall) {
    return (
      <>
        {/* Blurred, darkened ambient background copy */}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-20 bg-cover bg-center scale-110 filter blur-xl brightness-40 opacity-90 transition-all duration-700"
          style={{ backgroundImage: `url(${src})` }}
        />
        {/* Soft dark vignette */}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/40 to-black/20"
        />

        {/* Sharp photo as a rounded card on the right on desktop, hidden on phones */}
        <div className="hidden lg:flex absolute right-12 top-1/2 -translate-y-1/2 z-0 max-w-sm xl:max-w-md pointer-events-none">
          <div className="relative rounded-2xl overflow-hidden border border-white/20 shadow-2xl bg-black/30 backdrop-blur-xs">
            <img
              src={src}
              alt={alt}
              className="max-h-60 w-auto object-contain rounded-2xl"
              loading="lazy"
            />
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      {/* Full-width crisp cover for high-res banners */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-20 bg-cover bg-center"
        style={{ backgroundImage: `url(${src})` }}
      />
      {/* Light neutral fade only behind the text, so the photo stays clear */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-t from-black/80 via-black/40 to-black/15"
      />
    </>
  )
}
