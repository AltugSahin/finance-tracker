import { ArrowLeft, Check, FileSearch } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Amount } from '../../components/ui/Amount'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { currentLanguage, type MessageKey } from '../../i18n'
import { formatDate } from '../../lib/dates'
import type { Account } from '../accounts/accountsApi'
import type { Preview, PreviewRow, RowError, Upload } from './statementsApi'

/** Files may hold thousands of rows; they are shown in steps. */
export const PAGE_OF_ROWS = 100

type Status = 'new' | 'duplicate' | 'invalid'

type Line = { row: number } & ({ data: PreviewRow } | { error: RowError })

const statusOf = (line: Line): Status =>
  'error' in line ? 'invalid' : line.data.duplicate ? 'duplicate' : 'new'

interface PreviewStepProps {
  preview: Preview
  upload: Upload
  account: Account | undefined
  pending: boolean
  failure?: MessageKey
  onBack: () => void
  onConfirm: () => void
}

export function PreviewStep(props: PreviewStepProps) {
  const { preview, upload, account, pending, failure, onBack, onConfirm } = props
  const { t } = useTranslation()
  const [filter, setFilter] = useState<Status | 'all'>('all')
  const [limit, setLimit] = useState(PAGE_OF_ROWS)

  // Good and bad rows together, in file order
  const lines: Line[] = [
    ...preview.rows.map((data) => ({ row: data.row, data })),
    ...preview.errors.map((error) => ({ row: error.row, error })),
  ].sort((a, b) => a.row - b.row)
  const matching = lines.filter((line) => filter === 'all' || statusOf(line) === filter)

  const filters = [
    ['all', lines.length],
    ['new', preview.newCount],
    ['duplicate', preview.duplicateCount],
    ['invalid', preview.errors.length],
  ] as const

  return (
    <div className="card card--static">
      <p className="muted">
        {t('statements.rows.summary', { file: upload.file.name, account: account?.name ?? '' })}
      </p>

      {lines.length === 0 ? (
        <EmptyState icon={FileSearch} title={t('statements.rows.noRows')}>
          {t('statements.file.hint')}
        </EmptyState>
      ) : (
        <>
          <div className="chips" role="group" aria-label={t('statements.rows.filterLabel')}>
            {filters.map(([value, count]) => (
              <button
                key={value}
                type="button"
                className={`chip chip--${value}`}
                aria-pressed={filter === value}
                onClick={() => {
                  setFilter(value)
                  setLimit(PAGE_OF_ROWS)
                }}
              >
                {t(`statements.rows.${value}`)} <strong>{count}</strong>
              </button>
            ))}
          </div>

          {matching.length === 0 && <p className="muted">{t('statements.rows.none')}</p>}
          {matching.length > 0 && (
            <div className="preview-scroll">
              <table className="preview" aria-label={t('statements.steps.preview')}>
                <thead>
                  <tr>
                    <th>{t('statements.rows.line')}</th>
                    <th>{t('statements.rows.status')}</th>
                    <th>{t('transactions.date')}</th>
                    <th>{t('transactions.description')}</th>
                    <th className="preview__number">{t('transactions.amount')}</th>
                  </tr>
                </thead>
                <tbody>
                  {matching.slice(0, limit).map((line) => {
                    const status = statusOf(line)
                    return (
                      <tr key={line.row} className={`preview__row preview__row--${status}`}>
                        <td>{line.row}</td>
                        <td>
                          <span className={`tag tag--${status}`}>
                            {t(`statements.rows.${status}`)}
                          </span>
                        </td>
                        {'error' in line ? (
                          <td colSpan={3} className="preview__problem">
                            {t(`statements.problems.${line.error.code}`)}
                          </td>
                        ) : (
                          <>
                            <td>{formatDate(line.data.date, currentLanguage())}</td>
                            <td>
                              {line.data.description ?? t('transactions.noDescription')}
                              {line.data.duplicate && (
                                <span className="muted preview__hint">
                                  {t('statements.rows.duplicateHint')}
                                </span>
                              )}
                            </td>
                            <td className="preview__number">
                              {account && (
                                <Amount
                                  value={line.data.amount}
                                  currency={account.currency}
                                  kind={line.data.type === 'INCOME' ? 'income' : 'expense'}
                                />
                              )}
                            </td>
                          </>
                        )}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
          {matching.length > limit && (
            <Button variant="secondary" onClick={() => setLimit(limit + PAGE_OF_ROWS)}>
              {t('statements.rows.more')}
            </Button>
          )}
        </>
      )}

      {preview.errors.length > 0 && <p className="muted">{t('statements.errorsSkipped')}</p>}
      {preview.newCount === 0 && <p role="status">{t('statements.nothingNew')}</p>}
      {failure && (
        <p role="alert" className="form__error">
          {t(failure)}
        </p>
      )}
      <div className="actions actions--end">
        <Button variant="secondary" onClick={onBack} disabled={pending}>
          <ArrowLeft size={18} aria-hidden="true" />
          {t('statements.back')}
        </Button>
        <Button onClick={onConfirm} disabled={pending || preview.newCount === 0}>
          <Check size={18} aria-hidden="true" />
          {pending
            ? t('statements.confirming')
            : t('statements.confirm', { count: preview.newCount })}
        </Button>
      </div>
    </div>
  )
}
