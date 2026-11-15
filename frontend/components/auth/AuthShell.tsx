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

function Sparkle({
  className,
  style,
  delay = '0s',
  duration = '4.2s',
}: {
  className?: string
  style?: React.CSSProperties
  delay?: string
  duration?: string
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`pointer-events-none absolute text-white/90 drop-shadow-[0_0_12px_rgba(255,255,255,0.95)] animate-sparkle-twinkle ${className ?? ''}`}
      style={{
        animationDelay: delay,
        animationDuration: duration,
        ...style,
      }}
      fill="currentColor"
      aria-hidden
    >
      <path d="M12 0C12 6.627 6.627 12 0 12C6.627 12 12 17.373 12 24C12 17.373 17.373 12 24 12C17.373 12 12 6.627 12 0Z" />
    </svg>
  )
}

function CircleDot({
  className,
  style,
  delay = '0s',
  duration = '4.8s',
}: {
  className?: string
  style?: React.CSSProperties
  delay?: string
  duration?: string
}) {
  return (
    <span
      className={`pointer-events-none absolute rounded-full animate-circle-pulse ${className ?? ''}`}
      style={{
        animationDelay: delay,
        animationDuration: duration,
        ...style,
      }}
      aria-hidden
    />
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
export function Building() {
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
    <div className="pointer-events-none absolute inset-0 overflow-hidden select-none" aria-hidden>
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

      {/* 4-point Sparkles scattered across background with subtle animated twinkle */}
      <Sparkle className="h-6 w-6 top-[7%] left-[28%]" delay="0s" duration="3.8s" />
      <Sparkle className="h-4 w-4 top-[13%] left-[62%]" delay="1.3s" duration="4.4s" />
      <Sparkle className="h-7 w-7 top-[72%] left-[45%]" delay="2.5s" duration="5.1s" />
      <Sparkle className="h-5 w-5 top-[38%] right-[8%]" delay="0.7s" duration="3.6s" />
      <Sparkle className="h-4 w-4 top-[84%] right-[22%]" delay="1.9s" duration="4.8s" />
      <Sparkle className="h-3.5 w-3.5 top-[24%] left-[12%]" delay="3.1s" duration="4.1s" />
      <Sparkle className="h-5 w-5 bottom-[12%] left-[5%]" delay="1.6s" duration="4.5s" />
      <Sparkle className="h-4 w-4 top-[20%] left-[78%]" delay="0.9s" duration="4.2s" />
      <Sparkle className="h-4.5 w-4.5 top-[48%] left-[16%]" delay="2.1s" duration="3.9s" />
      <Sparkle className="h-4 w-4 top-[64%] right-[32%]" delay="1.4s" duration="4.7s" />
      <Sparkle className="h-3.5 w-3.5 top-[32%] left-[48%]" delay="2.8s" duration="3.5s" />

      {/* Floating subtle circle dots (pearl, golden & sky blue ambient bokeh) */}
      <CircleDot className="top-[18%] left-[22%] size-2 bg-amber-300/60 shadow-[0_0_8px_rgba(252,211,77,0.7)]" delay="0.5s" duration="4.5s" />
      <CircleDot className="top-[10%] left-[52%] size-1.5 bg-blue-300/70 shadow-[0_0_6px_rgba(147,197,253,0.8)]" delay="1.8s" duration="5.2s" />
      <CircleDot className="top-[65%] left-[18%] size-2.5 bg-amber-200/50 shadow-[0_0_8px_rgba(253,230,138,0.6)]" delay="2.3s" duration="4.8s" />
      <CircleDot className="top-[44%] right-[16%] size-2 bg-blue-400/50 shadow-[0_0_8px_rgba(96,165,250,0.7)]" delay="1.1s" duration="4.2s" />
      <CircleDot className="top-[78%] right-[12%] size-1.5 bg-white/80 shadow-[0_0_6px_rgba(255,255,255,0.9)]" delay="3.0s" duration="5.5s" />
      <CircleDot className="bottom-[22%] left-[38%] size-2 bg-blue-300/60 shadow-[0_0_6px_rgba(147,197,253,0.7)]" delay="0.8s" duration="4.6s" />
      <CircleDot className="bottom-[18%] right-[28%] size-1.5 bg-amber-300/65 shadow-[0_0_6px_rgba(252,211,77,0.6)]" delay="2.0s" duration="4.9s" />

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
  description,
  children,
}: Readonly<{
  lead: string
  accent: string
  points: readonly string[]
  wide?: boolean
  badgeText?: string
  description?: string
  children: ReactNode
}>) {
  return (
    <main className="relative min-h-screen w-full overflow-x-hidden overflow-y-auto bg-[linear-gradient(135deg,#fcfdff_0%,#f0f5ff_50%,#e1ecfb_100%)] font-sans selection:bg-blue-600 selection:text-white flex flex-col justify-between">
      <style>{`
        @keyframes sparkleTwinkle {
          0%, 100% { opacity: 0.22; transform: scale(0.7) rotate(0deg); }
          50% { opacity: 0.95; transform: scale(1.18) rotate(14deg); }
        }
        .animate-sparkle-twinkle {
          animation: sparkleTwinkle 4.2s ease-in-out infinite;
          will-change: transform, opacity;
        }
        @keyframes circlePulse {
          0%, 100% { opacity: 0.25; transform: scale(0.8) translateY(0); }
          50% { opacity: 0.85; transform: scale(1.15) translateY(-5px); }
        }
        .animate-circle-pulse {
          animation: circlePulse 4.8s ease-in-out infinite;
          will-change: transform, opacity;
        }
      `}</style>

      <SilkBackground />
      <Building />

      {/* Top Header */}
      <header className={`relative z-10 mx-auto w-full ${wide ? 'max-w-[1600px]' : 'max-w-[1240px]'} flex items-center justify-between px-4 sm:px-6 pt-1.5 sm:pt-2 pb-0.5 md:px-8`}>
        <Link href="/home" aria-label="Gurukul Gateway home" className="group flex items-center transition-transform duration-200 hover:scale-[1.02]">
          <Image
            src="/gurukullogo.png"
            alt="Gurukul Gateway — Your Path to Education"
            width={200}
            height={52}
            priority
            className="h-8.5 sm:h-9 md:h-9.5 lg:h-10 w-auto object-contain transition group-hover:opacity-95"
          />
        </Link>
        <Link
          href="/home"
          className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/75 px-2.5 py-0.5 sm:px-3 sm:py-1 text-[0.72rem] sm:text-xs font-semibold text-[#0e1f4d] shadow-2xs backdrop-blur-md transition hover:bg-white hover:shadow-xs"
        >
          <span aria-hidden className="text-xs">←</span>
          <span>Back to home</span>
        </Link>
      </header>

      {/* Main Content Grid: Side-by-side on desktop (lg+ 1024px+), centered and compact with zero page scroll */}
      <div className={`relative z-10 mx-auto w-full ${wide ? 'max-w-[1600px]' : 'max-w-[1240px]'} flex-1 flex items-center my-auto px-4 sm:px-6 py-1 sm:py-2 pb-2 sm:pb-4 md:px-8`}>
        <div className="w-full grid items-center gap-4 md:gap-6 lg:gap-10 lg:grid-cols-2">
          {/* Left Hero Section: Centered when stacked on mobile/tablet, left-aligned on desktop */}
          <section className={`relative ${wide ? 'max-w-[640px]' : 'max-w-[540px] md:max-w-[580px] lg:max-w-[520px]'} text-center lg:text-left mx-auto lg:mx-0`}>
            {/* Eye-catching subtle sparkle in badge at the start */}
            <div className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full border border-[#f3d48a]/90 bg-gradient-to-r from-[#fef8ea] via-[#fdf1d2] to-[#fef8ea] px-2.5 py-0.5 sm:px-3 sm:py-1 text-[0.66rem] sm:text-xs font-semibold text-[#8a5a05] shadow-xs relative">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
              </span>
              <span>{badgeText}</span>
              <span className="inline-block text-[#d97706] text-[0.7rem] animate-pulse">✦</span>
            </div>

            <div className="relative">
              {/* Subtle animated sparkle & small circle accents near start */}
              <Sparkle className="hidden sm:block -top-2.5 -left-4 h-4.5 w-4.5 text-amber-400/85 drop-shadow-[0_0_8px_rgba(251,191,36,0.65)]" delay="0.4s" duration="3.4s" />
              <CircleDot className="hidden sm:block -top-1 -left-1 size-1.5 bg-amber-300/70 shadow-[0_0_5px_rgba(252,211,77,0.8)]" delay="0.8s" duration="4s" />
              <h1
                className="mt-1 sm:mt-1.5 font-serif text-[1.25rem] sm:text-[1.55rem] md:text-[2rem] lg:text-[2.7rem] font-bold leading-[1.12]"
                style={{ color: NAVY }}
              >
                <span>{lead}</span>
                <span className="block text-[#1d4ed8]">{accent}</span>
              </h1>
            </div>

            {/* Description: customizable or default */}
            <p className="mt-1 sm:mt-1.5 max-w-[460px] text-[0.74rem] sm:text-[0.8rem] md:text-[0.86rem] leading-snug text-slate-600 mx-auto lg:mx-0">
              {description ?? 'Every great journey starts at the right gate. We help you find the school that fits your child and your family.'}
            </p>

            <ul className="hidden lg:block mt-3 space-y-1.5 text-left">
              {points.map((p) => (
                <li
                  key={p}
                  className="flex items-center gap-2 text-[0.8rem] sm:text-[0.85rem] text-slate-700 font-medium"
                >
                  <Check />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Right Form Card: Enhanced sleek design in manner way with ambient depth and zero excess gaps */}
          <section className={`w-full justify-self-center lg:justify-self-end ${wide ? 'max-w-[540px] md:max-w-[580px] lg:max-w-[560px]' : 'max-w-[380px] sm:max-w-[410px] md:max-w-[430px] lg:max-w-[430px]'}`}>
            <div className="relative group">
              {/* Subtle ambient card glow behind */}
              <div className="pointer-events-none absolute -inset-2 rounded-[26px] bg-gradient-to-tr from-blue-400/14 via-indigo-300/10 to-amber-200/14 blur-2xl opacity-80" />

              {/* Form Card Body */}
              <div className={`relative rounded-2xl md:rounded-[22px] border border-white/95 bg-white/[0.98] ring-1 ring-slate-900/[0.045] shadow-[0_20px_50px_-16px_rgba(14,31,77,0.12),0_6px_20px_-8px_rgba(14,31,77,0.05),0_1px_2px_rgba(0,0,0,0.03)] backdrop-blur-xl transition-all ${
                wide ? 'p-2.5 sm:p-3 md:p-3.5 lg:p-3.5' : 'p-3.5 sm:p-4.5 md:p-5 lg:p-5.5'
              }`}>
                {/* Sleek top edge ambient sheen */}
                <div className="pointer-events-none absolute inset-x-12 top-0 h-[2px] bg-gradient-to-r from-transparent via-blue-500/40 to-transparent rounded-t-full" />

                {/* Subtle eye-catching corner accents at card start */}
                <div className="pointer-events-none absolute top-2.5 right-3.5 flex items-center gap-1.5 select-none" aria-hidden>
                  <span className="size-1.5 rounded-full bg-blue-400/50 animate-pulse" />
                  <span className="text-[#2563eb]/50 text-[0.7rem] animate-pulse">✦</span>
                </div>

                {children}
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  )
}
