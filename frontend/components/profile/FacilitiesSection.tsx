import Reveal from '@/components/home/Reveal'
import type { ApiFacility } from '@/lib/api'
import { facilityGroups, facilityGroupsFromDb } from './data'
import { IconCheck, IconShield } from './ProfileIcons'
import { PANEL, PanelHeading, SECTION, SUBTITLE_TOP } from './ui'
import type { ListedSchool } from '@/components/schools/types'

export default function Facilities({ school, facilities }: Readonly<{ school: ListedSchool; facilities?: readonly ApiFacility[] | undefined }>) {
  // Facilities saved in the database win; schools without any fall back to their listing tags.
  const groups = facilities && facilities.length > 0 ? facilityGroupsFromDb(facilities) : facilityGroups(school)
  const total = groups.reduce((n, g) => n + g.items.filter((i) => i.available !== false).length, 0)
  return (
    <section id="facilities" className={SECTION}>
      <Reveal>
        <div className={PANEL}>
          <PanelHeading icon={<IconShield className="h-5 w-5" />} title="Facilities, Activities & Safety" tint="#dcf5ee" color="#0f9d7a" />
          <p className={SUBTITLE_TOP}>Classrooms, labs, sports, safety and the other amenities on campus.</p>

          {total > 0 ? (
            <>
              <div className="mt-5 grid items-start gap-5 md:grid-cols-2 xl:grid-cols-3">
                {groups.map((g, gi) => (
                  <Reveal key={g.title} delay={gi * 100}>
                    <section className="h-full rounded-xl border border-slate-200 bg-white p-[1.15rem] transition duration-300 hover:shadow-[0_10px_26px_rgba(14,34,80,.08)]">
                      <h3 className="flex items-center gap-2.5 text-[0.886rem] font-bold text-[#0e1f4d]">
                        {g.title}
                        <span className="grid h-6 min-w-6 place-items-center rounded-full bg-[#e8f0ff] px-1.5 text-[0.74rem] font-semibold text-[#2f45d6]">{g.items.filter((i) => i.available !== false).length}</span>
                      </h3>
                      <ul className="mt-3.5 grid gap-3 sm:grid-cols-2">
                        {g.items.map((item, idx) => (
                          <li key={`${item.name}-${idx}`} title={item.description} className={`flex items-center gap-3 rounded-lg ${item.available === false ? 'opacity-55' : ''} border border-slate-200 bg-white px-3 py-2.5 text-[0.87rem] font-medium text-[#0e1f4d] transition duration-200 hover:-translate-y-0.5 hover:border-[#3441d6]/50 hover:shadow-md`}>
                            <span className={`grid h-[2.15rem] w-[2.15rem] shrink-0 place-items-center rounded-full text-[0.831rem] ${item.icon ? 'bg-[#e8f0ff]' : 'bg-[#ece8fb] text-[#5b3fc4]'}`}>
                              {item.icon ?? <IconCheck className="h-4 w-4" />}
                            </span>
                            <span className="min-w-0 leading-tight">{item.available === false ? `No ${item.name}` : item.name}{item.description && <span className="mt-0.5 block text-[0.74rem] font-normal leading-snug text-slate-500">{item.description}</span>}</span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  </Reveal>
                ))}
              </div>
              <p className="mt-4 text-[0.83rem] text-slate-500">{total} facilities listed for this school. Please confirm details on a campus visit.</p>
            </>
          ) : (
            <p className="mt-5 text-[0.839rem] text-slate-500">The school has not listed its facilities yet.</p>
          )}
        </div>
      </Reveal>
    </section>
  )
}
