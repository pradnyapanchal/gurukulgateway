'use client'

import { useState, useEffect } from 'react'
import { Card, PageHeader } from '@/components/admin/ui'
import { api } from '@/lib/admin-api'

interface SchoolVideoEntry {
  id: string
  schoolId: string
  schoolName: string
  email: string
  createdOn: string
  videoUrl: string
  youtubeId: string
  domainName: string
  status: 'approved' | 'unapproved'
}

const DEFAULT_VIDEOS: SchoolVideoEntry[] = [
  {
    id: 'vid-1',
    schoolId: '1',
    schoolName: 'The Doon School',
    email: 'admissions@doonschool.com',
    createdOn: '24 Oct 2026 01:21 PM',
    videoUrl: 'https://www.youtube.com/watch?v=ScMzIvxBSi4',
    youtubeId: 'ScMzIvxBSi4',
    domainName: 'doonschool.com',
    status: 'approved',
  },
  {
    id: 'vid-2',
    schoolId: '2',
    schoolName: 'Sri Sri Academy Siliguri',
    email: 'info@srisriacademy.in',
    createdOn: '21 Oct 2026 04:15 PM',
    videoUrl: 'https://www.youtube.com/watch?v=ysz5S6PUM-U',
    youtubeId: 'ysz5S6PUM-U',
    domainName: 'srisriacademy.in',
    status: 'approved',
  },
  {
    id: 'vid-3',
    schoolId: '3',
    schoolName: 'Abacus International Montessori School',
    email: 'contact@aimstiruppur.com',
    createdOn: '18 Oct 2026 11:34 AM',
    videoUrl: 'https://www.youtube.com/watch?v=jNQXAC9IVRw',
    youtubeId: 'jNQXAC9IVRw',
    domainName: 'aimstiruppur.com',
    status: 'approved',
  },
  {
    id: 'vid-4',
    schoolId: '4',
    schoolName: 'Mayo College',
    email: 'principal@mayocollege.com',
    createdOn: '15 Oct 2026 09:40 AM',
    videoUrl: 'https://www.youtube.com/watch?v=ScMzIvxBSi4',
    youtubeId: 'ScMzIvxBSi4',
    domainName: 'mayocollege.com',
    status: 'unapproved',
  },
  {
    id: 'vid-5',
    schoolId: '5',
    schoolName: 'Scindia School',
    email: 'office@scindia.edu',
    createdOn: '12 Oct 2026 02:18 PM',
    videoUrl: 'https://www.youtube.com/watch?v=ysz5S6PUM-U',
    youtubeId: 'ysz5S6PUM-U',
    domainName: 'scindia.edu',
    status: 'unapproved',
  },
]

