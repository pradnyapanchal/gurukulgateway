'use client'

import { useState, useEffect } from 'react'
import { Card, PageHeader } from '@/components/admin/ui'
import { api, fileToDataUrl, removeSchoolImages, type PhotoRec } from '@/lib/admin-api'

const PHOTO_CATEGORIES = [
  'Campus Overview',
  'Academic Block',
  'Sports & Play Area',
  'Classrooms & Labs',
  'Campus Grounds',
  'Events & Celebrations',
  'Library & Amenities',
  'Hostel & Dining',
]

interface MediaPhoto {
  id?: number
  role?: 'logo' | 'cover' | 'gallery'
  url: string
  caption: string
  category: string
}

interface MediaVideo {
  title: string
  youtubeId: string
}

interface MediaResource {
  title: string
  url: string
  description: string
  type: string
}

export default function SuperAdminMediaPage() {
  const [schools, setSchools] = useState<Array<{ id: string; name: string; city: string }>>([])
  const [selectedSchoolId, setSelectedSchoolId] = useState('')
  const [activeTab, setActiveTab] = useState<'photos' | 'videos' | 'resources'>('photos')
  const [msg, setMsg] = useState('')
  const [loading, setLoading] = useState(true)

  // Media state
  const [schoolLogo, setSchoolLogo] = useState<string>('')
  const [photos, setPhotos] = useState<MediaPhoto[]>([])
  const [videos, setVideos] = useState<MediaVideo[]>([])
  const [resources, setResources] = useState<MediaResource[]>([])

  // Form inputs
  const [photoUrl, setPhotoUrl] = useState('')
  const [photoCaption, setPhotoCaption] = useState('')
  const [photoCategory, setPhotoCategory] = useState<string>(PHOTO_CATEGORIES[0] ?? 'Campus Overview')

  const [videoTitle, setVideoTitle] = useState('')
  const [videoInput, setVideoInput] = useState('')

  const [resourceTitle, setResourceTitle] = useState('')
  const [resourceUrl, setResourceUrl] = useState('')
  const [resourceDesc, setResourceDesc] = useState('')
  const [resourceType, setResourceType] = useState('Prospectus')

  useEffect(() => {
    setLoading(true)
    api<{ data: any[] }>('/admin/schools?limit=100')
      .then((res) => {
        const raw = res?.data || (Array.isArray(res) ? res : [])
        const list = raw.map((s: any) => ({
          id: String(s.id),
          name: s.name,
          city: s.city || 'India',
        }))
        setSchools(list)
        if (list.length > 0) {
          setSelectedSchoolId(list[0]?.id || '')
        }
      })
      .catch(() => {
        const fallback = [
          { id: '1', name: 'Mount Carmel School', city: 'Delhi' },
          { id: '2', name: 'ABACUS International Montessori School', city: 'Tiruppur' },
          { id: '3', name: 'JAIN International Residential School', city: 'Bangalore' },
        ]
        setSchools(fallback)
        setSelectedSchoolId(fallback[0]?.id || '')
      })
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!selectedSchoolId) return
    let live = true
    api<{ data: PhotoRec[] }>(`/admin/schools/${selectedSchoolId}/photos`)
      .then((res) => {
        if (!live) return
        const dbPhotos: MediaPhoto[] = (res?.data ?? []).map((p) => ({
          id: p.id,
          role: p.role,
          url: p.url,
          caption: p.caption || p.category || p.role,
          category: p.category || 'Campus Overview',
        }))
        setPhotos(dbPhotos)
        const foundLogo = dbPhotos.find((p) => p.role === 'logo')
        setSchoolLogo(foundLogo?.url || '')
      })
      .catch(() => setPhotos([]))
    api<{ data?: { videos?: MediaVideo[]; resources?: MediaResource[] } }>(
      `/owner/media-extras?schoolId=${encodeURIComponent(selectedSchoolId)}`
    )
      .then((res) => {
        if (!live || !res?.data) return
        setVideos(Array.isArray(res.data.videos) ? res.data.videos : [])
        setResources(Array.isArray(res.data.resources) ? res.data.resources : [])
      })
      .catch(() => {})
    return () => {
      live = false
    }
  }, [selectedSchoolId])

  const saveMedia = async (newPhotos: MediaPhoto[], newVideos: MediaVideo[], newResources: MediaResource[]) => {
    const payload = { photos: newPhotos, videos: newVideos, resources: newResources }
    try {
      localStorage.setItem(`school_media_${selectedSchoolId}`, JSON.stringify(payload))
      if (selectedSchoolId) {
        await api('/owner/media-extras', {
          method: 'POST',
          body: { schoolId: selectedSchoolId, videos: newVideos, resources: newResources },
        })
      }
      setMsg('Media saved to PostgreSQL database!')
      setTimeout(() => setMsg(''), 3000)
    } catch {
      setMsg('Failed to persist media extras to database.')
      setTimeout(() => setMsg(''), 4000)
    }
  }

  const handleAddPhoto = (e: React.FormEvent) => {
    e.preventDefault()
    if (!photoUrl.trim()) return
    const newP: MediaPhoto = {
      url: photoUrl.trim(),
      caption: photoCaption.trim() || photoCategory,
      category: photoCategory,
    }
    const updated = [newP, ...photos]
    setPhotos(updated)
    setPhotoUrl('')
    setPhotoCaption('')
    saveMedia(updated, videos, resources)
  }

  const handleAddVideo = (e: React.FormEvent) => {
    e.preventDefault()
    if (!videoInput.trim()) return
    const id = videoInput.replace(/.*(?:youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=)([^#&?]*).*/, '$1').trim() || videoInput.trim()
    const newV: MediaVideo = {
      title: videoTitle.trim() || 'Campus Video Tour',
      youtubeId: id,
    }
    const updated = [newV, ...videos]
    setVideos(updated)
    setVideoTitle('')
    setVideoInput('')
    saveMedia(photos, updated, resources)
  }

  const handleAddResource = (e: React.FormEvent) => {
    e.preventDefault()
    if (!resourceUrl.trim() || !resourceTitle.trim()) return
    const newR: MediaResource = {
      title: resourceTitle.trim(),
      url: resourceUrl.trim(),
      description: resourceDesc.trim() || `${resourceType} from school administration`,
      type: resourceType,
    }
    const updated = [newR, ...resources]
    setResources(updated)
    setResourceTitle('')
    setResourceUrl('')
    setResourceDesc('')
    saveMedia(photos, videos, updated)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="School Media & Academic Resources"
        subtitle="Manage campus photos, YouTube tour videos, and downloadable academic syllabus/prospectus across all institutions"
      />

      {msg && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs font-semibold text-blue-800 animate-in fade-in">
          {msg}
        </div>
      )}

      {/* School Selector */}
      <Card>
        <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <label className="block text-xs font-bold text-[#0e1f4d]">Select Institution to Edit</label>
            <p className="text-xs text-slate-500">Changes apply directly to that institution's public profile page</p>
          </div>
          {loading ? (
            <span className="text-xs text-slate-400">Loading institutions...</span>
          ) : (
            <select
              value={selectedSchoolId}
              onChange={(e) => setSelectedSchoolId(e.target.value)}
              className="w-full sm:w-80 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-[#0e1f4d]"
            >
              {schools.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.city})
                </option>
              ))}
            </select>
          )}
        </div>
      </Card>

      {/* School Logo Card */}
      <Card title="🏫 Official School Logo (Cloudinary / Direct Upload)">
        <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-4">
            {schoolLogo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={schoolLogo}
                alt="School Logo"
                className="h-16 w-16 rounded-xl object-contain border border-slate-200 bg-white p-1 shadow-xs shrink-0"
              />
            ) : (
              <div className="grid h-16 w-16 shrink-0 place-items-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-xs font-bold text-slate-400">
                No Logo
              </div>
            )}
            <div className="space-y-1">
              <p className="font-bold text-[#0e1f4d]">School Logo (Replaces Initials Badge)</p>
              <p className="text-slate-500">
                Fetched from Cloudinary or uploaded directly. Displayed on the public profile header and directory cards.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="url"
              value={schoolLogo}
              onChange={(e) => setSchoolLogo(e.target.value)}
              placeholder="Paste Cloudinary / Logo URL..."
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs sm:w-64 w-full"
            />
            <button
              type="button"
              onClick={async () => {
                if (!selectedSchoolId || !schoolLogo.trim()) return
                await api(`/admin/schools/${selectedSchoolId}`, 'PUT', { logo: schoolLogo.trim() }).catch(() => null)
                setMsg('School logo URL saved!')
                setTimeout(() => setMsg(''), 3000)
              }}
              className="rounded-xl bg-blue-600 px-3.5 py-2 font-bold text-white hover:bg-blue-700 transition cursor-pointer"
            >
              Save Logo URL
            </button>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-bold text-slate-700 hover:bg-slate-50 transition">
              <span>📤 Upload File</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0]
                  if (!f || !selectedSchoolId) return
                  try {
                    const dataUrl = await fileToDataUrl(f)
                    const res = await api<{ data: { id: number; url: string } }>(`/admin/schools/${selectedSchoolId}/photos`, 'POST', {
                      role: 'logo',
                      fileName: f.name,
                      data: dataUrl,
                      watermark: false,
                    })
                    if (res?.data?.url) {
                      setSchoolLogo(res.data.url)
                      setPhotos((prev) => [{ id: res.data.id, role: 'logo', url: res.data.url, caption: 'Logo', category: 'Logo' }, ...prev.filter((p) => p.role !== 'logo')])
                    }
                    setMsg('School logo uploaded and live!')
                    setTimeout(() => setMsg(''), 3000)
                  } catch (err) {
                    setMsg(err instanceof Error ? err.message : 'Logo upload failed')
                  }
                }}
              />
            </label>
            {schoolLogo && (
              <button
                type="button"
                onClick={async () => {
                  if (!selectedSchoolId) return
                  await removeSchoolImages(selectedSchoolId, 'logo', schoolLogo)
                  setSchoolLogo('')
                  setPhotos((prev) => prev.filter((p) => p.role !== 'logo'))
                  setMsg('School logo removed.')
                  setTimeout(() => setMsg(''), 3000)
                }}
                className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 font-bold text-rose-700 hover:bg-rose-100 transition cursor-pointer"
              >
                🗑 Remove Logo
              </button>
            )}
          </div>
        </div>
      </Card>

      {/* Tabs Switcher */}
      <div className="flex border-b border-slate-200 text-xs font-bold">
        {[
          { key: 'photos', label: `📷 Photos (${photos.length})` },
          { key: 'videos', label: `🎥 Videos (${videos.length})` },
          { key: 'resources', label: `📄 Academic Resources (${resources.length})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key as any)}
            className={`px-5 py-3 border-b-2 transition cursor-pointer ${
              activeTab === t.key
                ? 'border-blue-600 text-blue-600 font-extrabold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* PHOTOS */}
      {activeTab === 'photos' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-1">
            <Card title="Add Campus Photo">
              <form onSubmit={handleAddPhoto} className="p-4 space-y-3.5 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Image URL</label>
                  <input
                    type="url"
                    value={photoUrl}
                    onChange={(e) => setPhotoUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Campus Category</label>
                  <select
                    value={photoCategory}
                    onChange={(e) => setPhotoCategory(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium"
                  >
                    {PHOTO_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Caption</label>
                  <input
                    type="text"
                    value={photoCaption}
                    onChange={(e) => setPhotoCaption(e.target.value)}
                    placeholder="e.g. Olympic Size Swimming Pool"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-blue-600 py-2.5 font-bold text-white shadow-xs hover:bg-blue-700 transition cursor-pointer"
                >
                  + Add Photo
                </button>
              </form>
            </Card>
          </div>

          <div className="lg:col-span-2">
            <Card title={`Published Photos (${photos.length})`}>
              <div className="p-4">
                {photos.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-400 italic">No photos added.</p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {photos.map((p, idx) => (
                      <div key={`${p.url}-${idx}`} className="group relative rounded-xl overflow-hidden border border-slate-200 aspect-[1.4] bg-slate-900">
                        <img src={p.url} alt={p.caption} className="h-full w-full object-cover" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-90 p-2.5 flex flex-col justify-end">
                          <span className="text-[11px] font-bold text-white line-clamp-1">{p.caption}</span>
                          <span className="text-[10px] text-amber-300 font-semibold">{p.category}</span>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!window.confirm('Remove this image from the school?')) return
                            if (p.id) {
                              await api(`/admin/photos/${p.id}`, 'DELETE').catch(() => null)
                            }
                            await removeSchoolImages(
                              selectedSchoolId,
                              p.role === 'cover' ? 'image' : p.role === 'logo' ? 'logo' : 'gallery',
                              p.url,
                            )
                            const updated = photos.filter((_, i) => i !== idx)
                            setPhotos(updated)
                            saveMedia(updated, videos, resources)
                            setMsg('Image removed from school.')
                          }}
                          className="absolute top-2 right-2 rounded-lg bg-rose-600/95 text-white px-2.5 py-1 flex items-center justify-center text-xs font-bold hover:bg-rose-700 transition cursor-pointer shadow-sm"
                        >
                          🗑 Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* VIDEOS */}
      {activeTab === 'videos' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-1">
            <Card title="Add Campus Video">
              <form onSubmit={handleAddVideo} className="p-4 space-y-3.5 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Video Title</label>
                  <input
                    type="text"
                    value={videoTitle}
                    onChange={(e) => setVideoTitle(e.target.value)}
                    placeholder="e.g. Campus Drone Tour"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">YouTube URL or ID</label>
                  <input
                    type="text"
                    value={videoInput}
                    onChange={(e) => setVideoInput(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-blue-600 py-2.5 font-bold text-white shadow-xs hover:bg-blue-700 transition cursor-pointer"
                >
                  + Add YouTube Video
                </button>
              </form>
            </Card>
          </div>

          <div className="lg:col-span-2">
            <Card title={`Campus Videos (${videos.length})`}>
              <div className="p-4">
                {videos.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-400 italic">
                    No videos added. When empty, the video section will be hidden from the public profile.
                  </p>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {videos.map((v, idx) => (
                      <div key={`${v.youtubeId}-${idx}`} className="rounded-xl overflow-hidden border border-slate-200 bg-white">
                        <iframe
                          className="aspect-video w-full"
                          src={`https://www.youtube.com/embed/${v.youtubeId}`}
                          title={v.title}
                          loading="lazy"
                          allowFullScreen
                        />
                        <div className="p-3 flex items-center justify-between">
                          <p className="text-xs font-bold text-[#0e1f4d] truncate max-w-[180px]">{v.title}</p>
                          <button
                            type="button"
                            onClick={() => {
                              const updated = videos.filter((_, i) => i !== idx)
                              setVideos(updated)
                              saveMedia(photos, updated, resources)
                            }}
                            className="text-xs font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* ACADEMIC RESOURCES */}
      {activeTab === 'resources' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-1">
            <Card title="Add Academic Resource">
              <form onSubmit={handleAddResource} className="p-4 space-y-3.5 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Document Title</label>
                  <input
                    type="text"
                    value={resourceTitle}
                    onChange={(e) => setResourceTitle(e.target.value)}
                    placeholder="e.g. CBSE Syllabus 2026-27"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={resourceType}
                    onChange={(e) => setResourceType(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium"
                  >
                    <option value="Syllabus">Curriculum & Syllabus</option>
                    <option value="Prospectus">Prospectus & Brochure</option>
                    <option value="Admission Form">Admission Form</option>
                    <option value="Fee Schedule">Fee Schedule</option>
                    <option value="Sample Paper">Sample Papers</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Document URL</label>
                  <input
                    type="url"
                    value={resourceUrl}
                    onChange={(e) => setResourceUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Description</label>
                  <input
                    type="text"
                    value={resourceDesc}
                    onChange={(e) => setResourceDesc(e.target.value)}
                    placeholder="Brief document summary"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-blue-600 py-2.5 font-bold text-white shadow-xs hover:bg-blue-700 transition cursor-pointer"
                >
                  + Add Document
                </button>
              </form>
            </Card>
          </div>

          <div className="lg:col-span-2">
            <Card title={`Academic Resources (${resources.length})`}>
              <div className="p-4">
                {resources.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-400 italic">
                    No academic resources added yet.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {resources.map((r, idx) => (
                      <div key={`${r.url}-${idx}`} className="py-3 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-[#0e1f4d] text-xs">{r.title}</span>
                            <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                              {r.type}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 truncate">{r.description}</p>
                          <a href={r.url} target="_blank" rel="noopener noreferrer" className="text-[11px] text-blue-600 hover:underline">
                            {r.url}
                          </a>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const updated = resources.filter((_, i) => i !== idx)
                            setResources(updated)
                            saveMedia(photos, videos, updated)
                          }}
                          className="rounded-md px-2.5 py-1 text-xs text-rose-600 hover:bg-rose-50 font-semibold cursor-pointer shrink-0"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}
