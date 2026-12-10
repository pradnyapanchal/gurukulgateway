import LegalDocumentView from '@/components/common/LegalDocumentView'

export default function RefundPage() {
  return (
    <LegalDocumentView
      slug="refund"
      defaultDoc={{
        title: 'Refund & Cancellation Policy',
        subtitle: 'Subscription billing, cancellation, and refund rules for partner schools on Gurukul Gateway.',
        sections: [
          {
            title: 'Subscription Refunds',
            content:
              'Partner schools may request a full refund within 7 days of an initial paid subscription purchase if no lead unlocks or featured placements have been consumed.',
          },
          {
            title: 'Cancellation & Renewal',
            content:
              'Subscriptions may be cancelled anytime from the Owner Billing Dashboard. Access continues until the end of the active billing period.',
          },
        ],
      }}
    />
  )
}
