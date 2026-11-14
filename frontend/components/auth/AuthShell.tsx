import Image from 'next/image'
import Link from 'next/link'
import type { ReactNode } from 'react'

const NAVY = '#0e1f4d'

function Check() {
  return (
    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-[#f3d48a] bg-[#fdf1d2] text-[#b45309] shadow-xs">
      <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M4.5 10.5l3.5 3.5 7.5-8" />
      </svg>
    </span>
  )
}

function Sparkle({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 24 24" className={`pointer-events-none absolute text-white/90 drop-shadow-[0_0_10px_rgba(255,255,255,0.95)] ${className ?? ''}`} style={style} fill="currentColor" aria-hidden>
      <path d="M12 0C12 6.627 6.627 12 0 12C6.627 12 12 17.373 12 24C12 17.373 17.373 12 24 12C17.373 12 12 6.627 12 0Z" />
    </svg>
  )
}

/** Rounded window with cross for line-art school */
function Win({ x, y, w = 24, h = 32 }: Readonly<{ x: number; y: number; w?: number; h?: number }>) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={w / 2} />
      <path d={`M${x + w / 2} ${y}V${y + h}M${x} ${y + h / 2}H${x + w}`} />
    </g>
  )
}

/** Architectural school building pinned to the bottom of the page - crisp and clearly visible */
function Building() {
  const row = (xs: number[], y: number) => xs.map((x) => <Win key={`${x}-${y}`} x={x} y={y} />)
  return (
    <svg
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[220px] sm:h-[300px] md:h-[340px] w-full opacity-85 transition-opacity"
      viewBox="0 0 1440 330"
      preserveAspectRatio="xMidYMax slice"
      fill="none"
      stroke="#6e8ed6"
      strokeWidth="1.8"
      aria-hidden
    >
      {/* ground */}
      <path d="M0 322H1440" />
      {/* left wing + tower */}
      <path d="M0 238H140V322M140 238V150H196V238M130 150L168 112L206 150M188 238H475V322" />
      <path d="M272 238v-30h14v30" />
      {row([212, 262, 312, 362, 412], 252)}
      {row([212, 262, 312, 362, 412], 290)}
      {row([26, 80], 252)}
      {row([26, 80], 290)}
      <Win x={150} y={188} w={22} h={30} />
      {/* centre block with clock */}
      <path d="M475 322V258H478V196H595L690 128L794 196H910V258H932V322" />
      <path d="M595 196L690 128L794 196" />
      <rect x="630" y="196" width="150" height="62" />
      <circle cx="694" cy="168" r="19" />
      <path d="M694 168V156M694 168L703 173" />
      <path d="M652 322V278a42 42 0 0 1 84 0V322" />
      <path d="M652 300H736" />
      <path d="M676 322v-40M712 322v-40" />
      {row([500, 538], 266)}
      {row([818, 856], 266)}
      {/* right wing + tower */}
      <path d="M910 238H1215V322M1215 238V150H1255V238M1205 150L1235 118L1265 150M1255 238H1440" />
      <path d="M1100 238v-30h14v30" />
      {row([935, 985, 1035, 1085, 1135, 1175], 252)}
      {row([935, 985, 1035, 1085, 1135, 1175], 290)}
      {row([1270, 1320, 1370, 1410], 252)}
      {row([1270, 1320, 1370, 1410], 290)}
      <Win x={1224} y={188} w={22} h={30} />
    </svg>
  )
}

/** Luxury satin/silk draped folds overlay */
function SilkBackground() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {/* Silky wave curves SVG */}
      <svg className="absolute inset-0 h-full w-full object-cover opacity-60" viewBox="0 0 1920 1080" fill="none" preserveAspectRatio="none">
        <defs>
          <linearGradient id="silkGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.8" />
            <stop offset="35%" stopColor="#e8effc" stopOpacity="0.5" />
            <stop offset="70%" stopColor="#d5e3fc" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#f3f6ff" stopOpacity="0.7" />
          </linearGradient>
          <linearGradient id="silkGrad2" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.6" />
            <stop offset="50%" stopColor="#c7dafc" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#fdf7e7" stopOpacity="0.45" />
          </linearGradient>
        </defs>
        <path d="M-100 0 C400 300 300 700 -50 1080 L1920 1080 L1920 0 Z" fill="url(#silkGrad1)" />
        <path d="M300 -100 C700 400 650 800 200 1180 L2020 1180 L2020 -100 Z" fill="url(#silkGrad2)" opacity="0.75" />
        <path d="M-50 400 C450 500 800 200 1300 600 C1600 850 1800 700 2000 650 L2000 1100 L-50 1100 Z" fill="#eef4fd" opacity="0.3" />
      </svg>

      {/* Radiant ambient glow orbs */}
      <div className="absolute -right-20 -top-20 h-[38rem] w-[38rem] rounded-full bg-[#bfdbfe]/50 blur-3xl" />
      <div className="absolute right-[15%] top-[12%] h-48 w-48 rounded-full bg-[#93c5fd]/45 blur-2xl" />
      <div className="absolute -bottom-16 left-0 h-80 w-80 rounded-full bg-[#fef3c7]/75 blur-3xl" />
      <div className="absolute bottom-[20%] left-[8%] h-44 w-44 rounded-full bg-[#fde68a]/45 blur-2xl" />

      {/* 4-point Sparkles scattered across background */}
      <Sparkle className="h-6 w-6 top-[8%] left-[28%]" />
      <Sparkle className="h-4 w-4 top-[14%] left-[62%]" />
      <Sparkle className="h-7 w-7 top-[72%] left-[45%]" />
      <Sparkle className="h-5 w-5 top-[38%] right-[8%]" />
      <Sparkle className="h-4 w-4 top-[84%] right-[22%]" />
      <Sparkle className="h-3 w-3 top-[25%] left-[12%]" />
      <Sparkle className="h-5 w-5 bottom-[12%] left-[5%]" />

      {/* Bottom gradient fade for building harmony - subtle to keep line-art clearly visible */}
      <div className="absolute bottom-0 left-0 right-0 h-36 bg-linear-to-t from-[#cdd9f6]/25 to-transparent" />
    </div>
  )
}

