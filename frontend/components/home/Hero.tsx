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
      <g className="animate-hero-cloud motion-reduce:animate-none" style={{ animationDuration: '78s', animationDelay: '-28s' }} fill="#fff" fillOpacity=".07"><ellipse cx="140" cy="175" rx="40" ry="10" /><ellipse cx="166" cy="164" rx="24" ry="12" /><ellipse cx="122" cy="169" rx="18" ry="8" /></g>
      <g className="animate-hero-orbit [transform-box:view-box] motion-reduce:animate-none" style={{ transformOrigin: '510px 240px' }}><circle cx="510" cy="30" r="6" fill="#f5c542" /><circle cx="510" cy="30" r="12" fill="#f5c542" fillOpacity=".2" /></g>
    </svg>
  )
}

/** Full-width bottom night landscape: undistorted branching leafy trees, rolling hills, scalloped bushes, and continuous ground strip. */
function HeroGroundLandscape() {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 hidden h-[max(190px,13.194vw)] w-full select-none overflow-hidden lg:block" aria-hidden="true">
      {/* Stretching background hills & ground horizon strip */}
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1440 190"
        preserveAspectRatio="none"
        fill="none"
        role="presentation"
      >
        <path d="M0 116 Q165 98 378 152 L378 172 L0 172 Z" fill="#0d2259" fillOpacity="0.88" />
        <path d="M265 158 Q495 86 745 146 L745 172 L265 172 Z" fill="#0c1e50" fillOpacity="0.92" />
        <path d="M0 160 Q360 153 720 158 T1440 158 L1440 190 L0 190 Z" fill="#08163d" />
        <rect x="0" y="170" width="1440" height="20" fill="#071336" />
      </svg>

      {/* Undistorted exact branching leafy trees & scalloped bushes (aspect ratio preserved!) */}
      <svg
        className="absolute inset-x-0 bottom-0 h-full w-full"
        viewBox="0 0 1440 190"
        preserveAspectRatio="xMidYMax meet"
        fill="none"
        role="presentation"
      >
        {/* Far-left organic leafy tree */}
        <g transform="translate(22 50)">
          <path
            d="M36 6 C46 1 58 6 60 16 C70 16 78 24 76 36 C84 42 84 56 74 64 C76 74 68 84 56 86 C48 92 36 92 28 86 C16 86 8 76 10 64 C0 56 2 40 12 36 C10 24 18 16 28 16 C30 8 32 7 36 6 Z"
            fill="#09173e"
          />
          <path
            d="M40 114 C41 100 42 88 41 76 L30 64 L33 62 L42 71 L45 61 L48 61 L47 72 L57 64 L60 67 L47 78 C47 90 48 102 50 114 Z"
            fill="#06102e"
          />
        </g>

        {/* Main tall lush branching leafy tree (left of school building — exact silhouette from reference) */}
        <g transform="translate(592 8)">
          <path
            d="M64 8 C76 0 92 6 96 18 C110 16 122 28 120 42 C132 50 134 68 122 80 C128 94 118 110 102 112 C92 122 76 124 64 118 C52 124 34 120 26 110 C10 108 0 92 6 78 C-4 66 0 46 14 40 C12 26 24 14 38 16 C44 4 56 2 64 8 Z"
            fill="#09173e"
          />
          <path
            d="M66 18 C78 14 92 22 94 34 C106 40 110 56 100 68 C104 82 94 96 78 98 C70 104 54 102 46 96 C30 94 24 78 28 64 C22 50 30 36 42 32 C48 22 56 16 66 18 Z"
            fill="#0e2259"
            fillOpacity="0.62"
          />
          <path
            d="M60 156 C62 136 63 120 62 100 L42 80 L47 77 L63 92 L66 74 L71 74 L70 94 L88 80 L92 84 L72 103 C72 122 74 138 77 156 Z"
            fill="#06102e"
          />
          {/* Small bush right at the corner of the school */}
          <path
            d="M124 156 C122 144 129 135 138 137 C141 127 152 126 158 135 C166 135 170 144 168 156 Z"
            fill="#071336"
          />
        </g>

        {/* Scalloped bushes flanking the base of the central clock tower */}
        <path
          d="M936 164 C934 148 944 136 956 138 C960 124 974 118 986 128 C994 116 1010 120 1016 134 C1028 134 1036 146 1034 164 Z"
          fill="#071336"
        />
        <path
          d="M1148 164 C1146 150 1156 140 1168 142 C1172 128 1186 124 1198 132 C1206 124 1220 128 1224 142 C1234 144 1240 152 1238 164 Z"
          fill="#071336"
        />

        {/* Far-right organic leafy tree framing the right edge */}
        <g transform="translate(1344 26)">
          <path
            d="M62 8 C74 2 88 8 92 20 C102 24 104 44 96 58 C102 72 94 90 78 94 C68 102 50 102 40 92 C24 90 14 74 20 60 C10 48 14 28 28 24 C28 10 42 2 62 8 Z"
            fill="#09173e"
          />
          <path
            d="M60 138 C62 120 63 104 62 88 L46 72 L50 69 L63 81 L69 84 C70 102 72 120 75 138 Z"
            fill="#06102e"
          />
        </g>
      </svg>
    </div>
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

      {/* Main school building wings with subtle cornice trim & softly rounded windows */}
      <div className="animate-hero-building origin-bottom [transform-box:fill-box] motion-reduce:[animation-delay:0s] absolute left-0 right-[-120px] top-[335px] h-[300px] rounded-tl-[4px] bg-[#0e1d4d]">
        <div className="absolute inset-x-0 top-0 h-[5px] bg-[#183178]/85" />
        {blueWindows.map((x, i) => <span key={x} className="animate-hero-win [animation-delay:calc(1.5s+var(--i,0)*.12s),calc(3s+var(--i,0)*.45s)] motion-reduce:[animation-delay:0s] absolute top-[85px] h-[30px] w-[20px] rounded-[3px] bg-[#3a5bd0]/65" style={{ left: x, ...step(i) }} />)}
        {goldWindows.map((x, i) => <span key={x} className="animate-hero-win [animation-delay:calc(1.5s+var(--i,0)*.12s),calc(3s+var(--i,0)*.45s)] motion-reduce:[animation-delay:0s] absolute top-[85px] h-[30px] w-[20px] rounded-[3px] bg-[#c9a145]" style={{ left: x, ...step(i + 4) }} />)}
      </div>

      {/* Central clock tower perfectly aligned & tucked 4px under roof (zero gap) */}
      <div className="animate-hero-grow origin-bottom [transform-box:fill-box] motion-reduce:[animation-delay:0s] absolute top-[234px] h-[404px] w-[140px] bg-linear-to-b from-[#11255c] via-[#132b6e] to-[#1a3c94]" style={{ left: 320 }}>
        <div className="absolute inset-x-0 top-[4px] h-[4px] bg-[#081336]/55" />
        <div className="absolute left-[48px] top-[38px] h-[44px] w-[44px] rounded-full border-[3px] border-[#c9a84c] bg-[#0b1942]">
          <span className="animate-hero-hr [transform-box:view-box] motion-reduce:animate-none absolute bottom-1/2 h-[10px] w-[2.5px] origin-bottom rounded-full bg-[#c9a84c]" style={{ left: 'calc(50% - 1.25px)' }} />
          <span className="animate-hero-min [transform-box:view-box] motion-reduce:animate-none absolute bottom-1/2 h-[15px] w-[2px] origin-bottom rounded-full bg-[#c9a84c]" style={{ left: 'calc(50% - 1px)' }} />
        </div>
      </div>

      {/* Crisp pitched crimson roof with eaves overhang & subtle shadow (rendered on top of tower seam so zero gap ever shows) */}
      <svg className="animate-hero-drop [transform-box:fill-box] motion-reduce:[animation-delay:0s] pointer-events-none absolute top-[142px] h-[102px] w-[184px]" style={{ left: 298 }} viewBox="0 0 184 102" fill="none" role="presentation">
        <path d="M4 96 L92 6 L180 96 Z" fill="#9b2c45" />
        <path d="M92 6 L180 96 L156 96 L92 30 Z" fill="#842238" fillOpacity="0.45" />
        <rect x="2" y="94" width="180" height="6" rx="3" fill="#7c1f34" />
      </svg>
    </div>
  )
}

