import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = { title: 'Terms & Conditions for schools | GurukulGateway' }

const SECTIONS: readonly (readonly [string, string])[] = [
  ['Who can register', 'Only a person who is authorised to represent the school (an owner, trustee, principal or administrator) may register it. By registering you confirm that you have that authority.'],
  ['Accurate information', 'Everything you submit, including your name, email, mobile number, location and school details, must be true and up to date. We may ask for documents that prove it.'],
  ['Verification of email and mobile', 'We send one-time codes to your email address and mobile number. You must own both. You must not share these codes or use contact details that belong to someone else.'],
  ['Review and approval', 'Every registration is reviewed by our team. We may approve it, ask for more information, keep it pending, or reject it, and we may suspend an approved school at any time if these terms are broken. Approval does not mean the school is verified or endorsed by GurukulGateway.'],
  ['Your account', 'Keep your password secret and tell us at once if you think someone else has used your account. You are responsible for everything done through it.'],
  ['Content you publish', 'You are responsible for the text, photos and other material you upload. It must be lawful, must not infringe anyone\u2019s rights, and must not be misleading. You allow us to display it on GurukulGateway to help parents find your school.'],
  ['Acceptable use', 'Do not misuse the platform: no fake listings, no automated sign-ups, no attempts to break into other accounts or the service, and no spam to parents.'],
  ['Your data', 'We use your details to run your account, contact you about your registration, and show your school profile to parents. We do not sell your personal data.'],
  ['Changes and contact', 'We may update these terms; the date below shows the latest version. Questions? Contact us through the site\u2019s help section.'],
]

export default function Terms() {
  return (
    <div className="container-x py-12">
      <article className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-bold text-navy">Terms &amp; Conditions for schools</h1>
        <p className="mt-1 text-sm text-slate-500">Last updated: 19 October 2026</p>
        <ol className="mt-6 space-y-5">
          {SECTIONS.map(([title, body], i) => (
            <li key={title}><h2 className="text-lg font-semibold text-navy">{i + 1}. {title}</h2><p className="mt-1 text-slate-700">{body}</p></li>
          ))}
        </ol>
        <div className="mt-8 flex flex-wrap gap-4 text-sm font-semibold">
          <Link href="/privacy" className="text-brand hover:underline">View Privacy Policy</Link>
          <span className="text-slate-300">•</span>
          <Link href="/school/register" className="text-slate-600 hover:underline">← Back to school registration</Link>
        </div>
      </article>
    </div>
  )
}
