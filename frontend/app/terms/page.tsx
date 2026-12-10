import LegalDocumentView from '@/components/common/LegalDocumentView'

export default function TermsPage() {
  return (
    <LegalDocumentView
      slug="terms"
      defaultDoc={{
        title: 'Terms of Service',
        subtitle: 'Platform terms governing parents, students, and partner schools on Gurukul Gateway.',
        sections: [
          {
            title: 'Acceptance of Terms',
            content:
              'By accessing or using Gurukul Gateway, you agree to provide accurate school and parent enquiry information and comply with applicable education, privacy, and anti-spam laws.',
          },
          {
            title: 'School Listings & Verification',
            content:
              'Partner Boarding, Day, and Play schools must submit authentic board affiliation, fee, and facility disclosures.',
          },
        ],
      }}
    />
  )
}
