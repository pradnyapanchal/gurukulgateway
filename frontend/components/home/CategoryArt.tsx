/**
 * Illustrations for the three category cards. Each is an inline SVG (466 x 260) that
 * fills its card and stays anchored to the bottom edge. Colours are plain hex values
 * so you can change them here.
 */

const SVG_PROPS = {
  viewBox: '0 0 466 260',
  preserveAspectRatio: 'xMidYMax slice',
  className: 'absolute inset-0 h-full w-full origin-bottom transition-transform duration-500 ease-out group-hover:scale-[1.04]',
  'aria-hidden': true,
} as const

/** Boarding school: purple campus with clock tower. */
export function BoardingArt() {
  return (
    <svg {...SVG_PROPS}>
      <circle cx="351" cy="76" r="26" fill="#fcd065" />
      <path d="M0 260V236Q130 208 235 226Q340 244 466 212V260Z" fill="#b9a9ee" />
      {/* wings */}
      <rect x="103" y="135" width="89" height="97" fill="#7c5bd6" />
      <rect x="103" y="135" width="89" height="14" fill="#5a3fb5" />
      <rect x="274" y="135" width="90" height="97" fill="#7c5bd6" />
      <rect x="274" y="135" width="90" height="14" fill="#5a3fb5" />
      <rect x="122" y="167" width="22" height="24" rx="3" fill="#e7e0fb" />
      <rect x="157" y="167" width="22" height="24" rx="3" fill="#fff" />
      <rect x="287" y="167" width="22" height="24" rx="3" fill="#e7e0fb" />
      <rect x="322" y="167" width="22" height="24" rx="3" fill="#fff" />
      {/* tower */}
      <rect x="192" y="76" width="82" height="156" fill="#fff" />
      <path d="M233 37 183 74h100Z" fill="#f08a1c" />
      <circle cx="233" cy="101" r="19" fill="#fff" stroke="#5a3fb5" strokeWidth="4" />
      <path d="M233 90v11l8 4" stroke="#5a3fb5" strokeWidth="3" fill="none" strokeLinecap="round" />
      <rect x="208" y="133" width="14" height="14" rx="3" fill="#7c5bd6" />
      <rect x="244" y="133" width="14" height="14" rx="3" fill="#7c5bd6" />
      <path d="M215 232v-26a18 18 0 0 1 36 0v26Z" fill="#7c5bd6" />
      {/* trees */}
      <rect x="66" y="205" width="5" height="42" fill="#17806d" />
      <circle cx="68" cy="190" r="29" fill="#1fa58c" />
      <rect x="402" y="208" width="4" height="38" fill="#17806d" />
      <circle cx="404" cy="194" r="24" fill="#1fa58c" />
    </svg>
  )
}

/** Day school: blue building with ring window. */
export function DayArt() {
  return (
    <svg {...SVG_PROPS}>
      <circle cx="103" cy="77" r="25" fill="#fcd065" />
      <path d="M0 260V238Q150 230 262 234L466 168V260Z" fill="#bcc6f4" />
      {/* wings */}
      <rect x="90" y="144" width="108" height="88" fill="#3d52d9" />
      <rect x="90" y="144" width="108" height="13" fill="#2a37a8" />
      <rect x="268" y="144" width="107" height="88" fill="#3d52d9" />
      <rect x="268" y="144" width="107" height="13" fill="#2a37a8" />
      <rect x="111" y="174" width="22" height="22" rx="3" fill="#dfe5ff" />
      <rect x="144" y="174" width="22" height="22" rx="3" fill="#fff" />
      <rect x="300" y="174" width="22" height="22" rx="3" fill="#dfe5ff" />
      <rect x="334" y="174" width="22" height="22" rx="3" fill="#fff" />
      {/* tower */}
      <rect x="198" y="96" width="70" height="136" fill="#fff" />
      <path d="M233 62 189 96h88Z" fill="#f08a1c" />
      <circle cx="233" cy="121" r="15" fill="#fff" stroke="#2a37a8" strokeWidth="5" />
      <path d="M215 232v-24a18 18 0 0 1 36 0v24Z" fill="#3d52d9" />
      {/* tree and orange accent */}
      <rect x="59" y="205" width="4" height="40" fill="#17806d" />
      <circle cx="61" cy="194" r="26" fill="#1fa58c" />
      <circle cx="372" cy="158" r="11" fill="#f59e0b" />
      <rect x="362" y="168" width="20" height="30" rx="10" fill="#f59e0b" />
    </svg>
  )
}

/** Play school: orange house with toys. */
export function PlayArt() {
  return (
    <svg {...SVG_PROPS}>
      <circle cx="363" cy="77" r="24" fill="#fdc95a" />
      <path d="M20 260V240Q150 226 260 238Q360 248 446 226V260Z" fill="#fbdca5" />
      {/* house */}
      <path d="M131 232v-71a22 22 0 0 1 22-22h164a22 22 0 0 1 22 22v71Z" fill="#f59a14" />
      <path d="M106 142 233 68l108 74Z" fill="#e2453b" />
      <circle cx="233" cy="111" r="14" fill="#fff" />
      <circle cx="167" cy="177" r="16" fill="#fff" />
      <circle cx="300" cy="177" r="16" fill="#fff" />
      <ellipse cx="233" cy="208" rx="35" ry="24" fill="#fff0d6" />
      {/* toys */}
      <circle cx="82" cy="121" r="10" fill="#1fa58c" />
      <circle cx="72" cy="173" r="19" fill="#2e3fd1" />
      <rect x="69" y="190" width="6" height="44" rx="3" fill="#2e3fd1" />
      <path d="m343 112 4.500 9.500 10.500 1.300-7.700 7.200 2 10.300-9.300-5.100-9.300 5.100 2-10.300-7.700-7.200 10.500-1.300Z" fill="#fcc531" />
      <circle cx="386" cy="141" r="12" fill="#7c4ddb" />
      <circle cx="404" cy="184" r="9" fill="#e04545" />
      <path d="M345 193 368 232H322Z" fill="#3bb5a0" />
    </svg>
  )
}
