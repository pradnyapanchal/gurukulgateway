/** Shared loading pieces. Server-safe (no hooks), so they work in loading.tsx files too. */

export function Skeleton({ className = '' }: Readonly<{ className?: string }>) {
  return <div className={`gg-sk ${className}`} aria-hidden="true" />
}

/** Small spinner for buttons. Takes the button's text colour. */
export function Spinner({ className = '' }: Readonly<{ className?: string }>) {
  return <span className={`gg-spin ${className}`} role="status" aria-label="Loading" />
}

/** Branded Gurukul Gateway full-scene animated loader matching the graduation-cap, glowing open book, globe, pencil & striped progress bar design. */
export function PageLoader({
  label = 'Getting things ready',
  minHeight = '115vh',
}: Readonly<{ label?: string; minHeight?: string; blocks?: boolean }>) {
  return (
    <div
      data-gg-loading="1"
      className="gg-loader relative flex w-full flex-col items-center justify-center overflow-hidden px-4 py-12"
      style={{
        minHeight,
        background: 'linear-gradient(180deg, #dcebff 0%, #f4f8ff 46%, #e7f1ff 100%)',
      }}
      role="status"
      aria-live="polite"
    >
      {/* Background Clouds, Corner Waves, Floating Icons & Bottom School Silhouette */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full select-none"
        viewBox="0 0 1200 680"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="ggLdTopWave" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#93c5fd" />
          </linearGradient>
          <linearGradient id="ggLdBotNavy" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#0f2f7a" />
            <stop offset="50%" stopColor="#1d4ed8" />
            <stop offset="100%" stopColor="#0b286b" />
          </linearGradient>
          <linearGradient id="ggLdGold" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#fde047" />
          </linearGradient>
        </defs>

        {/* Top-Left Soft Blue Wave Accent */}
        <path d="M0 0 H240 C190 52 120 74 0 58 Z" fill="url(#ggLdTopWave)" opacity="0.82" />
        <path d="M0 44 C110 74 185 48 265 0 L282 0 C195 62 115 92 0 64 Z" fill="#bfdbfe" opacity="0.7" />

        {/* Fluffy Left & Right Clouds */}
        <g fill="#ffffff" opacity="0.78">
          <circle cx="48" cy="360" r="88" /><circle cx="135" cy="405" r="72" /><circle cx="40" cy="470" r="95" />
          <circle cx="1152" cy="340" r="92" /><circle cx="1068" cy="395" r="76" /><circle cx="1165" cy="470" r="96" />
        </g>
        <g fill="#cfe2ff" opacity="0.48">
          <circle cx="95" cy="520" r="85" /><circle cx="1100" cy="510" r="90" />
        </g>

        {/* Floating Background Line Icons (Open Book + Paper Plane Left, Trophy Right) */}
        <g className="gg-anim-bob" transform="translate(102 204) rotate(-14)" opacity="0.58">
          <path d="M-36 14 Q-18 4 0 12 Q18 4 36 14 L36 -14 Q18 -22 0 -14 Q-18 -22 -36 -14 Z" fill="#eef5ff" stroke="#7aa3e0" strokeWidth="2" />
          <line x1="0" y1="-14" x2="0" y2="12" stroke="#7aa3e0" strokeWidth="1.6" />
          <path d="M-26 -6 H-8 M-26 2 H-8 M8 -6 H26 M8 2 H26" stroke="#93b7eb" strokeWidth="1.5" strokeLinecap="round" />
        </g>
        <path className="gg-anim-dash" d="M170 190 C205 148 258 148 292 104" stroke="#8cb1e8" strokeWidth="1.6" fill="none" opacity="0.65" />
        <g className="gg-anim-bob-alt" transform="translate(302 96) rotate(12)" opacity="0.7">
          <polygon points="0,-12 24,0 -6,12 0,2" fill="#e6f0ff" stroke="#7aa3e0" strokeWidth="1.8" strokeLinejoin="round" />
        </g>

        <path className="gg-anim-dash" d="M860 162 C950 170 1005 70 1088 58 C1140 50 1175 74 1205 42" stroke="#8cb1e8" strokeWidth="1.6" fill="none" opacity="0.6" />
        <g className="gg-anim-bob-alt" transform="translate(1056 196) rotate(8)" opacity="0.55">
          <path d="M-20 -20 H20 V-2 C20 12 10 20 0 22 C-10 20 -20 12 -20 -2 Z" fill="#eef5ff" stroke="#7aa3e0" strokeWidth="2" />
          <path d="M-20 -14 H-30 C-30 2 -22 8 -18 8 M20 -14 H30 C30 2 22 8 18 8" fill="none" stroke="#7aa3e0" strokeWidth="2" />
          <path d="M0 22 V32 M-14 32 H14" stroke="#7aa3e0" strokeWidth="2.4" strokeLinecap="round" />
        </g>

        {/* Twinkling Sky Sparkles */}
        <g className="gg-anim-star" transform="translate(268 250)"><path d="M0 -11 Q2 -2 11 0 Q2 2 0 11 Q-2 2 -11 0 Q-2 -2 0 -11 Z" fill="#7aa6eb" /></g>
        <g className="gg-anim-star" style={{ animationDelay: '-1.1s' }} transform="translate(966 254)"><path d="M0 -10 Q1.8 -1.8 10 0 Q1.8 1.8 0 10 Q-1.8 1.8 -10 0 Q-1.8 -1.8 0 -10 Z" fill="#7aa6eb" /></g>
        <g className="gg-anim-star" style={{ animationDelay: '-0.5s' }} transform="translate(912 118)"><path d="M0 -7 Q1.2 -1.2 7 0 Q1.2 1.2 0 7 Q-1.2 1.2 -7 0 Q-1.2 -1.2 0 -7 Z" fill="#7aa6eb" /></g>

        {/* Subtle Schoolhouse & Trees Silhouette Along Bottom */}
        <g transform="translate(460 548)" fill="#bdd5f8" opacity="0.62">
          <rect x="0" y="42" width="76" height="58" />
          <rect x="196" y="42" width="76" height="58" />
          <rect x="76" y="24" width="120" height="76" />
          <polygon points="102,24 136,-6 170,24" />
          <line x1="136" y1="-6" x2="136" y2="-22" stroke="#9ec0f2" strokeWidth="2.5" />
          <polygon points="136,-22 152,-17 136,-12" fill="#9ec0f2" />
          <circle cx="136" cy="24" r="9" fill="#eef5ff" />
          <rect x="126" y="64" width="20" height="36" rx="10" fill="#eef5ff" />
          {[14, 34, 54, 210, 230, 250].map((wx) => (
            <rect key={wx} x={wx} y="56" width="10" height="16" rx="1.5" fill="#eef5ff" />
          ))}
        </g>
        {/* Bottom-Left & Bottom-Right Trees */}
        <g fill="#c4daf8" opacity="0.65">
          <circle cx="290" cy="604" r="24" /><circle cx="350" cy="612" r="18" />
          <circle cx="870" cy="604" r="24" /><circle cx="932" cy="610" r="19" />
        </g>

        {/* Bottom Navy & Gold Sweeping Waves */}
        <path d="M0 622 Q120 604 260 644 Q380 676 580 658 Q880 634 1200 606 L1200 680 L0 680 Z" fill="url(#ggLdGold)" opacity="0.92" />
        <path d="M0 632 Q125 616 268 654 Q430 692 720 662 Q960 636 1200 618 L1200 680 L0 680 Z" fill="url(#ggLdBotNavy)" />
      </svg>

      {/* Center Content Stack */}
      <div className="relative z-10 flex w-full max-w-[460px] flex-col items-center text-center">
        {/* Animated 3D-Style Cap + Glowing Open Book + Globe + Pencil + Swirls Emblem */}
        <svg viewBox="0 0 360 225" className="h-[175px] w-[285px] sm:h-[205px] sm:w-[335px] overflow-visible" aria-hidden="true">
          <defs>
            <radialGradient id="ggBookBeam" cx="50%" cy="85%" r="60%">
              <stop offset="0%" stopColor="#fde047" stopOpacity="0.92" />
              <stop offset="55%" stopColor="#fbbf24" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="ggCapBlue" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#2563eb" />
              <stop offset="100%" stopColor="#0f296b" />
            </linearGradient>
            <linearGradient id="ggSwirlBlue" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#2563eb" stopOpacity="0.15" />
            </linearGradient>
            <linearGradient id="ggSwirlGold" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.15" />
              <stop offset="50%" stopColor="#fbbf24" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.1" />
            </linearGradient>
          </defs>

          {/* Swirling Blue & Gold Orbit Ribbons */}
          <g className="gg-anim-swirl">
            <path d="M74 148 C48 118 88 54 188 46 C272 40 296 86 254 114" stroke="url(#ggSwirlBlue)" strokeWidth="6" strokeLinecap="round" fill="none" />
            <path d="M278 148 C300 176 238 206 146 196" stroke="url(#ggSwirlGold)" strokeWidth="3.5" strokeLinecap="round" fill="none" />
            <ellipse cx="180" cy="118" rx="66" ry="20" stroke="#60a5fa" strokeOpacity="0.45" strokeWidth="3" fill="none" />
          </g>

          {/* Golden Light Beam Rising From Open Book */}
          <ellipse className="gg-anim-beam" cx="180" cy="144" rx="64" ry="52" fill="url(#ggBookBeam)" />

          {/* Floating Pencil (Left) */}
          <g className="gg-anim-bob" transform="translate(86 112) rotate(-38)">
            <rect x="-5" y="-20" width="10" height="32" rx="2" fill="#f59e0b" />
            <rect x="-5" y="-26" width="10" height="6" rx="2" fill="#f43f5e" />
            <rect x="-5" y="-21" width="10" height="3" fill="#e2e8f0" />
            <polygon points="-5,12 5,12 0,23" fill="#fde68a" />
            <polygon points="-1.8,19 1.8,19 0,23" fill="#1e293b" />
          </g>

          {/* Flying Notebook Pages (Left & Right) */}
          <g className="gg-anim-bob-alt" transform="translate(66 154) rotate(-18)">
            <path d="M-16 -10 Q0 -14 16 -8 L12 14 Q-2 10 -18 12 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.2" />
            <path d="M-10 -3 H8 M-10 3 H6" stroke="#94a3b8" strokeWidth="1.2" strokeLinecap="round" />
          </g>
          <g className="gg-anim-bob" transform="translate(274 96) rotate(20)">
            <path d="M-16 -10 Q0 -14 16 -8 L12 14 Q-2 10 -18 12 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.2" />
            <path d="M-10 -3 H8 M-10 3 H6" stroke="#94a3b8" strokeWidth="1.2" strokeLinecap="round" />
          </g>

          {/* Mini Spinning-Style Globe (Right) */}
          <g className="gg-anim-bob-alt" transform="translate(272 148)">
            <path d="M0 18 V27 M-11 27 H11" stroke="#1e3a8a" strokeWidth="3" strokeLinecap="round" />
            <path d="M-17 -6 A20 20 0 1 0 14 15" fill="none" stroke="#b45309" strokeWidth="2.5" />
            <circle cx="0" cy="0" r="17" fill="#2563eb" />
            <path d="M-10 -8 Q-2 -14 6 -6 Q10 2 2 6 Q-6 10 -12 2 Z" fill="#22c55e" />
            <path d="M4 4 Q12 2 14 8 Q10 14 4 12 Z" fill="#4ade80" />
            <circle cx="-5" cy="-6" r="4" fill="#93c5fd" opacity="0.4" />
          </g>

          {/* Twinkling Golden Stars */}
          <g className="gg-anim-star" transform="translate(80 74)"><path d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z" fill="#f59e0b" /></g>
          <g className="gg-anim-star" style={{ animationDelay: '-0.8s' }} transform="translate(124 38)"><path d="M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6 Z" fill="#fbbf24" /></g>
          <g className="gg-anim-star" style={{ animationDelay: '-1.4s' }} transform="translate(302 128)"><path d="M0 -7 L2 -2 L7 0 L2 2 L0 7 L-2 2 L-7 0 L-2 -2 Z" fill="#f59e0b" /></g>

          {/* Open Glowing Book (Center Base) */}
          <g transform="translate(180 176)">
            <ellipse cx="0" cy="24" rx="76" ry="12" fill="#1e3a8a" opacity="0.16" />
            {/* Hard Navy Cover */}
            <path d="M-86 -4 L0 18 L86 -4 L80 6 L0 26 L-80 6 Z" fill="#102a6c" />
            {/* Left & Right Pages */}
            <path d="M-78 -8 Q-38 -24 0 4 L0 18 Q-38 0 -76 2 Z" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1" />
            <path d="M78 -8 Q38 -24 0 4 L0 18 Q38 0 76 2 Z" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1" />
            <path d="M-66 -16 Q-32 -28 0 0 Q32 -28 66 -16 L74 -8 Q38 -22 0 4 Q-38 -22 -74 -8 Z" fill="#fffbeb" />
            <line x1="0" y1="0" x2="0" y2="20" stroke="#f59e0b" strokeWidth="1.6" opacity="0.7" />
          </g>

          {/* Floating Graduation Cap With Swaying Golden Tassel */}
          <g className="gg-anim-cap" transform="translate(180 78)">
            {/* Cap Crown */}
            <path d="M-32 -2 V22 C-32 32 32 32 32 22 V-2 Z" fill="url(#ggCapBlue)" />
            <ellipse cx="0" cy="22" rx="32" ry="9" fill="#0b1e4d" />
            {/* Mortarboard Diamond */}
            <polygon points="0,-36 68,-6 0,18 -68,-6" fill="#1b439b" stroke="#0f296b" strokeWidth="1.5" strokeLinejoin="round" />
            <polygon points="0,-36 68,-6 0,14 -68,-6" fill="#2563eb" opacity="0.35" />
            {/* Golden Tassel */}
            <path d="M0 -6 L42 6" stroke="#f59e0b" strokeWidth="2.8" strokeLinecap="round" />
            <g className="gg-anim-tassel" transform="translate(42 6)">
              <line x1="0" y1="0" x2="0" y2="22" stroke="#f59e0b" strokeWidth="2.8" />
              <path d="M-5 20 L5 20 L7 36 H-7 Z" fill="#fbbf24" stroke="#d97706" strokeWidth="1" />
            </g>
          </g>
        </svg>

        {/* Gurukul Gateway Branded Wordmark + Curved Gold Swoosh */}
        <div className="mt-1 flex flex-col items-center">
          <div className="text-[2rem] sm:text-[2.45rem] font-extrabold tracking-tight leading-none">
            <span className="bg-linear-to-r from-[#ea8a00] via-[#f59e0b] to-[#fbbf24] bg-clip-text text-transparent">
              Gurukul
            </span>{' '}
            <span className="text-[#0c3a94]">Gateway</span>
          </div>
          <svg viewBox="0 0 140 12" className="mt-1 h-2.5 w-32" aria-hidden="true">
            <path d="M8 10 Q70 -2 132 10 Q70 4 8 10 Z" fill="#f59e0b" />
          </svg>
        </div>

        {/* Status Text */}
        <p className="mt-3 text-[0.98rem] font-medium text-[#1b2e59]">
          {label}
          <span className="gg-dot ml-1" />
          <span className="gg-dot" style={{ animationDelay: '0.2s' }} />
          <span className="gg-dot" style={{ animationDelay: '0.4s' }} />
        </p>

        {/* Animated Striped Royal-Blue Progress Bar with Instant SSR 0% → 100% Counter */}
        <div className="mt-4 flex w-full max-w-[360px] items-center gap-3">
          <div className="flex-1 rounded-full border border-blue-200/90 bg-white/95 p-1 shadow-[0_6px_18px_-8px_rgba(29,78,216,0.35)]">
            <div className="h-3.5 w-full overflow-hidden rounded-full bg-[#e6effd]">
              <div className="gg-progress-fill-live h-full rounded-full" />
            </div>
          </div>
          <span className="gg-pct-num min-w-[44px] text-right text-[0.9rem] font-bold tabular-nums text-[#102c6e]" />
        </div>

        {/* Bottom Tagline Flanked by Thin Lines */}
        <div className="mt-4 flex w-full max-w-[360px] items-center justify-center gap-3 text-[0.82rem] italic font-medium text-[#2c4a80]">
          <span className="h-px flex-1 bg-blue-300/60" />
          <span>&ldquo;Learn Today&hellip; Lead Tomorrow&hellip;&rdquo;</span>
          <span className="h-px flex-1 bg-blue-300/60" />
        </div>
      </div>
    </div>
  )
}

export default PageLoader
