import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { ApiError } from '../../api/client'
import { ConfirmPanel } from '../../components/ui/ConfirmPanel'
import { useToast } from '../../components/ui/toastContext'
import type { MessageKey } from '../../i18n'
import { errorMessage } from '../../lib/errorMessage'
import { accountKeys, deleteAccount, updateAccount, type Account } from './accountsApi'

export function ArchiveAccount({ account, onDone }: { account: Account; onDone: () => void }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const toast = useToast()
  const archive = useMutation({
    mutationFn: () => updateAccount({ ...account, archived: !account.archived }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: accountKeys.all })
      toast(t(account.archived ? 'accounts.unarchived' : 'accounts.archived'))
      onDone()
    },
  })

  return (
    <ConfirmPanel
      confirmLabel={t(account.archived ? 'accounts.unarchive' : 'accounts.archive')}
      pending={archive.isPending}
      onConfirm={() => archive.mutate()}
      onCancel={onDone}
    >
      <p>
        {t(account.archived ? 'accounts.unarchiveConfirm' : 'accounts.archiveConfirm', {
          name: account.name,
        })}
      </p>
      {archive.error && (
        <p role="alert" className="form__error">
          {t(errorMessage(archive.error))}
        </p>
      )}
    </ConfirmPanel>
  )
}

/** Why the server refuses to delete an account, by error code. */
const blocked: Record<string, MessageKey> = {
  ACCOUNT_HAS_TRANSACTIONS: 'accounts.hasTransactions',
  ACCOUNT_HAS_RECURRING_RULES: 'accounts.hasRecurringRules',
}

interface DeleteAccountProps {
  account: Account
  onDone: () => void
  onArchiveInstead: () => void
}

export function DeleteAccount({ account, onDone, onArchiveInstead }: DeleteAccountProps) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const toast = useToast()
  const remove = useMutation({
    mutationFn: () => deleteAccount(account.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: accountKeys.all })
      toast(t('accounts.deleted'))
      onDone()
    },
  })

  const reason =
    remove.error instanceof ApiError && remove.error.code ? blocked[remove.error.code] : undefined

  if (reason) {
    return (
      <ConfirmPanel
        // An archived account cannot be archived again; closing is all that is left
        confirmLabel={t(account.archived ? 'common.ok' : 'accounts.archive')}
        pending={false}
        onConfirm={account.archived ? onDone : onArchiveInstead}
        onCancel={onDone}
      >
        <p role="alert">{t(reason)}</p>
      </ConfirmPanel>
    )
  }

  return (
    <ConfirmPanel
      danger
      confirmLabel={t('common.delete')}
      pending={remove.isPending}
      onConfirm={() => remove.mutate()}
      onCancel={onDone}
    >
      <p>{t('accounts.deleteConfirm', { name: account.name })}</p>
      {remove.error && (
        <p role="alert" className="form__error">
          {t(errorMessage(remove.error))}
        </p>
      )}
    </ConfirmPanel>
  )
}
