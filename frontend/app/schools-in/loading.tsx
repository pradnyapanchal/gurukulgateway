import PageLoader from '@/components/ui/Loading'

/**
 * Loading skeleton for scoped location / board school listings (/schools-in/...).
 * Fills the screen to ensure the footer is never prematurely revealed during route transitions.
 */
export default function SchoolsInLoading() {
  return <PageLoader label="Exploring schools" minHeight="calc(100vh - 140px)" />
}
