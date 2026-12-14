'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import ExploreTypeLauncher from './ExploreTypeLauncher'
import { useCity } from './CityContext'

/** Index for staggered animations (CSS reads it as var(--i)). */
const step = (i: number): CSSProperties => ({ '--i': i } as CSSProperties)

/** Soft sky details drawn over a pixel-sized box: twinkling stars, a drifting cloud, and a small gold dot orbiting the ring. */
function DesktopSky() {
  const stars: readonly (readonly [number, number, number])[] = [[60, 50, 1.6], [150, 110, 1.2], [250, 40, 1.8], [330, 150, 1.2], [690, 70, 1.6], [740, 160, 1.2], [90, 210, 1.4], [600, 20, 1.2]]
  return (
    <svg className="pointer-events-none absolute left-0 top-0 h-[440px] w-[900px] overflow-visible" viewBox="0 0 900 440" role="presentation">
      {stars.map(([x, y, r], i) => <circle key={`${x}-${y}`} className="animate-hero-twinkle origin-center [transform-box:fill-box] [animation-delay:calc(var(--i,0)*.55s)] motion-reduce:[animation-delay:0s]" style={step(i)} cx={x} cy={y} r={r} fill="#fff" />)}
      <g className="animate-hero-cloud motion-reduce:animate-none" style={{ animationDuration: '60s' }} fill="#fff" fillOpacity=".08"><ellipse cx="40" cy="90" rx="46" ry="12" /><ellipse cx="70" cy="76" rx="28" ry="14" /><ellipse cx="20" cy="82" rx="22" ry="10" /></g>
      <g className="animate-hero-orbit [transform-box:view-box] motion-reduce:animate-none" style={{ transformOrigin: '510px 240px' }}><circle cx="510" cy="30" r="6" fill="#f5c542" /><circle cx="510" cy="30" r="12" fill="#f5c542" fillOpacity=".2" /></g>
    </svg>
  )
}

