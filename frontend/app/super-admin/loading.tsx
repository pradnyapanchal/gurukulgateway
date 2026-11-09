import { Skeleton } from '@/components/ui/Loading'

/** Admin pages: placeholder shaped like the dashboard, so the screen never looks empty. */
export default function AdminLoading() {
  return (
    <div className="mx-auto max-w-[1400px]" role="status" aria-label="Loading">
      <Skeleton className="mb-5 h-7 w-56" />
      <Skeleton className="mb-5 h-40" />
      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-32" />)}</div>
      <div className="grid gap-5 lg:grid-cols-2"><Skeleton className="h-64" /><Skeleton className="h-64" /></div>
    </div>
  )
}
