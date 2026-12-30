/**
 * Unified API URL helper for both SSR (uses BACKEND_URL directly) and Browser
 * (uses same-origin "/api" rewrite so localhost, VPS IP, and production domain all hit the configured backend).
 */
export function resolveClientApiUrl(): string {
  if (typeof window === 'undefined') {
    const raw =
      (process.env.BACKEND_URL ? `${process.env.BACKEND_URL.replace(/\/+$/, '')}/api` : '') ||
      process.env.NEXT_PUBLIC_API_URL ||
      'http://127.0.0.1:8005/api';
    const clean = raw.replace(/\/+$/, '');
    return clean.endsWith('/api') ? clean : `${clean}/api`;
  }
  return '/api';
}
