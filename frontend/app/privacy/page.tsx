import LegalDocumentView from '@/components/common/LegalDocumentView'

export default function PrivacyPolicyPage() {
  return (
    <LegalDocumentView
      slug="privacy"
      defaultDoc={{
        title: 'Privacy Policy',
        subtitle: 'How Gurukul Gateway protects parent, student, and school data.',
        sections: [
          {
            title: 'Information We Collect',
            content:
              'When you register an institution or parent user account, we collect necessary operational details including full name, official email address, mobile phone number, institutional role/designation, and campus physical details.',
          },
          {
            title: 'Institutional Verification & Document Safety',
            content:
              'Certificates and government affiliation documents submitted during school verification are accessed exclusively by verified compliance auditors to confirm institutional validity.',
          },
          {
            title: 'Parent Enquiries & Communication Protocol',
            content:
              'When a parent submits an enquiry on a school profile, lead parameters are transmitted securely to authorized counsellors and verified school dashboard owners.',
          },
        ],
      }}
    />
  )
}
