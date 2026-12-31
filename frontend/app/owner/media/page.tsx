'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card, PageHeader } from '@/components/admin/ui'
import { useOwner } from '@/components/owner/OwnerContext'
import { api, fileToDataUrl } from '@/lib/admin-api'
import { useSchoolSubscription } from '@/lib/subscription'
import { submitOwnerEdit } from '@/lib/approvals'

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
  const sub = useSchoolSubscription(schoolId)
  const photoCap = sub.plan.photosLimit
  const videoCap = sub.plan.videosLimit

  const [activeTab, setActiveTab] = useState<'photos' | 'videos' | 'resources'>('photos')
  const [msg, setMsg] = useState('')
  const [saving, setSaving] = useState(false)

  // Local Media State
  const [logoUrl, setLogoUrl] = useState<string>(primarySchool?.logo || '')
  const [photos, setPhotos] = useState<MediaPhoto[]>([])
  const [videos, setVideos] = useState<MediaVideo[]>([])
  const [resources, setResources] = useState<MediaResource[]>([])

  const canAddPhoto = photoCap === -1 || photos.length < photoCap
  const canAddVideo = videoCap === -1 || videos.length < videoCap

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
    if (primarySchool?.logo) setLogoUrl(primarySchool.logo)
    let active = true;
    const loadExtras = async () => {
      if (primarySchool?.id) {
        try {
          const res = await api<{ data?: { videos?: MediaVideo[]; resources?: MediaResource[] } }>(
            `/owner/media-extras?schoolId=${encodeURIComponent(String(primarySchool.id))}`
          );
          if (active && res?.data) {
            if (Array.isArray(res.data.videos)) setVideos(res.data.videos);
            if (Array.isArray(res.data.resources)) setResources(res.data.resources);
          }
        } catch {}
      }
      if (!active) return;
      try {
        const saved = localStorage.getItem(`school_media_${schoolId}`)
        if (saved) {
          const parsed = JSON.parse(saved)
          if (Array.isArray(parsed.photos)) setPhotos(parsed.photos)
          if (Array.isArray(parsed.videos) && parsed.videos.length) setVideos((prev) => (prev.length ? prev : parsed.videos))
          if (Array.isArray(parsed.resources) && parsed.resources.length) setResources((prev) => (prev.length ? prev : parsed.resources))
        }
      } catch {}
    };
    loadExtras();
    return () => { active = false; };
  }, [schoolId, primarySchool?.id, primarySchool?.logo])

  const saveMedia = async (newPhotos: MediaPhoto[], newVideos: MediaVideo[], newResources: MediaResource[]) => {
    if (saving) return
    setSaving(true)
    const payload = { photos: newPhotos, videos: newVideos, resources: newResources }
    try {
      localStorage.setItem(`school_media_${schoolId}`, JSON.stringify(payload))
      if (primarySchool?.id) {
        await api('/owner/media-extras', 'POST', { schoolId: primarySchool.id, videos: newVideos, resources: newResources })
      }
      submitOwnerEdit(
        schoolId,
        primarySchool?.name || 'Your School',
        'Media & Photos',
        `Photos & Videos Update (${newPhotos.length} photos, ${newVideos.length} videos)`,
        `Updated media with ${newPhotos.length} gallery photos, ${newVideos.length} YouTube videos, and ${newResources.length} documents.`,
        payload
      )
      setMsg('Saved to database and submitted for Super Admin review!')
      setTimeout(() => setMsg(''), 5000)
    } catch {
      setMsg('Saved for this session.')
    } finally {
      setSaving(false)
    }
  }

  // Add Handlers
  const handleAddPhoto = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!photoUrl.trim()) return
    if (!canAddPhoto) {
      alert(`Plan limit reached! Your ${sub.plan.name} plan allows up to ${photoCap} photos. Upgrade your plan to upload more.`)
      return
    }
    const newP: MediaPhoto = {
      url: photoUrl.trim(),
      caption: photoCaption.trim() || photoCategory,
      category: photoCategory,
    }
    if (primarySchool?.id) {
      try {
        await api(`/owner/schools/${primarySchool.id}/photos`, 'POST', {
          role: 'gallery',
          url: newP.url,
          caption: newP.caption,
          category: newP.category,
        })
      } catch {}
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
    if (videoCap === 0) {
      alert(`Campus videos are not included in the ${sub.plan.name} plan. Upgrade to Basic (up to 2 videos) or Premium (up to 10 videos).`)
      return
    }
    if (!canAddVideo) {
      alert(`Plan limit reached! Your ${sub.plan.name} plan allows up to ${videoCap} videos. Upgrade your plan to add more.`)
      return
    }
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
        title="Photos, Videos & Academic Resources"
        subtitle="Manage multimedia gallery, campus walkthrough videos, and official downloadable documents"
      />

      {msg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 animate-in fade-in">
          {msg}
        </div>
      )}

      {/* Plan Capacity & Limits Banner */}
      <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-2xs">
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-xl bg-blue-600 text-white font-bold text-sm shadow-xs">
            💎
          </span>
          <div>
            <div className="flex items-center gap-2">
              <p className="font-bold text-navy">
                Workspace Plan: <span className="text-brand uppercase">{sub.plan.name}</span>
              </p>
              <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${
                sub.isPaid ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-slate-200 text-slate-700'
              }`}>
                {sub.isPaid ? 'Paid Tier' : 'Free Tier'}
              </span>
            </div>
            <p className="text-slate-500 text-[11px] mt-0.5">
              Photos:{' '}
              <strong className={photos.length >= photoCap && photoCap !== -1 ? 'text-rose-600 font-bold' : 'text-slate-700'}>
                {photos.length} / {photoCap === -1 ? 'Unlimited' : photoCap}
              </strong>{' '}
              • Videos:{' '}
              <strong className={videos.length >= videoCap && videoCap !== -1 ? 'text-rose-600 font-bold' : 'text-slate-700'}>
                {videos.length} / {videoCap === -1 ? 'Unlimited' : videoCap}
              </strong>{' '}
              • Documents:{' '}
              <strong className="text-slate-700">{resources.length} active</strong>
            </p>
          </div>
        </div>

        <Link
          href="/owner/subscription"
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3.5 py-2 font-bold text-white shadow-xs hover:bg-brand/90 transition text-xs shrink-0 self-start sm:self-auto active:scale-95"
        >
          <span>Upgrade Limits</span>
          <span className="text-[10px]">↗</span>
        </Link>
      </div>

      {/* School Logo Section */}
      <Card title="🏫 Official School Logo (Cloudinary / Direct Upload)">
        <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-4">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt="School Logo"
                className="h-16 w-16 rounded-xl object-contain border border-slate-200 bg-white p-1 shadow-xs shrink-0"
              />
            ) : (
              <div className="grid h-16 w-16 shrink-0 place-items-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-xs font-bold text-slate-400">
                No Logo
              </div>
            )}
            <div className="space-y-1">
              <p className="font-bold text-navy">School Brand Logo</p>
              <p className="text-slate-500">
                Displayed in place of the 2-letter initials on your school profile header and directory cards.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="url"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="Paste Cloudinary / Logo URL..."
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs sm:w-64 w-full"
            />
            <button
              type="button"
              onClick={async () => {
                if (!logoUrl.trim()) return
                if (primarySchool?.id) {
                  await api(`/owner/schools/${primarySchool.id}`, 'PATCH', { logo: logoUrl.trim() }).catch(() => null)
                }
                setMsg('School logo URL saved and submitted for review!')
                setTimeout(() => setMsg(''), 4000)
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
                  if (!f) return
                  try {
                    const dataUrl = await fileToDataUrl(f)
                    setLogoUrl(dataUrl)
                    if (primarySchool?.id) {
                      const res = await api<{ data: { url: string } }>(`/owner/schools/${primarySchool.id}/photos`, 'POST', {
                        role: 'logo',
                        fileName: f.name,
                        data: dataUrl,
                        watermark: false,
                      })
                      if (res?.data?.url) setLogoUrl(res.data.url)
                    }
                    setMsg('School logo uploaded successfully!')
                    setTimeout(() => setMsg(''), 4000)
                  } catch (err) {
                    setMsg(err instanceof Error ? err.message : 'Logo upload failed')
                  }
                }}
              />
            </label>
            {logoUrl && (
              <button
                type="button"
                onClick={async () => {
                  setLogoUrl('')
                  if (primarySchool?.id) {
                    await api(`/owner/schools/${primarySchool.id}`, 'PATCH', { logo: '' }).catch(() => null)
                  }
                  setMsg('School logo removed.')
                  setTimeout(() => setMsg(''), 4000)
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
        <div className="space-y-6">
          {videoCap === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50/80 p-8 text-center space-y-4 max-w-xl mx-auto shadow-xs">
              <span className="grid size-12 mx-auto place-items-center rounded-2xl bg-amber-100 text-amber-700 text-2xl font-bold shadow-2xs">
                🔒
              </span>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-navy">Campus Video Walkthroughs Locked</h3>
                <p className="text-xs text-slate-600 leading-relaxed max-w-md mx-auto">
                  Video embedding is not included on the <strong>{sub.plan.name}</strong> tier. Upgrade your workspace to Basic (up to 2 videos) or Premium (up to 10 videos) to embed campus tour videos.
                </p>
              </div>
              <Link
                href="/owner/subscription"
                className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-brand/90 transition active:scale-95"
              >
                Upgrade to Unlock Videos ↗
              </Link>
            </div>
          ) : (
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
                      disabled={saving || !canAddVideo}
                      className="w-full rounded-xl bg-blue-600 py-2.5 font-bold text-white shadow-xs hover:bg-blue-700 transition cursor-pointer disabled:opacity-50"
                    >
                      + Add YouTube Video
                    </button>
                  </form>
                </Card>
              </div>

              <div className="lg:col-span-2">
                <Card title={`Campus Videos (${videos.length} / ${videoCap === -1 ? 'Unlimited' : videoCap})`}>
                  <div className="p-4">
                    {videos.length === 0 ? (
                      <p className="py-8 text-center text-xs text-slate-400 italic">
                        No videos configured yet. When empty, the video section will be hidden from the public profile.
                      </p>
                    ) : (
                      <div className="grid gap-4 sm:grid-cols-2">
                        {videos.map((v, idx) => (
                          <div key={`${v.youtubeId}-${idx}`} className="rounded-xl overflow-hidden border border-slate-200 bg-white shadow-2xs">
                            <iframe
                              className="aspect-video w-full"
                              src={`https://www.youtube.com/embed/${v.youtubeId}`}
                              title={v.title}
                              loading="lazy"
                              allowFullScreen
                            />
                            <div className="p-3 flex items-center justify-between border-t border-slate-100">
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