export default function AuthShell({
  lead,
  accent,
  points,
  wide = false,
  badgeText = 'Admissions 2027–28 are open',
  children,
}: Readonly<{
  lead: string
  accent: string
  points: readonly string[]
  wide?: boolean
  badgeText?: string
  children: ReactNode
}>) {
  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[linear-gradient(135deg,#fcfdff_0%,#f0f5ff_50%,#e1ecfb_100%)] font-sans selection:bg-blue-600 selection:text-white">
      <SilkBackground />
      <Building />

      {/* Top Header */}
      <header className="relative z-10 mx-auto flex max-w-[1240px] items-center justify-between px-4 sm:px-6 pt-5 sm:pt-8 md:px-8">
        <Link href="/home" aria-label="Gurukul Gateway home" className="group flex items-center transition">
          <Image
            src="/gurukullogo.png"
            alt="Gurukul Gateway — Your Path to Education"
            width={150}
            height={46}
            priority
            className="h-auto w-[125px] sm:w-[145px] object-contain transition group-hover:opacity-90"
          />
        </Link>
        <Link
          href="/home"
          className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/75 px-3.5 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-semibold text-[#0e1f4d] shadow-xs backdrop-blur-md transition hover:bg-white hover:shadow-sm"
        >
          <span aria-hidden className="text-sm">←</span>
          <span>Back to home</span>
        </Link>
      </header>

      {/* Main Content Grid: Balanced on mobile (no huge scrolling), rich on desktop */}
      <div className="relative z-10 mx-auto grid min-h-[calc(100vh-5.5rem)] max-w-[1240px] items-center gap-5 sm:gap-8 lg:gap-12 px-4 sm:px-6 pb-12 pt-3 sm:pt-6 md:px-8 lg:grid-cols-2 lg:pb-16">
        {/* Left Hero Section: Compact on mobile, rich on desktop */}
        <section className="max-w-[560px] text-center lg:text-left lg:-mt-4">
          <div className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full border border-[#f3d48a] bg-[#fdf1d2] px-3 py-1 sm:px-3.5 sm:py-1.5 text-[0.72rem] sm:text-xs font-semibold text-[#8a5a05] shadow-xs">
            <span className="h-1.5 w-1.5 rounded-full bg-[#f59e0b] animate-pulse" />
            {badgeText}
          </div>

          <h1
            className="mt-2.5 sm:mt-4 font-serif text-[1.75rem] sm:text-[2.6rem] lg:text-[3.5rem] font-bold leading-[1.15] lg:leading-[1.1]"
            style={{ color: NAVY }}
          >
            <span>{lead}</span>
            <span className="block text-[#1d4ed8]">{accent}</span>
          </h1>

          {/* Detailed text and bullets: visible on tablet/desktop to save vertical space on mobile */}
          <p className="hidden sm:block mt-3 sm:mt-4 max-w-[490px] text-[0.95rem] sm:text-[1.05rem] leading-relaxed text-slate-600 mx-auto lg:mx-0">
            Every great journey starts at the right gate. We help you find the school that fits your child and your family.
          </p>

          <ul className="hidden sm:block mt-5 sm:mt-6 space-y-2.5 sm:space-y-3.5 text-left max-w-fit mx-auto lg:mx-0">
            {points.map((p) => (
              <li
                key={p}
                className="flex items-center gap-3 text-[0.88rem] sm:text-[0.97rem] text-slate-700 font-medium"
              >
                <Check />
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Right Form Card */}
        <section className={`w-full justify-self-center lg:justify-self-end ${wide ? 'max-w-[580px]' : 'max-w-[450px]'}`}>
          <div className="rounded-2xl sm:rounded-[28px] border border-white/90 bg-white/95 p-4 sm:p-8 lg:p-[32px] shadow-[0_20px_50px_-15px_rgba(14,31,77,0.20)] backdrop-blur-md transition-all">
            {children}
          </div>
        </section>
      </div>
    </main>
  )
}
