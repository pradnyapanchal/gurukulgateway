'use client'

import { useState, useEffect } from 'react'
import { Card, PageHeader } from '@/components/admin/ui'
import { api } from '@/lib/admin-api'

interface SchoolResultItem {
  id: string
  name: string
  city: string
  showResults: boolean
  resultsCount: number
}

export default function SuperAdminResultsPage() {
  const [schools, setSchools] = useState<SchoolResultItem[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('')
  const [msg, setMsg] = useState('')

  useEffect(() => {
    setLoading(true)
    api<{ data: any[] }>('/super-admin/schools')
      .then((res) => {
        const raw = res?.data || (Array.isArray(res) ? res : [])
        const mapped = raw.map((s: any) => ({
          id: String(s.id),
          name: s.name,
          city: s.city || 'India',
          showResults: Boolean(s.showResults),
          resultsCount: Array.isArray(s.results) ? s.results.length : 0,
        }))
        setSchools(mapped)
      })
      .catch(() => {
        // Fallback sample list
        setSchools([
          { id: '1', name: 'Mount Carmel School', city: 'Delhi', showResults: true, resultsCount: 2 },
          { id: '2', name: 'ABACUS International Montessori School', city: 'Tiruppur', showResults: false, resultsCount: 0 },
          { id: '3', name: 'JAIN International Residential School', city: 'Bangalore', showResults: true, resultsCount: 3 },
          { id: '4', name: 'Abhyaas The Global School', city: 'Bhimavaram', showResults: false, resultsCount: 0 },
        ])
      })
      .finally(() => setLoading(false))
  }, [])

  const handleToggle = async (schoolId: string, current: boolean) => {
    const next = !current
    setSchools((prev) =>
      prev.map((s) => (s.id === schoolId ? { ...s, showResults: next } : s))
    )
    setMsg('Updating school results setting...')
    try {
      await api(`/super-admin/schools/${schoolId}`, 'PATCH', { showResults: next })
      setMsg('Updated successfully in database!')
      setTimeout(() => setMsg(''), 3000)
    } catch (err) {
      setSchools((prev) =>
        prev.map((s) => (s.id === schoolId ? { ...s, showResults: current } : s))
      )
      setMsg(err instanceof Error ? err.message : 'Failed to update setting.')
      setTimeout(() => setMsg(''), 4000)
    }
  }

  const filtered = schools.filter(
    (s) =>
      s.name.toLowerCase().includes(filter.toLowerCase()) ||
      s.city.toLowerCase().includes(filter.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title="School Board Exam Results Moderator"
        subtitle="Control whether school board exam results appear on profile pages. When disabled, the section and tab are hidden."
      />

      {msg && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs font-semibold text-blue-800 animate-in fade-in">
          {msg}
        </div>
      )}

      <Card>
        <div className="p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <input
              type="text"
              placeholder="Search school name or city..."
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="w-full sm:w-80 rounded-xl border border-slate-200 px-3.5 py-2 text-xs"
            />
            <span className="text-xs text-slate-500 font-medium">
              Showing {filtered.length} of {schools.length} schools
            </span>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-slate-400">Loading schools and exam result settings...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="pb-3">School Name</th>
                    <th className="pb-3">City</th>
                    <th className="pb-3">Results Count</th>
                    <th className="pb-3">Profile Display</th>
                    <th className="pb-3 text-right">Toggle Visibility</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 font-bold text-[#0e1f4d]">{s.name}</td>
                      <td className="py-3.5 text-slate-600">{s.city}</td>
                      <td className="py-3.5">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                          {s.resultsCount} records
                        </span>
                      </td>
                      <td className="py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            s.showResults
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border border-slate-200'
                          }`}
                        >
                          {s.showResults ? '✓ Published on Profile' : 'Hidden'}
                        </span>
                      </td>
                      <td className="py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleToggle(s.id, s.showResults)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                            s.showResults
                              ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                              : 'bg-blue-600 text-white hover:bg-blue-700'
                          }`}
                        >
                          {s.showResults ? 'Hide Results' : 'Show Results'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Card>
    </div>
  )
}
