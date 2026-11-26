import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Amount } from '../../components/ui/Amount'
import { Button } from '../../components/ui/Button'
import { Skeleton } from '../../components/ui/Skeleton'
import { accountKeys, fetchBalance, type Account } from './accountsApi'

interface AccountCardProps {
  account: Account
  onEdit: () => void
  onArchive: () => void
  onDelete: () => void
}

export function AccountCard({ account, onEdit, onArchive, onDelete }: AccountCardProps) {
  const { t } = useTranslation()
  const balance = useQuery({
    queryKey: accountKeys.balance(account.id),
    queryFn: () => fetchBalance(account.id),
  })

  return (
    <li className="card account" aria-label={account.name}>
      <div className="account__header">
        <div>
          <h3>{account.name}</h3>
          <span className="account__type">
            {t(`accounts.type.${account.type}`)}
            {account.archived && ` · ${t('accounts.archivedTag')}`}
          </span>
        </div>
        <span className="badge">{account.currency}</span>
      </div>
      <div className="account__balance">
        <span className="visually-hidden">{t('accounts.balance')}</span>
        {balance.isPending && <Skeleton lines={1} />}
        {balance.isError && <span className="field__error">{t('accounts.balanceFailed')}</span>}
        {balance.data && <Amount value={balance.data.balance} currency={account.currency} />}
      </div>
      <div className="actions">
        <Button variant="secondary" onClick={onEdit}>
          {t('common.edit')}
        </Button>
        <Button variant="secondary" onClick={onArchive}>
          {account.archived ? t('accounts.unarchive') : t('accounts.archive')}
        </Button>
        <Button variant="danger" onClick={onDelete}>
          {t('common.delete')}
        </Button>
      </div>
    </li>
  )
}
