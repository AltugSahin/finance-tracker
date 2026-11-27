import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Button } from '../../components/ui/Button'
import { ErrorState } from '../../components/ui/ErrorState'
import { Skeleton } from '../../components/ui/Skeleton'
import { currentLanguage } from '../../i18n'
import type { Account } from '../accounts/accountsApi'
import { listBatches, statementKeys, type Batch } from './statementsApi'

export function History(props: { accounts: Account[]; onUndo: (batch: Batch) => void }) {
  const { t } = useTranslation()
  const batches = useQuery({ queryKey: statementKeys.batches, queryFn: listBatches })
  const when = new Intl.DateTimeFormat(currentLanguage() === 'en' ? 'en-US' : 'tr-TR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })

  if (batches.isError) {
    return <ErrorState error={batches.error} onRetry={() => void batches.refetch()} />
  }

  return (
    <section className="card card--static history" aria-labelledby="history-title">
      <h2 id="history-title">{t('statements.history.title')}</h2>
      {batches.isPending && <Skeleton />}
      {batches.data?.length === 0 && <p className="muted">{t('statements.history.empty')}</p>}
      {batches.data && batches.data.length > 0 && (
        <ul>
          {batches.data.map((batch) => (
            <li key={batch.id} aria-label={batch.fileName}>
              <div>
                <strong>{batch.fileName}</strong>
                <span className="muted">
                  {when.format(new Date(batch.createdAt))} ·{' '}
                  {props.accounts.find((account) => account.id === batch.accountId)?.name} ·{' '}
                  {t('statements.history.counts', {
                    imported: batch.imported,
                    skipped: batch.skipped,
                  })}
                </span>
              </div>
              <Button
                variant="danger"
                aria-label={t('statements.history.undoOf', { name: batch.fileName })}
                onClick={() => props.onUndo(batch)}
              >
                {t('statements.history.undo')}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
