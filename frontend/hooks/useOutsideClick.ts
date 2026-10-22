import { useEffect, type RefObject } from 'react'

/** Calls `onOutside` when a pointer press happens outside `ref`, or Escape is pressed. */
export function useOutsideClick<T extends HTMLElement>(ref: RefObject<T | null>, onOutside: () => void): void {
  useEffect(() => {
    const onPointer = (e: PointerEvent) => {
      const el = ref.current
      if (el && e.target instanceof Node && !el.contains(e.target)) onOutside()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOutside()
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [ref, onOutside])
}