function Illustration() {
  const blueWindows = [0, 1, 2, 3].map((i) => 55 + i * 56)
  const goldWindows = [0, 1, 2, 3].map((i) => 545 + i * 56)
  return (
    <div className="relative hidden h-[440px] lg:block" aria-hidden="true">
      <DesktopSky />
      <div className="absolute top-[30px] h-[420px] w-[420px] animate-glow rounded-full border border-white/20" style={{ left: 300 }} />
      <div className="animate-hero-sunrise [transform-box:fill-box] motion-reduce:[animation-delay:0s] absolute top-[110px]" style={{ left: 385 }}><div className="h-[270px] w-[270px] animate-float rounded-full bg-[#c9a84c]" /></div>

      {/* Organic night-time leafy trees with branching trunks resting cleanly on the bottom ground line */}
      <svg
        className="pointer-events-none absolute left-[-118px] bottom-[-144px] z-20 h-[178px] w-[142px]"
        viewBox="0 0 142 178"
        fill="none"
        role="presentation"
      >
        {/* Scalloped organic leafy canopy */}
        <path
          d="M72 16 C82 10 96 14 98 26 C110 24 120 34 118 46 C128 52 130 68 120 78 C126 90 118 106 104 108 C96 116 82 118 72 112 C62 118 46 116 38 106 C24 104 16 90 22 76 C12 66 16 48 28 44 C26 32 36 22 48 24 C52 14 64 10 72 16 Z"
          fill="#0a1945"
        />
        <path
          d="M72 24 C84 20 96 28 98 40 C108 44 112 58 104 70 C108 82 98 96 84 98 C76 104 62 102 54 96 C40 94 34 80 38 68 C32 56 38 42 50 38 C54 28 64 22 72 24 Z"
          fill="#0d2157"
          fillOpacity="0.65"
        />
        {/* Slender branching trunk */}
        <path
          d="M66 178 C68 152 69 132 68 104 L52 84 L57 81 L69 96 L71 78 L76 78 L75 98 L89 84 L93 88 L76 107 C76 134 78 154 81 178 Z"
          fill="#071336"
        />
        {/* Small scalloped foliage bush at the tree base */}
        <path
          d="M104 178 C102 168 108 160 116 162 C118 153 128 152 132 160 C139 160 142 168 140 178 Z"
          fill="#08153b"
        />
      </svg>

      {/* Main school building wings with subtle cornice trim & softly rounded windows */}
      <div className="animate-hero-building origin-bottom [transform-box:fill-box] motion-reduce:[animation-delay:0s] absolute left-0 right-[-120px] top-[335px] h-[300px] rounded-tl-[4px] bg-[#0e1d4d]">
        <div className="absolute inset-x-0 top-0 h-[5px] bg-[#183178]/85" />
        {blueWindows.map((x, i) => <span key={x} className="animate-hero-win [animation-delay:calc(1.5s+var(--i,0)*.12s),calc(3s+var(--i,0)*.45s)] motion-reduce:[animation-delay:0s] absolute top-[85px] h-[30px] w-[20px] rounded-[3px] bg-[#3a5bd0]/65" style={{ left: x, ...step(i) }} />)}
        {goldWindows.map((x, i) => <span key={x} className="animate-hero-win [animation-delay:calc(1.5s+var(--i,0)*.12s),calc(3s+var(--i,0)*.45s)] motion-reduce:[animation-delay:0s] absolute top-[85px] h-[30px] w-[20px] rounded-[3px] bg-[#c9a145]" style={{ left: x, ...step(i + 4) }} />)}
      </div>

      {/* Central clock tower perfectly aligned & tucked 4px under roof (zero gap) */}
      <div className="animate-hero-grow origin-bottom [transform-box:fill-box] motion-reduce:[animation-delay:0s] absolute top-[234px] h-[404px] w-[140px] bg-linear-to-b from-[#11255c] to-[#0d1c47]" style={{ left: 320 }}>
        <div className="absolute inset-x-0 top-[4px] h-[4px] bg-[#081336]/55" />
        <div className="absolute left-[48px] top-[38px] h-[44px] w-[44px] rounded-full border-[3px] border-[#c9a84c] bg-[#0b1942]">
          <span className="animate-hero-hr [transform-box:view-box] motion-reduce:animate-none absolute bottom-1/2 h-[10px] w-[2.5px] origin-bottom rounded-full bg-[#c9a84c]" style={{ left: 'calc(50% - 1.25px)' }} />
          <span className="animate-hero-min [transform-box:view-box] motion-reduce:animate-none absolute bottom-1/2 h-[15px] w-[2px] origin-bottom rounded-full bg-[#c9a84c]" style={{ left: 'calc(50% - 1px)' }} />
        </div>
      </div>

      {/* Organic scalloped foliage bushes sitting cleanly on the very bottom ground line flanking the tower */}
      <svg
        className="pointer-events-none absolute bottom-[-144px] z-20 h-[56px] w-[290px]"
        style={{ left: 245 }}
        viewBox="0 0 290 56"
        fill="none"
        role="presentation"
      >
        <path
          d="M6 56 C4 42 12 32 22 34 C24 22 36 16 46 24 C52 14 66 16 70 28 C80 28 88 38 86 56 Z"
          fill="#08153b"
        />
        <path
          d="M206 56 C204 42 212 32 222 34 C226 22 238 18 248 26 C256 18 268 22 272 34 C282 36 286 44 284 56 Z"
          fill="#08153b"
        />
      </svg>

      {/* Crisp pitched crimson roof with eaves overhang & subtle shadow (rendered on top of tower seam so zero gap ever shows) */}
      <svg className="animate-hero-drop [transform-box:fill-box] motion-reduce:[animation-delay:0s] pointer-events-none absolute top-[142px] h-[102px] w-[184px]" style={{ left: 298 }} viewBox="0 0 184 102" fill="none" role="presentation">
        <path d="M4 96 L92 6 L180 96 Z" fill="#9b2c45" />
        <path d="M92 6 L180 96 L156 96 L92 30 Z" fill="#842238" fillOpacity="0.45" />
        <rect x="2" y="94" width="180" height="6" rx="3" fill="#7c1f34" />
      </svg>
    </div>
  )
}

