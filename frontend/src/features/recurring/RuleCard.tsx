import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ApiError } from '../../api/client'
import { Amount } from '../../components/ui/Amount'
import { Button } from '../../components/ui/Button'
import { useToast } from '../../components/ui/toastContext'
import { currentLanguage, type MessageKey } from '../../i18n'
import { formatDate, today } from '../../lib/dates'
import { errorMessage } from '../../lib/errorMessage'
import { accountKeys, type Account } from '../accounts/accountsApi'
import type { Category } from '../categories/categoriesApi'
import { transactionKeys } from '../transactions/transactionsApi'
import { recurringKeys, runRule, updateRule, withActive, type RecurringRule } from './recurringApi'
import { createdTransactionsLink } from './ruleDates'

interface RuleCardProps {
  rule: RecurringRule
  account: Account | undefined
  category: Category | undefined
  onEdit: () => void
  onDelete: () => void
}

function actionProblem(error: unknown): MessageKey {
  if (error instanceof ApiError && error.code === 'RULE_PAUSED') {
    return 'recurring.form.rulePaused'
  }
  if (error instanceof ApiError && error.code === 'ACCOUNT_ARCHIVED') {
    return 'transactions.form.accountArchived'
  }
  return errorMessage(error)
}

export function RuleCard({ rule, account, category, onEdit, onDelete }: RuleCardProps) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const toast = useToast()
  const name = rule.description || t('transactions.noDescription')
  // Where the last run found what it created
  const [createdLink, setCreatedLink] = useState<string>()

  // Rules or accounts may have changed elsewhere, which is why an action can fail
  const refreshRules = () =>
    Promise.all(
      [recurringKeys.all, accountKeys.all].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    )

  const toggle = useMutation({
    mutationFn: () => updateRule(rule.id, withActive(rule, !rule.active)),
    onSuccess: async (saved) => {
      run.reset()
      toast(t(saved.active ? 'recurring.resumedToast' : 'recurring.pausedToast'))
      await refreshRules()
    },
    onError: refreshRules,
  })

  const run = useMutation({
    // The date before running is where the new transactions start
    mutationFn: async () => ({ ...(await runRule(rule.id)), from: rule.nextRunDate }),
    onSuccess: async ({ created, from }) => {
      setCreatedLink(
        created > 0 && from ? createdTransactionsLink({ ...rule, from, to: today() }) : undefined,
      )
      await Promise.all(
        [recurringKeys.all, transactionKeys.all, accountKeys.all].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      )
    },
    onError: refreshRules,
  })

  const ended = rule.nextRunDate === null
  const archived = account?.archived ?? false
  const failure = toggle.error ?? run.error
  const label = (action: string) => t('recurring.actionOf', { name, action })

  return (
    <div className={rule.active ? 'card rule' : 'card rule rule--paused'}>
      <div className="account__header">
        <div>
          <h2 className="rule__name">{name}</h2>
          <span className="muted">
            {t(`transactions.type.${rule.type}`)} ·{' '}
            {t(`recurring.every.${rule.frequency}`, { count: rule.interval })}
          </span>
        </div>
        {!rule.active && <span className="badge">{t('recurring.paused')}</span>}
        {rule.active && ended && <span className="badge">{t('recurring.ended')}</span>}
      </div>

      {account && (
        <div className="rule__amount">
          <Amount
            value={rule.amount}
            currency={account.currency}
            kind={rule.type === 'INCOME' ? 'income' : 'expense'}
          />
        </div>
      )}

      <dl className="rule__facts">
        <div>
          <dt>{t('transactions.account')}</dt>
          <dd>{account?.name}</dd>
        </div>
        <div>
          <dt>{t('transactions.category')}</dt>
          <dd>{category?.name ?? t('transactions.uncategorized')}</dd>
        </div>
        <div>
          <dt>{t('recurring.next')}</dt>
          <dd>
            {/* A paused rule's stored date is stale: resuming skips to the next one from today */}
            {rule.active && rule.nextRunDate ? (
              <>
                {formatDate(rule.nextRunDate, currentLanguage())}
                {rule.nextRunDate <= today() && ` (${t('recurring.due')})`}
              </>
            ) : (
              '—'
            )}
          </dd>
        </div>
      </dl>
      {archived && <p className="muted">{t('recurring.accountArchived')}</p>}

      <div className="actions">
        <Button
          aria-label={label(t('recurring.run'))}
          disabled={!rule.active || archived || ended || run.isPending}
          onClick={() => {
            setCreatedLink(undefined)
            run.mutate()
          }}
        >
          {run.isPending ? t('recurring.running') : t('recurring.run')}
        </Button>
        <Button
          variant="secondary"
          aria-label={label(t(rule.active ? 'recurring.pause' : 'recurring.resume'))}
          disabled={toggle.isPending}
          onClick={() => toggle.mutate()}
        >
          {t(rule.active ? 'recurring.pause' : 'recurring.resume')}
        </Button>
        <Button variant="secondary" aria-label={label(t('common.edit'))} onClick={onEdit}>
          {t('common.edit')}
        </Button>
        <Button variant="danger" aria-label={label(t('common.delete'))} onClick={onDelete}>
          {t('common.delete')}
        </Button>
      </div>

      <div role="status">
        {run.data && (
          <p className="rule__result">
            {run.data.created > 0
              ? t('recurring.created', { count: run.data.created })
              : t('recurring.nothingDue')}{' '}
            {createdLink && (
              <Link to={createdLink} aria-label={t('recurring.viewOf', { name })} viewTransition>
                {t('recurring.viewCreated')}
              </Link>
            )}
          </p>
        )}
      </div>
      {failure && (
        <p role="alert" className="form__error">
          {t(actionProblem(failure))}
        </p>
      )}
    </div>
  )
}
