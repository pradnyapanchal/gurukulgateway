'use client'

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'

const ToastContext = createContext<(message: string) => void>(() => undefined)

/** Small message at the bottom of the screen: `const say = useToast(); say('Saved')`. */
export const useToast = () => useContext(ToastContext)

export function ToastProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [message, setMessage] = useState('')
  const say = useCallback((m: string) => setMessage(m), [])

  useEffect(() => {
    if (!message) return undefined
    const t = window.setTimeout(() => setMessage(''), 2800)
    return () => window.clearTimeout(t)
  }, [message])

  return (
    <ToastContext.Provider value={say}>
      {children}
      {message && (
        <div role="status" className="fixed bottom-6 left-1/2 z-[95] max-w-[90vw] -translate-x-1/2 animate-dropdown rounded-xl bg-[#0b1f4d] px-5 py-3 text-[0.778rem] font-medium text-white shadow-xl">
          {message}
        </div>
      )}
    </ToastContext.Provider>
  )
}