export default function SuperAdminVideosPage() {
  const [videos, setVideos] = useState<SchoolVideoEntry[]>([])
  const [filter, setFilter] = useState<'all' | 'approved' | 'unapproved'>('all')
  const [search, setSearch] = useState('')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    api<{ data: SchoolVideoEntry[] }>('/super-admin/videos')
      .then((res) => {
        if (Array.isArray(res?.data) && res.data.length > 0) {
          setVideos(res.data)
        } else {
          setVideos(DEFAULT_VIDEOS)
        }
      })
      .catch(() => {
        setVideos(DEFAULT_VIDEOS)
      })
  }, [])

  const persist = (updated: SchoolVideoEntry[]) => {
    setVideos(updated)
    api('/super-admin/videos', 'POST', { items: updated }).catch(() => {
      showToast('Failed to save changes to database.')
    })
  }

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3000)
  }

  const handleStatusChange = (status: 'approved' | 'unapproved') => {
    if (selectedIds.length === 0) {
      showToast('Please select at least one video to update.')
      return
    }
    const updated = videos.map((v) =>
      selectedIds.includes(v.id) ? { ...v, status } : v
    )
    persist(updated)
    setSelectedIds([])
    showToast(`Marked ${selectedIds.length} video(s) as ${status}.`)
  }

  const handleDelete = () => {
    if (selectedIds.length === 0) {
      showToast('Please select at least one video to delete.')
      return
    }
    if (!confirm(`Are you sure you want to delete ${selectedIds.length} video(s)?`)) return
    const updated = videos.filter((v) => !selectedIds.includes(v.id))
    persist(updated)
    setSelectedIds([])
    showToast(`Deleted ${selectedIds.length} video(s).`)
  }

  const toggleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(filteredVideos.map((v) => v.id))
    } else {
      setSelectedIds([])
    }
  }

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  const approvedCount = videos.filter((v) => v.status === 'approved').length
  const unapprovedCount = videos.filter((v) => v.status === 'unapproved').length

  const filteredVideos = videos.filter((v) => {
    if (filter === 'approved' && v.status !== 'approved') return false
    if (filter === 'unapproved' && v.status !== 'unapproved') return false
    if (search.trim()) {
      const q = search.toLowerCase()
      return (
        v.schoolName.toLowerCase().includes(q) ||
        v.email.toLowerCase().includes(q) ||
        v.domainName.toLowerCase().includes(q)
      )
    }
    return true
  })

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manage School Listing Videos - ALL"
        subtitle="Review, approve, or unapprove school promotional and campus tour YouTube videos."
      />

      {toast && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800 shadow-sm">
          {toast}
        </div>
      )}

      {/* Top Filter Buttons matching VidyaVista Reference */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`rounded-lg px-4 py-2 text-xs font-bold transition shadow-xs cursor-pointer ${
            filter === 'all'
              ? 'bg-[#0e7490] text-white shadow-sm'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          All ({videos.length})
        </button>

        <button
          type="button"
          onClick={() => setFilter('approved')}
          className={`rounded-lg px-4 py-2 text-xs font-bold transition shadow-xs cursor-pointer ${
            filter === 'approved'
              ? 'bg-[#15803d] text-white shadow-sm'
              : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
          }`}
        >
          Approved List ({approvedCount})
        </button>

        <button
          type="button"
          onClick={() => setFilter('unapproved')}
          className={`rounded-lg px-4 py-2 text-xs font-bold transition shadow-xs cursor-pointer ${
            filter === 'unapproved'
              ? 'bg-[#d97706] text-white shadow-sm'
              : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200'
          }`}
        >
          Unapproved List ({unapprovedCount})
        </button>
      </div>

      <Card>
        {/* Actions bar matching Reference */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDelete}
              className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-rose-700 transition cursor-pointer"
            >
              Delete
            </button>
            <button
              type="button"
              onClick={() => handleStatusChange('approved')}
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 transition cursor-pointer"
            >
              Approved
            </button>
            <button
              type="button"
              onClick={() => handleStatusChange('unapproved')}
              className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-amber-600 transition cursor-pointer"
            >
              Unapproved
            </button>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Search school name, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs text-slate-800 focus:border-blue-600 focus:outline-hidden min-w-[220px]"
            />
          </div>
        </div>

        {/* Videos Table */}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-100/90 text-slate-700 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200">
              <tr>
                <th className="p-3 w-10">
                  <input
                    type="checkbox"
                    checked={
                      filteredVideos.length > 0 &&
                      selectedIds.length === filteredVideos.length
                    }
                    onChange={(e) => toggleSelectAll(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                </th>
                <th className="p-3 w-20">Status</th>
                <th className="p-3">Username (School)</th>
                <th className="p-3">Email</th>
                <th className="p-3">Created On</th>
                <th className="p-3 w-64">Video URL &amp; Preview</th>
                <th className="p-3">Domain Name</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredVideos.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-slate-400">
                    No videos found matching the criteria.
                  </td>
                </tr>
              ) : (
                filteredVideos.map((item) => {
                  const isChecked = selectedIds.includes(item.id)
                  const isApproved = item.status === 'approved'
                  return (
                    <tr
                      key={item.id}
                      className={`hover:bg-slate-50/70 transition-colors ${
                        isChecked ? 'bg-blue-50/40' : ''
                      }`}
                    >
                      <td className="p-3">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelectOne(item.id)}
                          className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                      </td>
                      <td className="p-3">
                        {isApproved ? (
                          <span
                            title="Approved Video"
                            className="inline-flex size-7 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 text-sm font-bold shadow-2xs"
                          >
                            👍
                          </span>
                        ) : (
                          <span
                            title="Unapproved / Pending Video"
                            className="inline-flex size-7 items-center justify-center rounded-full bg-amber-100 text-amber-700 text-sm font-bold shadow-2xs"
                          >
                            👎
                          </span>
                        )}
                      </td>
                      <td className="p-3 font-bold text-slate-900">
                        {item.schoolName}
                      </td>
                      <td className="p-3 text-slate-600 font-mono text-[11px]">
                        {item.email}
                      </td>
                      <td className="p-3 text-slate-500 whitespace-nowrap">
                        {item.createdOn}
                      </td>
                      <td className="p-3">
                        <div className="w-56 overflow-hidden rounded-xl border border-slate-200 bg-black shadow-xs aspect-video">
                          <iframe
                            src={`https://www.youtube-nocookie.com/embed/${item.youtubeId}`}
                            title={item.schoolName}
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                            className="w-full h-full"
                          />
                        </div>
                        <a
                          href={item.videoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 block text-[10px] text-blue-600 hover:underline truncate w-56"
                        >
                          {item.videoUrl} ↗
                        </a>
                      </td>
                      <td className="p-3 font-mono text-slate-600">
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px]">
                          {item.domainName}
                        </span>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
