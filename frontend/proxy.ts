import { NextRequest, NextResponse } from 'next/server';

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.API_URL ||
  (process.env.BACKEND_URL ? `${process.env.BACKEND_URL.replace(/\/+$/, '')}/api` : '') ||
  'http://127.0.0.1:8005/api';

type RedirectRule = { new_path: string; status_code: number };
let cachedMap: Record<string, RedirectRule> | null = null;
let cachedAt = 0;
const CACHE_TTL_MS = 30_000;

async function getRedirectMap(): Promise<Record<string, RedirectRule>> {
  const now = Date.now();
  if (cachedMap && now - cachedAt < CACHE_TTL_MS) {
    return cachedMap;
  }
  try {
    const res = await fetch(`${API_BASE}/seo/redirect-map`, {
      next: { revalidate: 30 },
    });
    if (res.ok) {
      const data = await res.json();
      if (data && typeof data.redirects === 'object') {
        cachedMap = data.redirects;
        cachedAt = now;
        return cachedMap!;
      }
    }
  } catch {
    // Fail open
  }
  return cachedMap || {};
}

export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/images') ||
    pathname.startsWith('/super-admin') ||
    pathname.startsWith('/owner') ||
    /\.(png|jpg|jpeg|gif|svg|webp|ico|css|js|woff2?|ttf|map)$/i.test(pathname)
  ) {
    return NextResponse.next();
  }

  const map = await getRedirectMap();
  const fullWithQuery = `${pathname}${search}`;
  const trimmedPath = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;

  const match = map[fullWithQuery] || map[pathname] || map[trimmedPath];
  if (match && match.new_path) {
    const dest = match.new_path.startsWith('http')
      ? new URL(match.new_path)
      : new URL(match.new_path, req.url);
    return NextResponse.redirect(dest, match.status_code === 302 ? 302 : 301);
  }

  // Legacy static & directory 301 redirects from www.gurukulgateway.com
  const staticMap: Record<string, string> = {
    '/about-us': '/about',
    '/privacy-policy': '/privacy',
    '/terms-and-conditions': '/terms',
    '/terms-conditions': '/terms',
    '/contact-us': '/enquire',
  };
  const lowerTrimmed = trimmedPath.toLowerCase();
  if (staticMap[lowerTrimmed]) {
    return NextResponse.redirect(new URL(staticMap[lowerTrimmed], req.url), 301);
  }
  const affilatedMatch = lowerTrimmed.match(/^\/affilated\/([^/]+)(?:\/(state|city))?$/i);
  if (affilatedMatch) {
    const b = (affilatedMatch[1] || 'cbse').toLowerCase();
    const sc = (affilatedMatch[2] || 'state').toLowerCase();
    return NextResponse.redirect(new URL(`/affiliated/${b}/${sc}`, req.url), 301);
  }
  if (/^\/affilated(\/.*)?$/i.test(lowerTrimmed)) {
    return NextResponse.redirect(new URL('/affiliated/cbse/state', req.url), 301);
  }
  if (/^\/search\/search_result_list(\/.*)?$/i.test(lowerTrimmed)) {
    return NextResponse.redirect(new URL('/boarding-schools', req.url), 301);
  }
  if (/^\/explore\//i.test(lowerTrimmed) || /^\/(engineering|management)-college-/i.test(lowerTrimmed)) {
    return NextResponse.redirect(new URL('/explore-schools', req.url), 301);
  }
  const vendorMatch = trimmedPath.match(/^\/vendor-details\/([^/]+)(?:\/.*)?$/i);
  if (vendorMatch) {
    const rawSlug = decodeURIComponent(vendorMatch[1] ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    if (rawSlug) {
      return NextResponse.redirect(new URL(`/schools/${rawSlug}`, req.url), 301);
    }
    return NextResponse.redirect(new URL('/explore-schools', req.url), 301);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
