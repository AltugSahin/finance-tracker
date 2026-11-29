import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus, ReceiptText, SearchX } from 'lucide-react'
import { PageHeader } from '../../components/ui/PageHeader'
import { Link, useSearchParams } from 'react-router'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { Skeleton } from '../../components/ui/Skeleton'
import { useDialogState } from '../../components/ui/useDialogState'
import { accountKeys, listAccounts } from '../accounts/accountsApi'
import { categoryKeys, listCategories } from '../categories/categoriesApi'
import { DeleteTransaction } from './DeleteTransaction'
import {
  hasInvalidRange,
  isFiltered,
  readFilters,
  toApiQuery,
  toSearchParams,
  toSummaryQuery,
  type Filters,
} from './filters'
import { TransactionFilters } from './TransactionFilters'
import { TransactionForm } from './TransactionForm'
import { TransactionSummary } from './TransactionSummary'
import { TransactionTable } from './TransactionTable'
import { listTransactions, transactionKeys, type Transaction } from './transactionsApi'

type Action = { kind: 'create' } | { kind: 'edit' | 'delete'; transaction: Transaction }

const titles = {
  create: 'transactions.new',
  edit: 'transactions.editTitle',
  delete: 'transactions.deleteTitle',
} as const

export function TransactionsPage() {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const filters = readFilters(params)
  const query = toApiQuery(filters)
  const invalid = hasInvalidRange(filters)

  const accounts = useQuery({ queryKey: accountKeys.all, queryFn: listAccounts })
  const categories = useQuery({ queryKey: categoryKeys.all, queryFn: listCategories })
  const list = useQuery({
    queryKey: transactionKeys.list(query),
    // The query travels with its result, to tell a changed list from a changed filter
    queryFn: async () => ({ ...(await listTransactions(query)), query }),
    enabled: !invalid,
    placeholderData: keepPreviousData,
  })

  const dialog = useDialogState<Action>()
  const [change, setChange] = useState<{ added?: number; deleted?: number }>({})
  const action = dialog.content

  function update(changes: Partial<Filters>, options?: { replace: boolean }) {
    setParams(
      (current) => toSearchParams({ ...readFilters(current), page: 1, ...changes }),
      options,
    )
  }

  // For example after deleting the only row of the last page: step back to the new last page
  const data = list.data
  const lastPage =
    data && data.query === query && data.items.length === 0 && data.totalItems > 0
      ? Math.max(1, data.totalPages)
      : undefined
  useEffect(() => {
    if (lastPage !== undefined) {
      setParams((current) => toSearchParams({ ...readFilters(current), page: lastPage }), {
        replace: true,
      })
    }
  }, [lastPage, setParams])

  const failed = list.isError ? list : accounts.isError ? accounts : categories
  const error = list.error ?? accounts.error ?? categories.error
  const ready = data && accounts.data && categories.data
  const canAdd = accounts.data?.some((account) => !account.archived) ?? false

  return (
    <>
      <PageHeader
        title={t('transactions.title')}
        description={t('transactions.intro')}
        action={
          <Button
            disabled={!canAdd || !categories.data}
            onClick={() => dialog.show({ kind: 'create' })}
          >
            <Plus size={18} aria-hidden="true" />
            {t('transactions.new')}
          </Button>
        }
      />
      {accounts.data && !canAdd && (
        <p>
          {t('transactions.needAccount')}{' '}
          <Link to="/accounts" viewTransition>
            {t('transactions.goToAccounts')}
          </Link>
        </p>
      )}

      <TransactionFilters
        filters={filters}
        accounts={accounts.data}
        categories={categories.data}
        onChange={update}
        onClear={() => setParams(toSearchParams({ ...readFilters(new URLSearchParams()) }))}
      />

      {!invalid && error && <ErrorState error={error} onRetry={() => void failed.refetch()} />}
      {!invalid && !error && !ready && (
        <div className="card card--static">
          <Skeleton lines={6} />
        </div>
      )}
      {!invalid && !error && ready && (
        <>
          {data.totalItems === 0 ? (
            <div className="card card--static">
              <EmptyState
                icon={isFiltered(filters) ? SearchX : ReceiptText}
                title={t(isFiltered(filters) ? 'transactions.noMatch' : 'transactions.empty')}
              >
                {t(isFiltered(filters) ? 'transactions.noMatchHint' : 'transactions.emptyHint')}
              </EmptyState>
            </div>
          ) : (
            <>
              <TransactionSummary count={data.totalItems} query={toSummaryQuery(filters)} />
              <div className="card card--static table-card" aria-busy={list.isPlaceholderData}>
                <TransactionTable
                  items={data.items}
                  listKey={data.query}
                  accounts={accounts.data}
                  categories={categories.data}
                  sort={filters.sort}
                  added={change.added}
                  deleted={change.deleted}
                  onSort={(sort) => update({ sort })}
                  onEdit={(transaction) => dialog.show({ kind: 'edit', transaction })}
                  onDelete={(transaction) => dialog.show({ kind: 'delete', transaction })}
                />
                <nav className="pagination" aria-label={t('transactions.pagination.label')}>
                  <Button
                    variant="secondary"
                    disabled={filters.page <= 1}
                    onClick={() => update({ page: filters.page - 1 })}
                  >
                    {t('transactions.pagination.previous')}
                  </Button>
                  <span>
                    {t('transactions.pagination.status', {
                      page: data.page + 1,
                      pages: data.totalPages,
                    })}
                  </span>
                  <Button
                    variant="secondary"
                    disabled={filters.page >= data.totalPages}
                    onClick={() => update({ page: filters.page + 1 })}
                  >
                    {t('transactions.pagination.next')}
                  </Button>
                </nav>
              </div>
            </>
          )}
        </>
      )}

      <Dialog
        open={dialog.open}
        title={action ? t(titles[action.kind]) : ''}
        onClose={dialog.close}
      >
        {action && accounts.data && categories.data && (
          <div key={dialog.key}>
            {action.kind === 'delete' ? (
              <DeleteTransaction
                transaction={action.transaction}
                account={accounts.data.find((a) => a.id === action.transaction.accountId)}
                onDeleted={() => {
                  setChange({ deleted: action.transaction.id })
                  dialog.close()
                }}
                onCancel={dialog.close}
              />
            ) : (
              <TransactionForm
                transaction={action.kind === 'edit' ? action.transaction : undefined}
                accounts={accounts.data}
                categories={categories.data}
                onSaved={(createdId) => {
                  setChange({ added: createdId })
                  dialog.close()
                }}
                onCancel={dialog.close}
              />
            )}
          </div>
        )}
      </Dialog>
    </>
  )
}
