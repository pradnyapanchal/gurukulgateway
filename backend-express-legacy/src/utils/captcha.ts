import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto'
import { env } from '../config/env'
import { Captcha } from '../models/Captcha'

/** No 0/O, 1/I/L look-alikes, so people are not punished for squinting. */
const CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const LENGTH = 6
const TTL_MS = 5 * 60_000

const key = createHmac('sha256', env.JWT_ACCESS_SECRET).update('captcha-answer').digest()
const hashAnswer = (cid: string, answer: string) => createHmac('sha256', key).update(`${cid}:${answer.trim().toUpperCase()}`).digest('hex')
const between = (min: number, max: number) => randomInt(min, max + 1)

/** A fresh, random SVG every time: coloured background, every character rotated, skewed and sized differently, plus curves, lines and dots. */
function drawSvg(text: string): string {
  const W = 220, H = 76, hue = between(0, 359)
  const out: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`,
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue},70%,93%)"/><stop offset="1" stop-color="hsl(${(hue + 70) % 360},70%,85%)"/></linearGradient></defs>`,
    `<rect width="${W}" height="${H}" fill="url(#g)"/>`,
  ]
  for (let i = 0; i < 5; i++) {
    out.push(`<path d="M${between(0, 40)} ${between(5, H - 5)} C${between(40, 100)} ${between(0, H)} ${between(100, 160)} ${between(0, H)} ${between(170, W)} ${between(5, H - 5)}" stroke="hsl(${between(0, 359)},60%,55%)" stroke-width="${between(1, 2)}" fill="none" opacity="0.55"/>`)
  }
  const step = (W - 36) / text.length
  Array.from(text).forEach((ch, i) => {
    const x = 20 + i * step + between(-3, 3)
    const y = 50 + between(-8, 8)
    out.push(`<text transform="translate(${x} ${y}) rotate(${between(-28, 28)}) skewX(${between(-16, 16)})" font-size="${between(34, 44)}" font-weight="700" font-family="'Courier New',Courier,monospace" fill="hsl(${between(0, 359)},65%,${between(20, 36)}%)">${ch}</text>`)
  })
  for (let i = 0; i < 3; i++) {
    out.push(`<path d="M0 ${between(15, H - 15)} Q${between(40, 90)} ${between(0, H)} ${between(100, 150)} ${between(15, H - 15)} T${W} ${between(15, H - 15)}" stroke="hsl(${between(0, 359)},55%,35%)" stroke-width="${between(1, 2)}" fill="none" opacity="0.8"/>`)
  }
  for (let i = 0; i < 45; i++) out.push(`<circle cx="${between(0, W)}" cy="${between(0, H)}" r="${between(1, 2)}" fill="hsl(${between(0, 359)},50%,40%)" opacity="0.6"/>`)
  out.push('</svg>')
  return out.join('')
}

/** Creates a new challenge. `answer` is returned only so tests can solve it; the API never sends it to the browser. */
export async function issueCaptcha() {
  const answer = Array.from({ length: LENGTH }, () => CHARS.charAt(randomInt(CHARS.length))).join('')
  const id = randomBytes(16).toString('hex')
  await Captcha.create({ cid: id, answerHash: hashAnswer(id, answer), expiresAt: new Date(Date.now() + TTL_MS) })
  return { id, answer, image: `data:image/svg+xml;base64,${Buffer.from(drawSvg(answer)).toString('base64')}`, expiresInSeconds: TTL_MS / 1000 }
}

/** Checks the answer and burns the challenge in the same step, right or wrong, so one image can only ever be tried once. */
export async function consumeCaptcha(id: unknown, answer: unknown): Promise<boolean> {
  if (typeof id !== 'string' || typeof answer !== 'string' || !/^[a-f0-9]{32}$/.test(id)) return false
  const row = await Captcha.findOneAndUpdate({ cid: id, usedAt: { $exists: false }, expiresAt: { $gt: new Date() } }, { usedAt: new Date() })
  if (!row) return false
  return timingSafeEqual(Buffer.from(row.answerHash), Buffer.from(hashAnswer(id, answer)))
}
