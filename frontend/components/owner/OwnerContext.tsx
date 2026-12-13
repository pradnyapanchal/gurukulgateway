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
  const [owner, setOwner] = useState<AppUser | null>(() => {
    if (typeof window === 'undefined') return null
    try {
      const cached = localStorage.getItem('gurukul_cached_owner')
      return cached ? JSON.parse(cached) : null
    } catch {
      return null
    }
  })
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
  const [loading, setLoading] = useState(() => {
    if (isLoginPage) return false
    if (typeof window === 'undefined') return true
    try {
      return !localStorage.getItem('gurukul_cached_owner')
    } catch {
      return true
    }
  })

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
      const [meRes, schoolsRes] = await Promise.all([
        api<{ data: AppUser | null }>('/auth/me'),
        api<{ data: OwnerSchool[] }>('/owner/schools').catch(() => ({ data: [] as OwnerSchool[] })),
      ])
      if (meRes.data && meRes.data.role === 'school_owner') {
        setOwner(meRes.data)
        try {
          localStorage.setItem('gurukul_cached_owner', JSON.stringify(meRes.data))
        } catch {}
        if (Array.isArray(schoolsRes.data)) {
          setSchools(schoolsRes.data)
          const ids = schoolsRes.data.map((s) => s.id)
          if (schoolsRes.data.length > 0 && (activeSchoolId === null || !ids.includes(activeSchoolId))) {
            const validId = schoolsRes.data[0]?.id ?? null
            setActiveSchoolIdState(validId)
            if (validId) {
              try {
                localStorage.setItem('gurukul_owner_active_school_id', String(validId))
                const targetSchool = schoolsRes.data[0]
                localStorage.setItem(
                  'gurukul_owner_active_school',
                  JSON.stringify({
                    id: targetSchool?.id,
                    name: targetSchool?.name,
                    city: targetSchool?.city,
                    slug: targetSchool?.slug,
                  })
                )
              } catch {}
            }
          }
        }
      } else {
        setOwner(null)
        setSchools([])
        try {
          localStorage.removeItem('gurukul_cached_owner')
        } catch {}
        router.replace('/owner/login')
      }
    } catch {
      try {
        localStorage.removeItem('gurukul_cached_owner')
      } catch {}
      router.replace('/owner/login')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isLoginPage) {
      setLoading(false)
      return
    }
    try {
      const cached = localStorage.getItem('gurukul_cached_owner')
      if (cached) {
        const parsed = JSON.parse(cached) as AppUser
        if (parsed && parsed.role === 'school_owner') setOwner(parsed)
      }
    } catch {}
    void loadData()
  }, [isLoginPage])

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
