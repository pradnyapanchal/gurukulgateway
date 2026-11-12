import PageLoader from '@/components/ui/Loading'

/** GurukulGateway branded loading screen when pages are preparing or fetching. */
export default function Loading() {
  return <PageLoader label="Getting things ready" minHeight="calc(100vh - 140px)" />
}
