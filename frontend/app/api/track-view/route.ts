import { randomUUID } from 'crypto'
import { type NextRequest, NextResponse } from 'next/server'

const SCHOOL_KEY_RE = /^[A-Za-z0-9._-]{1,200}$/
const VID_RE = /^[A-Za-z0-9_-]{12,64}$/
const VID_COOKIE_NAME = 'vid'
const VID_MAX_AGE = 365 * 24 * 60 * 60 // 1 year

function pickAbsoluteOrigin(candidate: string | undefined): string {
  const val = (candidate || '').trim()
  if (!val || !/^https?:\/\//i.test(val)) return ''
  return val
    .replace('gurukul-backend.onrender.com', 'gurukul-backend-tgj8.onrender.com')
    .replace(/\/+$/, '')
}

function getBackendApiBase(): string {
  // Prefer server-side BACKEND_API_URL / BACKEND_URL (matches next.config.ts), ignore relative "/api"
  const raw =
    pickAbsoluteOrigin(process.env.BACKEND_API_URL) ||
    pickAbsoluteOrigin(process.env.BACKEND_URL) ||
    pickAbsoluteOrigin(process.env.NEXT_PUBLIC_API_URL) ||
    (process.env.NODE_ENV === 'production' || process.env.VERCEL
      ? 'https://gurukul-backend-tgj8.onrender.com/api'
      : 'http://127.0.0.1:8000/api')
  return raw.endsWith('/api') ? raw : `${raw}/api`
}

function extractForwardIp(req: NextRequest): string {
  const cf = req.headers.get('cf-connecting-ip')?.trim()
  if (cf) return cf
  const xff = req.headers.get('x-forwarded-for')?.trim()
  if (xff) return xff
  const realIp = req.headers.get('x-real-ip')?.trim()
  if (realIp) return realIp
  return ''
}

function buildCookieHeader(rawCookie: string | null, vid: string): string {
  if (!rawCookie) return `${VID_COOKIE_NAME}=${vid}`
  const parts = rawCookie
    .split(';')
    .map((p) => p.trim())
    .filter((p) => p && !p.startsWith(`${VID_COOKIE_NAME}=`))
  parts.push(`${VID_COOKIE_NAME}=${vid}`)
  return parts.join('; ')
}

export async function POST(req: NextRequest) {
  let body: { schoolId?: string | number } = {}
  try {
    body = (await req.json()) as { schoolId?: string | number }
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const schoolKey = String(body.schoolId ?? '').trim()
  if (!schoolKey || !SCHOOL_KEY_RE.test(schoolKey)) {
    return NextResponse.json({ error: 'Invalid school identifier' }, { status: 400 })
  }

  // First-party httpOnly visitor cookie ("vid", 1 year)
  const existingVid = req.cookies.get(VID_COOKIE_NAME)?.value?.trim() || ''
  const vid = VID_RE.test(existingVid) ? existingVid : randomUUID().replace(/-/g, '')

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Requested-With': 'gurukul',
    'X-Visitor-Id': vid,
  }

  const forwardIp = extractForwardIp(req)
  if (forwardIp) {
    headers['X-Forwarded-For'] = forwardIp
  }

  const ua = req.headers.get('user-agent')
  if (ua) {
    headers['User-Agent'] = ua
  }

  const authHeader = req.headers.get('authorization')
  if (authHeader) {
    headers['Authorization'] = authHeader
  }

  // Forward existing cookies with the validated vid cookie cleanly set
  headers['Cookie'] = buildCookieHeader(req.headers.get('cookie'), vid)

  const backendUrl = `${getBackendApiBase()}/schools/${encodeURIComponent(schoolKey)}/view`

  try {
    const upstream = await fetch(backendUrl, {
      method: 'POST',
      headers,
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    })

    const data = await upstream.json().catch(() => ({}))
    const res = NextResponse.json(data, { status: upstream.status })
    res.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')

    const forwardedProto = (req.headers.get('x-forwarded-proto') || '').split(',')[0]?.trim().toLowerCase()
    const isHttps = req.nextUrl.protocol === 'https:' || forwardedProto === 'https'

    res.cookies.set(VID_COOKIE_NAME, vid, {
      httpOnly: true,
      secure: isHttps,
      sameSite: 'lax',
      maxAge: VID_MAX_AGE,
      path: '/',
    })
    return res
  } catch {
    return NextResponse.json({ error: 'View tracking upstream unavailable' }, { status: 502 })
  }
}
