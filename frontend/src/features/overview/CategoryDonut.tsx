import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { Pie, PieChart, Sector, type PieSectorShapeProps } from 'recharts'
import { Amount } from '../../components/ui/Amount'
import { currentLanguage } from '../../i18n'
import type { CategoryShare } from './overviewApi'

const SIZE = 200
const INNER = 62
const OUTER = 96

const locales = { tr: 'tr-TR', en: 'en-US' }

const colorOf = (item: CategoryShare) => item.color ?? 'var(--color-muted)'

export function CategoryDonut(props: {
  categories: CategoryShare[]
  currency: string
  animate: boolean
}) {
  const { categories, currency, animate } = props
  const { t } = useTranslation()
  const maskId = useId()
  const percent = new Intl.NumberFormat(locales[currentLanguage()], {
    style: 'percent',
    maximumFractionDigits: 2,
  })
  const radius = (INNER + OUTER) / 2
  const data = categories.map((item) => ({ ...item, size: Number(item.total) }))

  return (
    <div className="donut">
      <div
        className={animate ? 'donut__plot donut__plot--enter' : 'donut__plot'}
        aria-hidden="true"
      >
        <PieChart width={SIZE} height={SIZE}>
          {animate && (
            <defs>
              {/* A thick stroke drawn around the ring reveals the slices as it grows */}
              <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width={SIZE} height={SIZE}>
                <circle
                  className="donut__reveal"
                  cx={SIZE / 2}
                  cy={SIZE / 2}
                  r={radius}
                  fill="none"
                  stroke="white"
                  strokeWidth={OUTER - INNER + 4}
                  pathLength={100}
                  transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
                />
              </mask>
            </defs>
          )}
          <Pie
            data={data}
            dataKey="size"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={INNER}
            outerRadius={OUTER}
            startAngle={90}
            endAngle={-270}
            stroke="var(--color-card)"
            isAnimationActive={false}
            mask={animate ? `url(#${maskId})` : undefined}
            shape={(sector: PieSectorShapeProps) => (
              <Sector {...sector} fill={colorOf(data[sector.index])} />
            )}
          />
        </PieChart>
      </div>
      <ul className="donut__legend">
        {categories.map((item) => (
          <li key={item.categoryId ?? 'none'}>
            <span className="dot" style={{ background: colorOf(item) }} aria-hidden="true" />
            <span className="donut__name">{item.name ?? t('transactions.uncategorized')}</span>
            <span className="donut__share">{percent.format(Number(item.share) / 100)}</span>
            <Amount value={item.total} currency={currency} kind="expense" />
          </li>
        ))}
      </ul>
    </div>
  )
}
