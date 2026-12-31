'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function PayRedirectPage() {
  const router = useRouter()

  useEffect(() => {
    try {
      const raw = localStorage.getItem('gg_user')
      const u = raw ? JSON.parse(raw) : null
      const role = String(u?.role || '').toLowerCase()
      if (role === 'admin' || role === 'super_admin') {
        router.replace('/super-admin/payments')
        return
      }
      if (role === 'school_owner' || role === 'owner') {
        router.replace('/owner/billing')
        return
      }
    } catch {}
    router.replace('/home')
  }, [router])

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 text-sm">
      Redirecting to billing panel…
    </div>
  )
}
