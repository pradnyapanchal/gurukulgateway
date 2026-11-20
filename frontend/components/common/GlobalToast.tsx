'use client'

import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react'

export interface ToastMessage {
  id: string
  type?: 'success' | 'error' | 'info' | 'warning' | undefined
  title: string
  description?: string | undefined
  duration?: number | undefined
}

interface ToastContextType {
  toast: (msg: Omit<ToastMessage, 'id'>) => void
  success: (title: string, description?: string) => void
  error: (title: string, description?: string) => void
  info: (title: string, description?: string) => void
}

const ToastContext = createContext<ToastContextType>({
  toast: () => {},
  success: () => {},
  error: () => {},
  info: () => {},
})

export function triggerGlobalToast(msg: Omit<ToastMessage, 'id'>) {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent('gurukul_global_toast', { detail: msg }))
}

export function GlobalToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const addToast = useCallback((msg: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`
    const newToast: ToastMessage = { ...msg, id }
    setToasts((prev) => [newToast, ...prev].slice(0, 4))

    const dur = msg.duration || 5000
    setTimeout(() => {
      removeToast(id)
    }, dur)
  }, [removeToast])

  useEffect(() => {
    const handleCustomToast = (e: Event) => {
      const detail = (e as CustomEvent).detail as Omit<ToastMessage, 'id'>
      if (detail && detail.title) {
        addToast(detail)
      }
    }
    window.addEventListener('gurukul_global_toast', handleCustomToast)
    return () => window.removeEventListener('gurukul_global_toast', handleCustomToast)
  }, [addToast])

  const success = useCallback((title: string, description?: string) => {
    addToast({ type: 'success', title, ...(description ? { description } : {}) })
  }, [addToast])

  const error = useCallback((title: string, description?: string) => {
    addToast({ type: 'error', title, ...(description ? { description } : {}) })
  }, [addToast])

  const info = useCallback((title: string, description?: string) => {
    addToast({ type: 'info', title, ...(description ? { description } : {}) })
  }, [addToast])

  return (
    <ToastContext.Provider value={{ toast: addToast, success, error, info }}>
      {children}

      {/* Floating Pop-Up Alert Container */}
      <div
        className="fixed top-5 right-5 sm:right-8 z-[99999] flex flex-col gap-2.5 max-w-sm sm:max-w-md w-full pointer-events-none"
        aria-live="polite"
      >
        {toasts.map((t) => {
          const isErr = t.type === 'error'
          const isWarn = t.type === 'warning'
          const isInfo = t.type === 'info'

          const icon = isErr ? '❌' : isWarn ? '⚠️' : isInfo ? 'ℹ️' : '✅'
          const bgStyle = isErr
            ? 'bg-[#1e0a0d]/95 border-rose-500/70 text-rose-100 shadow-rose-950/50'
            : isWarn
            ? 'bg-[#1e150a]/95 border-amber-500/70 text-amber-100 shadow-amber-950/50'
            : isInfo
            ? 'bg-[#0a151e]/95 border-blue-500/70 text-blue-100 shadow-blue-950/50'
            : 'bg-[#081a13]/95 border-emerald-500/70 text-emerald-100 shadow-emerald-950/50'

          return (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-start gap-3 rounded-2xl p-4 shadow-2xl border backdrop-blur-md transition-all duration-300 animate-in fade-in slide-in-from-top-4 ${bgStyle}`}
            >
              <span className="text-xl shrink-0 mt-0.5">{icon}</span>
              <div className="flex-1 min-w-0">
                <h4 className="font-bold text-sm tracking-tight text-white leading-snug">{t.title}</h4>
                {t.description && (
                  <p className="text-xs text-slate-200 mt-0.5 leading-relaxed break-words opacity-90">
                    {t.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => removeToast(t.id)}
                className="rounded-lg bg-white/10 hover:bg-white/20 p-1 text-slate-300 hover:text-white transition shrink-0 cursor-pointer"
                aria-label="Dismiss alert"
              >
                ✕
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useGlobalToast() {
  return useContext(ToastContext)
}
