import Reveal from '@/components/home/Reveal'
import type { ApiPhoto } from '@/lib/api'
import type { ListedSchool } from '@/components/schools/types'
import { galleryOf, videosOf } from './extras'
import { IconCamera } from './ProfileIcons'
import { PANEL, PanelHeading, SECTION, SUBTITLE_TOP } from './ui'

/** Photos (real URLs from the school's `gallery`, illustrated scenes for the rest) and campus videos. */
export default function Photos({ school, photos: saved }: Readonly<{ school: ListedSchool; photos?: readonly ApiPhoto[] | undefined }>) {
  // Photos saved in the database win; otherwise use the school's gallery / illustrated scenes.
  const fromDb = (saved ?? []).map((p, i) => ({ src: p.url, label: p.caption || p.category || `Photo ${i + 1}` }))
  // Every real photo (database + the school's own gallery/cover), without duplicates; illustrated scenes only when there are none.
  const own = [...(school.gallery ?? []), ...(school.image ? [school.image] : [])].map((src, i) => ({ src, label: `Photo ${i + 1}` }))
  const real = [...fromDb, ...own].filter((p, i, all) => all.findIndex((q) => q.src === p.src) === i)
  const photos = real.length > 0 ? real : galleryOf(school)
  const videos = videosOf(school)
  const hasReal = fromDb.length > 0 || (school.gallery?.length ?? 0) > 0 || Boolean(school.image)
  return (
    <section id="photos" className={SECTION}>
      <Reveal>
        <div className={PANEL}>
          <PanelHeading icon={<IconCamera className="h-5 w-5" />} title="Photos & Videos" tint="#fde8ec" color="#e11d48" />
          <p className={SUBTITLE_TOP}>A look around the campus, classrooms, labs and playgrounds.</p>

          <div className="mt-5 grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-4">
            {photos.map((p, i) => (
              <Reveal key={`${p.label}-${i}`} variant="zoom" delay={(i % 4) * 80}>
                <figure className="zoom-frame relative aspect-[1.6] overflow-hidden rounded-xl bg-[#1b2a5c]">
                  <div aria-hidden="true" className="zoom-img absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url("${p.src}")` }} />
                  <figcaption className="absolute inset-x-0 bottom-0 bg-linear-to-t from-[#050d26]/80 to-transparent px-3.5 pb-2.5 pt-8 text-[0.83rem] font-semibold text-white">{p.label}</figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
          {!hasReal && <p className="mt-3 text-[0.804rem] text-slate-500">Illustrated previews. Real photos appear here once added to this school&apos;s <code>gallery</code>.</p>}

          <h3 className="mt-8 text-[1.092rem] font-bold text-[#0e1f4d]">Videos</h3>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {videos.map((v, idx) => (
              <div key={`${v.title}-${idx}`} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                {v.youtubeId ? (
                  <iframe
                    className="aspect-video w-full"
                    src={`https://www.youtube.com/embed/${v.youtubeId}`}
                    title={v.title}
                    loading="lazy"
                    allow="accelerometer; encrypted-media; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <a href={v.searchHref} target="_blank" rel="noopener noreferrer" className="group grid aspect-video place-items-center bg-linear-to-br from-[#0e1f4d] to-[#2f58c8] text-white">
                    <span className="grid h-14 w-14 place-items-center rounded-full bg-white/20 text-[1.266rem] transition group-hover:scale-110">▶</span>
                  </a>
                )}
                <p className="px-4 py-3 text-[0.87rem] font-semibold text-[#0e1f4d]">{v.title}</p>
              </div>
            ))}
          </div>
        </div>
      </Reveal>
    </section>
  )
}
