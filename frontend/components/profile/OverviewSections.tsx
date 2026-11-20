'use client'

import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import Reveal from '@/components/home/Reveal'
import type { ListedSchool } from '@/components/schools/types'
import { classRange, levelTone, TONE, type SchoolProfile, type Tone } from './data'
import { IconCalendar, IconCap, IconCheck, IconClock, IconList, IconTrend, IconUser } from './ProfileIcons'
import { AnimatedNumber } from './motion'
import { PANEL, PanelHeading, SUBTITLE_TOP, WRAP } from './ui'
import PhotoLightboxModal from './PhotoLightboxModal'
import SchoolFacts from './SchoolFacts'
import { useAdmissionsModal } from './AdmissionsModalContext'
import { getSchoolClaimState, getSchoolSectionVerifications } from '@/lib/claim-state'

const SCROLL = 'scroll-mt-[3.9rem]'

export function Gallery({ school }: Readonly<{ school: ListedSchool }>) {
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [activePhotoIdx, setActivePhotoIdx] = useState(0)

  // Part 5 rules:
  // - No photos: hide the gallery block entirely (no dummy fillers or "0 photos").
  // - Exactly 1 photo: show that one photo complete, natural proportions.
  // - 2 or more: gallery with cover first and thumbnails.
  // - Logo: never put into gallery or used as a fake thumbnail.
  const rawPhotos = [...(school.gallery ?? []), ...(school.image ? [school.image] : [])]
    .filter((src, idx, arr) => Boolean(src) && arr.indexOf(src) === idx)
    .filter((src) => !src.toLowerCase().includes('logo'));

  if (rawPhotos.length === 0) {
    return null;
  }

  const photos = rawPhotos.map((src, i) => ({
    src,
    label: i === 0 ? 'Campus Overview' : `Campus Photo ${i + 1}`,
  }));

  const openPhoto = (index: number) => {
    setActivePhotoIdx(index)
    setLightboxOpen(true)
  }

  if (photos.length === 1) {
    const single = photos[0]!;
    return (
      <>
        <div className="relative h-[clamp(16rem,28vw,26rem)] w-full overflow-hidden rounded-[1.8rem] border border-slate-200/80 shadow-md">
          <button
            type="button"
            onClick={() => openPhoto(0)}
            className="group absolute inset-0 w-full h-full text-left cursor-pointer"
            aria-label="View photo"
          >
            <div
              aria-hidden="true"
              className="anim-settle absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
              style={{ backgroundImage: `url("${single.src}")` }}
            />
            <span className="absolute left-4 top-4 rounded-full bg-white/90 px-4 py-1.5 text-[0.804rem] font-semibold text-[#0e1f4d] shadow-sm">
              {single.label}
            </span>
            <span className="absolute bottom-4 right-4 rounded-full bg-black/70 px-3.5 py-1.5 text-xs font-semibold text-white shadow-lg backdrop-blur-xs">
              🔍 Click to enlarge
            </span>
          </button>
        </div>

        <PhotoLightboxModal
          photos={photos}
          currentIndex={activePhotoIdx}
          isOpen={lightboxOpen}
          onClose={() => setLightboxOpen(false)}
          onIndexChange={setActivePhotoIdx}
        />
      </>
    );
  }

  const [main, ...rest] = photos;
  const thumbs = rest.slice(0, 4);
  return (
    <>
      <div className="grid h-[clamp(16rem,34vw,34rem)] gap-2.5 md:grid-cols-[2fr_1fr]">
        <div className="relative overflow-hidden rounded-[1.8rem]">
          <button
            type="button"
            onClick={() => openPhoto(0)}
            className="group absolute inset-0 w-full h-full text-left cursor-pointer"
            aria-label="View overview photo"
          >
            <div
              aria-hidden="true"
              className="anim-settle absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
              style={{ backgroundImage: `url("${main?.src ?? ''}")` }}
            />
            <span className="absolute left-4 top-4 rounded-full bg-white/90 px-4 py-1.5 text-[0.804rem] font-semibold text-[#0e1f4d]">
              {main?.label}
            </span>
            <span className="btn-shine btn-shine-dark absolute bottom-5 right-5 rounded-full bg-white px-5 py-2.5 text-[0.87rem] font-semibold text-[#0e1f4d] shadow-lg transition active:scale-95">
              View all {photos.length} photos
            </span>
          </button>
        </div>
        <div className="hidden grid-cols-2 grid-rows-2 gap-2.5 md:grid">
          {thumbs.map((p, idx) => (
            <button
              key={p.label}
              type="button"
              onClick={() => openPhoto(idx + 1)}
              className="zoom-frame group relative overflow-hidden rounded-2xl cursor-pointer text-left"
              aria-label={`View ${p.label}`}
            >
              <span
                aria-hidden="true"
                className="zoom-img absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
                style={{ backgroundImage: `url("${p.src}")` }}
              />
              <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-[#050d26]/75 to-transparent px-3 pb-2 pt-6 text-[0.762rem] font-semibold text-white">
                {p.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      <PhotoLightboxModal
        photos={photos}
        currentIndex={activePhotoIdx}
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        onIndexChange={setActivePhotoIdx}
      />
    </>
  );
}

function Tile({ tone, icon, value, label }: Readonly<{ tone: Tone; icon: ReactNode; value: number; label: string }>) {
  const t = TONE[tone]
  return (
    <div className="flex items-center gap-4 rounded-xl px-5 py-3 transition duration-300 hover:shadow-md" style={{ background: t.bg, color: t.text }}>
      <span className="shrink-0">{icon}</span>
      <div>
        <p className="text-[1.305rem] font-bold leading-none"><AnimatedNumber value={value} /></p>
        <p className="mt-1 text-[0.791rem]" style={{ color: t.sub }}>{label}</p>
      </div>
    </div>
  )
}

export function ApplyingStrip({ profile }: Readonly<{ profile: SchoolProfile }>) {
  const { apply } = profile
  return (
    <div className={`${PANEL} flex flex-col gap-4 p-3.5! lg:flex-row lg:items-center`}>
      <div className="flex items-center gap-4 px-2 lg:w-[21.5rem] lg:shrink-0">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#e8f0ff] text-[#3441d6]"><IconTrend className="h-6 w-6" /></span>
        <div>
          <p className="text-[0.989rem] font-bold text-[#0e1f4d]">Parents are applying</p>
          <p className="text-[0.791rem] text-slate-500">People who applied to this school</p>
        </div>
      </div>
      <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Reveal delay={80}><Tile tone="blue" icon={<IconClock className="h-7 w-7" />} value={apply.lastHour} label="applied · Last hour" /></Reveal>
        <Reveal delay={160}><Tile tone="green" icon={<IconCalendar className="h-7 w-7" />} value={apply.last24} label="applied · Last 24 hours" /></Reveal>
        <Reveal delay={240}><Tile tone="amber" icon={<IconTrend className="h-7 w-7" />} value={apply.month} label="applied · This month" /></Reveal>
        <Reveal delay={320}><Tile tone="purple" icon={<IconUser className="h-7 w-7" />} value={apply.year} label="applied · This year" /></Reveal>
      </div>
    </div>
  )
}

function About({ school, profile }: Readonly<{ school: ListedSchool; profile: SchoolProfile }>) {
  const [descExpanded, setDescExpanded] = useState(false)
  const [highlightsExpanded, setHighlightsExpanded] = useState(false)
  const [showFullAbout, setShowFullAbout] = useState(false)

  const fallbackBio = `${school.name} is a renowned ${school.type ? school.type.toLowerCase() : 'educational institution'} located in ${school.city}, ${school.state}. Offering ${school.boards?.length ? school.boards.join(', ') : 'comprehensive'} curriculum for ${school.classes ? `classes ${school.classes}` : 'all levels'}, the school fosters academic excellence, leadership, holistic co-curricular development, and individual student care.`
  const fullDesc = school.description?.trim() || school.about?.trim() || fallbackBio
  const isLongDesc = fullDesc.length > 280
  const hasExtraAbout = Boolean(school.about && school.about.trim() !== '' && school.about.trim() !== school.description?.trim())

  const allHighlights = profile.highlights || []
  const initialHighlightsCount = 8
  const displayedHighlights = highlightsExpanded ? allHighlights : allHighlights.slice(0, initialHighlightsCount)

  const effectiveClassLevels =
    school.classLevels && school.classLevels.length > 0
      ? school.classLevels
      : school.classes
        ? classRange(school.classes)
        : ['Primary', 'Middle', 'Secondary', 'Senior Secondary']

  return (
    <Reveal variant="left" as="article" className={PANEL}>
      <div className="flex items-center justify-between">
        <PanelHeading icon={<IconCap className="h-5 w-5" />} title={`About ${school.name}`} />
        {getSchoolSectionVerifications(school).about && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[0.72rem] font-bold text-emerald-700 border border-emerald-200">
            ✓ Verified
          </span>
        )}
      </div>
      <p className={SUBTITLE_TOP}>A summary of the school, what it offers and how it is run.</p>

      {fullDesc && (
        <div className="mt-4">
          <p
            className={`text-[clamp(0.831rem,0.83rem+0.35vw,1.01rem)] leading-[1.65] text-slate-700 whitespace-pre-line transition-all duration-300 ${
              !descExpanded && isLongDesc ? 'line-clamp-4' : ''
            }`}
          >
            {fullDesc}
          </p>
          {isLongDesc && (
            <button
              type="button"
              onClick={() => setDescExpanded((p) => !p)}
              className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-800 hover:underline cursor-pointer"
            >
              <span>{descExpanded ? 'Read less ↑' : 'Read more →'}</span>
            </button>
          )}
        </div>
      )}

      {hasExtraAbout && (
        <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Campus Overview &amp; Heritage History</h4>
            <button
              type="button"
              onClick={() => setShowFullAbout((p) => !p)}
              className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
            >
              {showFullAbout ? 'Read less ↑' : 'Read more →'}
            </button>
          </div>
          <p className={`mt-2 text-xs leading-relaxed text-slate-600 whitespace-pre-line transition-all duration-300 ${!showFullAbout ? 'line-clamp-3' : ''}`}>
            {school.about}
          </p>
        </div>
      )}

      {allHighlights.length > 0 && (
        <div className="mt-6">
          <div className="flex items-center justify-between">
            <h3 className="text-[1.05rem] font-bold text-[#0e1f4d]">Key Campus Highlights</h3>
            {allHighlights.length > initialHighlightsCount && (
              <button
                type="button"
                onClick={() => setHighlightsExpanded((p) => !p)}
                className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
              >
                {highlightsExpanded ? 'Show fewer ▴' : `Show all (${allHighlights.length}) ▾`}
              </button>
            )}
          </div>
          {/* Two columns, filled top to bottom like the design */}
          <ul
            className="mt-3.5 grid gap-x-8 gap-y-2.5 sm:grid-flow-col sm:grid-cols-2 sm:grid-rows-[repeat(var(--rows),auto)]"
            style={{ '--rows': Math.max(1, Math.ceil(displayedHighlights.length / 2)) } as CSSProperties}
          >
            {displayedHighlights.map((h, i) => (
              <Reveal as="li" key={`${h}-${i}`} delay={i * 50} className="flex items-center gap-2.5 text-[0.88rem] sm:text-[0.92rem] text-slate-700">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#d9f3e8] text-[#1a9a6c]">
                  <IconCheck className="h-3.5 w-3.5" />
                </span>
                <span>{h}</span>
              </Reveal>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-6 grid gap-6 md:grid-cols-2 md:gap-0 border-t border-slate-100 pt-5">
        <div className="md:pr-8">
          <h3 className="text-[1.05rem] font-bold text-[#0e1f4d]">Class levels offered</h3>
          <ul className="mt-3.5 flex flex-wrap gap-2.5">
            {effectiveClassLevels.map((l, i) => {
              const t = TONE[levelTone(l)]
              return (
                <Reveal as="li" key={`${l}-${i}`} variant="zoom" delay={i * 60}>
                  <span className="block rounded-lg px-3.5 py-1.5 text-[0.86rem] font-semibold transition duration-200 hover:shadow-xs" style={{ background: t.bg, color: t.text }}>{l}</span>
                </Reveal>
              )
            })}
          </ul>
        </div>
        <div className="md:border-l md:border-slate-200 md:pl-8">
          <h3 className="text-[1.05rem] font-bold text-[#0e1f4d]">Languages taught</h3>
          <ul className="mt-3.5 flex flex-wrap gap-2.5">
            {profile.languages.map((l, i) => (
              <Reveal as="li" key={`${l.name}-${i}`} variant="zoom" delay={i * 70}>
                <span className="flex items-center gap-2.5 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-4 text-[0.88rem] font-medium text-[#0e1f4d] transition duration-200 hover:shadow-xs">
                  <span className="grid h-7 w-7 place-items-center rounded-full text-[0.76rem] font-bold text-white" style={{ background: l.color }}>{l.name.charAt(0)}</span>{l.name}
                </span>
              </Reveal>
            ))}
          </ul>
          <p className="mt-3 text-[0.82rem] leading-relaxed text-slate-500">{profile.languageNote}</p>
        </div>
      </div>
    </Reveal>
  )
}

const STEPS: readonly [title: string, text: string][] = [
  ['Register', 'Create a free parent account'],
  ['Shortlist', 'Compare schools and fees'],
  ['Apply', 'Send one form to many schools'],
  ['Pay & submit', 'Pay the application fee online'],
  ['Track', 'Follow status on your dashboard'],
]

function HowToApply() {
  const { openApply } = useAdmissionsModal()
  return (
    <Reveal variant="fade" delay={120} as="aside" className={PANEL}>
      <PanelHeading icon={<IconList className="h-5 w-5" />} title="How to apply" />
      <ol className="mt-5">
        {STEPS.map(([title, text], i) => (
          <Reveal as="li" key={title} delay={120 + i * 110} className="relative flex gap-4 pb-6 last:pb-4">
            {i < STEPS.length - 1 && <span aria-hidden="true" className="absolute left-[0.95rem] top-9 h-[calc(100%-1.6rem)] w-px bg-slate-200" />}
            <span className="grid h-[2rem] w-[2rem] shrink-0 place-items-center rounded-full border border-slate-300 bg-white text-[0.804rem] font-semibold text-[#0e1f4d]">{i + 1}</span>
            <div>
              <p className="text-[0.949rem] font-semibold leading-tight text-[#0e1f4d]">{title}</p>
              <p className="mt-1 text-[0.839rem] text-slate-500">{text}</p>
            </div>
          </Reveal>
        ))}
      </ol>
      <button
        type="button"
        onClick={openApply}
        className="btn-shine btn-shine-dark mt-1 block w-full rounded-xl border border-slate-200 bg-white py-3.5 text-center text-[0.949rem] font-semibold text-[#3441d6] transition duration-200 hover:border-[#3441d6] hover:bg-[#f3f5ff] hover:shadow-md active:scale-[0.98] cursor-pointer"
      >
        Start application
      </button>
    </Reveal>
  )
}

function ImportantDatesCard({ school }: Readonly<{ school: ListedSchool }>) {
  const [dates, setDates] = useState<{
    session?: string
    applicationDeadline?: string
    entranceAssessmentDate?: string
    interviewSchedule?: string
    meritListDate?: string
  }>({
    session: school.session || '2027-28',
    applicationDeadline: '30 Nov 2026',
    entranceAssessmentDate: '15 Dec 2026',
    interviewSchedule: '20 Dec 2026',
    meritListDate: '05 Jan 2027',
  })

  useEffect(() => {
    try {
      const stored =
        localStorage.getItem(`school_admission_dates_${school.id}`) ||
        localStorage.getItem(`school_admission_dates_${school.slug}`)
      if (stored) {
        const parsed = JSON.parse(stored)
        setDates((prev) => ({ ...prev, ...parsed }))
      }
    } catch {}

    const handleApproved = (e: any) => {
      if (
        e.detail?.schoolId === String(school.id) ||
        e.detail?.schoolId === school.slug ||
        e.detail?.schoolId === 'welham-girls-school-dehradun'
      ) {
        setDates((prev) => ({ ...prev, ...e.detail.dates }))
      }
    }
    window.addEventListener('school_admission_dates_approved', handleApproved as EventListener)
    return () => window.removeEventListener('school_admission_dates_approved', handleApproved as EventListener)
  }, [school.id, school.slug])

  return (
    <Reveal variant="fade" delay={130} as="div" className="rounded-2xl border border-amber-200/90 bg-gradient-to-br from-[#fffbeb] via-[#fefce8] to-white p-5 shadow-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-amber-500 text-sm text-white shadow-xs">
            📅
          </span>
          <div>
            <h4 className="text-[0.91rem] font-bold text-amber-950">Admission Important Dates</h4>
            <p className="text-[0.72rem] text-amber-700">Official schedule &amp; entrance dates</p>
          </div>
        </div>
        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
          {dates.session || school.session}
        </span>
      </div>
      <div className="mt-3.5 space-y-2">
        <div className="flex items-center justify-between rounded-xl bg-white/80 p-2.5 border border-amber-200/60 text-xs">
          <span className="font-semibold text-slate-800">Application Deadline</span>
          <span className="font-bold text-amber-900 bg-amber-50 px-2 py-0.5 rounded-md">{dates.applicationDeadline}</span>
        </div>
        <div className="flex items-center justify-between rounded-xl bg-white/80 p-2.5 border border-amber-200/60 text-xs">
          <span className="font-semibold text-slate-800">Entrance Assessment</span>
          <span className="font-bold text-blue-900 bg-blue-50 px-2 py-0.5 rounded-md">{dates.entranceAssessmentDate}</span>
        </div>
        {dates.interviewSchedule && (
          <div className="flex items-center justify-between rounded-xl bg-white/80 p-2.5 border border-amber-200/60 text-xs">
            <span className="font-semibold text-slate-800">Principal Interview</span>
            <span className="font-bold text-purple-900 bg-purple-50 px-2 py-0.5 rounded-md">{dates.interviewSchedule}</span>
          </div>
        )}
      </div>
      <a
        href="#admissions"
        className="mt-3.5 block w-full rounded-xl bg-amber-500 py-2.5 text-center text-[0.82rem] font-bold text-white shadow-xs transition hover:bg-amber-600 active:scale-[0.98]"
      >
        View all admission dates &amp; steps →
      </a>
    </Reveal>
  )
}

function AdmissionsCounselCard({ school }: Readonly<{ school: ListedSchool }>) {
  const { openCounselling } = useAdmissionsModal()
  return (
    <Reveal variant="fade" delay={140} as="div" className="rounded-2xl border border-emerald-200/90 bg-gradient-to-br from-[#f0fdf4] to-[#e6fcf5] p-5 shadow-xs">
      <div className="flex items-center gap-2.5">
        <span className="grid h-8 w-8 place-items-center rounded-xl bg-emerald-600 text-sm text-white shadow-xs">
          💬
        </span>
        <div>
          <h4 className="text-[0.91rem] font-bold text-emerald-950">Free Admission Guidance</h4>
          <p className="text-[0.74rem] text-emerald-700">Dedicated counselor for {school.name}</p>
        </div>
      </div>
      <p className="mt-2.5 text-[0.804rem] leading-relaxed text-emerald-900/80">
        Get independent guidance on seat vacancy, fee concessions, scholarship eligibility, and entrance interview preparation.
      </p>
      <button
        type="button"
        onClick={openCounselling}
        className="mt-3.5 block w-full rounded-xl bg-emerald-600 py-2.5 text-center text-[0.831rem] font-bold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.98] cursor-pointer"
      >
        Talk to our admissions expert →
      </button>
    </Reveal>
  )
}

function ClaimSchoolCard({ school }: Readonly<{ school: ListedSchool }>) {
  const claimState = getSchoolClaimState(school)
  if (claimState !== 'unclaimed') return null
  const claimUrl = `/school/register?claim=1&schoolId=${encodeURIComponent(school.id)}&name=${encodeURIComponent(school.name)}&city=${encodeURIComponent(school.city)}&board=${encodeURIComponent(school.boards?.[0] ?? '')}&phone=${encodeURIComponent(school.phone ?? '')}`
  return (
    <Reveal variant="fade" delay={180} as="div" className="rounded-[1.4rem] border border-blue-200/80 bg-linear-to-br from-[#eff4fe] to-[#e4edff] p-5 shadow-xs">
      <div className="flex items-center gap-2.5">
        <span className="grid h-8 w-8 place-items-center rounded-xl bg-blue-600 text-sm text-white shadow-xs">
          🏫
        </span>
        <div>
          <h4 className="text-[0.91rem] font-bold text-[#0e1f4d]">School Administrator?</h4>
          <p className="text-[0.74rem] text-slate-500">Official representative of {school.name}</p>
        </div>
      </div>
      <p className="mt-2.5 text-[0.804rem] leading-relaxed text-slate-600">
        Claim your verified profile to update fee structures, publish admission notifications, and receive student enquiry leads directly.
      </p>
      <a
        href={claimUrl}
        className="mt-3.5 block w-full rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 py-2.5 text-center text-[0.831rem] font-semibold text-white shadow-sm transition hover:from-blue-700 hover:to-indigo-700 active:scale-[0.98]"
      >
        Claim this school profile →
      </a>
    </Reveal>
  )
}

export function Overview({ school, profile }: Readonly<{ school: ListedSchool; profile: SchoolProfile }>) {
  return (
    <section id="overview" className={`${WRAP} ${SCROLL} space-y-4 pt-3`}>
      <Reveal variant="fade"><Gallery school={school} /></Reveal>
      {/* Balanced 2-Column Section */}
      <div className="grid items-start gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-4">
          <About school={school} profile={profile} />
          <SchoolFacts school={school} />
        </div>
        <div className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <HowToApply />
          <ImportantDatesCard school={school} />
        </div>
      </div>

      {/* Balanced 2-Column Action Banners (Zero Whitespace Gap on Left) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <AdmissionsCounselCard school={school} />
        <ClaimSchoolCard school={school} />
      </div>
    </section>
  )
}
