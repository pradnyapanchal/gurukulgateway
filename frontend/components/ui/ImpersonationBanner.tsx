'use client'

import { useEffect, useState } from 'react'
import { api } from '@/lib/admin-api'

interface ImpersonationData {
  impersonating: boolean
  targetName?: string
  targetEmail?: string
  originalAdminEmail?: string
}

export default function ImpersonationBanner() {
  const [data, setData] = useState<ImpersonationData | null>(null)

  useEffect(() => {
    try {
      const stored = sessionStorage.getItem('gg_impersonation')
      if (stored) {
        setData(JSON.parse(stored))
      }
    } catch {
      // Ignore
    }
  }, [])

  if (!data?.impersonating) return null

  async function exitImpersonation() {
    try {
      await api('/super-admin/impersonate/exit', 'POST').catch(() => null)
    } finally {
      sessionStorage.removeItem('gg_impersonation')
      window.location.href = '/super-admin/owners'
    }
  }

  return (
    <div className="sticky top-0 z-50 flex items-center justify-between gap-3 bg-amber-500 px-4 py-2 text-xs font-bold text-amber-950 shadow-md">
      <div className="flex items-center gap-2">
        <span className="text-sm">⚠️</span>
        <span>
          Viewing as <strong>{data.targetName || data.targetEmail || 'School Owner'}</strong> (Super Admin Session)
        </span>
        <span className="hidden sm:inline font-normal opacity-90">
          • Sensitive credential and bank changes are locked.
        </span>
      </div>
      <button
        type="button"
        onClick={exitImpersonation}
        className="rounded-md bg-amber-950 px-3 py-1 text-white hover:bg-black transition shadow-xs"
      >
        Exit Impersonation ✕
      </button>
    </div>
  )
}
