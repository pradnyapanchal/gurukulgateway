'use client'

import Reveal from '@/components/home/Reveal'
import type { ListedSchool } from '@/components/schools/types'
import { alumniOf } from './extras'
import { IconAward } from './ProfileIcons'
import { useToast } from './Toast'
import { OUTLINE_BTN, PANEL, PanelHeading, SECTION, SUBTITLE_TOP } from './ui'

const TINTS = ['from-[#dfe4f6] to-[#aeb7dd]', 'from-[#e4defa] to-[#b6a6dc]', 'from-[#e8dcf6] to-[#bba3da]', 'from-[#efd9f2] to-[#cba0d6]'] as const
const initials = (name: string): string => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()

/** Top achievers with photo, rank and where they went next, plus a "where alumni go" breakdown. */
export default function Alumni({ school }: Readonly<{ school: ListedSchool }>) {
  const say = useToast()
  const { achievers, destinations, sample } = alumniOf(school)
  return (
    <section id="alumni" className={SECTION}>
      <Reveal>
        <div className={PANEL}>
          <PanelHeading icon={<IconAward className="h-5 w-5" />} title="Alumni & Top Achievers" tint="#ece8fb" color="#5b3fc4" />
          <p className={SUBTITLE_TOP}>Where former students have gone next.</p>

          <ul className="mx-auto mt-6 grid max-w-[80rem] grid-cols-2 gap-[clamp(0.75rem,2vw,1.9rem)] lg:grid-cols-4">
            {achievers.slice(0, 8).map((a, i) => (
              <Reveal as="li" key={`${a.name}-${i}`} delay={i * 90} variant="zoom">
                <div className="group h-full overflow-hidden rounded-[1.4rem] border border-slate-200 bg-white transition duration-300 hover:-translate-y-1.5 hover:shadow-[0_16px_34px_rgba(91,63,196,.16)]">
                  <div className={`relative aspect-[1.13] overflow-hidden bg-linear-to-br ${TINTS[i % TINTS.length]}`}>
                    {a.photo ? (
                      <div aria-hidden="true" className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105" style={{ backgroundImage: `url("${a.photo}")` }} />
                    ) : (
                      <span className="absolute inset-0 grid place-items-center text-[1.899rem] font-bold text-white/90">{sample ? '🎓' : initials(a.name)}</span>
                    )}
                    <span className="absolute left-3 top-3 rounded-full bg-white px-3 py-1 text-[0.74rem] font-bold text-[#5b3fc4] shadow">{a.rank}</span>
                  </div>
                  <div className="px-4 py-4">
                    <p className="text-[0.91rem] font-bold leading-tight text-[#0e1f4d]">{a.name}</p>
                    {a.batch && <p className="text-[0.804rem] text-slate-500">{a.batch}</p>}
                    <p className="mt-2 text-[0.74rem] font-semibold uppercase tracking-wide text-slate-400">Went on to</p>
                    <p className="text-[0.807rem] font-semibold text-[#3441d6]">{a.wentTo}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </ul>

          <h3 className="mt-8 text-[1.092rem] font-bold text-[#0e1f4d]">Where students go after school</h3>
          <ul className="mt-4 grid gap-3 md:grid-cols-2">
            {destinations.map((d) => (
              <li key={d.label}>
                <div className="flex items-center justify-between text-[0.831rem] text-[#0e1f4d]"><span>{d.label}</span><b>{d.percent}%</b></div>
                <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-linear-to-r from-[#5b3fc4] to-[#3441d6]" style={{ width: `${d.percent}%` }} /></div>
              </li>
            ))}
          </ul>

          <Reveal delay={100}>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#dfe4fb] bg-[#f6f7ff] px-5 py-4">
              <p className="text-[0.807rem] text-slate-600">
                {sample ? 'Sample layout: this school has not published its achievers or placements yet. The figures above are illustrative.' : 'Details are shared by the school. Ask for the latest placement list.'}
              </p>
              <button type="button" onClick={() => say(`We'll let ${school.name} know you asked`)} className={OUTLINE_BTN}>Ask the school</button>
            </div>
          </Reveal>
        </div>
      </Reveal>
    </section>
  )
}
