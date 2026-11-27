import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { ConfirmPanel } from '../../components/ui/ConfirmPanel'
import { useToast } from '../../components/ui/toastContext'
import { errorMessage } from '../../lib/errorMessage'
import { deleteRule, recurringKeys, type RecurringRule } from './recurringApi'

interface DeleteRuleProps {
  rule: RecurringRule
  onDeleted: () => void
  onCancel: () => void
}

export function DeleteRule({ rule, onDeleted, onCancel }: DeleteRuleProps) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const toast = useToast()
  const remove = useMutation({
    mutationFn: () => deleteRule(rule.id),
    onSuccess: async () => {
      onDeleted()
      toast(t('recurring.deleted'))
      await queryClient.invalidateQueries({ queryKey: recurringKeys.all })
    },
  })

  return (
    <ConfirmPanel
      danger
      confirmLabel={t('common.delete')}
      pending={remove.isPending}
      onConfirm={() => remove.mutate()}
      onCancel={onCancel}
    >
      <p>
        {t('recurring.deleteConfirm', {
          name: rule.description || t('transactions.noDescription'),
        })}
      </p>
      {remove.error && (
        <p role="alert" className="form__error">
          {t(errorMessage(remove.error))}
        </p>
      )}
    </ConfirmPanel>
  )
}
