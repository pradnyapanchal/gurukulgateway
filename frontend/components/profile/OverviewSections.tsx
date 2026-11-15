'use client'

import { useState, type CSSProperties, type ReactNode } from 'react'
import Reveal from '@/components/home/Reveal'
import type { ListedSchool } from '@/components/schools/types'
import { levelTone, TONE, type SchoolProfile, type Tone } from './data'
import { IconCalendar, IconCap, IconCheck, IconClock, IconList, IconTrend, IconUser } from './ProfileIcons'
import { AnimatedNumber } from './motion'
import { PANEL, PanelHeading, SUBTITLE_TOP, WRAP } from './ui'
import PhotoLightboxModal from './PhotoLightboxModal'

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
            <span className="btn-shine btn-shine-dark absolute bottom-5 right-5 rounded-full bg-white px-5 py-2.5 text-[0.87rem] font-semibold text-[#0e1f4d] shadow-lg transition hover:-translate-y-0.5 active:scale-95">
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
    <div className="flex items-center gap-4 rounded-xl px-5 py-3 transition duration-300 hover:-translate-y-0.5 hover:shadow-md" style={{ background: t.bg, color: t.text }}>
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
  return (
    <Reveal variant="left" as="article" className={PANEL}>
      <PanelHeading icon={<IconCap className="h-5 w-5" />} title={`About ${school.name}`} />
      <p className={SUBTITLE_TOP}>A summary of the school, what it offers and how it is run.</p>
      <p className="mt-5 text-[clamp(0.831rem,0.83rem+0.35vw,1.029rem)] leading-[1.6] text-slate-700">{school.description}</p>

      <h3 className="mt-7 text-[1.092rem] font-bold text-[#0e1f4d]">Highlights</h3>
      {/* Two columns, filled top to bottom like the design. */}
      <ul className="mt-4 grid gap-x-10 gap-y-3 sm:grid-flow-col sm:grid-cols-2 sm:grid-rows-[repeat(var(--rows),auto)]" style={{ '--rows': Math.max(1, Math.ceil(profile.highlights.length / 2)) } as CSSProperties}>
        {profile.highlights.map((h, i) => (
          <Reveal as="li" key={`${h}-${i}`} delay={i * 70} className="flex items-center gap-3 text-[0.949rem] text-slate-700">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#d9f3e8] text-[#1a9a6c]"><IconCheck className="h-4 w-4" /></span>{h}
          </Reveal>
        ))}
      </ul>

      <div className="mt-7 grid gap-8 md:grid-cols-2 md:gap-0">
        <div className="md:pr-8">
          <h3 className="text-[1.092rem] font-bold text-[#0e1f4d]">Class levels offered</h3>
          <ul className="mt-4 flex flex-wrap gap-3">
            {school.classLevels.map((l, i) => {
              const t = TONE[levelTone(l)]
              return (
                <Reveal as="li" key={`${l}-${i}`} variant="zoom" delay={i * 80}>
                  <span className="block rounded-lg px-4 py-2 text-[0.91rem] font-semibold transition duration-200 hover:-translate-y-0.5 hover:shadow-md" style={{ background: t.bg, color: t.text }}>{l}</span>
                </Reveal>
              )
            })}
          </ul>
        </div>
        <div className="md:border-l md:border-slate-200 md:pl-8">
          <h3 className="text-[1.092rem] font-bold text-[#0e1f4d]">Languages taught</h3>
          <ul className="mt-4 flex flex-wrap gap-3">
            {profile.languages.map((l, i) => (
              <Reveal as="li" key={`${l.name}-${i}`} variant="zoom" delay={i * 90}>
                <span className="flex items-center gap-3 rounded-full border border-slate-200 bg-white py-1.5 pl-1.5 pr-5 text-[0.949rem] font-medium text-[#0e1f4d] transition duration-200 hover:-translate-y-0.5 hover:shadow-md">
                  <span className="grid h-[2.15rem] w-[2.15rem] place-items-center rounded-full text-[0.791rem] font-bold text-white" style={{ background: l.color }}>{l.name.charAt(0)}</span>{l.name}
                </span>
              </Reveal>
            ))}
          </ul>
          <p className="mt-4 text-[0.831rem] leading-relaxed text-slate-500">{profile.languageNote}</p>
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
  return (
    <Reveal variant="right" delay={120} as="aside" className={PANEL}>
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
      <a href="#admissions" className="btn-shine btn-shine-dark mt-1 block rounded-xl border border-slate-200 bg-white py-3.5 text-center text-[0.949rem] font-semibold text-[#3441d6] transition duration-200 hover:-translate-y-0.5 hover:border-[#3441d6] hover:bg-[#f3f5ff] hover:shadow-md active:scale-[0.98]">
        Start application
      </a>
    </Reveal>
  )
}

