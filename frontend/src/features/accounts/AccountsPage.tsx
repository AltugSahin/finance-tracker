import { useQuery } from '@tanstack/react-query'
import { Button } from '../../components/ui/Button'
import { CardSkeletons } from '../../components/ui/CardSkeletons'
import { Dialog } from '../../components/ui/Dialog'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { useDialogState } from '../../components/ui/useDialogState'
import { compareNames } from '../../lib/compareNames'
import { AccountCard } from './AccountCard'
import { ArchiveAccount, DeleteAccount } from './AccountDialogs'
import { AccountForm } from './AccountForm'
import { accountKeys, listAccounts, type Account } from './accountsApi'

type Action = { kind: 'create' } | { kind: 'edit' | 'archive' | 'delete'; account: Account }

function title(action: Action | null) {
  switch (action?.kind) {
    case 'create':
      return 'Yeni hesap'
    case 'edit':
      return 'Hesabı düzenle'
    case 'archive':
      return action.account.archived ? 'Arşivden çıkar' : 'Hesabı arşivle'
    case 'delete':
      return 'Hesabı sil'
    default:
      return ''
  }
}

export function AccountsPage() {
  const accounts = useQuery({ queryKey: accountKeys.all, queryFn: listAccounts })
  const dialog = useDialogState<Action>()
  const sorted = [...(accounts.data ?? [])].sort(compareNames)
  const open = sorted.filter((account) => !account.archived)
  const archived = sorted.filter((account) => account.archived)
  const action = dialog.content

  const cards = (list: Account[]) => (
    <ul className="cards">
      {list.map((account) => (
        <AccountCard
          key={account.id}
          account={account}
          onEdit={() => dialog.show({ kind: 'edit', account })}
          onArchive={() => dialog.show({ kind: 'archive', account })}
          onDelete={() => dialog.show({ kind: 'delete', account })}
        />
      ))}
    </ul>
  )

  return (
    <>
      <div className="page-header">
        <h1>Hesaplar</h1>
        <Button onClick={() => dialog.show({ kind: 'create' })}>Yeni hesap</Button>
      </div>

      {accounts.isPending && <CardSkeletons />}
      {accounts.isError && (
        <ErrorState error={accounts.error} onRetry={() => void accounts.refetch()} />
      )}
      {accounts.data?.length === 0 && (
        <div className="card card--static">
          <EmptyState title="Henüz hesabın yok">
            Cüzdanını, banka hesabını veya kartını "Yeni hesap" ile ekle.
          </EmptyState>
        </div>
      )}
      {open.length > 0 && cards(open)}
      {archived.length > 0 && (
        <section>
          <h2>Arşivlenen hesaplar</h2>
          {cards(archived)}
        </section>
      )}

      <Dialog open={dialog.open} title={title(action)} onClose={dialog.close}>
        {action && (
          <div key={dialog.key}>
            {action.kind === 'create' && <AccountForm onDone={dialog.close} />}
            {action.kind === 'edit' && (
              <AccountForm account={action.account} onDone={dialog.close} />
            )}
            {action.kind === 'archive' && (
              <ArchiveAccount account={action.account} onDone={dialog.close} />
            )}
            {action.kind === 'delete' && (
              <DeleteAccount
                account={action.account}
                onDone={dialog.close}
                onArchiveInstead={() => dialog.show({ kind: 'archive', account: action.account })}
              />
            )}
          </div>
        )}
      </Dialog>
    </>
  )
}
