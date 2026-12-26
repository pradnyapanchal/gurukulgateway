import type { NextConfig } from "next";

/** Address of the Django API as seen from the Next.js server (NOT the browser). Set BACKEND_URL on Vercel, e.g. https://gurukul-backend-tgj8.onrender.com */
const BACKEND_URL = (
  process.env.BACKEND_URL ??
  (process.env.NODE_ENV === "production" || process.env.VERCEL
    ? "https://gurukul-backend-tgj8.onrender.com"
    : "http://localhost:8000")
)
  .replace("gurukul-backend.onrender.com", "gurukul-backend-tgj8.onrender.com")
  .replace(/\/+$/, "");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  experimental: {
    agentUpgrade: "security",
    inlineCss: true,
  },

  // The home page lives at /home. Redirect legacy admin routes to the super-admin panel.
  async redirects() {
    return [
      { source: "/", destination: "/home", permanent: false },
      { source: "/schools", destination: "/explore-schools", permanent: false },
      { source: "/admin", destination: "/super-admin/login", permanent: true },
      { source: "/admin/login", destination: "/super-admin/login", permanent: true },
      { source: "/admin/:path*", destination: "/super-admin/:path*", permanent: true },
    ];
  },

  // One browser address: the panel calls "/api/..." on the same host as the page and Next forwards it to Django.
  // Login cookies therefore stay first-party on localhost:3000, on Vercel and behind Render.
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${BACKEND_URL}/api/:path*` },
      { source: "/media/:path*", destination: `${BACKEND_URL}/media/:path*` },
    ];
  },

  // The super-admin panel is private: never indexed, never cached, never framed, no referrer leaks.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
          {
            key: "Content-Security-Policy",
            value:
              "default-src 'self' https: data: blob:; script-src 'self' https: 'unsafe-inline' 'unsafe-eval'; style-src 'self' https: 'unsafe-inline'; img-src 'self' https: data: blob:; font-src 'self' https: data:; connect-src 'self' https:; frame-src 'self' https:; object-src 'none'; base-uri 'self'; frame-ancestors 'self'",
          },
        ],
      },
      {
        source: "/owner/:path*",
        headers: [
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
        ],
      },
      {
        source: "/.well-known/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=3600" },
        ],
      },
      {
        source: "/super-admin/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "Cache-Control", value: "no-store, max-age=0" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
    ];
  },
};

export default nextConfig;
