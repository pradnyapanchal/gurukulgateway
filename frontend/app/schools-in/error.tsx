'use client'

import Link from 'next/link'
import { useEffect } from 'react'

export default function SchoolsInError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('Error in /schools-in route:', error)
  }, [error])

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 bg-slate-50">
      <div className="max-w-md w-full text-center bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
        <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-4 font-bold text-xl">
          !
        </div>
        <h2 className="text-xl font-bold text-slate-900 mb-2">School Directory Is Connecting</h2>
        <p className="text-xs text-slate-600 mb-6 leading-relaxed">
          The school server is updating or connecting. Please refresh or explore the main school directory.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={() => reset()}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition"
          >
            Retry Loading
          </button>
          <Link
            href="/explore-schools"
            className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition"
          >
            All Schools
          </Link>
        </div>
      </div>
    </div>
  )
}
