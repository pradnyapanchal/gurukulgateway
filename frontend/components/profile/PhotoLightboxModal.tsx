'use client'

import { useEffect, useCallback, useState } from 'react'
import { createPortal } from 'react-dom'

export interface LightboxPhoto {
  readonly src: string
  readonly label?: string
}

export default function PhotoLightboxModal({
  photos,
  currentIndex,
  isOpen,
  onClose,
  onIndexChange,
}: Readonly<{
  photos: readonly LightboxPhoto[]
  currentIndex: number
  isOpen: boolean
  onClose: () => void
  onIndexChange: (nextIndex: number) => void
}>) {
  const [mounted, setMounted] = useState(false)
  const total = photos.length
  const current = photos[currentIndex]

  useEffect(() => {
    setMounted(true)
  }, [])

  const handlePrev = useCallback(() => {
    if (total <= 1) return
    onIndexChange((currentIndex - 1 + total) % total)
  }, [currentIndex, total, onIndexChange])

  const handleNext = useCallback(() => {
    if (total <= 1) return
    onIndexChange((currentIndex + 1) % total)
  }, [currentIndex, total, onIndexChange])

  useEffect(() => {
    if (!isOpen) return undefined

    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowLeft') handlePrev()
      else if (e.key === 'ArrowRight') handleNext()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = originalOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, onClose, handlePrev, handleNext])

  if (!isOpen || !current || !mounted) return null

  const modalNode = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Photo viewer"
      className="fixed inset-0 z-[99999] flex flex-col items-center justify-between bg-black/95 backdrop-blur-md p-4 sm:p-6 animate-in fade-in duration-200 select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      {/* Top Bar */}
      <div className="flex w-full max-w-6xl items-center justify-between py-2 text-white/90">
        <div className="flex items-center gap-3">
          <span className="rounded-lg bg-white/15 px-3 py-1 text-xs font-bold tracking-wider">
            {currentIndex + 1} / {total}
          </span>
          <span className="text-sm font-semibold text-white/90 truncate max-w-xs sm:max-w-md">
            {current.label || `Photo ${currentIndex + 1}`}
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close photo viewer"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-xl font-bold text-white transition hover:bg-white/25 active:scale-95 cursor-pointer"
        >
          ✕
        </button>
      </div>

      {/* Main Image Stage */}
      <div className="relative flex flex-1 w-full max-w-6xl items-center justify-center my-auto min-h-0">
        {total > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              handlePrev()
            }}
            aria-label="Previous photo"
            className="absolute left-2 sm:left-4 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-black/60 text-2xl font-bold text-white shadow-2xl backdrop-blur-xs transition hover:bg-black/85 hover:scale-105 active:scale-95 cursor-pointer"
          >
            ‹
          </button>
        )}

        <img
          key={current.src}
          src={current.src}
          alt={current.label || `Photo ${currentIndex + 1}`}
          className="max-h-[82vh] max-w-[94vw] rounded-xl object-contain shadow-2xl transition duration-300"
        />

        {total > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              handleNext()
            }}
            aria-label="Next photo"
            className="absolute right-2 sm:right-4 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-black/60 text-2xl font-bold text-white shadow-2xl backdrop-blur-xs transition hover:bg-black/85 hover:scale-105 active:scale-95 cursor-pointer"
          >
            ›
          </button>
        )}
      </div>

      {/* Bottom Thumbnail Strip */}
      {total > 1 && (
        <div className="mt-3 flex max-w-4xl items-center gap-2 overflow-x-auto p-2 [scrollbar-width:none]">
          {photos.map((p, idx) => (
            <button
              key={`${p.src}-${idx}`}
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onIndexChange(idx)
              }}
              className={`relative h-12 w-16 sm:h-14 sm:w-20 shrink-0 overflow-hidden rounded-lg border-2 transition active:scale-95 cursor-pointer ${
                idx === currentIndex
                  ? 'border-white ring-2 ring-blue-500 scale-105'
                  : 'border-transparent opacity-60 hover:opacity-100'
              }`}
            >
              <img
                src={p.src}
                alt={p.label || `Thumbnail ${idx + 1}`}
                className="h-full w-full object-cover"
                loading="lazy"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  )

  return createPortal(modalNode, document.body)
}
