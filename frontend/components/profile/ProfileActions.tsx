'use client'

import { useState } from 'react'
import { useToast } from './Toast'

const OUTLINE = 'rounded-lg border border-slate-200 bg-white px-4 py-3 text-[0.791rem] font-medium text-[#2a3fc4] transition duration-200 hover:border-[#3441d6] hover:bg-[#f3f5ff] active:scale-95'

/** Apply now, Compare, Save and Share in the hero summary bar. */
export default function ProfileActions({ name }: Readonly<{ name: string }>) {
  const say = useToast()
  const [saved, setSaved] = useState(false)
  const [compared, setCompared] = useState(false)

  const share = async () => {
    const url = window.location.href
    try {
      if (navigator.share) await navigator.share({ title: name, url })
      else {
        await navigator.clipboard.writeText(url)
        say('Link copied')
      }
    } catch {
      // The visitor closed the share sheet: nothing to do.
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <a
        href="#admissions"
        className="btn-shine rounded-xl bg-linear-to-b from-[#f59e0b] to-[#e8800a] px-9 py-3.5 text-[0.87rem] font-semibold text-white shadow-[0_8px_20px_rgba(232,128,10,.35)] transition duration-200 hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0 active:scale-95"
      >
        Apply now
      </a>
      <button type="button" aria-pressed={compared} onClick={() => { setCompared((c) => !c); say(compared ? 'Removed from compare' : `${name} added to compare`) }} className={OUTLINE}>
        {compared ? 'Comparing' : 'Compare'}
      </button>
      <button type="button" aria-pressed={saved} onClick={() => { setSaved((s) => !s); say(saved ? 'Removed from saved' : 'School saved') }} className={`${OUTLINE} ${saved ? 'border-[#3441d6] bg-[#eef0ff]' : ''}`}>
        {saved ? 'Saved' : 'Save'}
      </button>
      <button type="button" onClick={share} className={OUTLINE}>Share</button>
    </div>
  )
}
