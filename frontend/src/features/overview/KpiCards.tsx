import { Scale, TrendingDown, TrendingUp, Wallet } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Amount } from '../../components/ui/Amount'
import type { AmountKind } from '../../lib/formatAmount'
import { useCountUp } from './useCountUp'

export interface Kpi {
  id: 'balance' | 'income' | 'expense' | 'net'
  value: string
  kind: AmountKind
}

const icons = { balance: Wallet, income: TrendingUp, expense: TrendingDown, net: Scale }

function KpiCard({ kpi, currency, animate }: { kpi: Kpi; currency: string; animate: boolean }) {
  const { t } = useTranslation()
  const shown = useCountUp(kpi.value, animate)
  const label = t(`overview.kpi.${kpi.id}`)
  const counting = shown !== kpi.value
  const Icon = icons[kpi.id]

  return (
    <li className="card kpi" aria-label={label}>
      <span className="kpi__label">
        {label}
        <span className={`kpi__icon kpi__icon--${kpi.id}`}>
          <Icon size={18} aria-hidden="true" />
        </span>
      </span>
      <div className="kpi__value" aria-hidden={counting || undefined}>
        <Amount value={shown} currency={currency} kind={kpi.kind} />
      </div>
    </li>
  )
}

export function KpiCards(props: { kpis: Kpi[]; currency: string; animate: boolean }) {
  return (
    <ul className="kpis">
      {props.kpis.map((kpi) => (
        <KpiCard
          key={`${props.currency}-${kpi.id}`}
          kpi={kpi}
          currency={props.currency}
          animate={props.animate}
        />
      ))}
    </ul>
  )
}
