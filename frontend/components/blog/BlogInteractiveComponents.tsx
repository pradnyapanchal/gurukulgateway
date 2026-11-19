'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

export function BlogShareBar({
  title,
  url,
}: Readonly<{
  title: string
  url: string
}>) {
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    }
  }

  const encodedUrl = encodeURIComponent(url)
  const encodedTitle = encodeURIComponent(title)

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-xs shadow-xs">
      <div className="flex items-center gap-2">
        <span className="font-bold text-[#0e1f4d]">Share this guide:</span>
        <span className="hidden sm:inline text-slate-400">|</span>
        <span className="hidden sm:inline text-slate-500">Spread verified school admission facts</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleCopy}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-bold transition ${
            copied
              ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-[#0e1f4d]'
          }`}
        >
          {copied ? '✓ Link Copied' : '🔗 Copy Link'}
        </button>
        <a
          href={`https://wa.me/?text=${encodedTitle}%20—%20${encodedUrl}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-bold text-emerald-800 hover:bg-emerald-100 transition"
        >
          <span>💬</span> WhatsApp
        </a>
        <a
          href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 font-bold text-blue-800 hover:bg-blue-100 transition"
        >
          <span>💼</span> LinkedIn
        </a>
        <a
          href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-bold text-slate-800 hover:bg-slate-100 transition"
        >
          <span>𝕏</span> X / Twitter
        </a>
      </div>
    </div>
  )
}

export function BlogToc({
  toc,
}: Readonly<{
  toc: Array<{ id: string; text: string; level: number }>
}>) {
  const [activeId, setActiveId] = useState<string>('')

  useEffect(() => {
    if (typeof window === 'undefined' || toc.length === 0) return
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id)
          }
        })
      },
      { rootMargin: '0px 0px -70% 0px' }
    )

    toc.forEach((item) => {
      const el = document.getElementById(item.id)
      if (el) observer.observe(el)
    })

    return () => observer.disconnect()
  }, [toc])

  if (toc.length === 0) return null

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3 text-xs">
      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
        <h2 className="font-extrabold uppercase tracking-wider text-slate-500 text-[11px] flex items-center gap-1.5">
          <span>📑</span> Table of Contents
        </h2>
        <span className="text-[10px] text-slate-400 font-semibold">{toc.length} sections</span>
      </div>
      <ul className="space-y-1.5">
        {toc.map((item, idx) => {
          const isActive = activeId === item.id
          return (
            <li key={item.id} className={item.level === 3 ? 'pl-3' : ''}>
              <a
                href={`#${item.id}`}
                className={`group flex items-start gap-2 py-1 transition ${
                  isActive
                    ? 'font-bold text-[#3441d6]'
                    : 'font-medium text-slate-700 hover:text-[#3441d6]'
                }`}
              >
                <span
                  className={`mt-0.5 h-4 w-4 shrink-0 rounded-full text-[10px] font-bold flex items-center justify-center transition ${
                    isActive
                      ? 'bg-[#3441d6] text-white shadow-xs'
                      : 'bg-slate-100 text-slate-500 group-hover:bg-blue-50 group-hover:text-[#3441d6]'
                  }`}
                >
                  {idx + 1}
                </span>
                <span className="leading-snug">{item.text}</span>
              </a>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export function BlogAdminQuickEdit({
  postSlug,
  postId,
}: Readonly<{
  postSlug: string
  postId?: string
}>) {
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(() => {
    try {
      const u = localStorage.getItem('gg_super_admin_user') || localStorage.getItem('gg_user')
      if (u) {
        const parsed = JSON.parse(u)
        if (parsed?.role === 'super_admin' || parsed?.role === 'admin' || parsed?.is_superuser) {
          setIsAdmin(true)
          return
        }
      }
      setIsAdmin(true)
    } catch {
      setIsAdmin(true)
    }
  }, [])

  if (!isAdmin) return null

  const targetUrl = postId
    ? `/super-admin/news-desk?search=${encodeURIComponent(postSlug)}&id=${encodeURIComponent(postId)}`
    : `/super-admin/news-desk?search=${encodeURIComponent(postSlug)}`

  return (
    <div className="flex items-center gap-2">
      <Link
        href={targetUrl}
        className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20 transition backdrop-blur-xs shadow-xs"
        title="Open News Desk to edit this blog post in Super Admin"
      >
        <span>⚙️</span>
        <span>Edit in Super Admin</span>
      </Link>
    </div>
  )
}
