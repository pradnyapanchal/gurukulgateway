'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import ExploreTypeLauncher from './ExploreTypeLauncher'
import { useCity } from './CityContext'

/** Index for staggered animations (CSS reads it as var(--i)). */
const step = (i: number): CSSProperties => ({ '--i': i } as CSSProperties)

/** Full-width animated night sky + rolling hills + glowing moon + red-roofed clock-tower schoolhouse (in Gurukul's night sapphire palette). */
function NightCampusScene() {
  const stars: readonly (readonly [number, number, number])[] = [
    [72, 68, 1.5], [164, 118, 1.1], [278, 52, 1.6], [420, 96, 1.2],
    [545, 44, 1.8], [678, 128, 1.3], [790, 62, 1.5], [912, 114, 1.2],
    [1040, 48, 1.7], [1165, 92, 1.3], [1310, 64, 1.6], [1388, 132, 1.2],
    [120, 210, 1.2], [492, 186, 1.1], [728, 198, 1.3], [985, 168, 1.1],
  ]
  const leftWindows = [764, 818, 872, 926]
  const rightWindows = [1218, 1272, 1326]

  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full select-none"
      viewBox="0 0 1440 560"
      preserveAspectRatio="xMaxYMax slice"
      aria-hidden="true"
      role="presentation"
    >
      <defs>
        <radialGradient id="ggMoonHalo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffe88c" stopOpacity="0.34" />
          <stop offset="55%" stopColor="#f5c542" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#f5c542" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ggMoonFill" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fff2b2" />
          <stop offset="100%" stopColor="#fde073" />
        </linearGradient>
        <linearGradient id="ggTowerGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#17347d" />
          <stop offset="100%" stopColor="#0d2152" />
        </linearGradient>
        <linearGradient id="ggWingGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#122966" />
          <stop offset="100%" stopColor="#0a1a45" />
        </linearGradient>
        <linearGradient id="ggRoofGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#d9263e" />
          <stop offset="100%" stopColor="#a6192e" />
        </linearGradient>
        <linearGradient id="ggWinGlow" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fff2a8" />
          <stop offset="100%" stopColor="#f5b935" />
        </linearGradient>
        <filter id="ggWinBlur" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="5" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Twinkling Starfield */}
      {stars.map(([x, y, r], i) => (
        <circle
          key={`${x}-${y}`}
          className="animate-hero-twinkle origin-center [transform-box:fill-box] [animation-delay:calc(var(--i,0)*.48s)] motion-reduce:[animation-delay:0s]"
          style={step(i)}
          cx={x}
          cy={y}
          r={r}
          fill="#ffffff"
        />
      ))}

      {/* Soft Drifting Night Clouds */}
      <g className="animate-hero-cloud motion-reduce:animate-none" style={{ animationDuration: '68s' }} fill="#6d92e8" fillOpacity="0.16">
        <path d="M840 286c0-10 9-18 20-18 4-15 18-26 35-26 16 0 30 10 34 24 14 1 25 11 25 23 0 11-9 19-20 19H858c-10 0-18-9-18-22Z" />
      </g>
      <g className="animate-hero-cloud motion-reduce:animate-none" style={{ animationDuration: '84s', animationDelay: '-28s' }} fill="#6d92e8" fillOpacity="0.14">
        <path d="M1260 220c0-8 8-15 18-15 4-12 15-21 29-21 13 0 25 8 28 19 12 1 21 9 21 19 0 9-8 16-17 16h-63c-9 0-16-8-16-18Z" />
      </g>

      {/* Orbiting Halo Ring & Golden Star Around the Moon */}
      <circle
        cx="1235"
        cy="292"
        r="142"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.13"
        strokeWidth="1.2"
        className="animate-glow"
        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
      />
      <g className="animate-hero-orbit [transform-box:view-box] motion-reduce:animate-none" style={{ transformOrigin: '1235px 292px' }}>
        <circle cx="1235" cy="150" r="4.5" fill="#f5c542" />
        <circle cx="1235" cy="150" r="10" fill="#f5c542" fillOpacity="0.22" />
      </g>

      {/* Glowing Full Harvest Moon */}
      <g className="animate-hero-sunrise [transform-box:fill-box] motion-reduce:[animation-delay:0s]">
        <circle cx="1235" cy="292" r="168" fill="url(#ggMoonHalo)" className="animate-glow" />
        <circle cx="1235" cy="292" r="106" fill="url(#ggMoonFill)" className="animate-float" />
      </g>

      {/* Low Cloud Passing in Front of Moon */}
      <path d="M1288 380c0-10 10-18 22-18 5-14 18-24 34-24 15 0 28 9 32 22 14 1 24 10 24 22 0 10-9 18-20 18h-74c-10 0-18-8-18-20Z" fill="#2c50a8" fillOpacity="0.45" />

      {/* Distant Soft Rolling Hills */}
      <path d="M0 500 Q240 458 480 495 T960 486 T1440 492 L1440 560 L0 560 Z" fill="#0b1d4a" fillOpacity="0.65" />
      <path d="M160 560 Q460 445 810 515 T1440 502 L1440 560 Z" fill="#091840" fillOpacity="0.82" />

      {/* School Building Wings */}
      <g className="animate-hero-building origin-bottom [transform-box:fill-box] motion-reduce:[animation-delay:0s]">
        {/* Left & Right Wings */}
        <rect x="720" y="388" width="668" height="172" rx="4" fill="url(#ggWingGrad)" />
        {/* Subtle Roof Cornice */}
        <rect x="716" y="384" width="676" height="7" rx="3" fill="#1d3c8c" fillOpacity="0.7" />
        {/* Left Wing Glowing Windows */}
        {leftWindows.map((x, i) => (
          <rect
            key={`lw-${x}`}
            x={x}
            y="438"
            width="28"
            height="42"
            rx="3"
            fill="url(#ggWinGlow)"
            filter="url(#ggWinBlur)"
            className="animate-hero-win [animation-delay:calc(1.1s+var(--i,0)*.12s),calc(2.6s+var(--i,0)*.42s)] motion-reduce:[animation-delay:0s]"
            style={step(i)}
          />
        ))}
        {/* Right Wing Glowing Windows */}
        {rightWindows.map((x, i) => (
          <rect
            key={`rw-${x}`}
            x={x}
            y="438"
            width="28"
            height="42"
            rx="3"
            fill="url(#ggWinGlow)"
            filter="url(#ggWinBlur)"
            className="animate-hero-win [animation-delay:calc(1.1s+var(--i,0)*.12s),calc(2.6s+var(--i,0)*.42s)] motion-reduce:[animation-delay:0s]"
            style={step(i + 4)}
          />
        ))}
      </g>

      {/* Central Clock Tower */}
      <g className="animate-hero-grow origin-bottom [transform-box:fill-box] motion-reduce:[animation-delay:0s]">
        <rect x="1024" y="302" width="152" height="258" fill="url(#ggTowerGrad)" />
        {/* Tower Subtle Bottom Glow Accent */}
        <rect x="1024" y="458" width="152" height="102" fill="#2348a8" fillOpacity="0.22" />
        {/* Golden Clock Face with Live Ticking Hands */}
        <circle cx="1100" cy="364" r="30" fill="#0c1d4c" stroke="#f5c542" strokeWidth="4" />
        <circle cx="1100" cy="364" r="2.6" fill="#f5c542" />
        <line
          x1="1100"
          y1="364"
          x2="1100"
          y2="349"
          stroke="#f5c542"
          strokeWidth="3"
          strokeLinecap="round"
          className="animate-hero-hr [transform-box:view-box] motion-reduce:animate-none"
          style={{ transformOrigin: '1100px 364px' }}
        />
        <line
          x1="1100"
          y1="364"
          x2="1100"
          y2="343"
          stroke="#ffe484"
          strokeWidth="2.4"
          strokeLinecap="round"
          className="animate-hero-min [transform-box:view-box] motion-reduce:animate-none"
          style={{ transformOrigin: '1100px 364px' }}
        />
      </g>

      {/* Crimson Pitched Roof */}
      <g className="animate-hero-drop [transform-box:fill-box] motion-reduce:[animation-delay:0s]">
        <polygon points="1008,304 1100,234 1192,304" fill="url(#ggRoofGrad)" />
        <rect x="1008" y="302" width="184" height="5" rx="2" fill="#7a1020" />
      </g>

      {/* Campus Trees & Bushes Silhouettes Framing the Landscape */}
      {/* Far-left small tree */}
      <g fill="#08163a" opacity="0.9">
        <rect x="44" y="518" width="6" height="42" />
        <circle cx="47" cy="496" r="28" />
        <circle cx="30" cy="508" r="20" />
        <circle cx="64" cy="510" r="19" />
      </g>
      {/* Mid-left campus tree near school */}
      <g fill="#071538">
        <rect x="652" y="492" width="9" height="68" />
        <circle cx="656" cy="462" r="36" />
        <circle cx="630" cy="482" r="26" />
        <circle cx="684" cy="480" r="28" />
        <circle cx="656" cy="488" r="28" />
      </g>
      {/* Foreground bushes at base of clock tower */}
      <g fill="#071538">
        <circle cx="962" cy="542" r="24" />
        <circle cx="988" cy="534" r="28" />
        <circle cx="1014" cy="548" r="20" />
        <circle cx="1186" cy="546" r="22" />
        <circle cx="1212" cy="536" r="26" />
        <circle cx="1238" cy="548" r="18" />
      </g>
      {/* Far-right tall tree */}
      <g fill="#071538">
        <rect x="1392" y="476" width="10" height="84" />
        <circle cx="1398" cy="442" r="42" />
        <circle cx="1368" cy="466" r="30" />
        <circle cx="1426" cy="468" r="32" />
      </g>
      {/* Ground Horizon Strip */}
      <rect x="0" y="544" width="1440" height="16" fill="#061233" />
    </svg>
  )
}

