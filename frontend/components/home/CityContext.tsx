'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

const STORAGE_KEY = 'gg-city'

interface CityState {
  city: string | null
  setCity: (city: string | null) => void
  pickerOpen: boolean
  openPicker: () => void
  closePicker: () => void
}

const CityContext = createContext<CityState | null>(null)

/** Holds the selected city for the whole page and remembers it between visits. */
export function CityProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [city, setCityState] = useState<string | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)
      if (saved) setCityState(saved)
    } catch {
      /* storage unavailable: the city just is not remembered */
    }
  }, [])

  const setCity = useCallback((next: string | null) => {
    setCityState(next)
    try {
      if (next) window.localStorage.setItem(STORAGE_KEY, next)
      else window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* ignore */
    }
  }, [])

  // Stable callbacks, so effects that depend on them do not re-run on every state change.
  const openPicker = useCallback(() => setPickerOpen(true), [])
  const closePicker = useCallback(() => setPickerOpen(false), [])

  const value = useMemo<CityState>(
    () => ({ city, setCity, pickerOpen, openPicker, closePicker }),
    [city, setCity, pickerOpen, openPicker, closePicker],
  )
  return <CityContext.Provider value={value}>{children}</CityContext.Provider>
}

export function useCity(): CityState {
  const ctx = useContext(CityContext)
  if (!ctx) throw new Error('useCity must be used inside <CityProvider>')
  return ctx
}
