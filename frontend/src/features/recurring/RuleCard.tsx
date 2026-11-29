import { ArrowRight, Pause, Pencil, Play, RotateCcw, Trash2 } from 'lucide-react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ApiError } from '../../api/client'
import { Amount } from '../../components/ui/Amount'
import { Button } from '../../components/ui/Button'
import { IconButton } from '../../components/ui/IconButton'
import { useToast } from '../../components/ui/toastContext'
import { currentLanguage, type MessageKey } from '../../i18n'
import { formatDate, today } from '../../lib/dates'
import { errorMessage } from '../../lib/errorMessage'
import { accountKeys, type Account } from '../accounts/accountsApi'
import type { Category } from '../categories/categoriesApi'
import { transactionKeys } from '../transactions/transactionsApi'
import { recurringKeys, runRule, updateRule, withActive, type RecurringRule } from './recurringApi'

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
    mutationFn: () => runRule(rule.id),
    onSuccess: async () => {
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

      {/* Always there: what this rule has created so far */}
      <Link
        className="rule__link"
        to={`/transactions?rule=${rule.id}`}
        aria-label={t('recurring.viewOf', { name })}
        viewTransition
      >
        {t('recurring.viewCreated')}
        <ArrowRight size={16} aria-hidden="true" />
      </Link>

      <div className="actions rule__actions">
        <Button
          variant="secondary"
          aria-label={label(t('recurring.run'))}
          disabled={!rule.active || archived || ended || run.isPending}
          onClick={() => run.mutate()}
        >
          <Play size={18} aria-hidden="true" />
          {run.isPending ? t('recurring.running') : t('recurring.run')}
        </Button>
        <IconButton
          icon={rule.active ? Pause : RotateCcw}
          label={label(t(rule.active ? 'recurring.pause' : 'recurring.resume'))}
          tooltip={t(rule.active ? 'recurring.pause' : 'recurring.resume')}
          disabled={toggle.isPending}
          onClick={() => toggle.mutate()}
        />
        <IconButton
          icon={Pencil}
          label={label(t('common.edit'))}
          tooltip={t('common.edit')}
          onClick={onEdit}
        />
        <IconButton
          icon={Trash2}
          danger
          label={label(t('common.delete'))}
          tooltip={t('common.delete')}
          onClick={onDelete}
        />
      </div>

      <div role="status">
        {run.data && (
          <p className="rule__result">
            {run.data.created > 0
              ? t('recurring.created', { count: run.data.created })
              : t('recurring.nothingDue')}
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
