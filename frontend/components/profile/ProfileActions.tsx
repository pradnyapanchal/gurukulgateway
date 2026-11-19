'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { ListedSchool } from '@/components/schools/types'
import { useToast } from './Toast'
import { useAdmissionsModal } from './AdmissionsModalContext'
import { api, type AppUser } from '@/lib/admin-api'
import { parentApi } from '@/lib/parent-api'

const OUTLINE = 'rounded-lg border border-slate-200 bg-white px-3 sm:px-4 py-2.5 sm:py-3 text-[0.791rem] font-medium text-[#2a3fc4] transition duration-200 hover:border-[#3441d6] hover:bg-[#f3f5ff] active:scale-95 cursor-pointer inline-flex items-center gap-1.5'

/** Apply now, Add to Basket, Compare, Save, Share and Claim School in the hero summary bar. */
export default function ProfileActions({ name, school }: Readonly<{ name: string; school?: ListedSchool }>) {
  const router = useRouter()
  const say = useToast()
  const { openApply } = useAdmissionsModal()
  
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null)
  const [saved, setSaved] = useState(false)
  const [savedId, setSavedId] = useState<string | null>(null)
  const [inBasket, setInBasket] = useState(false)
  const [loadingAction, setLoadingAction] = useState(false)
  const [showLoginModal, setShowLoginModal] = useState(false)
  const [loginModalAction, setLoginModalAction] = useState<'save' | 'basket'>('save')

  useEffect(() => {
    // Check if user is logged in and whether school is saved / in basket
    api<{ data: AppUser }>('/auth/me')
      .then((res) => {
        if (res.data) {
          setCurrentUser(res.data)
          if (school?.id) {
            parentApi.getSaved().then((sRes) => {
              const match = (sRes.data.saved || []).find((s) => s.schoolId === Number(school.id))
              if (match) {
                setSaved(true)
                setSavedId(match.id)
              }
            }).catch(() => null)

            parentApi.getBasket().then((bRes) => {
              const inB = (bRes.data.items || []).some((item) => item.schoolId === Number(school.id))
              if (inB) setInBasket(true)
            }).catch(() => null)
          }
        }
      })
      .catch(() => {
        setCurrentUser(null)
      })
  }, [school?.id])

  const handleSaveToggle = async () => {
    if (!currentUser) {
      setLoginModalAction('save')
      setShowLoginModal(true)
      return
    }

    if (!school?.id) return
    setLoadingAction(true)
    try {
      if (saved && savedId) {
        await parentApi.removeSaved(savedId)
        setSaved(false)
        setSavedId(null)
        say('School removed from your saved list')
      } else {
        const res = await parentApi.saveSchool(Number(school.id))
        setSaved(true)
        setSavedId(res.data.savedId)
        say('School saved to your portal shortlist!')
      }
    } catch {
      say('Could not update saved schools')
    } finally {
      setLoadingAction(false)
    }
  }

  const handleAddToBasket = async () => {
    if (!currentUser) {
      setLoginModalAction('basket')
      setShowLoginModal(true)
      return
    }

    if (!school?.id) return
    setLoadingAction(true)
    try {
      await parentApi.addToBasket(Number(school.id))
      setInBasket(true)
      say('Added to your Application Basket! View in Portal.')
    } catch (err) {
      say(err instanceof Error ? err.message : 'Could not add to basket')
    } finally {
      setLoadingAction(false)
    }
  }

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

  const claimHref = school
    ? `/school/register?claim=1&schoolId=${encodeURIComponent(school.id)}&name=${encodeURIComponent(school.name)}&city=${encodeURIComponent(school.city)}&board=${encodeURIComponent(school.boards?.[0] || '')}&phone=${encodeURIComponent(school.phone || '')}&type=${encodeURIComponent(school.type || '')}`
    : '/school/register'

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 w-full lg:w-auto pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100">
        <button
          type="button"
          onClick={openApply}
          className="btn-shine flex-1 sm:flex-none text-center rounded-xl bg-gradient-to-b from-[#f59e0b] to-[#e8800a] px-6 sm:px-8 py-2.5 sm:py-3.5 text-xs sm:text-[0.87rem] font-bold text-white shadow-[0_8px_20px_rgba(232,128,10,.35)] transition duration-200 hover:brightness-105 active:scale-95 cursor-pointer"
        >
          Apply now
        </button>

        {/* Application Basket Button */}
        <button
          type="button"
          onClick={handleAddToBasket}
          disabled={loadingAction}
          className={`${OUTLINE} ${inBasket ? 'border-emerald-500 bg-emerald-50 text-emerald-800' : ''}`}
          title="Add to Application Basket to apply with one common form"
        >
          <span>{inBasket ? '✓ In Basket' : '+ Basket'}</span>
        </button>

        <Link
          href={claimHref}
          className="flex-1 sm:flex-none justify-center rounded-xl border border-amber-300 bg-amber-50/90 px-3 sm:px-3.5 py-2.5 sm:py-3 text-[0.75rem] sm:text-[0.791rem] font-bold text-amber-900 transition duration-200 hover:bg-amber-100 hover:border-amber-400 active:scale-95 flex items-center gap-1.5 shadow-xs"
          title="Official institution representative? Claim this profile"
        >
          <span>🏫</span>
          <span>Claim School</span>
        </Link>

        <Link
          href={school ? `/compare?ids=${school.id}` : '/compare'}
          className={OUTLINE}
          title="Compare this school side-by-side with other institutions"
        >
          <span>Compare</span>
        </Link>

        {/* Save School Button */}
        <button
          type="button"
          aria-pressed={saved}
          onClick={handleSaveToggle}
          disabled={loadingAction}
          className={`${OUTLINE} ${saved ? 'border-[#3441d6] bg-[#eef0ff] font-bold text-[#1e293b]' : ''}`}
          title={saved ? 'School is saved in your portal' : 'Save this school to your shortlist'}
        >
          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill={saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
            <path strokeLinejoin="round" d="M12 21s-7.5-4.7-9-10A5 5 0 0112 7a5 5 0 019 4c-1.5 5.3-9 10-9 10z" />
          </svg>
          <span>{saved ? 'Saved' : 'Save'}</span>
        </button>

        <button type="button" onClick={share} className={OUTLINE}>
          Share
        </button>
      </div>

      {/* Mandatory Login Modal when user tries to Save without logging in */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-slate-100 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center text-2xl font-black shadow-inner">
              {loginModalAction === 'save' ? '⭐' : '🎒'}
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900">
                {loginModalAction === 'save' ? 'Log in to Save School' : 'Log in to Add to Basket'}
              </h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                {loginModalAction === 'save'
                  ? 'Saving schools allows you to bookmark institutes, compare verified fees, receive admission deadlines, and manage your shortlists directly in your Student & Parent Portal.'
                  : 'Add up to 5 schools to your basket and submit a single unified admission application across all of them from your Student & Parent Portal.'}
              </p>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const nextUrl = typeof window !== 'undefined' ? window.location.pathname : '/home'
                  router.push(`/login?next=${encodeURIComponent(nextUrl)}`)
                }}
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/25 transition cursor-pointer"
              >
                Log In / Register Now →
              </button>
              <button
                type="button"
                onClick={() => setShowLoginModal(false)}
                className="w-full sm:w-auto px-5 py-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold transition cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
