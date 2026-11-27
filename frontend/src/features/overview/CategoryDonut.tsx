import { useId, useState, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Pie, PieChart, Sector, type PieSectorShapeProps } from 'recharts'
import { Amount } from '../../components/ui/Amount'
import { currentLanguage } from '../../i18n'
import type { CategoryShare } from './overviewApi'

const SIZE = 200
const INNER = 62
const OUTER = 96
/** How far the pointed-at slice grows. */
const GROW = 4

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
  const nameOf = (item: CategoryShare) => item.name ?? t('transactions.uncategorized')
  const percentOf = (item: CategoryShare) => percent.format(Number(item.share) / 100)

  // The slice under the pointer, or chosen with the arrow keys
  const [pointed, setPointed] = useState<number | null>(null)
  const active = pointed !== null && pointed < data.length ? pointed : null
  const shown = active === null ? null : data[active]

  /** Middle of a slice on the ring; slices run clockwise from the top. */
  function anchor(index: number) {
    const total = data.reduce((sum, item) => sum + item.size, 0)
    const before = data.slice(0, index).reduce((sum, item) => sum + item.size, 0)
    const angle = 2 * Math.PI * ((before + data[index].size / 2) / total)
    return {
      left: SIZE / 2 + radius * Math.sin(angle),
      top: SIZE / 2 - radius * Math.cos(angle),
    }
  }

  function onKeyDown(event: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
    if (step) {
      event.preventDefault()
      setPointed(((active ?? 0) + step + data.length) % data.length)
    } else if (event.key === 'Escape') {
      setPointed(null)
    }
  }

  return (
    <div className="donut">
      <div
        className="donut__figure"
        role="group"
        aria-label={t('overview.donutHint')}
        tabIndex={0}
        // A click must not focus the chart; the focus ring is for keyboard users
        onMouseDown={(event) => event.preventDefault()}
        onFocus={() => setPointed((current) => current ?? 0)}
        onBlur={() => setPointed(null)}
        onKeyDown={onKeyDown}
      >
        <div
          className={animate ? 'donut__plot donut__plot--enter' : 'donut__plot'}
          aria-hidden="true"
        >
          <PieChart width={SIZE} height={SIZE} accessibilityLayer={false}>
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
                    strokeWidth={OUTER - INNER + 2 * GROW}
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
              rootTabIndex={-1}
              onMouseEnter={(_, index) => setPointed(index)}
              onMouseLeave={() => setPointed(null)}
              shape={(sector: PieSectorShapeProps) => (
                <Sector
                  {...sector}
                  fill={colorOf(data[sector.index])}
                  outerRadius={sector.index === active ? OUTER + GROW : OUTER}
                  className={
                    active === null || sector.index === active
                      ? 'donut__slice'
                      : 'donut__slice donut__slice--dimmed'
                  }
                />
              )}
            />
          </PieChart>
        </div>
        <div aria-live="polite">
          {shown && (
            <div className="chart__tooltip donut__tooltip" role="tooltip" style={anchor(active!)}>
              <strong>{nameOf(shown)}</strong>
              <Amount value={shown.total} currency={currency} kind="expense" />
              <span className="donut__share">{percentOf(shown)}</span>
            </div>
          )}
        </div>
      </div>
      <ul className="donut__legend">
        {categories.map((item) => (
          <li key={item.categoryId ?? 'none'}>
            <span className="dot" style={{ background: colorOf(item) }} aria-hidden="true" />
            <span className="donut__name">{nameOf(item)}</span>
            <span className="donut__share">{percentOf(item)}</span>
            <Amount value={item.total} currency={currency} kind="expense" />
          </li>
        ))}
      </ul>
    </div>
  )
}
