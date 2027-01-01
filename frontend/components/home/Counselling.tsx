'use client'

import Link from 'next/link'
import { useEffect, useId, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import { Spinner } from '@/components/ui/Loading'
import {
  DEFAULT_HOMEPAGE_IMAGES,
  fetchPortalStore,
  getHomepageImagesConfig,
} from '@/lib/site-settings-store'
import { validateCounselling, type CounsellingErrors, type CounsellingValues } from '@/lib/validation'
import { useCity } from './CityContext'
import { CLASS_OPTIONS } from './data'
import { Arrow } from './Icons'
import Reveal from './Reveal'
import SectionHeading, { useHomeSection } from './SectionHeading'

const EMPTY: CounsellingValues = { name: '', phone: '', email: '', classLevel: '' }
const INPUT = 'h-12 w-full rounded-xl border bg-white px-4 text-[0.84rem] text-[#0e1f4d] outline-hidden transition duration-200 placeholder:text-slate-400 hover:border-slate-300 focus:border-brand focus:ring-4 focus:ring-brand/15'

function Field({ label, htmlFor, error, children }: Readonly<{ label: string; htmlFor: string; error?: string | undefined; children: ReactNode }>) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-[0.8rem] font-medium text-[#0e1f4d]">{label}</label>
      {children}
      {error && <p id={`${htmlFor}-error`} className="mt-1 animate-dropdown text-[0.72rem] text-red-600">{error}</p>}
    </div>
  )
}

