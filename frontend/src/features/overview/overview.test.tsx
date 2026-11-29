import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { setLanguage } from '../../i18n'
import { fromCents, sumAmounts, toCents } from '../../lib/decimal'
import styles from '../../styles/components.css?raw'
import tokens from '../../styles/tokens.css?raw'
import { renderSignedIn, type Replies } from '../../test/renderApp'
import { monthRange } from './overviewApi'
import { COUNT_UP_MS, useCountUp } from './useCountUp'
import { ENTRANCE_MS, resetFirstLoadAnimation } from './useFirstLoadAnimation'

const account = (id: number, currency: string, archived = false) => ({
  id,
  name: `Account ${id}`,
  type: 'BANK',
  currency,
  openingBalance: '0',
  archived,
})
const accounts = [account(1, 'USD'), account(2, 'TRY'), account(3, 'TRY'), account(4, 'TRY', true)]
const categories = [{ id: 10, name: 'Market', type: 'EXPENSE', parentId: null, color: '#ef6c00' }]

const month = new Date().getMonth() + 1
const months = (income: string, expense: string, net: string) =>
  Array.from({ length: 12 }, (_, index) =>
    index + 1 === month
      ? { month: index + 1, income, expense, net }
      : { month: index + 1, income: '0.00', expense: '0.00', net: '0.00' },
  )

const transaction = (id: number, accountId: number, date: string, description: string) => ({
  id,
  accountId,
  categoryId: 10,
  type: 'EXPENSE',
  amount: '10.00',
  date,
  description,
  note: null,
})
const page = (items: unknown[]) => ({
  items,
  page: 0,
  size: 5,
  totalItems: items.length,
  totalPages: 1,
})

function replies(): Replies {
  return {
    'GET /accounts': [200, accounts],
    'GET /categories': [200, categories],
    'GET /accounts/1/balance': [200, { balance: '99.00' }],
    'GET /accounts/2/balance': [200, { balance: '0.10' }],
    'GET /accounts/3/balance': [200, { balance: '0.20' }],
    // archived: must not be counted
    'GET /accounts/4/balance': [200, { balance: '5000.00' }],
    'GET /reports/monthly': [
      200,
      [
        { currency: 'TRY', months: months('1000.00', '250.50', '749.50') },
        { currency: 'USD', months: months('70.00', '90.00', '-20.00') },
      ],
    ],
    'GET /reports/by-category': [
      200,
      [
        {
          currency: 'TRY',
          total: '250.50',
          categories: [
            { categoryId: 10, name: 'Market', color: '#ef6c00', total: '200.00', share: '79.84' },
            { categoryId: null, name: null, color: null, total: '50.50', share: '20.16' },
          ],
        },
        { currency: 'USD', total: '0.00', categories: [] },
      ],
    ],
    'GET /transactions?accountId=1&sort=date%2Cdesc&size=5': [
      200,
      page([transaction(1, 1, '2026-03-01', 'Dollar coffee')]),
    ],
    'GET /transactions?accountId=2&sort=date%2Cdesc&size=5': [
      200,
      page([transaction(2, 2, '2026-01-01', 'Older lira')]),
    ],
    'GET /transactions?accountId=3&sort=date%2Cdesc&size=5': [
      200,
      page([transaction(3, 3, '2026-02-01', 'Newer lira')]),
    ],
    'GET /transactions?accountId=4&sort=date%2Cdesc&size=5': [200, page([])],
  }
}

const open = (path = '/', overrides: Replies = {}) =>
  renderSignedIn(path, { ...replies(), ...overrides })

const kpi = (name: string) => screen.findByRole('listitem', { name })
const text = (element: HTMLElement) => element.textContent!.replace(/\s/g, ' ')

