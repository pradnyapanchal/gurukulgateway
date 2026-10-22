import Reveal from './Reveal'

interface SectionHeadingProps {
  eyebrow: string
  title: string
  /** Use the tighter line height for headings that wrap onto two lines. */
  tight?: boolean
  /** Eyebrow colour utility. */
  eyebrowClass?: string
  titleClass?: string
}

export default function SectionHeading({
  eyebrow, title, tight = false, eyebrowClass = 'text-[#1d3fb0]', titleClass = 'text-[#0e1f4d]',
}: Readonly<SectionHeadingProps>) {
  return (
    <Reveal>
      <p className={`flex items-center gap-3 text-[0.72rem] font-bold uppercase tracking-[0.2em] ${eyebrowClass}`}>
        <span className="h-[3px] w-8 bg-linear-to-r from-red-500 to-orange-400" />{eyebrow}
      </p>
      <h2 className={`mt-3 text-h2 font-bold tracking-tight ${tight ? 'leading-[1.1]' : ''} ${titleClass}`}>{title}</h2>
      <span className="mt-3 block h-1 w-[72px] rounded-full bg-linear-to-r from-red-500 to-orange-400" />
    </Reveal>
  )
}