/** The same school scene, drawn as a scalable SVG so phones and tablets get the exact refined schoolhouse + branching night trees + rolling hills. */
function MobileIllustration() {
  const stars: readonly (readonly [number, number, number])[] = [[28, 34, 1.4], [64, 78, 1], [312, 30, 1.6], [334, 92, 1.1], [262, 20, 1.2], [46, 138, 1.2], [318, 150, 1]]
  return (
    <div className="relative -mx-[clamp(1.25rem,8vw,9.5rem)] mt-8 sm:mx-auto sm:max-w-[520px] lg:hidden" aria-hidden="true">
      <svg viewBox="0 0 360 250" className="block h-auto w-full" role="presentation">
        {stars.map(([x, y, r], i) => <circle key={`${x}-${y}`} className="animate-hero-twinkle origin-center [transform-box:fill-box] [animation-delay:calc(var(--i,0)*.55s)] motion-reduce:[animation-delay:0s]" style={step(i)} cx={x} cy={y} r={r} fill="#fff" />)}
        <circle cx="180" cy="116" r="102" fill="none" stroke="#fff" strokeOpacity=".2" className="animate-glow" style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
        <g className="animate-hero-orbit [transform-box:view-box] motion-reduce:animate-none" style={{ transformOrigin: '180px 116px' }}><circle cx="180" cy="14" r="3.5" fill="#f5c542" /><circle cx="180" cy="14" r="7" fill="#f5c542" fillOpacity=".22" /></g>
        <g className="animate-hero-sunrise [transform-box:fill-box] motion-reduce:[animation-delay:0s]"><circle className="animate-hero-bob motion-reduce:animate-none" cx="180" cy="118" r="68" fill="#c9a84c" /></g>
        <g className="animate-hero-cloud motion-reduce:animate-none" fill="#fff" fillOpacity=".1"><ellipse cx="20" cy="62" rx="22" ry="6" /><ellipse cx="34" cy="55" rx="14" ry="7" /><ellipse cx="10" cy="58" rx="10" ry="5" /></g>
        <g className="animate-hero-cloud motion-reduce:animate-none" style={{ animationDuration: '62s', animationDelay: '-24s' }} fill="#fff" fillOpacity=".08"><ellipse cx="20" cy="128" rx="26" ry="7" /><ellipse cx="38" cy="120" rx="15" ry="8" /></g>

        {/* Soft rolling hills behind the mobile schoolhouse */}
        <path d="M0 202 Q76 176 168 198 T360 194 L360 250 L0 250 Z" fill="#0b1d4c" fillOpacity=".82" />

        {/* School building wings (refined proportion & cornice) */}
        <g className="animate-hero-building origin-bottom [transform-box:fill-box] motion-reduce:[animation-delay:0s]">
          <rect x="40" y="168" width="280" height="72" rx="2" fill="#0e1d4d" />
          <rect x="38" y="166" width="284" height="4" rx="1.5" fill="#1b3785" fillOpacity=".9" />
          {[0, 1, 2].map((i) => <rect key={`b${i}`} className="animate-hero-win [animation-delay:calc(1.5s+var(--i,0)*.12s),calc(3s+var(--i,0)*.45s)] motion-reduce:[animation-delay:0s]" style={step(i)} x={58 + i * 26} y="190" width="13" height="19" rx="2" fill="#3a5bd0" fillOpacity=".72" />)}
          {[0, 1, 2].map((i) => <rect key={`g${i}`} className="animate-hero-win [animation-delay:calc(1.5s+var(--i,0)*.12s),calc(3s+var(--i,0)*.45s)] motion-reduce:[animation-delay:0s]" style={step(i + 3)} x={232 + i * 26} y="190" width="13" height="19" rx="2" fill="#e0b54c" />)}
        </g>

        {/* Central clock tower tucked cleanly under crimson roof */}
        <g className="animate-hero-grow origin-bottom [transform-box:fill-box] motion-reduce:[animation-delay:0s]">
          <rect x="146" y="114" width="68" height="126" fill="#122866" />
          <rect x="146" y="117" width="68" height="3" fill="#081336" fillOpacity=".5" />
          <circle cx="180" cy="146" r="13" fill="#0b1942" stroke="#f5c542" strokeWidth="2.6" />
          <line className="animate-hero-hr [transform-box:view-box] motion-reduce:animate-none" x1="180" y1="146" x2="180" y2="140" stroke="#f5c542" strokeWidth="2.4" strokeLinecap="round" style={{ transformOrigin: '180px 146px' }} />
          <line className="animate-hero-min [transform-box:view-box] motion-reduce:animate-none" x1="180" y1="146" x2="180" y2="137" stroke="#ffe484" strokeWidth="1.9" strokeLinecap="round" style={{ transformOrigin: '180px 146px' }} />
          <path d="M167 240v-24a13 13 0 0 1 26 0v24Z" fill="#1e3f94" />
        </g>

        {/* Crisp pitched crimson roof with eaves overhang (zero gap) */}
        <g className="animate-hero-drop [transform-box:fill-box] motion-reduce:[animation-delay:0s]">
          <path d="M132 117 180 74l48 43Z" fill="#a82742" />
          <path d="M180 74 228 117 212 117 180 88Z" fill="#871d34" fillOpacity=".45" />
          <rect x="130" y="115" width="100" height="4.5" rx="2" fill="#7c1c31" />
        </g>

        {/* Organic branching leafy night tree (Left) */}
        <g>
          <path d="M26 142 C32 138 40 140 42 146 C49 146 54 152 53 159 C59 163 60 172 54 178 C57 185 52 193 44 194 C39 199 30 200 24 196 C17 199 10 196 6 190 C-1 188 -4 179 0 172 C-4 165 0 154 8 152 C8 144 16 138 26 142 Z" fill="#09163d" />
          <path d="M24 238 C25 224 26 212 25 198 L16 188 L19 186 L26 194 L29 184 L32 184 L31 195 L40 187 L42 190 L31 200 C31 214 32 226 34 238 Z" fill="#06102e" />
        </g>

        {/* Organic branching leafy night tree (Right) */}
        <g>
          <path d="M334 140 C340 136 348 138 350 145 C357 146 362 153 360 161 C366 166 366 176 359 182 C361 189 355 196 347 197 C341 202 331 202 325 197 C317 198 310 192 311 184 C304 178 306 168 313 164 C312 154 318 146 326 146 C328 140 331 139 334 140 Z" fill="#09163d" />
          <path d="M332 238 C333 224 334 212 333 198 L324 188 L327 186 L334 194 L337 184 L340 184 L339 195 L348 187 L350 190 L339 200 C339 214 340 226 342 238 Z" fill="#06102e" />
        </g>

        {/* Scalloped bushes flanking tower base */}
        <path d="M120 238 C119 229 124 223 131 224 C134 217 142 216 147 222 C152 222 155 228 154 238 Z" fill="#071336" />
        <path d="M206 238 C205 229 210 223 217 224 C220 217 228 216 233 222 C238 222 241 228 240 238 Z" fill="#071336" />

        {/* Continuous dark night ground strip */}
        <path d="M0 236 Q180 232 360 236 L360 250 L0 250 Z" fill="#071336" />
      </svg>
      <div className="absolute inset-x-0 top-full h-12 bg-[#071336]" />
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
    const loadBrand = () => {
      fetch(`${apiBase}/site-brand${preview ? '?preview=draft&' : '?'}_t=${Date.now()}`, { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((raw) => {
          const d = raw?.data && typeof raw.data === 'object' ? raw.data : raw
          if (d && typeof d === 'object') setBrand(d)
        })
        .catch(() => {})
    }
    loadBrand()
    let ch: BroadcastChannel | null = null
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        ch = new BroadcastChannel('gg_site_brand_sync')
        ch.onmessage = () => loadBrand()
      }
    } catch {}
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'gg_site_brand_ts') loadBrand()
    }
    window.addEventListener('storage', onStorage)
    return () => {
      ch?.close()
      window.removeEventListener('storage', onStorage)
    }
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
      <HeroGroundLandscape />
      <div className="container-x relative z-10 grid grid-cols-1 items-center pb-12 pt-10 md:pt-12 lg:grid-cols-2 lg:pb-36">
        <div className="relative z-30">
          <p className="mb-5 flex flex-wrap items-center gap-3 text-[0.68rem] sm:text-[0.72rem] font-bold uppercase tracking-[0.14em] sm:tracking-[0.2em] text-gold max-w-full leading-relaxed">
            <span className="h-[2px] w-7 sm:w-9 shrink-0 bg-linear-to-r from-red-500 to-orange-400" />
            <span>{city ? `Verified School Guide · ${city}` : (brand.heroBadge || 'A smarter way to choose a school').slice(0, 45)}</span>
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
