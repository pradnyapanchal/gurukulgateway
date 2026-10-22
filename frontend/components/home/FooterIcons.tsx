import type { SocialKey } from './data'

const base = { viewBox: '0 0 24 24', 'aria-hidden': true } as const

export function LeafLogo({ className = 'h-[50px] w-[50px]' }: Readonly<{ className?: string }>) {
  return (
    <svg {...base} className={className} fill="#f5c542">
      <path d="M12 21v-9M12 12C12 8 9 5.5 5 5.5 5 9.5 8 12 12 12Zm0 0c0-4 3-6.5 7-6.5 0 4-3 6.5-7 6.5Zm-9 1.5c3.2 0 6.4 1.6 9 5.5 2.6-3.9 5.8-5.5 9-5.5-1.6 4.6-5.6 7-9 7s-7.4-2.4-9-7Z" stroke="#f5c542" strokeWidth="1" strokeLinejoin="round" />
    </svg>
  )
}

export function PinIcon() {
  return (
    <svg {...base} className="h-[22px] w-[22px]" fill="none" stroke="#7aa0f5" strokeWidth="1.8">
      <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Z" /><circle cx="12" cy="10" r="2.5" />
    </svg>
  )
}

export function MailIcon() {
  return (
    <svg {...base} className="h-[22px] w-[22px]" fill="none" stroke="#7aa0f5" strokeWidth="1.8">
      <rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m4 7 8 6 8-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function PhoneIcon() {
  return (
    <svg {...base} className="h-[22px] w-[22px]" fill="none" stroke="#7aa0f5" strokeWidth="1.8">
      <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2Z" strokeLinejoin="round" />
    </svg>
  )
}

export function SocialIcon({ name }: Readonly<{ name: SocialKey }>) {
  const cls = 'h-[18px] w-[18px]'
  switch (name) {
    case 'facebook':
      return <svg {...base} className={cls} fill="currentColor"><path d="M14 8V6.5c0-.8.2-1.2 1.3-1.2H17V2h-2.6C11.6 2 10 3.600 10 6.200V8H7.500v3.300H10V22h4V11.300h2.700L17 8h-3Z" /></svg>
    case 'instagram':
      return <svg {...base} className={cls} fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.500" cy="6.500" r="1" fill="currentColor" /></svg>
    case 'linkedin':
      return <svg {...base} className={cls} fill="currentColor"><path d="M4.500 8.500h3.700V20H4.500V8.500ZM6.300 3a2.150 2.150 0 1 1 0 4.300 2.150 2.150 0 0 1 0-4.300ZM10.300 8.500h3.500V10c.5-.9 1.700-1.800 3.500-1.800 3.700 0 4.400 2.400 4.400 5.600V20h-3.700v-5.600c0-1.300 0-3-1.900-3s-2.100 1.400-2.100 2.900V20h-3.700V8.500Z" /></svg>
    case 'youtube':
      return <svg {...base} className={cls} fill="currentColor"><path d="M21.600 7.200a2.500 2.500 0 0 0-1.800-1.800C18.200 5 12 5 12 5s-6.200 0-7.800.4A2.500 2.500 0 0 0 2.400 7.200C2 8.800 2 12 2 12s0 3.200.4 4.800a2.500 2.500 0 0 0 1.800 1.800C5.800 19 12 19 12 19s6.200 0 7.800-.4a2.500 2.500 0 0 0 1.800-1.800c.4-1.600.4-4.800.4-4.800s0-3.200-.4-4.800ZM10 15V9l5.200 3L10 15Z" /></svg>
    case 'x':
      return <svg {...base} className={cls} fill="currentColor"><path d="M17.800 3h3.100l-6.700 7.700L22 21h-6.100l-4.800-6.200L5.600 21H2.500l7.200-8.200L2 3h6.300l4.300 5.700L17.800 3Zm-1.100 16.200h1.700L7.400 4.700H5.600l11.100 14.500Z" /></svg>
  }
}

export function SchoolGlyph({ className = 'h-5 w-5' }: Readonly<{ className?: string }>) {
  return (
    <svg {...base} className={className} fill="#fff">
      <path d="M12 3 2 8v2h20V8L12 3ZM4 11v8H3v2h18v-2h-1v-8h-2v8h-3v-8h-2v8h-2v-8H9v8H6v-8H4Z" />
    </svg>
  )
}

export function ThinArrow({ className = 'h-[15px] w-[15px]' }: Readonly<{ className?: string }>) {
  return (
    <svg {...base} className={className} fill="none" stroke="currentColor" strokeWidth="2.2">
      <path d="M5 12h14m-6-6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