function SchoolAtAGlanceCard({ school, profile }: Readonly<{ school: ListedSchool; profile: SchoolProfile }>) {
  const items = [
    { label: 'Academic Board', value: profile.metaBoard },
    { label: 'School Category', value: profile.typeLabel },
    { label: 'Student Gender', value: school.gender || 'Co-educational' },
    { label: 'Classes Offered', value: school.classes ? `${school.classes} Class` : 'All classes' },
    { label: 'Academic Session', value: school.session || '2027-28' },
    { label: 'Hostel / Boarding', value: school.hostel ? 'Available with Mess' : 'Day Scholar Only' },
    { label: 'Indicative Fee', value: profile.annualFee },
    ...(profile.founded ? [{ label: 'Established', value: `Year ${profile.founded}` }] : []),
  ]

  return (
    <Reveal variant="right" delay={60} as="div" className={PANEL}>
      <PanelHeading icon={<IconCap className="h-5 w-5" />} title="School At A Glance" tint="#eef2ff" color="#3441d6" />
      <div className="mt-4 divide-y divide-slate-100 text-xs sm:text-[0.84rem]">
        {items.map((it) => (
          <div key={it.label} className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0">
            <span className="font-medium text-slate-500">{it.label}</span>
            <span className="font-bold text-[#0e1f4d] text-right">{it.value}</span>
          </div>
        ))}
      </div>
    </Reveal>
  )
}

function AdmissionsCounselCard({ school }: Readonly<{ school: ListedSchool }>) {
  return (
    <Reveal variant="right" delay={140} as="div" className="rounded-2xl border border-emerald-200/90 bg-gradient-to-br from-[#f0fdf4] to-[#e6fcf5] p-5 shadow-xs">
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
      <a
        href="/#counselling"
        className="mt-3.5 block w-full rounded-xl bg-emerald-600 py-2.5 text-center text-[0.831rem] font-bold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.98]"
      >
        Talk to our admissions expert →
      </a>
    </Reveal>
  )
}

function ClaimSchoolCard({ school }: Readonly<{ school: ListedSchool }>) {
  const claimUrl = `/school/register?claim=1&schoolId=${encodeURIComponent(school.id)}&name=${encodeURIComponent(school.name)}&city=${encodeURIComponent(school.city)}&board=${encodeURIComponent(school.boards?.[0] ?? '')}&phone=${encodeURIComponent(school.phone ?? '')}`
  return (
    <Reveal variant="right" delay={180} as="div" className="mt-4 rounded-[1.4rem] border border-blue-200/80 bg-linear-to-br from-[#eff4fe] to-[#e4edff] p-5 shadow-xs">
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
    <section id="overview" className={`${WRAP} ${SCROLL} space-y-[1.4rem] pt-[1.4rem]`}>
      <Reveal variant="zoom"><Gallery school={school} /></Reveal>
      <div className="grid items-start gap-[1.4rem] lg:grid-cols-[2.03fr_1fr]">
        <About school={school} profile={profile} />
        <div className="space-y-4">
          <SchoolAtAGlanceCard school={school} profile={profile} />
          <HowToApply />
          <AdmissionsCounselCard school={school} />
          <ClaimSchoolCard school={school} />
        </div>
      </div>
    </section>
  )
}
