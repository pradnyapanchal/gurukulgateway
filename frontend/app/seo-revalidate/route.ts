import { timingSafeEqual } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { NextResponse } from 'next/server'

/**
 * Called by the Django backend right after an admin saves SEO settings, so new titles/descriptions show up straight away.
 * Protected by SEO_REVALIDATE_SECRET (same value on the Next.js frontend and on the Django backend).
 */
export async function POST(request: Request) {
  const secret = process.env.SEO_REVALIDATE_SECRET ?? ''
  const given = request.headers.get('x-revalidate-secret') ?? ''
  const a = Buffer.from(secret)
  const b = Buffer.from(given)
  if (!secret || a.length !== b.length || !timingSafeEqual(a, b)) return NextResponse.json({ ok: false }, { status: 401 })

  const body = (await request.json().catch(() => ({}))) as { all?: boolean; home?: boolean; brand?: boolean; slugs?: unknown }
  if (body.brand) {
    revalidatePath('/', 'layout')
  }
  if (body.all || body.home) {
    revalidatePath('/')
    revalidatePath('/home')
    revalidatePath('/explore-schools')
  }
  if (body.all) {
    revalidatePath('/schools/[slug]', 'page')
  } else if (Array.isArray(body.slugs)) {
    for (const slug of body.slugs.slice(0, 50)) if (typeof slug === 'string') revalidatePath(`/schools/${slug}`)
  }
  revalidatePath('/sitemap.xml')
  return NextResponse.json({ ok: true })
}
