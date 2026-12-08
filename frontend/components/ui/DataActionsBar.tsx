'use client'

interface DataActionsBarProps {
  rows: any[]
  filename: string
  title: string
  onRefresh?: () => void
  onDeleteAll?: () => void
  deleteAllLabel?: string
  sqlScope?: string
}

function flattenRow(row: Record<string, any>): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(row || {})) {
    if (v === null || v === undefined) out[k] = ''
    else if (typeof v === 'object') out[k] = JSON.stringify(v)
    else out[k] = String(v)
  }
  return out
}

function downloadBlob(content: string | Blob, mime: string, name: string) {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function DataActionsBar({
  rows,
  filename,
  title,
  onRefresh,
  onDeleteAll,
  deleteAllLabel = 'Clear All',
  sqlScope,
}: DataActionsBarProps) {
  const safeRows = Array.isArray(rows) ? rows : []
  const stamp = new Date().toISOString().slice(0, 10)

  const exportCsv = () => {
    if (!safeRows.length) return
    const flat = safeRows.map(flattenRow)
    const headers = Array.from(new Set(flat.flatMap((r) => Object.keys(r))))
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`
    const lines = [
      headers.map(esc).join(','),
      ...flat.map((r) => headers.map((h) => esc(r[h] ?? '')).join(',')),
    ]
    downloadBlob('\uFEFF' + lines.join('\r\n'), 'text/csv;charset=utf-8;', `${filename}_${stamp}.csv`)
  }

  const exportExcel = () => {
    if (!safeRows.length) return
    const flat = safeRows.map(flattenRow)
    const headers = Array.from(new Set(flat.flatMap((r) => Object.keys(r))))
    const escHtml = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    const html = `<html><head><meta charset="utf-8"></head><body><table border="1"><thead><tr>${headers
      .map((h) => `<th>${escHtml(h)}</th>`)
      .join('')}</tr></thead><tbody>${flat
      .map((r) => `<tr>${headers.map((h) => `<td>${escHtml(r[h] ?? '')}</td>`).join('')}</tr>`)
      .join('')}</tbody></table></body></html>`
    downloadBlob(html, 'application/vnd.ms-excel;charset=utf-8;', `${filename}_${stamp}.xls`)
  }

  const exportJson = () => {
    downloadBlob(JSON.stringify(safeRows, null, 2), 'application/json;charset=utf-8;', `${filename}_${stamp}.json`)
  }

  const exportPdf = () => {
    if (typeof window === 'undefined') return
    const flat = safeRows.map(flattenRow)
    const headers = flat.length ? Array.from(new Set(flat.flatMap((r) => Object.keys(r)))).slice(0, 8) : []
    const escHtml = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    const w = window.open('', '_blank', 'width=1000,height=720')
    if (!w) {
      window.print()
      return
    }
    w.document.write(
      `<!doctype html><html><head><title>${escHtml(title)}</title><style>body{font-family:Inter,Arial,sans-serif;padding:24px;color:#0f172a}h1{font-size:18px;margin:0 0 8px}p{font-size:12px;color:#64748b;margin:0 0 16px}table{width:100%;border-collapse:collapse;font-size:11px}th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:left}th{background:#0f1e3d;color:#fff}</style></head><body><h1>${escHtml(
        title,
      )}</h1><p>Exported ${safeRows.length} record(s) on ${new Date().toLocaleString('en-IN')}</p><table><thead><tr>${headers
        .map((h) => `<th>${escHtml(h)}</th>`)
        .join('')}</tr></thead><tbody>${flat
        .slice(0, 500)
        .map((r) => `<tr>${headers.map((h) => `<td>${escHtml(r[h] ?? '')}</td>`).join('')}</tr>`)
        .join('')}</tbody></table></body></html>`,
    )
    w.document.close()
    w.focus()
    setTimeout(() => w.print(), 250)
  }

  const exportSql = () => {
    if (!sqlScope) return
    const apiBase = (
      process.env.NEXT_PUBLIC_API_URL ??
      (typeof window !== 'undefined' && window.location.hostname !== 'localhost'
        ? 'https://gurukul-backend-tgj8.onrender.com/api'
        : 'http://localhost:8000/api')
    ).replace(/\/+$/, '')
    window.open(`${apiBase}/super-admin/export-sql?type=${encodeURIComponent(sqlScope)}`, '_blank')
  }

  const btnCls =
    'inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition cursor-pointer disabled:opacity-40'

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {onRefresh && (
        <button type="button" onClick={onRefresh} className={btnCls} title="Refresh data">
          ↻ Refresh
        </button>
      )}
      <button type="button" onClick={exportExcel} disabled={!safeRows.length} className={btnCls} title="Download Excel (.xls)">
        📊 Excel
      </button>
      <button type="button" onClick={exportCsv} disabled={!safeRows.length} className={btnCls} title="Download CSV">
        📄 CSV
      </button>
      <button type="button" onClick={exportJson} disabled={!safeRows.length} className={btnCls} title="Download JSON">
        {`{ }`} JSON
      </button>
      <button type="button" onClick={exportPdf} disabled={!safeRows.length} className={btnCls} title="Print / Save PDF">
        🖨 PDF
      </button>
      {sqlScope && (
        <button type="button" onClick={exportSql} className={btnCls} title="Download SQL Dump">
          🗄 SQL
        </button>
      )}
      {onDeleteAll && (
        <button
          type="button"
          onClick={onDeleteAll}
          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 transition cursor-pointer"
        >
          🗑 {deleteAllLabel}
        </button>
      )}
    </div>
  )
}