/** The same school scene, drawn as a scalable SVG so phones and tablets get the picture too. The base bleeds down behind the search card. */
function MobileIllustration() {
  const stars: readonly (readonly [number, number, number])[] = [[28, 34, 1.4], [64, 78, 1], [312, 30, 1.6], [334, 92, 1.1], [262, 20, 1.2], [46, 138, 1.2], [318, 150, 1]]
  return (
    <div className="relative -mx-[clamp(1.25rem,8vw,9.5rem)] mt-10 sm:mx-auto sm:max-w-[520px] lg:hidden" aria-hidden="true">
      <svg viewBox="0 0 360 250" className="block h-auto w-full" role="presentation">
        {stars.map(([x, y, r], i) => <circle key={`${x}-${y}`} className="animate-hero-twinkle origin-center [transform-box:fill-box] [animation-delay:calc(var(--i,0)*.55s)] motion-reduce:[animation-delay:0s]" style={step(i)} cx={x} cy={y} r={r} fill="#fff" />)}
        <circle cx="180" cy="118" r="104" fill="none" stroke="#fff" strokeOpacity=".2" className="animate-glow" style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
        <g className="animate-hero-orbit [transform-box:view-box] motion-reduce:animate-none" style={{ transformOrigin: '180px 118px' }}><circle cx="180" cy="14" r="3.5" fill="#f5c542" /><circle cx="180" cy="14" r="7" fill="#f5c542" fillOpacity=".22" /></g>
        <g className="animate-hero-sunrise [transform-box:fill-box] motion-reduce:[animation-delay:0s]"><circle className="animate-hero-bob motion-reduce:animate-none" cx="180" cy="120" r="70" fill="#c9a84c" /></g>
        <g className="animate-hero-cloud motion-reduce:animate-none" fill="#fff" fillOpacity=".1"><ellipse cx="20" cy="62" rx="22" ry="6" /><ellipse cx="34" cy="55" rx="14" ry="7" /><ellipse cx="10" cy="58" rx="10" ry="5" /></g>
        <g className="animate-hero-cloud motion-reduce:animate-none" style={{ animationDuration: '62s', animationDelay: '-24s' }} fill="#fff" fillOpacity=".08"><ellipse cx="20" cy="128" rx="26" ry="7" /><ellipse cx="38" cy="120" rx="15" ry="8" /></g>
        {/* Subtle night trees flanking the mobile schoolhouse */}
        <g fill="#0a163d">
          <circle cx="14" cy="166" r="18" /><circle cx="32" cy="174" r="13" />
          <circle cx="346" cy="166" r="18" /><circle cx="328" cy="174" r="13" />
        </g>
        <g className="animate-hero-building origin-bottom [transform-box:fill-box] motion-reduce:[animation-delay:0s]">
          <rect y="170" width="360" height="80" fill="#0e1d4d" />
          <rect y="170" width="360" height="3.5" fill="#183178" fillOpacity=".85" />
          {[0, 1, 2, 3].map((i) => <rect key={`b${i}`} className="animate-hero-win [animation-delay:calc(1.5s+var(--i,0)*.12s),calc(3s+var(--i,0)*.45s)] motion-reduce:[animation-delay:0s]" style={step(i)} x={22 + i * 28} y="192" width="12" height="17" rx="2" fill="#3a5bd0" fillOpacity=".65" />)}
          {[0, 1, 2, 3].map((i) => <rect key={`g${i}`} className="animate-hero-win [animation-delay:calc(1.5s+var(--i,0)*.12s),calc(3s+var(--i,0)*.45s)] motion-reduce:[animation-delay:0s]" style={step(i + 4)} x={236 + i * 28} y="192" width="12" height="17" rx="2" fill="#c9a145" />)}
        </g>
        <g className="animate-hero-grow origin-bottom [transform-box:fill-box] motion-reduce:[animation-delay:0s]">
          <rect x="145" y="116" width="70" height="134" fill="#102358" />
          <circle cx="180" cy="148" r="12" fill="#0b1942" stroke="#c9a84c" strokeWidth="3" />
          <line className="animate-hero-hr [transform-box:view-box] motion-reduce:animate-none" x1="180" y1="148" x2="180" y2="142" stroke="#c9a84c" strokeWidth="2.5" strokeLinecap="round" style={{ transformOrigin: '180px 148px' }} />
          <line className="animate-hero-min [transform-box:view-box] motion-reduce:animate-none" x1="180" y1="148" x2="180" y2="139" stroke="#c9a84c" strokeWidth="2" strokeLinecap="round" style={{ transformOrigin: '180px 148px' }} />
          <path d="M167 250v-26a13 13 0 0 1 26 0v26Z" fill="#1d3a86" />
        </g>
        <g className="animate-hero-drop [transform-box:fill-box] motion-reduce:[animation-delay:0s]">
          <path d="M118 119 180 66l62 53Z" fill="#9b2c45" />
          <rect x="117" y="117" width="126" height="4" rx="2" fill="#7c1f34" />
        </g>
      </svg>
      <div className="absolute inset-x-0 top-full h-36 bg-[#0e1d4d]" />
    </div>
  )
}

type HeroBrand = { heroBadge?: string; heroTitle?: string; heroTitleHighlight?: string; heroSubtitle?: string; heroBannerUrl?: string }

