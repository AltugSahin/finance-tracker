import { useQuery } from '@tanstack/react-query'
import { Amount } from '../../components/ui/Amount'
import { Button } from '../../components/ui/Button'
import { Skeleton } from '../../components/ui/Skeleton'
import { accountKeys, accountTypeLabels, fetchBalance, type Account } from './accountsApi'

interface AccountCardProps {
  account: Account
  onEdit: () => void
  onArchive: () => void
  onDelete: () => void
}

export function AccountCard({ account, onEdit, onArchive, onDelete }: AccountCardProps) {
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
            {accountTypeLabels[account.type]}
            {account.archived && ' · Arşivli'}
          </span>
        </div>
        <span className="badge">{account.currency}</span>
      </div>
      <div className="account__balance">
        <span className="visually-hidden">Bakiye</span>
        {balance.isPending && <Skeleton lines={1} />}
        {balance.isError && <span className="field__error">Bakiye alınamadı</span>}
        {balance.data && <Amount value={balance.data.balance} currency={account.currency} />}
      </div>
      <div className="actions">
        <Button variant="secondary" onClick={onEdit}>
          Düzenle
        </Button>
        <Button variant="secondary" onClick={onArchive}>
          {account.archived ? 'Arşivden çıkar' : 'Arşivle'}
        </Button>
        <Button variant="danger" onClick={onDelete}>
          Sil
        </Button>
      </div>
    </li>
  )
}
