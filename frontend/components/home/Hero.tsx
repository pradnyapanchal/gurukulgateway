'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import ExploreTypeLauncher from './ExploreTypeLauncher'
import { useCity } from './CityContext'

/** Index for staggered animations (CSS reads it as var(--i)). */
const step = (i: number): CSSProperties => ({ '--i': i } as CSSProperties)

/** Soft sky details drawn over a pixel-sized box: twinkling stars, a drifting cloud, and a small gold dot orbiting the ring. */
/** Soft sky details: twinkling stars, volumetric 3D-shaded puffy blue clouds (matching reference), and orbiting gold dot. */
function DesktopSky() {
  const stars: readonly (readonly [number, number, number])[] = [[60, 50, 1.6], [150, 110, 1.2], [250, 40, 1.8], [330, 150, 1.2], [690, 70, 1.6], [740, 160, 1.2], [90, 210, 1.4], [600, 20, 1.2]]
  return (
    <svg className="pointer-events-none absolute left-0 top-0 h-[440px] w-[900px] overflow-visible" viewBox="0 0 900 440" role="presentation">
      <defs>
        <radialGradient id="ggPuffLit" cx="42%" cy="28%" r="68%">
          <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.88" />
          <stop offset="52%" stopColor="#2563eb" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#102c85" stopOpacity="0.22" />
        </radialGradient>
        <radialGradient id="ggPuffSoft" cx="45%" cy="30%" r="65%">
          <stop offset="0%" stopColor="#93c5fd" stopOpacity="0.72" />
          <stop offset="55%" stopColor="#3b82f6" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#14328c" stopOpacity="0.14" />
        </radialGradient>
      </defs>
      {stars.map(([x, y, r], i) => <circle key={`${x}-${y}`} className="animate-hero-twinkle origin-center [transform-box:fill-box] [animation-delay:calc(var(--i,0)*.55s)] motion-reduce:[animation-delay:0s]" style={step(i)} cx={x} cy={y} r={r} fill="#fff" />)}

      {/* Volumetric 3D-shaded puffy blue clouds matching reference Image 3 */}
      <g className="animate-hero-cloud motion-reduce:animate-none" style={{ animationDuration: '68s' }}>
        <ellipse cx="44" cy="112" rx="54" ry="12" fill="#173da6" fillOpacity="0.5" />
        <circle cx="14" cy="104" r="15" fill="url(#ggPuffSoft)" />
        <circle cx="38" cy="94" r="24" fill="url(#ggPuffLit)" />
        <circle cx="66" cy="86" r="30" fill="url(#ggPuffLit)" />
        <circle cx="96" cy="98" r="20" fill="url(#ggPuffSoft)" />
        <circle cx="114" cy="106" r="12" fill="url(#ggPuffSoft)" />
      </g>
      <g className="animate-hero-cloud motion-reduce:animate-none" style={{ animationDuration: '84s', animationDelay: '-28s' }}>
        <ellipse cx="182" cy="274" rx="68" ry="13" fill="#173da6" fillOpacity="0.45" />
        <circle cx="136" cy="264" r="16" fill="url(#ggPuffSoft)" />
        <circle cx="164" cy="252" r="26" fill="url(#ggPuffLit)" />
        <circle cx="198" cy="246" r="32" fill="url(#ggPuffLit)" />
        <circle cx="230" cy="258" r="21" fill="url(#ggPuffSoft)" />
        <circle cx="250" cy="266" r="13" fill="url(#ggPuffSoft)" />
      </g>
      <g className="animate-hero-orbit [transform-box:view-box] motion-reduce:animate-none" style={{ transformOrigin: '510px 240px' }}><circle cx="510" cy="30" r="6" fill="#f5c542" /><circle cx="510" cy="30" r="12" fill="#f5c542" fillOpacity=".2" /></g>
    </svg>
  )
}

