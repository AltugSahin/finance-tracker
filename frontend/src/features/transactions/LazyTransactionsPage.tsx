import { lazy, Suspense } from 'react'
import { Skeleton } from '../../components/ui/Skeleton'

// The only screen using the animation library, so both are downloaded on first visit
const Page = lazy(async () => ({
  default: (await import('./TransactionsPage')).TransactionsPage,
}))

export function LazyTransactionsPage() {
  return (
    <Suspense fallback={<Skeleton lines={6} />}>
      <Page />
    </Suspense>
  )
}
