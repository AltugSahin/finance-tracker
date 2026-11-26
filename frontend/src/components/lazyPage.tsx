import { lazy, Suspense, type ComponentType } from 'react'
import { Skeleton } from './ui/Skeleton'

/** A page downloaded on first visit, for screens that bring a large library with them. */
export function lazyPage(load: () => Promise<ComponentType>) {
  const Page = lazy(async () => ({ default: await load() }))
  return function LazyPage() {
    return (
      <Suspense fallback={<Skeleton lines={6} />}>
        <Page />
      </Suspense>
    )
  }
}
