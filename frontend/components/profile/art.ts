/** Illustrated placeholder photos as inline SVG. Replace by putting real photo URLs in a school's `gallery`. */
export type Scene = 'Campus' | 'Classroom' | 'Library' | 'Science lab' | 'Sports ground' | 'Hostel' | 'Annual day' | 'Playground'

const PALETTE: Record<Scene, [string, string, string]> = {
  Campus: ['#9ec5ff', '#dbe9ff', '#2f58c8'],
  Classroom: ['#ffe8b3', '#fff6dc', '#c9871a'],
  Library: ['#d9c9ff', '#efe8ff', '#5b3fc4'],
  'Science lab': ['#b4f0e2', '#e1fbf4', '#0f9d8a'],
  'Sports ground': ['#b8f0b0', '#e6fbe1', '#1f9d55'],
  Hostel: ['#ffd1c2', '#fff0ea', '#c4452a'],
  'Annual day': ['#ffc2d1', '#ffeaf0', '#d9334d'],
  Playground: ['#ffe29a', '#fff4d1', '#e08a00'],
}

const SHAPES: Record<Scene, string> = {
  Campus: '<rect x="150" y="120" width="300" height="120" fill="#fff" opacity=".92"/><polygon points="130,120 300,50 470,120" fill="#fff" opacity=".95"/><rect x="270" y="170" width="60" height="70" fill="C"/><g fill="C" opacity=".55"><rect x="175" y="145" width="32" height="30"/><rect x="225" y="145" width="32" height="30"/><rect x="343" y="145" width="32" height="30"/><rect x="393" y="145" width="32" height="30"/></g>',
  Classroom: '<rect x="120" y="60" width="360" height="90" rx="8" fill="#fff" opacity=".95"/><g fill="C" opacity=".7"><rect x="140" y="190" width="70" height="14"/><rect x="265" y="190" width="70" height="14"/><rect x="390" y="190" width="70" height="14"/></g>',
  Library: '<g fill="C" opacity=".8"><rect x="110" y="70" width="380" height="14"/><rect x="110" y="130" width="380" height="14"/><rect x="110" y="190" width="380" height="14"/></g><g fill="#fff" opacity=".9"><rect x="130" y="40" width="14" height="30"/><rect x="152" y="46" width="12" height="24"/><rect x="250" y="100" width="14" height="30"/><rect x="330" y="160" width="14" height="30"/><rect x="420" y="40" width="14" height="30"/></g>',
  'Science lab': '<path d="M270 70h60v50l50 90H220l50-90z" fill="#fff" opacity=".95"/><path d="M240 190h120l16 30H224z" fill="C" opacity=".8"/><circle cx="170" cy="150" r="26" fill="#fff" opacity=".8"/><circle cx="440" cy="130" r="20" fill="#fff" opacity=".8"/>',
  'Sports ground': '<ellipse cx="300" cy="170" rx="210" ry="80" fill="#fff" opacity=".45"/><ellipse cx="300" cy="170" rx="150" ry="52" fill="none" stroke="#fff" stroke-width="5"/><line x1="300" y1="118" x2="300" y2="222" stroke="#fff" stroke-width="4"/><circle cx="300" cy="170" r="18" fill="none" stroke="#fff" stroke-width="4"/>',
  Hostel: '<rect x="130" y="90" width="340" height="140" fill="#fff" opacity=".93"/><g fill="C" opacity=".6"><rect x="150" y="110" width="40" height="34"/><rect x="210" y="110" width="40" height="34"/><rect x="270" y="110" width="40" height="34"/><rect x="330" y="110" width="40" height="34"/><rect x="390" y="110" width="40" height="34"/><rect x="150" y="165" width="40" height="34"/><rect x="390" y="165" width="40" height="34"/></g><rect x="275" y="170" width="50" height="60" fill="C"/>',
  'Annual day': '<rect x="120" y="60" width="360" height="12" fill="C" opacity=".8"/><path d="M120 72h60v90l-60-20zM480 72h-60v90l60-20z" fill="C" opacity=".6"/><circle cx="300" cy="150" r="36" fill="#fff" opacity=".9"/><g fill="#fff" opacity=".75"><circle cx="190" cy="220" r="14"/><circle cx="240" cy="226" r="14"/><circle cx="360" cy="226" r="14"/><circle cx="410" cy="220" r="14"/></g>',
  Playground: '<path d="M140 230L220 80l80 150" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round"/><circle cx="420" cy="130" r="40" fill="#fff" opacity=".85"/><rect x="380" y="170" width="80" height="12" rx="6" fill="C" opacity=".8"/>',
}

export function sceneArt(scene: Scene, seed = 0): string {
  const [a, b, c] = PALETTE[scene]
  const tilt = (seed * 17) % 40
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 300" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="600" height="300" fill="url(#g)"/><circle cx="${60 + tilt * 6}" cy="55" r="${26 + (seed % 3) * 4}" fill="#fff" opacity=".7"/><rect y="236" width="600" height="64" fill="${c}" opacity=".85"/>${SHAPES[scene].replaceAll('"C"', `"${c}"`)}</svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

export const SCENES: readonly Scene[] = ['Campus', 'Classroom', 'Library', 'Science lab', 'Sports ground', 'Hostel', 'Annual day', 'Playground']
