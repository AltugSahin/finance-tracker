import { useQuery } from '@tanstack/react-query'
import { AnimatePresence, domAnimation, LazyMotion, useReducedMotion } from 'motion/react'
import * as m from 'motion/react-m'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus, Repeat } from 'lucide-react'
import { PageHeader } from '../../components/ui/PageHeader'
import { Link } from 'react-router'
import { Button } from '../../components/ui/Button'
import { CardSkeletons } from '../../components/ui/CardSkeletons'
import { Dialog } from '../../components/ui/Dialog'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { useDialogState } from '../../components/ui/useDialogState'
import { enterFrom, leaveTo, motionTokens, type RowChange } from '../../lib/listMotion'
import { accountKeys, listAccounts } from '../accounts/accountsApi'
import { categoryKeys, listCategories } from '../categories/categoriesApi'
import { DeleteRule } from './DeleteRule'
import { listRules, recurringKeys, type RecurringRule } from './recurringApi'
import { RuleCard } from './RuleCard'
import { RuleForm } from './RuleForm'

type Action = { kind: 'create' } | { kind: 'edit' | 'delete'; rule: RecurringRule }

const titles = {
  create: 'recurring.new',
  edit: 'recurring.editTitle',
  delete: 'recurring.deleteTitle',
} as const

export function RecurringPage() {
  const { t } = useTranslation()
  const rules = useQuery({ queryKey: recurringKeys.all, queryFn: listRules })
  const accounts = useQuery({ queryKey: accountKeys.all, queryFn: listAccounts })
  const categories = useQuery({ queryKey: categoryKeys.all, queryFn: listCategories })
  const dialog = useDialogState<Action>()
  const [change, setChange] = useState<{ added?: number; deleted?: number }>({})
  const motion: RowChange = { ...change, reduced: Boolean(useReducedMotion()) }
  const action = dialog.content

  const queries = [rules, accounts, categories]
  const failed = queries.find((query) => query.isError)
  const canAdd = accounts.data?.some((account) => !account.archived) ?? false

  function content() {
    if (failed) {
      return <ErrorState error={failed.error} onRetry={() => void failed.refetch()} />
    }
    if (!rules.data || !accounts.data || !categories.data) {
      return <CardSkeletons />
    }
    return (
      <>
        {rules.data.length === 0 && (
          <div className="card card--static">
            <EmptyState icon={Repeat} title={t('recurring.empty')}>
              {t('recurring.emptyHint')}
            </EmptyState>
          </div>
        )}
        <LazyMotion features={domAnimation} strict>
          <ul className="cards">
            <AnimatePresence initial={false} custom={motion}>
              {rules.data.map((rule) => (
                // The animated element wraps the card, so its transform leaves the hover lift alone
                <m.li
                  key={rule.id}
                  custom={motion}
                  aria-label={rule.description || t('transactions.noDescription')}
                  variants={{
                    shown: { opacity: 1, y: 0, scale: 1 },
                    left: (latest: RowChange) => leaveTo(rule.id, latest),
                  }}
                  initial={enterFrom(rule.id, motion)}
                  animate="shown"
                  exit="left"
                  transition={{ duration: motionTokens.panel, ease: motionTokens.enter }}
                >
                  <RuleCard
                    rule={rule}
                    account={accounts.data.find((a) => a.id === rule.accountId)}
                    category={categories.data.find((c) => c.id === rule.categoryId)}
                    onEdit={() => dialog.show({ kind: 'edit', rule })}
                    onDelete={() => dialog.show({ kind: 'delete', rule })}
                  />
                </m.li>
              ))}
            </AnimatePresence>
          </ul>
        </LazyMotion>
      </>
    )
  }

  return (
    <>
      <PageHeader
        title={t('recurring.title')}
        description={t('recurring.intro')}
        action={
          <Button
            disabled={!canAdd || !categories.data}
            onClick={() => dialog.show({ kind: 'create' })}
          >
            <Plus size={18} aria-hidden="true" />
            {t('recurring.new')}
          </Button>
        }
      />
      {accounts.data && !canAdd && (
        <p>
          {t('recurring.needAccount')}{' '}
          <Link to="/accounts" viewTransition>
            {t('transactions.goToAccounts')}
          </Link>
        </p>
      )}

      {content()}

      <Dialog
        open={dialog.open}
        title={action ? t(titles[action.kind]) : ''}
        onClose={dialog.close}
      >
        {action && accounts.data && categories.data && (
          <div key={dialog.key}>
            {action.kind === 'delete' ? (
              <DeleteRule
                rule={action.rule}
                onDeleted={() => {
                  setChange({ deleted: action.rule.id })
                  dialog.close()
                }}
                onCancel={dialog.close}
              />
            ) : (
              <RuleForm
                rule={action.kind === 'edit' ? action.rule : undefined}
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