/** 3D moonlit cobalt-blue leafy tree cluster matching reference Image 2. */
function MoonlitTree({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {/* Slender dark trunk & branches */}
      <path d="M58 156 C60 134 61 118 60 98 L40 78 L45 75 L61 90 L64 72 L69 72 L68 92 L86 78 L90 82 L70 101 C70 120 72 136 75 156 Z" fill="#07143b" />
      {/* Base deep-navy foliage volume */}
      <path d="M62 12 C74 4 90 10 94 22 C108 20 120 32 118 46 C130 54 132 72 120 84 C126 98 116 114 100 116 C90 126 74 128 62 122 C50 128 32 124 24 114 C8 112 -2 96 4 82 C-6 70 -2 50 12 44 C10 30 22 18 36 20 C42 8 54 6 62 12 Z" fill="url(#ggTreeBase)" />
      {/* Mid-layer royal-blue leaf clusters */}
      <circle cx="62" cy="36" r="24" fill="url(#ggTreeMid)" />
      <circle cx="38" cy="56" r="22" fill="url(#ggTreeMid)" />
      <circle cx="88" cy="54" r="23" fill="url(#ggTreeMid)" />
      <circle cx="24" cy="84" r="20" fill="url(#ggTreeMid)" />
      <circle cx="102" cy="82" r="20" fill="url(#ggTreeMid)" />
      <circle cx="62" cy="76" r="26" fill="url(#ggTreeMid)" />
      {/* Bright moonlit sky-blue top leaf highlights */}
      <circle cx="62" cy="22" r="12" fill="url(#ggTreeRim)" />
      <circle cx="44" cy="34" r="10" fill="url(#ggTreeRim)" />
      <circle cx="82" cy="32" r="11" fill="url(#ggTreeRim)" />
      <circle cx="22" cy="58" r="9" fill="url(#ggTreeRim)" />
      <circle cx="102" cy="56" r="9" fill="url(#ggTreeRim)" />
      <circle cx="66" cy="54" r="10" fill="url(#ggTreeRim)" />
    </g>
  )
}

