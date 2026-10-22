import nodemailer from 'nodemailer'
import { env } from '../config/env'

/** One pooled SMTP connection, reused for every email, so codes leave quickly. */
const smtp = env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS
  ? nodemailer.createTransport({ host: env.SMTP_HOST, port: env.SMTP_PORT, secure: env.SMTP_PORT === 465, pool: true, auth: { user: env.SMTP_USER, pass: env.SMTP_PASS } })
  : null

async function post(url: string, token: string | undefined, body: unknown) {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) })
  if (!res.ok) throw new Error(`Delivery webhook answered ${res.status}`)
}

const emailJs = env.EMAILJS_SERVICE_ID && env.EMAILJS_TEMPLATE_ID && env.EMAILJS_PUBLIC_KEY && env.EMAILJS_PRIVATE_KEY
  ? { service_id: env.EMAILJS_SERVICE_ID, template_id: env.EMAILJS_TEMPLATE_ID, user_id: env.EMAILJS_PUBLIC_KEY, accessToken: env.EMAILJS_PRIVATE_KEY }
  : null

/** Email. In development the message is ALWAYS printed in the terminal too, even when real delivery is configured. */
export async function sendMail(to: string, subject: string, text: string) {
  if (!env.isProd) console.log(`[mail:dev] to=${to}\n  subject=${subject}\n  ${text}`)
  if (env.MAIL_WEBHOOK_URL) return post(env.MAIL_WEBHOOK_URL, env.MAIL_WEBHOOK_TOKEN, { to, subject, text })
  if (emailJs) {
    // Your EmailJS template should use {{to_email}}, {{subject}} and {{message}}.
    const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...emailJs, template_params: { to_email: to, subject, message: text } }) })
    if (!res.ok) throw new Error(`EmailJS answered ${res.status}: ${(await res.text().catch(() => '')).slice(0, 200)}`)
    return
  }
  if (smtp) { await smtp.sendMail({ from: env.MAIL_FROM ?? `GurukulGateway <${env.SMTP_USER}>`, to, subject, text }); return }
  if (env.isProd) console.warn('No email provider is set (SMTP_*, EMAILJS_* or MAIL_WEBHOOK_URL): email was NOT sent')
}

