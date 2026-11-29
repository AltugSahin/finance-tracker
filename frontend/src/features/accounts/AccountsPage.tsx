import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Plus, Wallet } from 'lucide-react'
import { PageHeader } from '../../components/ui/PageHeader'
import { Button } from '../../components/ui/Button'
import { CardSkeletons } from '../../components/ui/CardSkeletons'
import { Dialog } from '../../components/ui/Dialog'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { useDialogState } from '../../components/ui/useDialogState'
import type { MessageKey } from '../../i18n'
import { compareNames } from '../../lib/compareNames'
import { AccountCard } from './AccountCard'
import { ArchiveAccount, DeleteAccount } from './AccountDialogs'
import { AccountForm } from './AccountForm'
import { accountKeys, listAccounts, type Account } from './accountsApi'

type Action = { kind: 'create' } | { kind: 'edit' | 'archive' | 'delete'; account: Account }

function titleKey(action: Action): MessageKey {
  switch (action.kind) {
    case 'create':
      return 'accounts.new'
    case 'edit':
      return 'accounts.editTitle'
    case 'archive':
      return action.account.archived ? 'accounts.unarchive' : 'accounts.archiveTitle'
    case 'delete':
      return 'accounts.deleteTitle'
  }
}

export function AccountsPage() {
  const { t } = useTranslation()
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
      <PageHeader
        title={t('accounts.title')}
        description={t('accounts.description')}
        action={
          <Button onClick={() => dialog.show({ kind: 'create' })}>
            <Plus size={18} aria-hidden="true" />
            {t('accounts.new')}
          </Button>
        }
      />

      {accounts.isPending && <CardSkeletons />}
      {accounts.isError && (
        <ErrorState error={accounts.error} onRetry={() => void accounts.refetch()} />
      )}
      {accounts.data?.length === 0 && (
        <div className="card card--static">
          <EmptyState icon={Wallet} title={t('home.noAccounts')}>
            {t('accounts.emptyHint')}
          </EmptyState>
        </div>
      )}
      {open.length > 0 && cards(open)}
      {archived.length > 0 && (
        <section>
          <h2>{t('accounts.archivedSection')}</h2>
          {cards(archived)}
        </section>
      )}

      <Dialog open={dialog.open} title={action ? t(titleKey(action)) : ''} onClose={dialog.close}>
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