/** Full-width bottom night landscape: rolling hills, 3D moonlit blue leafy trees, scalloped bushes, and continuous ground strip. */
function HeroGroundLandscape() {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 hidden h-[196px] w-full select-none overflow-hidden lg:block" aria-hidden="true">
      {/* Stretching background hills & ground horizon strip */}
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1440 196"
        preserveAspectRatio="none"
        fill="none"
        role="presentation"
      >
        <path d="M0 122 Q165 104 378 158 L378 178 L0 178 Z" fill="#0d2259" fillOpacity="0.88" />
        <path d="M265 164 Q495 92 745 152 L745 178 L265 178 Z" fill="#0c1e50" fillOpacity="0.92" />
        <path d="M0 166 Q360 159 720 164 T1440 164 L1440 196 L0 196 Z" fill="#08163d" />
        <rect x="0" y="176" width="1440" height="20" fill="#071336" />
      </svg>

      {/* Undistorted 3D moonlit leafy trees & bushes */}
      <svg
        className="absolute inset-x-0 bottom-0 h-[196px] w-full"
        viewBox="0 0 1440 196"
        preserveAspectRatio="xMidYMax slice"
        fill="none"
        role="presentation"
      >
        <defs>
          <linearGradient id="ggTreeBase" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1640a8" />
            <stop offset="100%" stopColor="#081740" />
          </linearGradient>
          <radialGradient id="ggTreeMid" cx="45%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#3b7cf6" stopOpacity="0.85" />
            <stop offset="58%" stopColor="#1843b3" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#0a1c4f" stopOpacity="0.1" />
          </radialGradient>
          <radialGradient id="ggTreeRim" cx="50%" cy="24%" r="62%">
            <stop offset="0%" stopColor="#93c5fd" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#3b82f6" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Far-left moonlit tree */}
        <MoonlitTree x={18} y={62} scale={0.74} />
        {/* Main lush moonlit tree beside left wing (exact Reference Image 2 placement) */}
        <MoonlitTree x={592} y={14} scale={1.0} />
        {/* Moonlit bushes flanking base of clock tower */}
        <g transform="translate(932 126)">
          <path d="M6 46 C4 30 14 18 26 20 C30 6 44 0 56 10 C64 -2 80 2 86 16 C98 16 106 28 104 46 Z" fill="url(#ggTreeBase)" />
          <circle cx="48" cy="14" r="12" fill="url(#ggTreeRim)" />
          <circle cx="72" cy="18" r="10" fill="url(#ggTreeRim)" />
        </g>
        <g transform="translate(1144 128)">
          <path d="M6 44 C4 30 14 20 26 22 C30 8 44 4 56 12 C64 4 78 8 82 22 C92 24 98 32 96 44 Z" fill="url(#ggTreeBase)" />
          <circle cx="46" cy="14" r="11" fill="url(#ggTreeRim)" />
          <circle cx="68" cy="18" r="9" fill="url(#ggTreeRim)" />
        </g>
        {/* Far-right moonlit tree */}
        <MoonlitTree x={1344} y={32} scale={0.9} />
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

      {/* Glowing Textured Golden Sun/Moon Matching Reference Image 1 */}
      <div className="animate-hero-sunrise [transform-box:fill-box] motion-reduce:[animation-delay:0s] absolute top-[106px]" style={{ left: 382 }}>
        <div
          className="relative h-[276px] w-[276px] animate-float overflow-hidden rounded-full"
          style={{
            background: 'radial-gradient(circle at 36% 32%, #fff8a6 0%, #ffe65c 42%, #fbd03b 78%, #eab420 100%)',
            boxShadow: '0 0 42px 8px rgba(255, 224, 71, 0.44), 0 0 92px 22px rgba(255, 208, 55, 0.2), inset -10px -10px 24px rgba(217, 155, 16, 0.28), inset 8px 8px 20px rgba(255, 255, 230, 0.55)',
          }}
        >
          {/* Subtle organic surface texture craters matching Reference Image 1 */}
          <svg className="h-full w-full opacity-20" viewBox="0 0 276 276" fill="none" role="presentation">
            <ellipse cx="192" cy="96" rx="22" ry="30" transform="rotate(-18 192 96)" fill="#d49b12" />
            <ellipse cx="148" cy="54" rx="16" ry="11" transform="rotate(14 148 54)" fill="#d49b12" />
            <ellipse cx="222" cy="154" rx="14" ry="20" transform="rotate(10 222 154)" fill="#d49b12" />
            <circle cx="96" cy="84" r="14" fill="#d49b12" opacity="0.65" />
            <ellipse cx="176" cy="186" rx="20" ry="13" transform="rotate(-12 176 186)" fill="#d49b12" opacity="0.55" />
          </svg>
        </div>
      </div>

      {/* Subtle moonlit tree tuft peeking behind the top edge of the left wing (Reference Image 2) */}
      <svg className="pointer-events-none absolute top-[282px] h-[64px] w-[112px]" style={{ left: 218 }} viewBox="0 0 112 64" fill="none" role="presentation">
        <defs>
          <radialGradient id="ggPeekLeaf" cx="48%" cy="25%" r="72%">
            <stop offset="0%" stopColor="#7db8ff" stopOpacity="0.92" />
            <stop offset="55%" stopColor="#1d4ed8" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#0a1c4f" />
          </radialGradient>
        </defs>
        <circle cx="32" cy="46" r="20" fill="url(#ggPeekLeaf)" />
        <circle cx="56" cy="30" r="24" fill="url(#ggPeekLeaf)" />
        <circle cx="82" cy="44" r="19" fill="url(#ggPeekLeaf)" />
      </svg>

      {/* Main school building wings with projecting cornice ledge & glowing windows (Reference Image 2) */}
      <div className="animate-hero-building origin-bottom [transform-box:fill-box] motion-reduce:[animation-delay:0s] absolute left-0 right-[-120px] top-[335px] h-[300px] bg-linear-to-b from-[#112866] to-[#0a1a47]">
        {/* Projecting top roof cornice with soft top highlight & underside shadow */}
        <div className="absolute -left-[5px] right-0 -top-[2px] h-[9px] rounded-tl-[2px] bg-linear-to-b from-[#2a54bd] via-[#1c3d94] to-[#0b1b47] shadow-[0_3px_8px_rgba(4,12,34,0.5)]" />
        {blueWindows.map((x, i) => (
          <span
            key={x}
            className="animate-hero-win [animation-delay:calc(1.5s+var(--i,0)*.12s),calc(3s+var(--i,0)*.45s)] motion-reduce:[animation-delay:0s] absolute top-[85px] h-[32px] w-[21px] rounded-[3px] bg-linear-to-b from-[#60a5fa] to-[#3b82f6] shadow-[0_0_16px_rgba(59,130,246,0.65)]"
            style={{ left: x, ...step(i) }}
          />
        ))}
        {goldWindows.map((x, i) => (
          <span
            key={x}
            className="animate-hero-win [animation-delay:calc(1.5s+var(--i,0)*.12s),calc(3s+var(--i,0)*.45s)] motion-reduce:[animation-delay:0s] absolute top-[85px] h-[32px] w-[21px] rounded-[3px] bg-linear-to-b from-[#fff1a6] to-[#f4be37] shadow-[0_0_16px_rgba(250,204,21,0.55)]"
            style={{ left: x, ...step(i + 4) }}
          />
        ))}
      </div>

      {/* Central clock tower perfectly aligned & tucked 4px under roof (zero gap) */}
      <div className="animate-hero-grow origin-bottom [transform-box:fill-box] motion-reduce:[animation-delay:0s] absolute top-[234px] h-[404px] w-[140px] bg-linear-to-b from-[#132b6e] via-[#15317c] to-[#1d43a6]" style={{ left: 320 }}>
        <div className="absolute inset-x-0 top-[4px] h-[4px] bg-[#081336]/55" />
        <div className="absolute left-[48px] top-[38px] h-[44px] w-[44px] rounded-full border-[3px] border-[#f5c542] bg-[#0b1942] shadow-[0_0_12px_rgba(245,197,66,0.3)]">
          <span className="animate-hero-hr [transform-box:view-box] motion-reduce:animate-none absolute bottom-1/2 h-[10px] w-[2.5px] origin-bottom rounded-full bg-[#f5c542]" style={{ left: 'calc(50% - 1.25px)' }} />
          <span className="animate-hero-min [transform-box:view-box] motion-reduce:animate-none absolute bottom-1/2 h-[15px] w-[2px] origin-bottom rounded-full bg-[#ffe68a]" style={{ left: 'calc(50% - 1px)' }} />
        </div>
      </div>

      {/* Crisp pitched crimson roof with sunlit golden edge trim (Reference Image 1) */}
      <svg className="animate-hero-drop [transform-box:fill-box] motion-reduce:[animation-delay:0s] pointer-events-none absolute top-[142px] h-[102px] w-[184px]" style={{ left: 298 }} viewBox="0 0 184 102" fill="none" role="presentation">
        <path d="M4 96 L92 6 L180 96 Z" fill="#b8223a" />
        <path d="M92 6 L180 96 L156 96 L92 30 Z" fill="#e0314b" fillOpacity="0.55" />
        <path d="M92 6 L180 96" stroke="#fde068" strokeWidth="2.2" strokeOpacity="0.85" />
        <rect x="2" y="94" width="180" height="6" rx="3" fill="#8c192b" />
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
      <HeroGroundLandscape />
      <div className="container-x relative z-10 grid grid-cols-1 items-center pb-12 pt-10 md:pt-12 lg:grid-cols-2 lg:pb-36">
        <div className="relative z-30">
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
