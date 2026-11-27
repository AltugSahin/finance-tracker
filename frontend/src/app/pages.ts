import { lazyPage } from '../components/lazyPage'

// Each of these brings a large library (charts, animation), downloaded on first visit
export const LazyOverviewPage = lazyPage(
  async () => (await import('../features/overview/OverviewPage')).OverviewPage,
)
export const LazyTransactionsPage = lazyPage(
  async () => (await import('../features/transactions/TransactionsPage')).TransactionsPage,
)
export const LazyRecurringPage = lazyPage(
  async () => (await import('../features/recurring/RecurringPage')).RecurringPage,
)
