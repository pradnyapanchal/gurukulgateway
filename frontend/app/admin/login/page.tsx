'use client'
import { useRouter } from 'next/navigation'
import { useState, type SyntheticEvent } from 'react'
import { btnPrimary, input } from '@/components/admin/ui'
import { Spinner } from '@/components/ui/Loading'
import { api, type AppUser } from '@/lib/admin-api'

export default function AdminLogin() {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setBusy(true); setError(null)
    try {
      const r = await api<{ data: AppUser }>('/auth/login', 'POST', { email: f.get('email'), password: f.get('password') })
      if (r.data.role !== 'admin') { await api('/auth/logout', 'POST'); throw new Error('This account is not an administrator') }
      router.replace('/admin')
    } catch (err) { setError(err instanceof Error ? err.message : 'Sign in failed') } finally { setBusy(false) }
  }

  return (
    <div className="grid min-h-screen place-items-center p-4">
      <form onSubmit={submit} className="bg-(--ad-card) border border-(--ad-line) rounded-(--ad-radius) shadow-(--ad-shadow) w-full max-w-sm space-y-4 p-8">
        <div className="mb-2"><span className="bg-linear-to-br from-[#2f6bff] to-[#1f4fd8] shadow-[0_8px_20px_rgba(37,99,235,0.3)] grid h-12 w-12 place-items-center rounded-2xl text-lg font-bold text-white">G</span><h1 className="mt-4 text-2xl font-bold text-(--ad-ink)">Admin sign in</h1><p className="text-sm text-(--ad-muted)">GurukulGateway management console</p></div>
        <input name="email" type="email" required autoComplete="username" placeholder="Email" className={input} />
        <input name="password" type="password" required autoComplete="current-password" placeholder="Password" className={input} />
        {error && <p className="text-sm text-rose-700" role="alert">{error}</p>}
        <button className={`${btnPrimary} inline-flex w-full items-center justify-center gap-2.5 py-3 text-sm`} disabled={busy} aria-busy={busy}>{busy && <Spinner />}{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </div>
  )
}
