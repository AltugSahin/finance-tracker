import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { ConfirmPanel } from '../../components/ui/ConfirmPanel'
import { useToast } from '../../components/ui/toastContext'
import { currentLanguage } from '../../i18n'
import { errorMessage } from '../../lib/errorMessage'
import { formatAmount } from '../../lib/formatAmount'
import { accountKeys, type Account } from '../accounts/accountsApi'
import { deleteTransaction, transactionKeys, type Transaction } from './transactionsApi'

interface DeleteTransactionProps {
  transaction: Transaction
  account: Account | undefined
  onDeleted: () => void
  onCancel: () => void
}

export function DeleteTransaction(props: DeleteTransactionProps) {
  const { transaction, account, onDeleted, onCancel } = props
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const toast = useToast()
  const remove = useMutation({
    mutationFn: () => deleteTransaction(transaction.id),
    onSuccess: async () => {
      onDeleted()
      toast(t('transactions.deleted'))
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: transactionKeys.all }),
        queryClient.invalidateQueries({ queryKey: accountKeys.all }),
      ])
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
        {t('transactions.deleteConfirm', {
          name: transaction.description || t('transactions.noDescription'),
          amount: account
            ? formatAmount(
                transaction.amount,
                account.currency,
                transaction.type === 'INCOME' ? 'income' : 'expense',
                currentLanguage(),
              )
            : transaction.amount,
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
