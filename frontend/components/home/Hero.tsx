'use client'

import type { CSSProperties } from 'react'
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
      <div className="animate-hero-building origin-bottom [transform-box:fill-box] motion-reduce:[animation-delay:0s] absolute left-0 right-[-120px] top-[335px] h-[300px] bg-[#0e1d4d]">
        {blueWindows.map((x, i) => <span key={x} className="animate-hero-win [animation-delay:calc(1.5s+var(--i,0)*.12s),calc(3s+var(--i,0)*.45s)] motion-reduce:[animation-delay:0s] absolute top-[85px] h-[30px] w-[20px] bg-[#3a5bd0]/60" style={{ left: x, ...step(i) }} />)}
        {goldWindows.map((x, i) => <span key={x} className="animate-hero-win [animation-delay:calc(1.5s+var(--i,0)*.12s),calc(3s+var(--i,0)*.45s)] motion-reduce:[animation-delay:0s] absolute top-[85px] h-[30px] w-[20px] bg-[#b8943f]" style={{ left: x, ...step(i + 4) }} />)}
      </div>

      {/* Silhouetted Trees (Pine & Rounded Canopies) placed right under building on horizon */}
      <svg
        className="pointer-events-none absolute left-[510px] top-[260px] h-[210px] w-[430px] overflow-visible z-10"
        viewBox="0 0 430 210"
        role="presentation"
      >
        {/* Deep background shadow silhouette trees */}
        <g fill="#091638" fillOpacity="0.85">
          <ellipse cx="60" cy="115" rx="34" ry="40" />
          <ellipse cx="42" cy="125" rx="26" ry="30" />
          <ellipse cx="80" cy="127" rx="24" ry="28" />
          <rect x="57" y="145" width="7" height="35" rx="2" fill="#060f26" />

          <path d="M185 35 L210 80 L200 80 L220 125 L208 125 L228 165 L142 165 L162 125 L150 125 L170 80 L160 80 Z" />
          <rect x="182" y="160" width="7" height="25" rx="2" fill="#060f26" />

          <ellipse cx="330" cy="105" rx="42" ry="48" />
          <ellipse cx="300" cy="117" rx="30" ry="34" />
          <ellipse cx="358" cy="120" rx="28" ry="32" />
          <rect x="326" y="145" width="8" height="38" rx="2" fill="#060f26" />
        </g>

        {/* Foreground sharp dark silhouette trees matching reference */}
        <g fill="#06102b">
          <path d="M125 50 L148 93 L138 93 L158 133 L146 133 L168 175 L82 175 L104 133 L92 133 L112 93 L102 93 Z" />
          <rect x="122" y="170" width="7" height="25" rx="2" fill="#040b1e" />

          <ellipse cx="245" cy="95" rx="46" ry="50" />
          <ellipse cx="215" cy="110" rx="34" ry="36" />
          <ellipse cx="275" cy="111" rx="32" ry="36" />
          <ellipse cx="245" cy="73" rx="30" ry="28" />
          <rect x="241" y="137" width="9" height="45" rx="2" fill="#040b1e" />

          <path d="M365 25 L386 69 L378 69 L396 111 L385 111 L404 155 L326 155 L345 111 L334 111 L352 69 L344 69 Z" />
          <rect x="361" y="150" width="8" height="30" rx="2" fill="#040b1e" />

          <path d="M75 95 L92 125 L86 125 L100 153 L92 153 L106 175 L44 175 L58 153 L50 153 L64 125 L58 125 Z" />
        </g>
      </svg>
      <div className="animate-hero-drop [transform-box:fill-box] motion-reduce:[animation-delay:0s] absolute top-[140px] h-0 w-0 border-x-[90px] border-b-[98px] border-x-transparent border-b-[#9b2c45]" style={{ left: 300 }} />
      <div className="animate-hero-grow origin-bottom [transform-box:fill-box] motion-reduce:[animation-delay:0s] absolute top-[238px] h-[400px] w-[140px] bg-[#0f2150]" style={{ left: 318 }}>
        <div className="absolute left-[48px] top-[34px] h-[44px] w-[44px] rounded-full border-[3px] border-[#c9a84c]">
          <span className="animate-hero-hr [transform-box:view-box] motion-reduce:animate-none absolute bottom-1/2 h-[10px] w-[2.5px] origin-bottom rounded-full bg-[#c9a84c]" style={{ left: 'calc(50% - 1.25px)' }} />
          <span className="animate-hero-min [transform-box:view-box] motion-reduce:animate-none absolute bottom-1/2 h-[15px] w-[2px] origin-bottom rounded-full bg-[#c9a84c]" style={{ left: 'calc(50% - 1px)' }} />
        </div>
      </div>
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
        <path className="animate-hero-drop [transform-box:fill-box] motion-reduce:[animation-delay:0s]" d="M118 120 180 66l62 54Z" fill="#9b2c45" />
        <g className="animate-hero-building origin-bottom [transform-box:fill-box] motion-reduce:[animation-delay:0s]">
          <rect y="170" width="360" height="80" fill="#0e1d4d" />
          {[0, 1, 2, 3].map((i) => <rect key={`b${i}`} className="animate-hero-win [animation-delay:calc(1.5s+var(--i,0)*.12s),calc(3s+var(--i,0)*.45s)] motion-reduce:[animation-delay:0s]" style={step(i)} x={22 + i * 28} y="192" width="12" height="17" rx="1.5" fill="#3a5bd0" fillOpacity=".6" />)}
          {[0, 1, 2, 3].map((i) => <rect key={`g${i}`} className="animate-hero-win [animation-delay:calc(1.5s+var(--i,0)*.12s),calc(3s+var(--i,0)*.45s)] motion-reduce:[animation-delay:0s]" style={step(i + 4)} x={236 + i * 28} y="192" width="12" height="17" rx="1.5" fill="#b8943f" />)}
        </g>
        {/* Mobile silhouette trees */}
        <g fill="#06102b">
          <path d="M305 138 L320 162 L314 162 L328 186 L320 186 L334 212 L276 212 L290 186 L282 186 L296 162 L290 162 Z" />
          <ellipse cx="338" cy="172" rx="20" ry="22" />
          <ellipse cx="324" cy="178" rx="15" ry="16" />
        </g>
        <g className="animate-hero-grow origin-bottom [transform-box:fill-box] motion-reduce:[animation-delay:0s]">
          <rect x="145" y="118" width="70" height="132" fill="#0f2150" />
          <circle cx="180" cy="148" r="12" fill="none" stroke="#c9a84c" strokeWidth="3" />
          <line className="animate-hero-hr [transform-box:view-box] motion-reduce:animate-none" x1="180" y1="148" x2="180" y2="142" stroke="#c9a84c" strokeWidth="2.5" strokeLinecap="round" style={{ transformOrigin: '180px 148px' }} />
          <line className="animate-hero-min [transform-box:view-box] motion-reduce:animate-none" x1="180" y1="148" x2="180" y2="139" stroke="#c9a84c" strokeWidth="2" strokeLinecap="round" style={{ transformOrigin: '180px 148px' }} />
          <path d="M167 250v-26a13 13 0 0 1 26 0v26Z" fill="#1d3a86" />
        </g>
      </svg>
      <div className="absolute inset-x-0 top-full h-36 bg-[#0e1d4d]" />
    </div>
  )
}