export default function Hero({ initialBrand }: { initialBrand?: HeroBrand } = {}) {
  const { city } = useCity()
  const [brand, setBrand] = useState<HeroBrand>(initialBrand || {})

  useEffect(() => {
    const apiBase = (process.env.NEXT_PUBLIC_API_URL ?? (typeof window !== 'undefined' && window.location.hostname === 'localhost' ? 'http://localhost:8000/api' : 'https://gurukul-backend-tgj8.onrender.com/api')).replace(/\/+$/, '')
    const preview = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('preview') === 'draft'
    fetch(`${apiBase}/site-brand${preview ? '?preview=draft&' : '?'}_t=${Date.now()}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((raw) => {
        const d = raw?.data && typeof raw.data === 'object' ? raw.data : raw
        if (d && typeof d === 'object') setBrand(d)
      })
      .catch(() => {})
  }, [])

  return (
    <section
      id="top"
      className="relative overflow-hidden bg-linear-to-br from-[#0d2152] via-[#112c7a] to-[#1a43b8] text-white"
      style={
        brand.heroBannerUrl
          ? {
              backgroundImage: `linear-gradient(135deg, rgba(13,33,82,0.84) 0%, rgba(26,67,184,0.78) 100%), url(${brand.heroBannerUrl})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }
          : undefined
      }
    >
      <div className="absolute left-[8%] top-24 h-[260px] w-[260px] animate-glow rounded-full bg-gold/20 blur-3xl" />
      <div className="container-x relative grid grid-cols-1 items-center pb-36 pt-10 md:pt-12 lg:grid-cols-2">
        <div>
          <p className="mb-5 flex items-center gap-4 text-[0.72rem] font-bold uppercase tracking-[0.2em] text-gold max-w-full truncate">
            <span className="h-[2px] w-9 shrink-0 bg-linear-to-r from-red-500 to-orange-400" />
            {city ? `Verified School Guide · ${city}` : (brand.heroBadge || 'A smarter way to choose a school').slice(0, 45)}
          </p>

          <h1 className="max-w-[640px] text-display font-bold line-clamp-2">
            {city ? (
              <>
                Find the right school in <span className="bg-linear-to-r from-[#f8e3a6] via-[#fffaf0] to-[#f8e3a6] bg-clip-text text-transparent">{city}</span>.
              </>
            ) : brand.heroTitle || brand.heroTitleHighlight ? (
              (() => {
                const main = (brand.heroTitle || 'Find the right school.').slice(0, 60)
                const hi = (brand.heroTitleHighlight || '').trim()
                if (hi) {
                  return (
                    <>
                      {main}{' '}
                      <span className="bg-linear-to-r from-[#f8e3a6] via-[#fffaf0] to-[#f8e3a6] bg-clip-text text-transparent">
                        {hi}
                      </span>
                    </>
                  )
                }
                const dotIdx = main.indexOf('.')
                if (dotIdx > 0 && dotIdx < main.length - 1) {
                  return (
                    <>
                      {main.slice(0, dotIdx + 1)}{' '}
                      <span className="bg-linear-to-r from-[#f8e3a6] via-[#fffaf0] to-[#f8e3a6] bg-clip-text text-transparent">
                        {main.slice(dotIdx + 1).trim()}
                      </span>
                    </>
                  )
                }
                const words = main.trim().split(/\s+/)
                const splitAt = Math.max(1, words.length - 2)
                return (
                  <>
                    {words.slice(0, splitAt).join(' ')}{' '}
                    <span className="bg-linear-to-r from-[#f8e3a6] via-[#fffaf0] to-[#f8e3a6] bg-clip-text text-transparent">
                      {words.slice(splitAt).join(' ')}
                    </span>
                  </>
                )
              })()
            ) : (
              <>
                Find the right school.{' '}
                <span className="bg-linear-to-r from-[#f8e3a6] via-[#fffaf0] to-[#f8e3a6] bg-clip-text text-transparent">
                  Shape a brighter future.
                </span>
              </>
            )}
          </h1>

          <p className="mt-6 max-w-[560px] text-lead text-white/85 line-clamp-3">
            {city
              ? `Discover, compare, and choose verified boarding and day schools in ${city} with trusted parent reviews and transparent fee breakdowns.`
              : (brand.heroSubtitle || "Discover, compare, and choose the right school for your child's future with trusted information and smarter school search tools.").slice(0, 180)}
          </p>

          <ExploreTypeLauncher />
        </div>
        <Illustration />
        <MobileIllustration />
      </div>
    </section>
  )
}
