import { useTranslation } from 'react-i18next'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Rectangle,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type BarShapeProps,
} from 'recharts'
import { Amount } from '../../components/ui/Amount'
import { currentLanguage } from '../../i18n'
import type { MonthTotals } from './overviewApi'

const locales = { tr: 'tr-TR', en: 'en-US' }

/**
 * Bars rise from the bottom one month after another. Done in CSS (transform only), so Recharts' own
 * animation stays off and reduced motion applies.
 */
function risingBar(animate: boolean) {
  return function RisingBar(props: BarShapeProps) {
    return (
      <Rectangle
        {...props}
        className={animate ? 'bar-rise' : undefined}
        style={
          animate ? { animationDelay: `calc(var(--motion-stagger) * ${props.index})` } : undefined
        }
      />
    )
  }
}

export function MonthlyChart(props: {
  months: MonthTotals[]
  year: number
  currency: string
  animate: boolean
}) {
  const { months, year, currency, animate } = props
  const { t } = useTranslation()
  const locale = locales[currentLanguage()]
  const monthName = (month: number) =>
    new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' }).format(
      new Date(Date.UTC(year, month - 1, 1)),
    )
  const compact = new Intl.NumberFormat(locale, { notation: 'compact' })
  // Numbers are only for bar heights; every figure shown comes from the original strings
  const data = months.map((month) => ({
    ...month,
    name: monthName(month.month),
    incomeHeight: Number(month.income),
    expenseHeight: Number(month.expense),
  }))
  const shape = risingBar(animate)

  return (
    <figure className="chart">
      <ul className="legend">
        <li>
          <span className="dot legend__income" aria-hidden="true" />
          {t('transactions.type.INCOME')}
        </li>
        <li>
          <span className="dot legend__expense" aria-hidden="true" />
          {t('transactions.type.EXPENSE')}
        </li>
      </ul>
      <div
        className="chart__plot"
        // A click must not focus the chart; arrow keys work once it is reached with the keyboard
        onMouseDown={(event) => event.preventDefault()}
      >
        <ResponsiveContainer
          width="100%"
          height="100%"
          initialDimension={{ width: 600, height: 260 }}
        >
          <BarChart data={data} barGap={2} aria-label={t('overview.monthly', { year })}>
            <CartesianGrid vertical={false} stroke="var(--color-line)" />
            <XAxis dataKey="name" tickLine={false} axisLine={false} />
            <YAxis
              width={48}
              tickLine={false}
              axisLine={false}
              tickFormatter={(value: number) => compact.format(value)}
            />
            <Tooltip
              isAnimationActive={false}
              cursor={{ fill: 'color-mix(in srgb, var(--color-accent) 10%, transparent)' }}
              content={({ active, payload }) => {
                const month = payload?.[0]?.payload as (typeof data)[number] | undefined
                return active && month ? (
                  <div className="chart__tooltip">
                    <strong>{month.name}</strong>
                    <Amount value={month.income} currency={currency} kind="income" />
                    <Amount value={month.expense} currency={currency} kind="expense" />
                  </div>
                ) : null
              }}
            />
            <Bar
              dataKey="incomeHeight"
              fill="var(--color-income)"
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
              shape={shape}
            />
            <Bar
              dataKey="expenseHeight"
              fill="var(--color-expense)"
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
              shape={shape}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      {/* The same figures for screen readers */}
      <table className="visually-hidden">
        <caption>{t('overview.monthly', { year })}</caption>
        <thead>
          <tr>
            <th>{t('overview.month')}</th>
            <th>{t('transactions.type.INCOME')}</th>
            <th>{t('transactions.type.EXPENSE')}</th>
          </tr>
        </thead>
        <tbody>
          {data.map((month) => (
            <tr key={month.month}>
              <th>{month.name}</th>
              <td>
                <Amount value={month.income} currency={currency} kind="income" />
              </td>
              <td>
                <Amount value={month.expense} currency={currency} kind="expense" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
