'use client'

import { useRouter } from 'next/navigation'
import type { ChangeEvent } from 'react'
import { buildScopedUrl, SCOPE_SORTS, type Scope, type ScopeSort } from '@/lib/scope'

/** The ONLY control on a scoped page. Changing the sort resets to page 1 and keeps the scope in the URL. */
export default function ScopedSort({ scope, sort }: Readonly<{ scope: Scope; sort: ScopeSort }>) {
  const router = useRouter()
  return (
    <label className="flex items-center gap-2 text-[0.84rem] text-slate-600">
      <span>Sort by</span>
      <select
        aria-label="Sort schools"
        value={sort}
        onChange={(e: ChangeEvent<HTMLSelectElement>) =>
          router.push(buildScopedUrl(scope, { sort: e.target.value as ScopeSort }), { scroll: false })
        }
        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-[0.84rem] font-semibold text-[#0e1f4d]"
      >
        {SCOPE_SORTS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  )
}