export default function Counselling() {
  const uid = useId()
  const { city } = useCity()
  const [values, setValues] = useState<CounsellingValues>(EMPTY)
  const [errors, setErrors] = useState<CounsellingErrors>({})
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [counsellingImg, setCounsellingImg] = useState<string>(DEFAULT_HOMEPAGE_IMAGES.counsellingImageUrl)

  useEffect(() => {
    const cfg = getHomepageImagesConfig()
    if (cfg.counsellingImageUrl) {
      setCounsellingImg(cfg.counsellingImageUrl)
    }
    fetchPortalStore('homepage_images', DEFAULT_HOMEPAGE_IMAGES)
      .then((remote) => {
        if (remote?.counsellingImageUrl) setCounsellingImg(remote.counsellingImageUrl)
      })
      .catch(() => {})
  }, [])

  const set = (key: keyof CounsellingValues) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setValues((v) => ({ ...v, [key]: e.target.value }))
    setErrors((prev) => {
      const next = { ...prev }
      delete next[key]
      return next
    })
    setSent(false)
  }

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const found = validateCounselling(values)
    setErrors(found)
    if (Object.keys(found).length === 0) {
      setBusy(true)
      try {
        const newEnquiry = {
          id: `enq_${Date.now()}`,
          schoolName: city ? `Admissions Desk (${city})` : 'GurukulGateway Admissions Desk',
          parentName: values.name,
          phone: values.phone,
          email: values.email || '',
          classApplying: values.classLevel || 'Not Specified',
          message: `Free Admissions Counselling request for ${values.classLevel || 'General Admission'}${city ? ` in ${city}` : ''}`,
          status: 'new',
          source: 'Free Counselling (Homepage)',
          createdAt: new Date().toISOString(),
        }

        // Store client-side so it appears immediately in Super Admin Enquiries
        try {
          const raw = localStorage.getItem('gg_local_enquiries_v1')
          const existing = raw ? JSON.parse(raw) : []
          const updated = [newEnquiry, ...(Array.isArray(existing) ? existing : [])]
          localStorage.setItem('gg_local_enquiries_v1', JSON.stringify(updated))
          window.dispatchEvent(new CustomEvent('gg_new_enquiry', { detail: newEnquiry }))
        } catch {}

        // Submit to backend lead endpoint with required CSRF header so lead is persisted & confirmation email is sent
        try {
          const res = await fetch('/api/leads/submit', {
            method: 'POST',
            credentials: 'include',
            headers: {
              'Content-Type': 'application/json',
              'X-Requested-With': 'gurukul',
            },
            body: JSON.stringify({
              parent_name: values.name,
              phone: values.phone,
              email: values.email || undefined,
              class_seeking: values.classLevel,
              city: city || undefined,
              source: 'counselling',
              message: `Free Admissions Counselling for ${values.classLevel || 'General Admission'}`,
            }),
          })
          if (!res.ok) {
            console.warn('Counselling lead submit returned HTTP', res.status)
          }
        } catch (err) {
          console.warn('Counselling lead submit failed', err)
        }

        await new Promise((r) => setTimeout(r, 400))
        setSent(true)
        setValues(EMPTY)
      } finally {
        setBusy(false)
      }
    }
  }

  const id = (name: string) => `${uid}-${name}`
  const border = (key: keyof CounsellingValues) => (errors[key] ? 'border-red-400' : 'border-slate-200')
  const aria = (key: keyof CounsellingValues) => ({
    'aria-invalid': errors[key] ? true : undefined,
    'aria-describedby': errors[key] ? `${id(key)}-error` : undefined,
  })

  return (
    <section id="counselling" className="bg-linear-to-br from-white to-[#f1f5fd] py-14 md:py-20">
      <div className="container-x grid items-center gap-10 lg:grid-cols-2 lg:gap-16 xl:gap-24">
        <Reveal variant="left">
        <div className="flex items-center justify-center w-full px-2 sm:px-4">
          <div
            className="relative mx-auto h-[320px] w-full max-w-[340px] overflow-hidden rounded-t-[140px] rounded-b-3xl shadow-[0_20px_45px_rgba(47,86,200,.2)] sm:h-[400px] sm:max-w-[420px] sm:rounded-t-[180px] lg:h-[460px] lg:max-w-[480px] lg:rounded-t-[220px] xl:h-[480px] xl:max-w-[500px]"
            role="img"
            aria-label="Students in a classroom"
          >
            <img
              src={counsellingImg}
              alt="Students in a classroom"
              width={500}
              height={480}
              className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-linear-to-t from-[#0e1f4d]/50 via-transparent to-transparent pointer-events-none" />
          </div>
        </div>
        </Reveal>

        <Reveal variant="right">
        <div>
          <SectionHeading
            sectionKey="counselling"
            eyebrow={city ? `Free counselling in ${city}` : "Free counselling"}
            title="Your next school is one conversation away"
            tight
          />
          <p className="mt-5 text-[0.9375rem] text-slate-500">
            {useHomeSection('counselling')?.subtitle?.trim() ||
              (city
                ? `Share a few details and our ${city} admission expert will reach out.`
                : 'Share a few details and a counsellor will reach out.')}
          </p>

          <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
            <Field label="Parent name" htmlFor={id('name')} error={errors.name}>
              <input id={id('name')} type="text" autoComplete="name" placeholder="Full name" value={values.name} onChange={set('name')} className={`${INPUT} ${border('name')}`} {...aria('name')} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Phone" htmlFor={id('phone')} error={errors.phone}>
                <input id={id('phone')} type="tel" inputMode="tel" autoComplete="tel" placeholder="+91" value={values.phone} onChange={set('phone')} className={`${INPUT} ${border('phone')}`} {...aria('phone')} />
              </Field>
              <Field label="Email" htmlFor={id('email')} error={errors.email}>
                <input id={id('email')} type="email" autoComplete="email" placeholder="you@email.com" value={values.email} onChange={set('email')} className={`${INPUT} ${border('email')}`} {...aria('email')} />
              </Field>
            </div>
            <Field label="Class" htmlFor={id('classLevel')} error={errors.classLevel}>
              <select id={id('classLevel')} value={values.classLevel} onChange={set('classLevel')} className={`${INPUT} ${border('classLevel')}`} {...aria('classLevel')}>
                <option value="">Select class</option>
                {CLASS_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>

            <p className="pt-1 text-[0.78rem] text-slate-500">
              By submitting you agree to the{' '}
              <Link href="/privacy" className="font-medium text-[#1d4ed8] underline-offset-2 hover:underline">
                Privacy Policy
              </Link>{' '}
              and{' '}
              <Link href="/terms" className="font-medium text-[#1d4ed8] underline-offset-2 hover:underline">
                Terms
              </Link>
              .
            </p>

            <button
              type="submit"
              disabled={busy}
              aria-busy={busy}
              className="btn-shine flex items-center justify-center gap-3 rounded-xl bg-linear-to-b from-[#2f63e8] to-[#1d4ed8] px-6 py-3 text-[0.84rem] font-bold text-white shadow-lg shadow-blue-600/30 transition duration-200 hover:-translate-y-0.5 hover:brightness-110 disabled:opacity-60 w-full sm:w-auto min-h-[46px]"
            >
              {busy && <Spinner />}
              {busy ? 'Submitting…' : 'Get free counselling'}
              {!busy && <span className="grid h-6 w-6 place-items-center rounded-full bg-white/25"><Arrow className="h-3.5 w-3.5" /></span>}
            </button>
            <p className="min-h-6 animate-dropdown text-[0.78rem] font-medium text-green-700" aria-live="polite">
              {sent ? 'Thank you! A counsellor will reach out to you soon.' : ''}
            </p>
          </form>
        </div>
        </Reveal>
      </div>
    </section>
  )
}
