import type { ReactNode } from 'react'

const base = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const
const make = (d: ReactNode) => function Icon({ className }: Readonly<{ className?: string }>) { return <svg {...base} className={className}>{d}</svg> }

export const IconDashboard = make(<><rect x="3" y="3" width="7.5" height="7.5" rx="2" /><rect x="13.5" y="3" width="7.5" height="7.5" rx="2" /><rect x="3" y="13.5" width="7.5" height="7.5" rx="2" /><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" /></>)
export const IconUsers = make(<><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.6-3.4 3.2-5.5 6.5-5.5s5.9 2.1 6.5 5.5" /><circle cx="17.5" cy="9" r="2.6" /><path d="M17 14.6c2.4.2 4.2 1.8 4.7 4.4" /></>)
export const IconSchool = make(<><path d="M3 21h18M5 21V10l7-5 7 5v11" /><path d="M9 21v-5h6v5M12 10v.01" /></>)
export const IconClipboard = make(<><rect x="5" y="4" width="14" height="17" rx="2.5" /><path d="M9 4.5h6M9 13l2 2 4-4.5" /></>)
export const IconBell = make(<><path d="M6 17V11a6 6 0 1112 0v6l1.5 2h-15L6 17z" /><path d="M10 21a2 2 0 004 0" /></>)
export const IconClock = make(<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>)
export const IconCheck = make(<><circle cx="12" cy="12" r="9" /><path d="M8 12.5l2.7 2.7L16 9.5" /></>)
export const IconLogout = make(<><path d="M9 4H6a2 2 0 00-2 2v12a2 2 0 002 2h3M16 8l4 4-4 4M20 12H9" /></>)
export const IconMenu = make(<path d="M4 7h16M4 12h16M4 17h16" />)
export const IconArrow = make(<path d="M5 12h14M13 6l6 6-6 6" />)
export const IconShield = make(<><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z" /><path d="M9 12l2 2 4-4" /></>)
export const IconPalette = make(<><circle cx="13.5" cy="6.5" r=".5" fill="currentColor" /><circle cx="17.5" cy="10.5" r=".5" fill="currentColor" /><circle cx="8.5" cy="7.5" r=".5" fill="currentColor" /><circle cx="6.5" cy="12.5" r=".5" fill="currentColor" /><path d="M12 2C6.49 2 2 6.49 2 12c0 2.22.73 4.27 1.96 5.93.36.48.45 1.11.24 1.67-.34.91-.04 1.95.74 2.53.52.39 1.16.59 1.8.59 1.95 0 3.73-.86 4.96-2.22.42-.46 1.02-.72 1.65-.72h.65C17.51 19.78 22 15.29 22 9.78 22 5.48 17.52 2 12 2z" /></>)
