import { resolve4, resolve6, resolveMx } from 'node:dns/promises'

/** Starter list of throw-away mailbox providers. Extend it as you meet new ones. */
const DISPOSABLE = new Set([
  'mailinator.com', 'guerrillamail.com', 'guerrillamail.net', 'guerrillamailblock.com', 'sharklasers.com', 'grr.la', 'spam4.me', '10minutemail.com', '10minutemail.net',
  'tempmail.com', 'temp-mail.org', 'tempmail.net', 'tempail.com', 'tempinbox.com', 'yopmail.com', 'yopmail.net', 'trashmail.com', 'trashmail.net', 'getnada.com',
  'dispostable.com', 'maildrop.cc', 'throwawaymail.com', 'fakeinbox.com', 'mintemail.com', 'mohmal.com', 'emailondeck.com', 'burnermail.io', 'mailnesia.com',
  'moakt.com', 'discard.email', 'tmpmail.org', 'mytemp.email', 'mailcatch.com', 'spamgourmet.com', 'getairmail.com', 'fakemail.net', 'inboxkitten.com',
])

const TIMEOUT_MS = 4000
const timeout = <T,>(p: Promise<T>) => Promise.race([p, new Promise<never>((_, bad) => setTimeout(() => bad(Object.assign(new Error('DNS timeout'), { code: 'ETIMEOUT' })), TIMEOUT_MS))])
/** These DNS answers mean "this domain really has no such records". Anything else (timeout, resolver down) is our problem, not the user's. */
const MISSING = new Set(['ENOTFOUND', 'ENODATA', 'NXDOMAIN'])
const codeOf = (e: unknown) => (typeof e === 'object' && e !== null && 'code' in e ? String((e as { code: unknown }).code) : '')

export type DomainCheck = { ok: true } | { ok: false; reason: string }

/** Can this email address receive mail at all? Checks the domain's MX records (falling back to A/AAAA, as mail servers do).
 *  It cannot prove that one particular mailbox exists: the 6-digit code sent afterwards is the real proof. */
export async function checkEmailDomain(email: string): Promise<DomainCheck> {
  const domain = email.split('@')[1]?.toLowerCase()
  if (!domain || !domain.includes('.')) return { ok: false, reason: 'Enter a valid email address' }
  if (DISPOSABLE.has(domain)) return { ok: false, reason: 'Temporary or disposable email addresses are not allowed. Please use your real email.' }
  const dead = { ok: false, reason: `We could not find a mail server for "${domain}". Please check the spelling.` } as const
  try {
    const mx = (await timeout(resolveMx(domain))).filter((m) => m.exchange && m.exchange !== '.') // "." = a domain that says it accepts no mail
    if (mx.length > 0) return { ok: true }
  } catch (e) {
    if (!MISSING.has(codeOf(e))) return { ok: true } // DNS trouble on our side: do not block a real person
  }
  try {
    const [a, aaaa] = await Promise.all([timeout(resolve4(domain)).catch(() => []), timeout(resolve6(domain)).catch(() => [])])
    return a.length + aaaa.length > 0 ? { ok: true } : dead
  } catch { return dead }
}
