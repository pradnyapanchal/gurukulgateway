'use client'

import { useEffect, useState } from 'react'
import { parentApi, type TestItem } from '@/lib/parent-api'

export default function TestsPage() {
  const [tests, setTests] = useState<TestItem[]>([])
  const [loading, setLoading] = useState(true)

  const loadTests = () => {
    setLoading(true)
    parentApi.getTests()
      .then((res) => setTests(res.data.tests || []))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadTests()
  }, [])

  const handleAction = async (id: string, action: 'confirm' | 'reschedule') => {
    try {
      await parentApi.decideTest(id, action)
      alert(action === 'confirm' ? 'Test slot confirmed!' : 'Reschedule request sent to school.')
      loadTests()
    } catch {
      alert('Action failed')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900">Tests & Interviews</h1>
        <p className="text-xs text-slate-500 mt-1">
          Admission test dates and personal interview slots scheduled by schools.
        </p>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : tests.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-12 text-center">
          <span className="text-4xl">📋</span>
          <h3 className="mt-3 text-sm font-bold text-slate-900">No tests scheduled</h3>
          <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
            When schools propose an entrance examination or interview slot for your applications, they will appear here.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {tests.map((t) => (
            <div key={t.admissionId} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h3 className="font-bold text-sm text-slate-900">{t.schoolName}</h3>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                  t.status === 'confirmed' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'
                }`}>
                  {t.status.replace('_', ' ')}
                </span>
              </div>
              <p className="text-xs text-slate-500">{t.studentName} · {t.classApplying}</p>
              <div className="p-3 rounded-xl bg-slate-50 text-xs text-slate-700 space-y-1">
                <p><strong>Slot:</strong> {new Date(t.slot).toLocaleString('en-IN')}</p>
                <p><strong>Instructions:</strong> {t.instructions}</p>
              </div>
              {t.status !== 'confirmed' && (
                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    onClick={() => handleAction(t.admissionId, 'reschedule')}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Reschedule Once
                  </button>
                  <button
                    onClick={() => handleAction(t.admissionId, 'confirm')}
                    className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                  >
                    Confirm Slot ✓
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
