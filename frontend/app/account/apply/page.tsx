'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function CommonApplyPage() {
  const router = useRouter()

  useEffect(() => {
    router.replace('/account/applications')
  }, [router])

  return (
    <div className="flex h-64 items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
    </div>
  )
}
