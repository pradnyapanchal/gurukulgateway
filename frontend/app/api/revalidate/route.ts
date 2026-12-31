import crypto from 'crypto';
import { revalidatePath, revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';

const SERVER_API_ORIGIN = (
  process.env.INTERNAL_API_URL ||
  process.env.BACKEND_INTERNAL_URL ||
  'http://127.0.0.1:8005'
).replace(/\/+$/, '');

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

async function isAuthorized(req: NextRequest): Promise<boolean> {
  const configured = (process.env.REVALIDATE_SECRET || process.env.SEO_REVALIDATE_SECRET || '').trim();
  const provided = (
    req.headers.get('x-revalidate-secret') ||
    req.nextUrl.searchParams.get('secret') ||
    ''
  ).trim();
  if (configured && provided && safeEqual(provided, configured)) {
    return true;
  }
  const cookieHeader = req.headers.get('cookie') || '';
  if (cookieHeader) {
    try {
      const meRes = await fetch(`${SERVER_API_ORIGIN}/api/auth/me`, {
        headers: { cookie: cookieHeader },
        cache: 'no-store',
      });
      if (meRes.ok) {
        const me = await meRes.json();
        const role = String(me?.data?.role || me?.role || '').toLowerCase();
        if (role === 'admin' || role === 'super_admin') return true;
      }
    } catch {}
  }
  return false;
}

export async function POST(req: NextRequest) {
  try {
    if (!(await isAuthorized(req))) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await req.json().catch(() => ({}));
    const rawPaths = Array.isArray(body?.paths) ? body.paths : body?.path ? [body.path] : [];
    const safePaths: string[] = rawPaths
      .filter((p: unknown): p is string => typeof p === 'string' && p.startsWith('/'))
      .slice(0, 50);

    for (const p of safePaths) {
      revalidatePath(p);
    }
    revalidateTag('sitemap', 'max');
    revalidateTag('schools', 'max');

    return NextResponse.json({
      revalidated: true,
      paths: safePaths,
      now: Date.now(),
    });
  } catch {
    return NextResponse.json({ error: 'Revalidation failed' }, { status: 500 });
  }
}
