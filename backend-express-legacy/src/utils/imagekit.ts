import { env } from '../config/env'
import { AppError } from './AppError'

export const imageKitReady = () => Boolean(env.IMAGEKIT_PRIVATE_KEY && env.IMAGEKIT_URL_ENDPOINT)
const auth = () => `Basic ${Buffer.from(`${env.IMAGEKIT_PRIVATE_KEY}:`).toString('base64')}`

/** Uploads one image (base64 data URL) to ImageKit using the server-side private key. */
export async function uploadImage(dataUrl: string, fileName: string, folder: string): Promise<{ fileId: string; url: string }> {
  if (!imageKitReady()) throw new AppError(503, 'Photo storage is not set up. Add IMAGEKIT_PRIVATE_KEY and IMAGEKIT_URL_ENDPOINT to the backend .env.')
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl)
  if (!m) throw new AppError(422, 'Upload a JPG, PNG or WebP image')
  if (Buffer.byteLength(m[2]!, 'base64') > 4 * 1024 * 1024) throw new AppError(422, 'Each photo must be 4 MB or smaller')
  const form = new FormData()
  form.set('file', dataUrl); form.set('fileName', fileName.replace(/[^\w.-]+/g, '_').slice(0, 80) || 'photo.jpg'); form.set('folder', folder); form.set('useUniqueFileName', 'true')
  const res = await fetch('https://upload.imagekit.io/api/v1/files/upload', { method: 'POST', headers: { Authorization: auth() }, body: form })
  if (!res.ok) throw new AppError(502, `ImageKit rejected the upload (${res.status})`)
  const j = (await res.json()) as { fileId: string; url: string }
  return { fileId: j.fileId, url: j.url }
}

/** Best effort: a leftover file in ImageKit must never block removing the record. */
export async function deleteImage(fileId?: string | null) {
  if (!fileId || !imageKitReady()) return
  try { await fetch(`https://api.imagekit.io/v1/files/${fileId}`, { method: 'DELETE', headers: { Authorization: auth() } }) } catch (e) { console.error('ImageKit delete failed:', e) }
}
