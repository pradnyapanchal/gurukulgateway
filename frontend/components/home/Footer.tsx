'use client'

import { useEffect, useState } from 'react'
import Reveal from './Reveal'
import { CONTACT, FOOTER_COLUMNS, SOCIALS } from './data'
import { LeafLogo, MailIcon, PhoneIcon, PinIcon, SocialIcon, ThinArrow } from './FooterIcons'
import FooterCities from './FooterCities'
import FooterLink from './FooterLink'
import FooterSearches from './FooterSearches'
import { getFooterContact, type FooterContact } from '@/lib/site-settings-store'

const LEGAL_LINKS = [
  { label: 'Privacy Policy', href: '/privacy' },
  { label: 'Terms of Use', href: '/terms' },
  { label: 'Refund Policy', href: '/refund' },
] as const

export default function Footer() {
  const [brand, setBrand] = useState<{
    logoUrl?: string
    logoName?: string
    footerDesc?: string
    footerCopyright?: string
    officeAddress1?: string
    officeAddress2?: string
    officeAddressIconUrl?: string
    supportEmail?: string
    supportPhone?: string
    socialFacebook?: string
    socialInstagram?: string
    socialLinkedin?: string
    socialYoutube?: string
    socialTwitter?: string
  }>({})
  const [contact, setContact] = useState<FooterContact>({
    phone: CONTACT.phone,
    email: CONTACT.email,
    address: [CONTACT.address[0], CONTACT.address[1]],
    socials: {
      facebook: 'https://facebook.com/gurukulgateway',
      instagram: 'https://instagram.com/gurukulgateway',
      youtube: 'https://youtube.com/@gurukulgateway',
      linkedin: 'https://linkedin.com/company/gurukulgateway',
      twitter: 'https://x.com/gurukulgateway',
    },
  })

  useEffect(() => {
    setContact(getFooterContact())
    const apiBase = (process.env.NEXT_PUBLIC_API_URL ?? (typeof window !== 'undefined' && window.location.hostname === 'localhost' ? 'http://localhost:8000/api' : 'https://gurukul-backend-tgj8.onrender.com/api')).replace(/\/+$/, '')
    const preview = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('preview') === 'draft'
    fetch(`${apiBase}/site-brand${preview ? '?preview=draft&' : '?'}_t=${Date.now()}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((raw) => {
        const d = raw?.data && typeof raw.data === 'object' ? raw.data : raw
        if (!d || typeof d !== 'object') return
        setBrand(d)
        setContact((prev) => ({
          ...prev,
          email: d.supportEmail || prev.email,
          phone: d.supportPhone || prev.phone,
          socials: {
            facebook: d.socialFacebook || prev.socials.facebook,
            instagram: d.socialInstagram || prev.socials.instagram,
            youtube: d.socialYoutube || prev.socials.youtube,
            linkedin: d.socialLinkedin || prev.socials.linkedin,
            twitter: d.socialTwitter || prev.socials.twitter,
          },
        }))
      })
      .catch(() => {})
  }, [])

  return (
    <footer id="footer" className="bg-linear-to-b from-[#0a1d52] to-[#051238] pb-8 pt-14 text-white md:pt-[4.5rem]">
      <div className="container-x">
        <Reveal>
        <div className="grid gap-10 lg:grid-cols-[minmax(300px,380px)_1fr] xl:gap-14">
          <div className="lg:border-r lg:border-white/10 lg:pr-10 flex flex-col items-center sm:items-start text-center sm:text-left">
            <div className="flex items-center justify-center sm:justify-start gap-3">
              {brand.logoUrl ? (
                <img src={brand.logoUrl} alt={brand.logoName || 'Gurukul Gateway'} className="h-9 w-auto max-w-[160px] object-contain" />
              ) : (
                <LeafLogo />
              )}
              <span className="text-h3 font-bold tracking-tight">
                {brand.logoName && brand.logoName !== 'Gurukul Gateway' ? (
                  brand.logoName.slice(0, 26)
                ) : (
                  <>Gurukul<span className="text-[#4b83f5]">Gateway</span></>
                )}
              </span>
            </div>
            <p className="mt-2 sm:mt-4 text-[0.9375rem] text-white/85">{brand.footerDesc || 'Better Schools. Brighter Futures.'}</p>

            <div className="mt-6 w-full max-w-xs sm:max-w-none mx-auto sm:mx-0">
              <ul className="space-y-4 text-[0.8rem] leading-[1.5] text-left">
                <li className="flex gap-3.5 items-start">
                  <span className="mt-0.5 shrink-0">
                    {brand.officeAddressIconUrl ? (
                      <img src={brand.officeAddressIconUrl} alt="Address" className="h-4 w-4 object-contain rounded-xs" />
                    ) : (
                      <PinIcon />
                    )}
                  </span>
                  <div>
                    <span className="font-semibold text-white/95">Office address</span>
                    <p className="text-white/80 mt-0.5">
                      {brand.officeAddress1 || contact.address[0]}
                      <br />
                      {brand.officeAddress2 || contact.address[1]}
                    </p>
                  </div>
                </li>
                <li className="flex items-center gap-3.5">
                  <span className="shrink-0"><MailIcon /></span>
                  <a href={`mailto:${contact.email}`} className="text-white/85 hover:text-gold transition truncate">{contact.email}</a>
                </li>
                <li className="flex items-center gap-3.5">
                  <span className="shrink-0"><PhoneIcon /></span>
                  <a href={`tel:${contact.phone.replace(/\s/g, '')}`} className="text-white/85 hover:text-gold transition">{contact.phone}</a>
                </li>
              </ul>
            </div>

            <ul className="mt-6 flex justify-center sm:justify-start gap-3 w-full sm:w-auto">
              {SOCIALS.map((s) => {
                const targetUrl = contact.socials[s.key as keyof typeof contact.socials] || s.href
                return (
                  <li key={s.key}>
                    <a
                      href={targetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={s.label}
                      className="grid h-11 w-11 place-items-center rounded-full border border-white/20 bg-white/5 transition duration-200 hover:-translate-y-1 hover:bg-white/15 active:scale-90"
                    >
                      <SocialIcon name={s.key} />
                    </a>
                  </li>
                )
              })}
            </ul>
          </div>

          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-8 sm:gap-y-10 lg:grid-cols-4 lg:pl-2">
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.title} className="min-w-0">
                <h3 className="text-[0.92rem] sm:text-h4 font-bold tracking-tight">{col.title}</h3>
                <span className="mt-2.5 sm:mt-3 block h-[2.5px] sm:h-[3px] w-[30px] sm:w-[35px] rounded-full bg-[#3b6cf0]" />
                <ul className="mt-4 sm:mt-5 space-y-2.5 sm:space-y-3.5">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <FooterLink href={l.href} className="group flex w-fit max-w-full items-center gap-1.5 sm:gap-2.5 text-[0.76rem] sm:text-[0.8rem] leading-snug sm:leading-6 text-white/90 transition hover:text-gold">
                        <span className="truncate">{l.label}</span>
                        <span className="shrink-0 text-white/60 transition-transform duration-200 group-hover:translate-x-1"><ThinArrow /></span>
                      </FooterLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        </Reveal>

        <div className="mt-12">
          <FooterCities />
          <FooterSearches />
        </div>

        <div className="mt-10 flex flex-col items-center sm:items-start md:flex-row md:items-center justify-between gap-4 border-t border-white/10 pt-6 pb-20 sm:pb-8 text-[0.75rem] text-white/80 text-center sm:text-left">
          <p>{brand.footerCopyright || `© ${new Date().getFullYear()} GurukulGateway. All rights reserved.`}</p>
          <ul className="flex flex-wrap items-center justify-center">
            {LEGAL_LINKS.map((item, idx) => (
              <li key={item.label} className={`${idx < LEGAL_LINKS.length - 1 ? 'border-r border-white/20' : ''} px-3 sm:px-4 first:pl-0`}>
                <FooterLink href={item.href} className="hover:text-white">{item.label}</FooterLink>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  )
}