beforeEach(() => {
  localStorage.clear()
  resetFirstLoadAnimation()
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('overview', () => {
  it('shows exact figures for one currency at a time, Turkish lira first', async () => {
    open()

    // 0.10 + 0.20, without the archived account and without dollars
    expect(text(await kpi('Toplam bakiye'))).toContain('+₺0,30')
    expect(text(await kpi('Bu ay gelir'))).toContain('+₺1.000,00')
    expect(text(await kpi('Bu ay gider'))).toContain('−₺250,50')
    expect(text(await kpi('Bu ay net'))).toContain('+₺749,50')
    expect(screen.getByRole('tab', { name: 'TRY' })).toHaveAttribute('aria-selected', 'true')
    // A decorative picture on each figure
    expect(document.querySelectorAll('.kpi__icon svg[aria-hidden="true"]')).toHaveLength(4)
    expect(document.body.textContent).not.toContain('$')
  })

  it('switches every part to the other currency and keeps it in the address', async () => {
    const { router } = open()
    await kpi('Toplam bakiye')

    await userEvent.click(screen.getByRole('tab', { name: 'USD' }))

    expect(router.state.location.search).toBe('?currency=USD')
    expect(text(await kpi('Toplam bakiye'))).toContain('+$99,00')
    expect(text(await kpi('Bu ay net'))).toContain('−$20,00')
    expect(screen.getByText('Bu ay henüz gider yok.')).toBeInTheDocument()
    expect(await screen.findByText('Dollar coffee')).toBeInTheDocument()
    expect(screen.queryByText('Newer lira')).not.toBeInTheDocument()
    expect(document.body.textContent).not.toContain('₺1')
  })

  it('lists the newest transactions of the currency across its accounts', async () => {
    open()

    const recent = (await screen.findByRole('heading', { name: 'Son işlemler' })).parentElement!
    await within(recent).findByText('Newer lira')

    const names = [...recent.querySelectorAll('.recent__name')].map((node) => node.textContent)
    expect(names).toEqual(['Newer lira', 'Older lira'])
    expect(within(recent).getByRole('link', { name: 'Tüm işlemler' })).toHaveAttribute(
      'href',
      '/transactions',
    )
  })

  it('draws the charts with theme colours and gives their figures as text', async () => {
    open()
    await kpi('Toplam bakiye')

    const monthly = screen.getByRole('table', { name: /aylık gelir ve gider/ })
    expect(within(monthly).getAllByRole('row')).toHaveLength(13)

    const shares = document.querySelector<HTMLElement>('.donut__legend')!
    expect(text(shares)).toContain('Market%79,84−₺200,00')
    expect(text(shares)).toContain('Kategorisiz%20,16−₺50,50')

    await waitFor(() =>
      expect(document.querySelectorAll('.donut .recharts-sector')).toHaveLength(2),
    )
    expect(document.querySelector('.chart [fill="var(--color-income)"]')).not.toBeNull()
    expect(document.querySelector('.chart [fill="var(--color-expense)"]')).not.toBeNull()
  })

  it('is available in English', async () => {
    setLanguage('en')
    open()

    expect(text(await kpi('Income this month'))).toContain('+TRY 1,000.00')
    expect(screen.getByRole('heading', { name: 'Recent transactions' })).toBeInTheDocument()
    expect(document.querySelector('.donut__legend')!.textContent).toContain('79.84%')
  })

  it('has loading, empty and error states', async () => {
    const { replies: api } = open('/', { 'GET /reports/monthly': [400] })
    const retry = await screen.findByRole('button', { name: 'Tekrar dene' })

    api['GET /reports/monthly'] = [
      200,
      [{ currency: 'TRY', months: months('0.00', '0.00', '0.00') }],
    ]
    await userEvent.click(retry)

    expect(await screen.findByText('Bu yıl henüz işlem yok.')).toBeInTheDocument()
  })

  it('invites to add an account when there is none', async () => {
    open('/', { 'GET /accounts': [200, []] })

    expect(await screen.findByText('Henüz hesabın yok')).toBeInTheDocument()
    expect(screen.queryByRole('tab')).not.toBeInTheDocument()
  })
})

describe('chart tooltips and focus', () => {
  const figure = () => screen.getByRole('group', { name: /Gider dağılımı grafiği/ })
  const slices = () => document.querySelectorAll('.donut .recharts-pie-sector')
  const tooltip = () => screen.queryByRole('tooltip')
  const dimmed = () =>
    [...document.querySelectorAll('.donut path.recharts-sector')].map((slice) =>
      slice.classList.contains('donut__slice--dimmed'),
    )

  async function openDonut() {
    open()
    await kpi('Toplam bakiye')
    await waitFor(() => expect(slices()).toHaveLength(2))
  }

  it('describes and highlights the slice under the pointer', async () => {
    await openDonut()
    expect(tooltip()).not.toBeInTheDocument()

    await userEvent.hover(slices()[0])
    expect(text(tooltip()!)).toBe('Market−₺200,00%79,84')
    expect(dimmed()).toEqual([false, true])

    await userEvent.hover(slices()[1])
    expect(text(tooltip()!)).toBe('Kategorisiz−₺50,50%20,16')
    expect(dimmed()).toEqual([true, false])

    await userEvent.unhover(slices()[1])
    expect(tooltip()).not.toBeInTheDocument()
    expect(dimmed()).toEqual([false, false])
  })

  it('is reached with the keyboard and walked with the arrow keys', async () => {
    await openDonut()

    act(() => figure().focus())
    expect(tooltip()).toHaveTextContent('Market')
    await userEvent.keyboard('{ArrowRight}')
    expect(tooltip()).toHaveTextContent('Kategorisiz')
    await userEvent.keyboard('{ArrowRight}')
    expect(tooltip()).toHaveTextContent('Market')
    await userEvent.keyboard('{Escape}')
    expect(tooltip()).not.toBeInTheDocument()
  })

  it('is not focused by a mouse click', async () => {
    await openDonut()

    await userEvent.click(slices()[0])

    expect(document.activeElement).toBe(document.body)
    // Nothing inside the drawing can take focus by itself
    expect(figure().querySelector('[tabindex="0"]')).toBeNull()
    // false means the default action, focusing, was prevented
    expect(fireEvent.mouseDown(document.querySelector('.chart svg')!)).toBe(false)
  })

  it('shows the month under the pointer in the bar chart', async () => {
    open()
    await kpi('Toplam bakiye')
    await waitFor(() => expect(document.querySelector('path.bar-rise')).not.toBeNull())
    const chart = document.querySelector('.chart .recharts-wrapper')!

    // The plot starts after the 48 px axis and has one band per month
    const band = (600 - 48 - 10) / 12
    fireEvent.mouseMove(chart, { clientX: 48 + 5 + band * (month - 0.5), clientY: 100 })

    await waitFor(() =>
      expect(text(document.querySelector<HTMLElement>('.chart .chart__tooltip')!)).toContain(
        '+₺1.000,00−₺250,50',
      ),
    )
  })

  it('draws focus rings for the keyboard only and lets the bar chart fill its card', () => {
    expect(styles).toMatch(/\.donut__figure:focus-visible\s*{[^}]*outline:/)
    expect(styles).toMatch(/:focus:not\(:focus-visible\)\s*{\s*outline: none/)
    expect(styles).toMatch(/\.charts > \.card\s*{[^}]*flex-direction: column/)
    expect(styles).toMatch(/\.chart__plot\s*{[^}]*flex: 1;[^}]*min-height:/)
  })
})

describe('entrance animation', () => {
  const entrance = () => document.querySelectorAll('.donut__plot--enter, .donut__reveal')

  it('plays on first load and not again after switching currency and back', async () => {
    open()
    await kpi('Toplam bakiye')
    expect(entrance()).toHaveLength(2)

    await userEvent.click(screen.getByRole('tab', { name: 'USD' }))
    await userEvent.click(screen.getByRole('tab', { name: 'TRY' }))

    await waitFor(() => expect(document.querySelector('.donut__plot')).not.toBeNull())
    expect(entrance()).toHaveLength(0)
  })

  it('reaches the drawn bars, staggered, and the donut slices', async () => {
    open()
    await kpi('Toplam bakiye')
    await waitFor(() => expect(document.querySelector('path.bar-rise')).not.toBeNull())

    const delays = [...document.querySelectorAll<SVGElement>('path.bar-rise')].map(
      (bar) => bar.style.animationDelay,
    )
    // Months without amounts have no bar: income and expense of this month, delayed by its position
    const delay = `calc(var(--motion-stagger) * ${month - 1})`
    expect(delays).toEqual([delay, delay])

    const mask = document.querySelector('.donut mask')!
    expect(document.querySelector(`.donut [mask="url(#${mask.id})"]`)).not.toBeNull()
    const fills = [...document.querySelectorAll('.donut .recharts-sector')].map((sector) =>
      sector.getAttribute('fill'),
    )
    expect(fills).toEqual(['#ef6c00', 'var(--color-muted)'])
  })

  it('ends after a moment', async () => {
    open()
    await kpi('Toplam bakiye')

    await waitFor(() => expect(entrance()).toHaveLength(0), { timeout: ENTRANCE_MS + 1000 })
  })
})

describe('count up', () => {
  function Counter({ enabled }: { enabled: boolean }) {
    return <output>{useCountUp('1234.56', enabled)}</output>
  }
  const shown = () => screen.getByRole('status').textContent

  const prefersReduced = (reduced: boolean) =>
    vi.stubGlobal('matchMedia', () => ({ matches: reduced }))

  it('counts from zero to exactly the value within the motion token', () => {
    prefersReduced(false)
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] })
    render(<Counter enabled />)
    expect(shown()).toBe('0.00')

    act(() => vi.advanceTimersByTime(COUNT_UP_MS / 2))
    const halfway = Number(shown())
    expect(halfway).toBeGreaterThan(0)
    expect(halfway).toBeLessThan(1234.56)

    act(() => vi.advanceTimersByTime(COUNT_UP_MS / 2 + 50))
    expect(shown()).toBe('1234.56')
    expect(tokens).toContain(`--motion-count: ${COUNT_UP_MS}ms;`)
  })

  it('shows the value at once with reduced motion or when switched off', () => {
    prefersReduced(true)
    const { unmount } = render(<Counter enabled />)
    expect(shown()).toBe('1234.56')
    unmount()

    prefersReduced(false)
    render(<Counter enabled={false} />)
    expect(shown()).toBe('1234.56')
  })
})

describe('arithmetic and months', () => {
  it('adds decimal strings exactly', () => {
    expect(sumAmounts(['0.10', '0.20'])).toBe('0.30')
    expect(sumAmounts(['-5.05', '5', '-0.01'])).toBe('-0.06')
    expect(sumAmounts(['123456789012345.67', '0.01'])).toBe('123456789012345.68')
    expect(sumAmounts([])).toBe('0.00')
    expect(fromCents(toCents('-0.50'))).toBe('-0.50')
  })

  it('finds the ends of a month', () => {
    expect(monthRange('2026-11-26')).toMatchObject({ from: '2026-11-01', to: '2026-11-30' })
    expect(monthRange('2028-02-10')).toMatchObject({ from: '2028-02-01', to: '2028-02-29' })
  })
})
