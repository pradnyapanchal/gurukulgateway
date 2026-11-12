import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Privacy Policy | GurukulGateway',
  description: 'How GurukulGateway collects, uses, and protects school owner credentials, documents, and user data.',
}

const SECTIONS: readonly (readonly [string, string])[] = [
  [
    'Information We Collect',
    'When you register an institution or user account, we collect your full name, official email address, mobile number, institutional role/designation, institution or trust name, affiliation references (such as CBSE/ICSE or UDISE registration numbers), and campus details.'
  ],
  [
    'Institutional Verification Documents',
    'Documents and credentials provided during owner onboarding or profile verification are used strictly for identity authentication and institutional validation by authorized administrators. They are never shared publicly or sold to third parties.'
  ],
  [
    'Campus Photography & Media Data',
    'Uploaded photos undergo automated metadata sanitization to strip EXIF and GPS geolocation tags. SHA-256 signatures are stored solely to detect duplicate content and maintain high community media standards.'
  ],
  [
    'Email & Contact Security',
    'Your email address is verified via single-use, time-limited OTP codes. We use administrative contact details solely for lifecycle notifications (e.g. account approvals, parent enquiries, and security alerts).'
  ],
  [
    'Parent Enquiries & Communication',
    'When parents submit enquiries through a school profile, relevant contact details (student name, target grade, message) are forwarded securely to the authorized school owner dashboard and email.'
  ],
  [
    'Data Retention & Rights',
    'You retain the right to update, modify, or request deletion of your personal account data at any time through your dashboard or by contacting support@gurukulgateway.com.'
  ],
  [
    'Policy Updates',
    'We may periodically update this policy to reflect security enhancements and regulatory requirements. Continued use of GurukulGateway signifies acceptance of any revised terms.'
  ]
]

export default function PrivacyPolicy() {
  return (
    <div className="container-x py-12">
      <article className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-bold text-navy">Privacy Policy</h1>
        <p className="mt-1 text-sm text-slate-500">Last updated: November 2026</p>
        <ol className="mt-6 space-y-6">
          {SECTIONS.map(([title, body], i) => (
            <li key={title} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-xs">
              <h2 className="text-base font-bold text-navy">
                {i + 1}. {title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">{body}</p>
            </li>
          ))}
        </ol>
        <div className="mt-8 flex flex-wrap gap-4 text-sm font-semibold">
          <Link href="/terms" className="text-brand hover:underline">
            View Terms &amp; Conditions
          </Link>
          <span className="text-slate-300">•</span>
          <Link href="/school/register" className="text-slate-600 hover:underline">
            ← Back to School Registration
          </Link>
        </div>
      </article>
    </div>
  )
}