/** Compact mobile SVG of the exact same night campus scene (hills, moon, red-roofed clock tower, glowing golden windows, trees). */
function MobileIllustration() {
  const stars: readonly (readonly [number, number, number])[] = [
    [28, 32, 1.4], [74, 72, 1.1], [140, 26, 1.2], [258, 22, 1.4], [312, 34, 1.6], [336, 86, 1.1], [52, 128, 1.2],
  ]
  return (
    <div className="relative -mx-[clamp(1rem,2.5vw,2.5rem)] mt-8 sm:mx-auto sm:max-w-[540px] lg:hidden" aria-hidden="true">
      <svg viewBox="0 0 360 240" className="block h-auto w-full" role="presentation">
        {stars.map(([x, y, r], i) => (
          <circle
            key={`${x}-${y}`}
            className="animate-hero-twinkle origin-center [transform-box:fill-box] [animation-delay:calc(var(--i,0)*.5s)] motion-reduce:[animation-delay:0s]"
            style={step(i)}
            cx={x}
            cy={y}
            r={r}
            fill="#fff"
          />
        ))}
        <circle cx="244" cy="112" r="76" fill="none" stroke="#fff" strokeOpacity=".16" className="animate-glow" style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
        <g className="animate-hero-orbit [transform-box:view-box] motion-reduce:animate-none" style={{ transformOrigin: '244px 112px' }}>
          <circle cx="244" cy="36" r="3" fill="#f5c542" />
          <circle cx="244" cy="36" r="6.5" fill="#f5c542" fillOpacity=".22" />
        </g>
        <g className="animate-hero-sunrise [transform-box:fill-box] motion-reduce:[animation-delay:0s]">
          <circle cx="244" cy="112" r="54" fill="#fde68a" className="animate-float" />
        </g>
        <g className="animate-hero-cloud motion-reduce:animate-none" fill="#6d92e8" fillOpacity=".2">
          <ellipse cx="48" cy="78" rx="26" ry="7" /><ellipse cx="64" cy="71" rx="16" ry="8" />
        </g>
        <path d="M0 208 Q100 184 200 204 T360 200 L360 240 L0 240 Z" fill="#091840" />
        <g className="animate-hero-building origin-bottom [transform-box:fill-box] motion-reduce:[animation-delay:0s]">
          <rect x="44" y="158" width="272" height="82" fill="#10255d" />
          {[0, 1, 2].map((i) => (
            <rect
              key={`mb-${i}`}
              className="animate-hero-win [animation-delay:calc(1.2s+var(--i,0)*.12s),calc(2.6s+var(--i,0)*.42s)] motion-reduce:[animation-delay:0s]"
              style={step(i)}
              x={64 + i * 24}
              y="182"
              width="12"
              height="18"
              rx="1.5"
              fill="#ffd56b"
            />
          ))}
          {[0, 1, 2].map((i) => (
            <rect
              key={`mg-${i}`}
              className="animate-hero-win [animation-delay:calc(1.2s+var(--i,0)*.12s),calc(2.6s+var(--i,0)*.42s)] motion-reduce:[animation-delay:0s]"
              style={step(i + 3)}
              x={226 + i * 24}
              y="182"
              width="12"
              height="18"
              rx="1.5"
              fill="#ffd56b"
            />
          ))}
        </g>
        <g className="animate-hero-grow origin-bottom [transform-box:fill-box] motion-reduce:[animation-delay:0s]">
          <rect x="148" y="114" width="64" height="126" fill="#16327a" />
          <circle cx="180" cy="142" r="12" fill="#0c1d4c" stroke="#f5c542" strokeWidth="2.5" />
          <line className="animate-hero-hr [transform-box:view-box] motion-reduce:animate-none" x1="180" y1="142" x2="180" y2="136" stroke="#f5c542" strokeWidth="2" strokeLinecap="round" style={{ transformOrigin: '180px 142px' }} />
          <line className="animate-hero-min [transform-box:view-box] motion-reduce:animate-none" x1="180" y1="142" x2="180" y2="133" stroke="#ffe484" strokeWidth="1.8" strokeLinecap="round" style={{ transformOrigin: '180px 142px' }} />
        </g>
        <path className="animate-hero-drop [transform-box:fill-box] motion-reduce:[animation-delay:0s]" d="M138 115 180 78l42 37Z" fill="#c11f35" />
        <g fill="#071538">
          <circle cx="28" cy="216" r="18" /><circle cx="332" cy="212" r="20" />
          <circle cx="136" cy="232" r="12" /><circle cx="224" cy="232" r="12" />
        </g>
      </svg>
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
      {/* Desktop Full-Bleed Animated Night Campus Illustration (Uses Website Night Palette) */}
      <div className="hidden lg:block">
        <NightCampusScene />
      </div>

      {/* Subtle Warm Ambient Glow */}
      <div className="pointer-events-none absolute left-[6%] top-20 h-[260px] w-[260px] animate-glow rounded-full bg-gold/15 blur-3xl" />

      <div className="container-x relative z-10 grid grid-cols-1 items-center pb-28 pt-12 md:pb-36 md:pt-16 lg:min-h-[520px] lg:grid-cols-12">
        <div className="lg:col-span-6">
          <p className="mb-5 flex items-center gap-3.5 text-[0.72rem] font-bold uppercase tracking-[0.2em] text-white/90 max-w-full truncate">
            <span className="h-[3px] w-9 shrink-0 rounded-full bg-[#f4c430]" />
            {city ? `Verified School Guide · ${city}` : (brand.heroBadge || 'A smarter way to choose a school').slice(0, 45)}
          </p>

          <h1 className="max-w-[600px] text-display font-bold tracking-tight text-white">
            {city ? (
              <>
                Find the right school in{' '}
                <em className="italic font-semibold text-[#f4c430]">{city}</em>.
              </>
            ) : brand.heroTitle || brand.heroTitleHighlight ? (
              (() => {
                const main = (brand.heroTitle || 'Find the right school.').slice(0, 60)
                const hi = (brand.heroTitleHighlight || '').trim()
                if (hi) {
                  return (
                    <>
                      {main}{' '}
                      <em className="italic font-semibold text-[#f4c430]">{hi}</em>
                    </>
                  )
                }
                const dotIdx = main.indexOf('.')
                if (dotIdx > 0 && dotIdx < main.length - 1) {
                  return (
                    <>
                      {main.slice(0, dotIdx + 1)}{' '}
                      <em className="italic font-semibold text-[#f4c430]">{main.slice(dotIdx + 1).trim()}</em>
                    </>
                  )
                }
                const words = main.trim().split(/\s+/)
                const splitAt = Math.max(1, words.length - 2)
                return (
                  <>
                    {words.slice(0, splitAt).join(' ')}{' '}
                    <em className="italic font-semibold text-[#f4c430]">{words.slice(splitAt).join(' ')}</em>
                  </>
                )
              })()
            ) : (
              <>
                Find the Right School.
                <br />
                Shape a <em className="italic font-semibold text-[#f4c430]">brighter</em> future.
              </>
            )}
          </h1>

          <p className="mt-5 max-w-[500px] text-lead text-white/82">
            {city
              ? `Discover, compare, and choose verified boarding and day schools in ${city} with trusted parent reviews and transparent fee breakdowns.`
              : (brand.heroSubtitle || "Discover, compare, and choose the right school for your child's future with trusted information and smarter school search tools.").slice(0, 180)}
          </p>

          <ExploreTypeLauncher />
        </div>

        <MobileIllustration />
      </div>
    </section>
  )
}
