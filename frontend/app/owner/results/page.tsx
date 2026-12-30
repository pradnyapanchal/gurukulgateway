'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card, PageHeader } from '@/components/admin/ui'
import { useOwner } from '@/components/owner/OwnerContext'
import { api } from '@/lib/admin-api'
import { submitOwnerEdit } from '@/lib/approvals'

interface ResultRecord {
  year: number
  board: string
  level: string
  passPercent: number
  distinction: number
  topScore: string
}

export default function OwnerResultsPage() {
  const { primarySchool } = useOwner()
  const schoolId = primarySchool?.id || 'default'

  const [showResults, setShowResults] = useState(false)
  const [results, setResults] = useState<ResultRecord[]>([])
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')

  // New item form state
  const [newYear, setNewYear] = useState(2025)
  const [newBoard, setNewBoard] = useState(primarySchool?.boards?.[0] || 'CBSE')
  const [newLevel, setNewLevel] = useState('Class 12')
  const [newPass, setNewPass] = useState(98.5)
  const [newDist, setNewDist] = useState(65)
  const [newTopScore, setNewTopScore] = useState('99.2%')

  useEffect(() => {
    let active = true;
    const loadResults = async () => {
      if (primarySchool?.id) {
        try {
          const res = await api<{ data?: { showResults?: boolean; results?: ResultRecord[] } }>(
            `/owner/results?schoolId=${encodeURIComponent(String(primarySchool.id))}`
          );
          if (active && res?.data) {
            setShowResults(Boolean(res.data.showResults));
            if (Array.isArray(res.data.results) && res.data.results.length > 0) {
              setResults(res.data.results);
              return;
            }
          }
        } catch {}
      }
      if (!active) return;
      try {
        const savedConfig = localStorage.getItem(`school_results_config_${schoolId}`)
        if (savedConfig) {
          const parsed = JSON.parse(savedConfig)
          setShowResults(Boolean(parsed.showResults))
          if (Array.isArray(parsed.results)) {
            setResults(parsed.results)
            return
          }
        }
        setShowResults(false)
        setResults([
          { year: 2025, board: 'CBSE', level: 'Class 12', passPercent: 99.1, distinction: 68, topScore: '99.4%' },
          { year: 2024, board: 'CBSE', level: 'Class 10', passPercent: 98.4, distinction: 62, topScore: '98.8%' },
        ])
      } catch {}
    };
    loadResults();
    return () => { active = false; };
  }, [schoolId, primarySchool?.id])

  const handleSave = async (updatedShow: boolean, updatedList: ResultRecord[]) => {
    if (saving) return
    setSaving(true)
    setMsg('')
    try {
      const payload = { showResults: updatedShow, results: updatedList }
      localStorage.setItem(`school_results_draft_${schoolId}`, JSON.stringify(payload))

      // Submit to approval system for Super Admin verification
      submitOwnerEdit(
        schoolId,
        primarySchool?.name || 'Your School',
        'Board Results',
        `Board Exam Results Update (${updatedShow ? 'Visible' : 'Hidden'})`,
        `${updatedShow ? 'Enabled' : 'Disabled'} display on profile with ${updatedList.length} verified exam records.`,
        payload
      )

      if (primarySchool?.id) {
        await api('/owner/results', {
          method: 'POST',
          body: {
            schoolId: primarySchool.id,
            showResults: updatedShow,
            results: updatedList,
          },
        });
        localStorage.setItem(`school_results_config_${schoolId}`, JSON.stringify(payload));
        setMsg('Results saved to database and submitted for Super Admin review!');
      } else {
        setMsg('Changes saved to draft and submitted for Super Admin review!');
      }
      setTimeout(() => setMsg(''), 5000)
    } catch (e) {
      setMsg('Saved locally for this session.')
    } finally {
      setSaving(false)
    }
  }

  const handleToggle = () => {
    const next = !showResults
    setShowResults(next)
    handleSave(next, results)
  }

  const handleAddResult = (e: React.FormEvent) => {
    e.preventDefault()
    const record: ResultRecord = {
      year: Number(newYear),
      board: newBoard,
      level: newLevel,
      passPercent: Number(newPass),
      distinction: Number(newDist),
      topScore: newTopScore.trim(),
    }
    const updated = [record, ...results]
    setResults(updated)
    handleSave(showResults, updated)
  }

  const handleDelete = (index: number) => {
    const updated = results.filter((_, i) => i !== index)
    setResults(updated)
    handleSave(showResults, updated)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/owner/dashboard"
          className="text-xs font-semibold text-brand hover:underline inline-flex items-center gap-1"
        >
          ← Back to Dashboard
        </Link>
        <Link
          href="/owner/approvals"
          className="text-xs font-semibold text-slate-500 hover:text-navy hover:underline"
        >
          View Pending Approvals →
        </Link>
      </div>
      <PageHeader
        title="School Board Exam Results"
        subtitle="Manage and publish verified board exam performance on your school profile"
      />

      {msg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 animate-in fade-in">
          {msg}
        </div>
      )}

      {/* Main Visibility Toggle */}
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-5">
          <div>
            <h3 className="text-base font-bold text-[#0e1f4d]">
              Publish Board Exam Results on Profile
            </h3>
            <p className="text-xs text-slate-500 mt-1 max-w-xl">
              When switched OFF, the "School Results" section and navigation tab are completely hidden from public visitors. Switch ON only when you want to highlight verified student performance.
            </p>
          </div>
          <button
            type="button"
            onClick={handleToggle}
            className={`relative inline-flex h-7 w-13 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
              showResults ? 'bg-blue-600' : 'bg-slate-300'
            }`}
          >
            <span
              className={`inline-block size-6 transform rounded-full bg-white shadow-md transition duration-200 ease-in-out ${
                showResults ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </Card>

      {/* Results Manager */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: Add New Result */}
        <div className="lg:col-span-1">
          <Card title="Add Result Record">
            <form onSubmit={handleAddResult} className="p-4 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Academic Year</label>
                <input
                  type="number"
                  value={newYear}
                  onChange={(e) => setNewYear(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Exam Board</label>
                <input
                  type="text"
                  value={newBoard}
                  onChange={(e) => setNewBoard(e.target.value)}
                  placeholder="e.g. CBSE, ICSE, IB"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Class Level</label>
                <select
                  value={newLevel}
                  onChange={(e) => setNewLevel(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="Class 12">Class 12 (Senior Secondary)</option>
                  <option value="Class 10">Class 10 (Secondary)</option>
                  <option value="IB Diploma">IB Diploma</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Pass %</label>
                  <input
                    type="number"
                    step="0.1"
                    value={newPass}
                    onChange={(e) => setNewPass(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Distinction %</label>
                  <input
                    type="number"
                    step="0.1"
                    value={newDist}
                    onChange={(e) => setNewDist(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Top Score</label>
                <input
                  type="text"
                  value={newTopScore}
                  onChange={(e) => setNewTopScore(e.target.value)}
                  placeholder="e.g. 99.4%"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-xl bg-blue-600 py-2.5 font-bold text-white shadow-xs hover:bg-blue-700 transition cursor-pointer"
              >
                + Add Result Row
              </button>
            </form>
          </Card>
        </div>

        {/* Right: Published Records Table */}
        <div className="lg:col-span-2">
          <Card title={`Published Records (${results.length})`}>
            <div className="p-4">
              {results.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-400 italic">
                  No board exam results added yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                        <th className="pb-2.5">Year</th>
                        <th className="pb-2.5">Level & Board</th>
                        <th className="pb-2.5">Pass %</th>
                        <th className="pb-2.5">Distinction</th>
                        <th className="pb-2.5">Top Score</th>
                        <th className="pb-2.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {results.map((r, idx) => (
                        <tr key={`${r.level}-${r.year}-${idx}`} className="hover:bg-slate-50/60">
                          <td className="py-3 font-bold text-[#0e1f4d]">{r.year}</td>
                          <td className="py-3 font-medium text-slate-700">{r.level} · {r.board}</td>
                          <td className="py-3 text-emerald-600 font-bold">{r.passPercent}%</td>
                          <td className="py-3 text-slate-600">{r.distinction}%</td>
                          <td className="py-3 font-semibold text-blue-600">{r.topScore}</td>
                          <td className="py-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleDelete(idx)}
                              className="rounded-md px-2 py-1 text-rose-600 hover:bg-rose-50 transition cursor-pointer font-semibold"
                            >
                              Remove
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
      </div>
    </div>
  )
}
