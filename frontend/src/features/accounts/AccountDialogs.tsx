import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '../../api/client'
import { ConfirmPanel } from '../../components/ui/ConfirmPanel'
import { useToast } from '../../components/ui/toastContext'
import { errorMessage } from '../../lib/errorMessage'
import { accountKeys, deleteAccount, updateAccount, type Account } from './accountsApi'

export function ArchiveAccount({ account, onDone }: { account: Account; onDone: () => void }) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const archive = useMutation({
    mutationFn: () => updateAccount({ ...account, archived: !account.archived }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: accountKeys.all })
      toast(account.archived ? 'Hesap arşivden çıkarıldı.' : 'Hesap arşivlendi.')
      onDone()
    },
  })

  return (
    <ConfirmPanel
      confirmLabel={account.archived ? 'Arşivden çıkar' : 'Arşivle'}
      pending={archive.isPending}
      onConfirm={() => archive.mutate()}
      onCancel={onDone}
    >
      <p>
        {account.archived
          ? `"${account.name}" yeniden yeni işlem kabul edecek. Arşivdeyken günü gelen tekrarlayan işlemler oluşturulmaz.`
          : `"${account.name}" yeni işlem kabul etmeyecek. Geçmiş işlemleri ve bakiyesi korunur.`}
      </p>
      {archive.error && (
        <p role="alert" className="form__error">
          {errorMessage(archive.error)}
        </p>
      )}
    </ConfirmPanel>
  )
}

/** Why the server refuses to delete an account, by error code. */
const blocked: Record<string, { tr: string; en: string }> = {
  ACCOUNT_HAS_TRANSACTIONS: {
    tr: 'Bu hesapta işlem kayıtları olduğu için silinemez. Bunun yerine arşivleyebilirsin: geçmişin korunur, hesaba yeni işlem eklenmez.',
    en: 'This account has transactions, so it cannot be deleted. You can archive it instead: its history is kept and it accepts no new transactions.',
  },
  ACCOUNT_HAS_RECURRING_RULES: {
    tr: 'Bu hesaba bağlı tekrarlayan işlemler olduğu için silinemez. Önce onları sil ya da hesabı arşivle.',
    en: 'This account has recurring rules, so it cannot be deleted. Delete them first, or archive the account.',
  },
}

interface DeleteAccountProps {
  account: Account
  onDone: () => void
  onArchiveInstead: () => void
}

export function DeleteAccount({ account, onDone, onArchiveInstead }: DeleteAccountProps) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const remove = useMutation({
    mutationFn: () => deleteAccount(account.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: accountKeys.all })
      toast('Hesap silindi.')
      onDone()
    },
  })

  const reason =
    remove.error instanceof ApiError && remove.error.code ? blocked[remove.error.code] : undefined

  if (reason) {
    return (
      <ConfirmPanel
        // An archived account cannot be archived again; closing is all that is left
        confirmLabel={account.archived ? 'Tamam' : 'Arşivle'}
        pending={false}
        onConfirm={account.archived ? onDone : onArchiveInstead}
        onCancel={onDone}
      >
        <div role="alert">
          <p>{reason.tr}</p>
          <p lang="en" className="field__hint">
            {reason.en}
          </p>
        </div>
      </ConfirmPanel>
    )
  }

  return (
    <ConfirmPanel
      danger
      confirmLabel="Sil"
      pending={remove.isPending}
      onConfirm={() => remove.mutate()}
      onCancel={onDone}
    >
      <p>"{account.name}" hesabı kalıcı olarak silinecek.</p>
      {remove.error && (
        <p role="alert" className="form__error">
          {errorMessage(remove.error)}
        </p>
      )}
    </ConfirmPanel>
  )
}
