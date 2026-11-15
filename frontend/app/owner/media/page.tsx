'use client'

import { useState, useEffect } from 'react'
import { Card, PageHeader } from '@/components/admin/ui'
import { useOwner } from '@/components/owner/OwnerContext'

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
  url: string
  caption: string
  category: string
}

interface MediaVideo {
  title: string
  youtubeId: string
  url?: string
}

interface MediaResource {
  title: string
  url: string
  description: string
  type: string
}

export default function OwnerMediaPage() {
  const { primarySchool } = useOwner()
  const schoolId = primarySchool?.id || 'default'

  const [activeTab, setActiveTab] = useState<'photos' | 'videos' | 'resources'>('photos')
  const [msg, setMsg] = useState('')
  const [saving, setSaving] = useState(false)

  // Local Media State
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
    try {
      const saved = localStorage.getItem(`school_media_${schoolId}`)
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed.photos)) setPhotos(parsed.photos)
        if (Array.isArray(parsed.videos)) setVideos(parsed.videos)
        if (Array.isArray(parsed.resources)) setResources(parsed.resources)
      } else {
        // Initial defaults
        setPhotos([
          { url: 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=1200&q=80', caption: 'Main Campus Quadrangle', category: 'Campus Overview' },
          { url: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1200&q=80', caption: 'Interactive Learning Classrooms', category: 'Classrooms & Labs' },
          { url: 'https://images.unsplash.com/photo-1571260899304-425eee4c7efc?auto=format&fit=crop&w=1200&q=80', caption: 'Senior Computer & Robotics Lab', category: 'Classrooms & Labs' },
        ])
        setVideos([
          { title: `${primarySchool?.name || 'School'} Campus Tour`, youtubeId: 'dQw4w9WgXcQ' },
        ])
        setResources([
          { title: 'Official Academic Curriculum & Syllabus', url: 'https://example.com/syllabus.pdf', description: 'Curriculum framework across all grades', type: 'Syllabus' },
          { title: 'Admission Prospectus & Fee Schedule 2027-28', url: 'https://example.com/prospectus.pdf', description: 'Comprehensive guide to admissions and fees', type: 'Prospectus' },
        ])
      }
    } catch {}
  }, [schoolId, primarySchool?.name])

  const saveMedia = (newPhotos: MediaPhoto[], newVideos: MediaVideo[], newResources: MediaResource[]) => {
    setSaving(true)
    const payload = { photos: newPhotos, videos: newVideos, resources: newResources }
    try {
      localStorage.setItem(`school_media_${schoolId}`, JSON.stringify(payload))
      setMsg('Changes saved! Profile updated successfully.')
      setTimeout(() => setMsg(''), 4000)
    } catch {
      setMsg('Saved for this session.')
    } finally {
      setSaving(false)
    }
  }

  // Add Handlers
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
    // Extract YouTube ID from link or raw ID
    const extractedId =
      videoInput.replace(/.*(?:youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=)([^#&?]*).*/, '$1').trim() || videoInput.trim()
    const newV: MediaVideo = {
      title: videoTitle.trim() || 'Campus Video Walkthrough',
      youtubeId: extractedId,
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
      description: resourceDesc.trim() || `${resourceType} document from the school`,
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
        title="Photos, Videos & Academic Resources"
        subtitle="Manage multimedia gallery, campus walkthrough videos, and official downloadable documents"
      />

      {msg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 animate-in fade-in">
          {msg}
        </div>
      )}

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

      {/* TAB 1: PHOTOS */}
      {activeTab === 'photos' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-1">
            <Card title="Add Campus Photo">
              <form onSubmit={handleAddPhoto} className="p-4 space-y-3.5 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Photo Image URL</label>
                  <input
                    type="url"
                    value={photoUrl}
                    onChange={(e) => setPhotoUrl(e.target.value)}
                    placeholder="https://images.unsplash.com/... or cloud URL"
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
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Specific Caption (Optional)</label>
                  <input
                    type="text"
                    value={photoCaption}
                    onChange={(e) => setPhotoCaption(e.target.value)}
                    placeholder="e.g. Science Laboratory Block A"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full rounded-xl bg-blue-600 py-2.5 font-bold text-white shadow-xs hover:bg-blue-700 transition cursor-pointer"
                >
                  + Add to School Photos
                </button>
              </form>
            </Card>
          </div>

          <div className="lg:col-span-2">
            <Card title={`Gallery Photos (${photos.length})`}>
              <div className="p-4">
                {photos.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-400 italic">No photos added yet.</p>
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
                          onClick={() => {
                            const updated = photos.filter((_, i) => i !== idx)
                            setPhotos(updated)
                            saveMedia(updated, videos, resources)
                          }}
                          className="absolute top-2 right-2 rounded-full bg-rose-600/90 text-white h-6 w-6 flex items-center justify-center text-xs font-bold hover:bg-rose-700 transition cursor-pointer"
                        >
                          ✕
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

      {/* TAB 2: VIDEOS */}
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
                    placeholder="e.g. Drone Campus Walkthrough 2026"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">YouTube URL or Video ID</label>
                  <input
                    type="text"
                    value={videoInput}
                    onChange={(e) => setVideoInput(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=... or ID"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={saving}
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
                    No videos configured yet. When empty, the video section will be hidden from the public profile.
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

      {/* TAB 3: ACADEMIC RESOURCES */}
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
                    placeholder="e.g. CBSE Class 10 Syllabus 2026-27"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Resource Category</label>
                  <select
                    value={resourceType}
                    onChange={(e) => setResourceType(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium"
                  >
                    <option value="Syllabus">Official Curriculum & Syllabus</option>
                    <option value="Prospectus">School Prospectus & Brochure</option>
                    <option value="Admission Form">Offline Application Form</option>
                    <option value="Fee Schedule">Itemized Fee Structure PDF</option>
                    <option value="Sample Paper">Sample Entrance Question Paper</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Download / Document URL</label>
                  <input
                    type="url"
                    value={resourceUrl}
                    onChange={(e) => setResourceUrl(e.target.value)}
                    placeholder="https://school.edu.in/docs/syllabus.pdf"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Brief Description</label>
                  <input
                    type="text"
                    value={resourceDesc}
                    onChange={(e) => setResourceDesc(e.target.value)}
                    placeholder="e.g. Comprehensive guide for academic admissions"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full rounded-xl bg-blue-600 py-2.5 font-bold text-white shadow-xs hover:bg-blue-700 transition cursor-pointer"
                >
                  + Add Document Resource
                </button>
              </form>
            </Card>
          </div>

          <div className="lg:col-span-2">
            <Card title={`Published Resources (${resources.length})`}>
              <div className="p-4">
                {resources.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-400 italic">
                    No academic resources added. When empty, the Academic Resources section is completely hidden from public visitors.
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
