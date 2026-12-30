'use client'

/** Shared types + helpers for the admission process (apply -> documents -> payment -> track). */
export interface AdmFile { id: string; kind: string; fileName: string; contentType: string; size: number; url: string }
export interface AdmPayment { id: string; amount: number; method: string; status: string; transactionId: string; receiptNo: string; paidAt?: string }
export interface Admission {
  id: string; reference: string; slug: string; trackUrl: string; schoolId: number; schoolName: string; branchName?: string; city: string; schoolSlug: string
  studentName: string; dob: string; gender: string; classApplying: string; guardianName: string; relation: string; phone: string; email: string; address: string
  previousSchool?: string; message?: string; status: string; reviewNote?: string; createdAt: string
  feeAmount: number; paymentStatus: 'unpaid' | 'paid' | 'not_required'; paidAt?: string; files?: AdmFile[]; requiredDocs?: string[]; payments?: AdmPayment[]
}
export const API_ORIGIN = (
  typeof window !== 'undefined'
    ? ''
    : process.env.BACKEND_URL || (process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:8005/api')
).replace(/\/api\/?$/, '')
export const DOC_KINDS = [
  ['student_photo', 'Student photo'],
  ['previous_report_card', 'Previous report card'],
] as const

export function docToDataUrl(file: File): Promise<string> {
  return new Promise((res, rej) => {
    if (!['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(file.type)) return rej(new Error('Choose a JPG, PNG, WebP or PDF file'))
    if (file.size > 2 * 1024 * 1024) return rej(new Error('Each file must be 2 MB or smaller'))
    const r = new FileReader()
    r.onload = () => res(String(r.result)); r.onerror = () => rej(new Error('Could not read the file'))
    r.readAsDataURL(file)
  })
}
export const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`
