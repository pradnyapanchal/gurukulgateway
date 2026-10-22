import { z } from 'zod'

// Node 22 reads .env natively (no dotenv package). Missing file is fine: real env vars still work.
try { process.loadEnvFile() } catch { /* no .env file */ }

/** All configuration is read here once. Change defaults in .env, not in code. */
const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().min(1).default('mongodb://127.0.0.1:27017/gurukulgateway'),
  CORS_ORIGINS: z.string().default('http://localhost:3000'),
  // Auth. In production these MUST be set to long random strings (openssl rand -base64 48).
  JWT_ACCESS_SECRET: z.string().min(32).default('dev-only-access-secret-change-me-0123456789'),
  ACCESS_TOKEN_MINUTES: z.coerce.number().int().positive().default(15),
  REFRESH_TOKEN_DAYS: z.coerce.number().int().positive().default(30),
  ADMIN_NOTIFY_EMAIL: z.string().optional(),
  // ImageKit (photo storage). Dashboard > Developer options. The private key stays on the server.
  IMAGEKIT_PRIVATE_KEY: z.string().optional(),
  IMAGEKIT_URL_ENDPOINT: z.string().optional(),
  FRONTEND_URL: z.string().default('http://localhost:3000'),
  // Email: SMTP (Gmail etc.) or a webhook. Without either, codes are only printed in the terminal (development).
  MAIL_WEBHOOK_URL: z.string().optional(), // POST {to,subject,text}
  MAIL_WEBHOOK_TOKEN: z.string().optional(),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(465),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  MAIL_FROM: z.string().optional(),
  // EmailJS (alternative to SMTP). Enable "Allow EmailJS API for non-browser applications" in your EmailJS account security settings.
  EMAILJS_SERVICE_ID: z.string().optional(),
  EMAILJS_TEMPLATE_ID: z.string().optional(),
  EMAILJS_PUBLIC_KEY: z.string().optional(),
  EMAILJS_PRIVATE_KEY: z.string().optional(),
})

const parsed = schema.safeParse(process.env)
if (parsed.success && parsed.data.NODE_ENV === 'production' && parsed.data.JWT_ACCESS_SECRET.startsWith('dev-only')) {
  console.error('JWT_ACCESS_SECRET must be set in production')
  process.exit(1)
}
if (!parsed.success) {
  console.error('Invalid environment variables:', z.flattenError(parsed.error).fieldErrors)
  process.exit(1)
}

export const env = {
  ...parsed.data,
  corsOrigins: parsed.data.CORS_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean),
  isProd: parsed.data.NODE_ENV === 'production',
  mailConfigured: Boolean(parsed.data.MAIL_WEBHOOK_URL || (parsed.data.EMAILJS_SERVICE_ID && parsed.data.EMAILJS_TEMPLATE_ID && parsed.data.EMAILJS_PUBLIC_KEY && parsed.data.EMAILJS_PRIVATE_KEY) || (parsed.data.SMTP_HOST && parsed.data.SMTP_USER && parsed.data.SMTP_PASS)),
}
