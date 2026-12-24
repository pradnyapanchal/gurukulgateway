/**
 * Unified API URL helper for both SSR (uses BACKEND_URL directly) and Browser
 * (uses same-origin "/api" rewrite so localhost, VPS IP, and Vercel all hit the configured backend).
 */
export function resolveClientApiUrl(): string {
  if (typeof window === 'undefined') {
    const raw =
      (process.env.BACKEND_URL ? `${process.env.BACKEND_URL.replace(/\/+$/, '')}/api` : '') ||
      process.env.NEXT_PUBLIC_API_URL ||
      'http://127.0.0.1:8000/api';
    const clean = raw
      .replace('gurukul-backend.onrender.com', 'gurukul-backend-tgj8.onrender.com')
      .replace(/\/+$/, '');
    return clean.endsWith('/api') ? clean : `${clean}/api`;
  }
  const pub = (process.env.NEXT_PUBLIC_API_URL || '').trim().replace(/\/+$/, '');
  const isRenderPlaceholder = pub.includes('gurukul-backend');
  const isOnRender = window.location.hostname.includes('onrender.com');
  if (pub && (!isRenderPlaceholder || isOnRender)) {
    return pub.endsWith('/api') ? pub : `${pub}/api`;
  }
  return '/api';
}
