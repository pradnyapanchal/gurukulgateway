import type { ReactNode } from 'react'

function Svg({ className = 'h-5 w-5', children, fill = false }: Readonly<{ className?: string; children: ReactNode; fill?: boolean }>) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke={fill ? 'none' : 'currentColor'} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  )
}
type P = Readonly<{ className?: string }>

export const IconBook = ({ className }: P) => <Svg {...(className ? { className } : {})}><path d="M5 4h11a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2V4Z" /><path d="M5 18a2 2 0 0 1 2-2h11" /></Svg>
export const IconCap = ({ className }: P) => <Svg {...(className ? { className } : {})}><path d="m12 4 10 5-10 5L2 9l10-5Z" /><path d="M6 11.5V16c0 1.2 2.7 2.5 6 2.5s6-1.300 6-2.500v-4.500" /></Svg>
export const IconUser = ({ className }: P) => <Svg {...(className ? { className } : {})}><circle cx="12" cy="8" r="3.500" /><path d="M5 20c0-3.500 3-5.500 7-5.500s7 2 7 5.500" /></Svg>
export const IconHome = ({ className }: P) => <Svg {...(className ? { className } : {})}><path d="m3 11 9-8 9 8" /><path d="M5 10v10h5v-6h4v6h5V10" /></Svg>
export const IconClock = ({ className }: P) => <Svg {...(className ? { className } : {})}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Svg>
export const IconPin = ({ className }: P) => <Svg {...(className ? { className } : {})}><path d="M12 21s7-6.200 7-11a7 7 0 1 0-14 0c0 4.800 7 11 7 11Z" /><circle cx="12" cy="10" r="2.500" /></Svg>
export const IconTrend = ({ className }: P) => <Svg {...(className ? { className } : {})}><path d="m3 17 6-6 4 4 8-8" /><path d="M15 7h6v6" /></Svg>
export const IconCalendar = ({ className }: P) => <Svg {...(className ? { className } : {})}><rect x="3.500" y="5" width="17" height="16" rx="2.500" /><path d="M3.500 10h17M8 3v4M16 3v4" /></Svg>
export const IconList = ({ className }: P) => <Svg {...(className ? { className } : {})}><path d="M9 6h11M9 12h11M9 18h11" /><circle cx="4.500" cy="6" r="1" /><circle cx="4.500" cy="12" r="1" /><circle cx="4.500" cy="18" r="1" /></Svg>
export const IconDoc = ({ className }: P) => <Svg {...(className ? { className } : {})}><path d="M7 3h7l5 5v13H7V3Z" /><path d="M14 3v5h5M10 13h6M10 17h6" /></Svg>
export const IconCheck = ({ className }: P) => <Svg {...(className ? { className } : {})}><path d="m5 12.500 4.500 4.500L19 7.500" /></Svg>
export const IconStar = ({ className = 'h-5 w-5' }: P) => <Svg fill className={className}><path d="M12 2.500l2.900 6 6.600.9-4.800 4.600 1.200 6.500L12 17.300l-5.900 3.200 1.200-6.500L2.500 9.400l6.600-.9Z" /></Svg>
export const IconShield = ({ className }: P) => <Svg {...(className ? { className } : {})}><path d="M12 3 5 6v6c0 4.500 3 7.500 7 9 4-1.500 7-4.500 7-9V6l-7-3Z" /><path d="m9 12 2 2 4-4" /></Svg>
export const IconTrophy = ({ className }: P) => <Svg {...(className ? { className } : {})}><path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" /><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M10 17h4" /></Svg>
export const IconImage = ({ className }: P) => <Svg {...(className ? { className } : {})}><rect x="3" y="4" width="18" height="16" rx="2.500" /><circle cx="9" cy="10" r="1.800" /><path d="m4 18 5-5 4 4 3-3 4 4" /></Svg>
export const IconDownload = ({ className }: P) => <Svg {...(className ? { className } : {})}><path d="M12 4v11M7.500 10.500 12 15l4.500-4.500M5 20h14" /></Svg>
export const IconInfo = ({ className }: P) => <Svg {...(className ? { className } : {})}><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></Svg>
export const IconMic = ({ className }: P) => <Svg {...(className ? { className } : {})}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21M9 21h6" /></Svg>
export const IconQuestion = ({ className }: P) => <Svg {...(className ? { className } : {})}><circle cx="12" cy="12" r="9" /><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.400-1 .9-1 1.700M12 17h.01" /></Svg>
export const IconAward = ({ className }: P) => <Svg {...(className ? { className } : {})}><circle cx="12" cy="9" r="5" /><path d="m9 13.500-1.500 7L12 18l4.500 2.500-1.500-7" /></Svg>
export const IconCamera = ({ className }: P) => <Svg {...(className ? { className } : {})}><path d="M4 8h3l1.500-2.500h7L17 8h3v11H4V8Z" /><circle cx="12" cy="13" r="3.500" /></Svg>
export const IconExternal = ({ className }: P) => <Svg {...(className ? { className } : {})}><path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6" /></Svg>
export const IconPlus = ({ className }: P) => <Svg {...(className ? { className } : {})}><path d="M12 5v14M5 12h14" /></Svg>
export const IconChevronDown = ({ className }: P) => <Svg {...(className ? { className } : {})}><path d="m6 9 6 6 6-6" /></Svg>
export const IconStarOutline = ({ className }: P) => <Svg {...(className ? { className } : {})}><path d="M12 2.500l2.900 6 6.600.9-4.800 4.600 1.200 6.500L12 17.300l-5.900 3.200 1.200-6.500L2.500 9.400l6.600-.9Z" /></Svg>
export const IconSchool = ({ className }: P) => <Svg {...(className ? { className } : {})}><path d="m12 3 9 4.500-9 4.500-9-4.500L12 3Z" /><path d="M6 10v5c0 1.500 2.700 3 6 3s6-1.500 6-3v-5" /></Svg>
