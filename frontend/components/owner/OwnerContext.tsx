'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { api, type AppUser, type OwnerSchool } from '@/lib/admin-api'

interface OwnerContextType {
  owner: AppUser | null
  schools: OwnerSchool[]
  primarySchool: OwnerSchool | null
  activeSchoolId: number | null
  setActiveSchoolId: (id: number) => void
  loading: boolean
  reload: () => Promise<void>
}

const OwnerContext = createContext<OwnerContextType>({
  owner: null,
  schools: [],
  primarySchool: null,
  activeSchoolId: null,
  setActiveSchoolId: () => {},
  loading: true,
  reload: async () => {},
})

export function OwnerProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const isLoginPage = pathname === '/owner/login'
  const [owner, setOwner] = useState<AppUser | null>(null)
  const [schools, setSchools] = useState<OwnerSchool[]>([])
  const [activeSchoolId, setActiveSchoolIdState] = useState<number | null>(() => {
    if (typeof window === 'undefined') return null
    try {
      const saved = localStorage.getItem('gurukul_owner_active_school_id')
      return saved ? Number(saved) : null
    } catch {
      return null
    }
  })
  const [loading, setLoading] = useState(!isLoginPage)

  const setActiveSchoolId = (id: number) => {
    setActiveSchoolIdState(id)
    try {
      localStorage.setItem('gurukul_owner_active_school_id', String(id))
      window.dispatchEvent(new Event('gurukul_owner_school_changed'))
    } catch {}
  }

  async function loadData() {
    if (isLoginPage) return
    try {
      const meRes = await api<{ data: AppUser | null }>('/auth/me')
      if (meRes.data && meRes.data.role === 'school_owner') {
        setOwner(meRes.data)
        // Load owner's schools in background
        api<{ data: OwnerSchool[] }>('/owner/schools')
          .then((sRes) => {
            if (Array.isArray(sRes.data)) {
              setSchools(sRes.data)
              if (sRes.data.length > 0 && activeSchoolId === null) {
                setActiveSchoolIdState(sRes.data[0]?.id ?? null)
              }
            }
          })
          .catch(() => null)
      } else {
        router.replace('/owner/login')
      }
    } catch {
      router.replace('/owner/login')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [pathname])

  const primarySchool = schools.find((s) => s.id === activeSchoolId) ?? schools[0] ?? null

  return (
    <OwnerContext.Provider
      value={{
        owner,
        schools,
        primarySchool,
        activeSchoolId,
        setActiveSchoolId,
        loading,
        reload: loadData,
      }}
    >
      {children}
    </OwnerContext.Provider>
  )
}

export function useOwner() {
  return useContext(OwnerContext)
}
