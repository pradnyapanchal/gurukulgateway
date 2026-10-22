'use client'

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'

type Variant = 'up' | 'left' | 'right' | 'zoom' | 'fade'

interface RevealProps {
  children: ReactNode
  variant?: Variant
  /** Stagger delay in ms. */
  delay?: number
  className?: string
  /** Element to render. Use 'li' inside lists so the HTML stays valid. */
  as?: 'div' | 'li' | 'article' | 'aside' | 'section'
}

/** Fades content in once, the first time it scrolls into view. See `.reveal` in globals.css. */
export default function Reveal({ children, variant = 'up', delay = 0, className = '', as = 'div' }: Readonly<RevealProps>) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    if (typeof IntersectionObserver === 'undefined') {
      el.classList.add('is-shown')
      return undefined
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-shown')
            observer.unobserve(entry.target)
          }
        }
      },
      { threshold: 0, rootMargin: '0px 0px -4% 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const style = { '--reveal-delay': `${delay}ms` } as CSSProperties
  // All allowed tags behave like a div here; the cast keeps the ref typing simple.
  const Tag = as as 'div'
  return (
    <Tag ref={ref} data-v={variant} style={style} className={`reveal ${className}`}>
      {children}
    </Tag>
  )
}
