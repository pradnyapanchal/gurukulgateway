'use client'

interface Props {
  page: number
  pages: number
  total: number
  limit: number
  onPage: (page: number) => void
}

/** 1 … 4 5 [6] 7 8 … 20 : always the first and last page, and two pages around the current one. */
function pageList(page: number, pages: number): (number | 'gap')[] {
  const out: (number | 'gap')[] = []
  for (let p = 1; p <= pages; p += 1) {
    if (p === 1 || p === pages || Math.abs(p - page) <= 1 || (page <= 3 && p <= 4) || (page >= pages - 2 && p >= pages - 3)) out.push(p)
    else if (out[out.length - 1] !== 'gap') out.push('gap')
  }
  return out
}

export default function Pagination({ page, pages, total, limit, onPage }: Readonly<Props>) {
  if (pages <= 1) return null
  const from = (page - 1) * limit + 1
  const to = Math.min(total, page * limit)
  const btn = 'grid h-10 min-w-10 place-items-center rounded-lg border px-3 text-[0.85rem] font-semibold transition active:scale-95'
  return (
    <nav aria-label="Pagination" className="flex flex-col items-center gap-3 pt-4">
      <p className="text-[0.82rem] text-slate-500">Showing <b className="text-[#0e1f4d]">{from}-{to}</b> of <b className="text-[#0e1f4d]">{total}</b> schools</p>
      <ul className="flex flex-wrap items-center justify-center gap-2">
        <li><button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)} className={`${btn} border-slate-200 bg-white text-[#0e1f4d] hover:border-[#3441d6] disabled:cursor-not-allowed disabled:opacity-40`}>‹ Prev</button></li>
        {pageList(page, pages).map((p, i) => (
          <li key={`${p}-${i}`}>
            {p === 'gap' ? <span className="px-1 text-slate-400" aria-hidden="true">…</span> : (
              <button type="button" aria-current={p === page ? 'page' : undefined} onClick={() => onPage(p)} className={`${btn} ${p === page ? 'border-[#3441d6] bg-[#3441d6] text-white' : 'border-slate-200 bg-white text-[#0e1f4d] hover:border-[#3441d6]'}`}>{p}</button>
            )}
          </li>
        ))}
        <li><button type="button" disabled={page >= pages} onClick={() => onPage(page + 1)} className={`${btn} border-slate-200 bg-white text-[#0e1f4d] hover:border-[#3441d6] disabled:cursor-not-allowed disabled:opacity-40`}>Next ›</button></li>
      </ul>
    </nav>
  )
}