export default function Hero() {
  const { city } = useCity()

  return (
    <section id="top" className="relative overflow-hidden bg-linear-to-br from-[#0d2152] via-[#112c7a] to-[#1a43b8] text-white">
      <div className="absolute left-[8%] top-24 h-[260px] w-[260px] animate-glow rounded-full bg-gold/20 blur-3xl" />
      <div className="container-x relative grid grid-cols-1 items-center pb-36 pt-10 md:pt-12 lg:grid-cols-2">
        <div>
          <p className="mb-5 flex items-center gap-4 text-[0.72rem] font-bold uppercase tracking-[0.2em] text-gold">
            <span className="h-[2px] w-9 bg-linear-to-r from-red-500 to-orange-400" />
            {city ? `Verified School Guide · ${city}` : 'A smarter way to choose a school'}
          </p>

          <h1 className="max-w-[640px] text-display font-bold">
            {city ? (
              <>
                Find the right school in <span className="bg-linear-to-r from-[#f8e3a6] via-[#fffaf0] to-[#f8e3a6] bg-clip-text text-transparent">{city}</span>.
              </>
            ) : (
              <>
                Find the right school.{' '}
                <span className="bg-linear-to-r from-[#f8e3a6] via-[#fffaf0] to-[#f8e3a6] bg-clip-text text-transparent">
                  Shape a brighter future.
                </span>
              </>
            )}
          </h1>

          <p className="mt-6 max-w-[560px] text-lead text-white/85">
            {city
              ? `Discover, compare, and choose verified boarding and day schools in ${city} with trusted parent reviews and transparent fee breakdowns.`
              : "Discover, compare, and choose the right school for your child's future with trusted information and smarter school search tools."}
          </p>

          <ExploreTypeLauncher />
        </div>
        <Illustration />
        <MobileIllustration />
      </div>
    </section>
  )
}
