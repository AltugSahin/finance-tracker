import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { setLanguage } from '../../i18n'
import { renderSignedIn, type Replies } from '../../test/renderApp'
import type { Transaction, TransactionPage } from './transactionsApi'

const accounts = [
  { id: 1, name: 'Cüzdan', type: 'CASH', currency: 'TRY', openingBalance: '0', archived: false },
  { id: 2, name: 'Eski hesap', type: 'BANK', currency: 'USD', openingBalance: '0', archived: true },
]
const categories = [
  { id: 10, name: 'Market', type: 'EXPENSE', parentId: null, color: '#ef6c00' },
  { id: 11, name: 'Manav', type: 'EXPENSE', parentId: 10, color: null },
  { id: 20, name: 'Maaş', type: 'INCOME', parentId: null, color: '#2e7d32' },
]

const groceries: Transaction = {
  id: 100,
  accountId: 1,
  categoryId: 10,
  type: 'EXPENSE',
  amount: '1234.50',
  date: '2026-01-31',
  description: 'Haftalık alışveriş',
  note: 'fişi sakla',
}
const salary: Transaction = {
  id: 101,
  accountId: 2,
  categoryId: null,
  type: 'INCOME',
  amount: '500.00',
  date: '2026-01-15',
  description: null,
  note: null,
}

const page = (items: Transaction[], extra: Partial<TransactionPage> = {}): TransactionPage => ({
  items,
  page: 0,
  size: 20,
  totalItems: items.length,
  totalPages: items.length ? 1 : 0,
  ...extra,
})

const totals = [
  { currency: 'TRY', income: '0.00', expense: '1234.50', net: '-1234.50' },
  { currency: 'USD', income: '500.00', expense: '0.00', net: '500.00' },
]

function open(path = '/transactions', replies: Replies = {}) {
  return renderSignedIn(path, {
    'GET /accounts': [200, accounts],
    'GET /categories': [200, categories],
    'GET /transactions': [200, page([groceries, salary])],
    'GET /reports/summary': [200, totals],
    ...replies,
  })
}

const table = () => screen.findByRole('table')
const dialog = () => screen.getByRole('dialog')
const inDialog = (label: string) => within(dialog()).getByLabelText(label)
const click = (name: string, scope: HTMLElement = document.body) =>
  userEvent.click(within(scope).getByRole('button', { name }))
const row = async (text: string) => (await within(await table()).findByText(text)).closest('tr')!

beforeEach(() => localStorage.clear())

describe('transaction list', () => {
  it('shows date, description, category, account and a signed amount', async () => {
    open()

    const expense = await row('Haftalık alışveriş')
    expect(expense).toHaveTextContent('31 Oca 2026')
    expect(expense).toHaveTextContent('Market')
    expect(expense).toHaveTextContent('Cüzdan')
    expect(within(expense).getByText('−₺1.234,50')).toHaveClass('amount--expense')
    expect(expense.querySelector('.category-badge .dot')).toHaveStyle({ background: '#ef6c00' })

    const income = await row('Açıklama yok')
    expect(income).toHaveTextContent('Kategorisiz')
    expect(within(income).getByText('+$500,00')).toHaveClass('amount--income')
    expect(screen.getByText('2 işlem')).toBeInTheDocument()
  })

  it('formats dates and amounts for English', async () => {
    setLanguage('en')
    open()

    const expense = await row('Haftalık alışveriş')
    expect(expense).toHaveTextContent('Jan 31, 2026')
    expect(expense).toHaveTextContent(/−TRY\s1,234\.50/)
  })

  it('shows a skeleton, then an empty state without filters', async () => {
    open('/transactions', { 'GET /transactions': [200, page([])] })

    expect(await screen.findByText('Henüz işlem yok')).toBeInTheDocument()
  })

  it('distinguishes "nothing matches" and clears the filters', async () => {
    const { api } = open('/transactions?q=yok', {
      'GET /transactions?q=yok&sort=date%2Cdesc&page=0&size=20': [200, page([])],
    })
    expect(await screen.findByText('Filtreye uyan işlem yok')).toBeInTheDocument()
    expect(screen.getByLabelText('Ara')).toHaveValue('yok')

    await click('Filtreleri temizle')

    expect(await row('Haftalık alışveriş')).toBeInTheDocument()
    expect(screen.getByLabelText('Ara')).toHaveValue('')
    expect(api.sent('GET', '/transactions?sort=date%2Cdesc&page=0&size=20')).toHaveLength(1)
  })

  it('offers a retry after an error', async () => {
    const { replies } = open('/transactions', { 'GET /transactions': [400] })
    const retry = await screen.findByRole('button', { name: 'Tekrar dene' })

    replies['GET /transactions'] = [200, page([groceries])]
    await userEvent.click(retry)

    expect(await row('Haftalık alışveriş')).toBeInTheDocument()
  })
})

describe('summary above the table', () => {
  const summary = () => screen.findByRole('group', { name: 'Süzülen işlemlerin özeti' })
  const text = (element: HTMLElement) => element.textContent!.replace(/\s/g, ' ')

  it('counts the matches and keeps each currency apart', async () => {
    open()

    await waitFor(async () =>
      expect(text(await summary())).toBe(
        '2 işlemTRYGelir ₺0,00Gider −₺1.234,50USDGelir +$500,00Gider $0,00',
      ),
    )
  })

  it('asks for the same filters as the list, and leaves empty currencies out', async () => {
    const query = 'type=EXPENSE&q=al&recurringRuleId=100'
    const { api } = open('/transactions?q=al&type=EXPENSE&rule=100&sort=amount%2Casc', {
      [`GET /reports/summary?${query}`]: [
        200,
        [totals[0], { currency: 'USD', income: '0.00', expense: '0.00', net: '0.00' }],
      ],
    })

    await waitFor(async () => expect(text(await summary())).toContain('Gider −₺1.234,50'))
    expect(text(await summary())).not.toContain('USD')
    expect(api.sent('GET', `/reports/summary?${query}`)).toHaveLength(1)
  })

  it('does not hide the list when the totals cannot be loaded', async () => {
    open('/transactions', { 'GET /reports/summary': [400] })

    expect(await row('Haftalık alışveriş')).toBeInTheDocument()
    expect(text(await summary())).toBe('2 işlem')
  })
})

describe('filter badges', () => {
  it('names every filter in use and removes one at a time', async () => {
    const { router } = open('/transactions?account=1&category=10&from=2026-01-01')
    await table()

    await click('Hesap: Cüzdan filtresini kaldır')

    expect(router.state.location.search).toBe('?from=2026-01-01&category=10')
    expect(
      screen.getByRole('button', { name: 'Kategori: Market filtresini kaldır' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Başlangıç tarihi: 1 Oca 2026 filtresini kaldır' }),
    ).toBeInTheDocument()
  })
})

describe('day blocks', () => {
  const second = { ...groceries, id: 102, description: 'İkinci', date: groceries.date }
  const sameDay = () =>
    [...document.querySelectorAll('tbody tr')].map((line) =>
      line.classList.contains('transactions__same-day'),
    )

  it('marks rows of the same day when sorted by date only', async () => {
    const { router } = open('/transactions', {
      'GET /transactions': [200, page([groceries, second, salary])],
    })
    await table()
    expect(sameDay()).toEqual([false, true, false])

    await act(() => router.navigate('/transactions?sort=amount%2Casc'))
    await waitFor(() => expect(sameDay()).toEqual([false, false, false]))
  })
})

describe('recurring rule filter', () => {
  const filtered = '/transactions?recurringRuleId=100&sort=date%2Cdesc&page=0&size=20'

  it('is taken from the address, shown as a badge and can be removed', async () => {
    const { api, router } = open('/transactions?rule=100', {
      [`GET ${filtered}`]: [200, page([groceries])],
    })
    await table()

    expect(screen.getByText('Bu kuraldan gelenler')).toBeInTheDocument()
    expect(api.sent('GET', filtered)).toHaveLength(1)

    await click('Bu kuraldan gelenler filtresini kaldır')

    expect(await row('Açıklama yok')).toBeInTheDocument()
    expect(router.state.location.search).toBe('')
    expect(screen.queryByText('Bu kuraldan gelenler')).not.toBeInTheDocument()
  })

  it('is cleared with the other filters and ignored when it is not an id', async () => {
    const { router } = open('/transactions?rule=100', {
      [`GET ${filtered}`]: [200, page([])],
    })
    expect(await screen.findByText('Filtreye uyan işlem yok')).toBeInTheDocument()

    await click('Filtreleri temizle')
    expect(router.state.location.search).toBe('')

    await act(() => router.navigate('/transactions?rule=abc'))
    expect(screen.queryByText('Bu kuraldan gelenler')).not.toBeInTheDocument()
  })
})

describe('filters in the address', () => {
  const address =
    '/transactions?from=2026-01-01&to=2026-01-31&account=1&category=10&type=EXPENSE&q=al&sort=amount%2Casc&page=2'

  it('restores them from a shared link and sends them to the API', async () => {
    const { api } = open(address, {
      'GET /transactions': [200, page([groceries], { page: 1, totalItems: 21, totalPages: 2 })],
    })
    await table()

    expect(screen.getByLabelText('Başlangıç tarihi')).toHaveValue('2026-01-01')
    expect(screen.getByLabelText('Bitiş tarihi')).toHaveValue('2026-01-31')
    expect(screen.getByLabelText('Hesap')).toHaveValue('1')
    expect(screen.getByLabelText('Kategori')).toHaveValue('10')
    expect(screen.getByLabelText('Tür')).toHaveValue('EXPENSE')
    expect(screen.getByLabelText('Ara')).toHaveValue('al')
    expect(screen.getByText('Sayfa 2 / 2')).toBeInTheDocument()
    expect(
      api.sent(
        'GET',
        '/transactions?from=2026-01-01&to=2026-01-31&accountId=1&categoryId=10&type=EXPENSE&q=al&sort=amount%2Casc&page=1&size=20',
      ),
    ).toHaveLength(1)
  })

  it('writes changes to the address and returns to the first page', async () => {
    const { router } = open('/transactions?page=2', {
      'GET /transactions': [200, page([groceries], { page: 1, totalItems: 21, totalPages: 2 })],
    })
    await table()

    await userEvent.selectOptions(screen.getByLabelText('Hesap'), 'Cüzdan')

    expect(router.state.location.search).toBe('?account=1')
  })

  it('drops a category that does not fit the chosen type', async () => {
    const { router } = open('/transactions?category=10')
    await table()

    await userEvent.selectOptions(screen.getByLabelText('Tür'), 'Gelir')

    expect(router.state.location.search).toBe('?type=INCOME')
  })

  it('waits for typing to stop before searching', async () => {
    const { api, router } = open()
    await table()

    await userEvent.type(screen.getByLabelText('Ara'), 'kira ')

    await waitFor(() => expect(router.state.location.search).toBe('?q=kira'))
    expect(screen.getByLabelText('Ara')).toHaveValue('kira ')
    expect(api.sent('GET', '/transactions?q=kir&sort=date%2Cdesc&page=0&size=20')).toEqual([])
  })

  it('ignores nonsense and names what it cannot find', async () => {
    const { api } = open('/transactions?page=abc&sort=userId&type=X&from=yesterday&account=999')
    await table()

    expect(screen.getByLabelText('Hesap')).toHaveValue('999')
    expect(screen.getByRole('option', { name: 'Bulunamadı' })).toBeInTheDocument()
    expect(
      api.sent('GET', '/transactions?accountId=999&sort=date%2Cdesc&page=0&size=20'),
    ).toHaveLength(1)
  })

  it('explains a reversed date range without calling the API', async () => {
    const { api } = open('/transactions?from=2026-02-01&to=2026-01-01')

    expect(
      await screen.findByText('Başlangıç tarihi bitiş tarihinden sonra olamaz.'),
    ).toBeInTheDocument()
    expect(
      api.sent(
        'GET',
        '/transactions?from=2026-02-01&to=2026-01-01&sort=date%2Cdesc&page=0&size=20',
      ),
    ).toEqual([])
  })

  it('sorts by clicking the column headers', async () => {
    const { router } = open()
    await table()
    expect(screen.getByRole('columnheader', { name: /Tarih/ })).toHaveAttribute(
      'aria-sort',
      'descending',
    )

    await click('Tutar')
    await waitFor(() => expect(router.state.location.search).toBe('?sort=amount%2Cdesc'))
    await click('Tutar')
    await waitFor(() => expect(router.state.location.search).toBe('?sort=amount%2Casc'))
  })

  it('moves between pages', async () => {
    const { router } = open('/transactions', {
      'GET /transactions': [200, page([groceries], { totalItems: 21, totalPages: 2 })],
    })
    await table()
    expect(screen.getByRole('button', { name: 'Önceki' })).toBeDisabled()

    await click('Sonraki')

    expect(router.state.location.search).toBe('?page=2')
  })
})

describe('adding and editing', () => {
  async function openForm(replies: Replies = {}) {
    const result = open('/transactions', replies)
    await table()
    await click('Yeni işlem')
    return result
  }

  it('creates an expense, offering only fitting categories and open accounts', async () => {
    const { api } = await openForm({ 'POST /transactions': [201, { ...groceries, id: 102 }] })

    const options = () =>
      within(inDialog('Kategori'))
        .getAllByRole('option')
        .map((option) => option.textContent!.trim())
    expect(options()).toEqual(['Kategorisiz', 'Market', 'Manav'])
    expect(within(inDialog('Hesap')).getByRole('option', { name: /Eski hesap/ })).toBeDisabled()
    expect(inDialog('Hesap')).toHaveValue('1')

    await userEvent.click(within(dialog()).getByRole('radio', { name: 'Gelir' }))
    expect(options()).toEqual(['Kategorisiz', 'Maaş'])
    await userEvent.selectOptions(inDialog('Kategori'), 'Maaş')
    await userEvent.type(inDialog('Tutar'), '2.500,75')
    await userEvent.clear(inDialog('Tarih'))
    await userEvent.type(inDialog('Tarih'), '2026-02-01')
    await userEvent.type(inDialog('Açıklama'), ' Prim ')
    await click('Kaydet', dialog())

    expect(await screen.findByText('İşlem eklendi.')).toBeInTheDocument()
    expect(api.sent('POST', '/transactions')).toEqual([
      {
        accountId: 1,
        categoryId: 20,
        type: 'INCOME',
        amount: '2500.75',
        date: '2026-02-01',
        description: 'Prim',
        note: null,
      },
    ])
  })

  it.each(['', '0', '0,00', '-5', '12.50'])('rejects the amount "%s"', async (amount) => {
    const { api } = await openForm()
    if (amount) {
      await userEvent.type(inDialog('Tutar'), amount)
    }

    await click('Kaydet', dialog())

    expect(
      within(dialog()).getByText('Sıfırdan büyük bir tutar yaz, örneğin 1.234,56.'),
    ).toBeInTheDocument()
    expect(api.sent('POST', '/transactions')).toEqual([])
  })

  it.each([
    ['tr', 'Yeni işlem', 'Tutar', 'Kaydet', 'Bu hesap arşivlenmiş'],
    ['en', 'New transaction', 'Amount', 'Save', 'This account is archived'],
  ] as const)(
    'explains an account archived meanwhile (%s)',
    async (language, add, amount, save, message) => {
      setLanguage(language)
      open('/transactions', { 'POST /transactions': [409, { code: 'ACCOUNT_ARCHIVED' }] })
      await table()
      await click(add)
      await userEvent.type(inDialog(amount), '5')

      await click(save, dialog())

      expect(await within(dialog()).findByRole('alert')).toHaveTextContent(message)
    },
  )

  it('edits without losing the note, even on an archived account', async () => {
    const onArchived = { ...salary, note: 'korunmalı', description: 'Eski maaş' }
    const { api } = open('/transactions', {
      'GET /transactions': [200, page([onArchived])],
      'PUT /transactions/101': [200, onArchived],
    })
    await row('Eski maaş')
    await click('Eski maaş: düzenle')

    expect(inDialog('Hesap')).toHaveValue('2')
    expect(within(inDialog('Hesap')).getByRole('option', { name: /Eski hesap/ })).toBeEnabled()
    expect(inDialog('Tutar')).toHaveValue('500,00')
    await click('Kaydet', dialog())

    await screen.findByText('İşlem güncellendi.')
    expect(api.sent('PUT', '/transactions/101')).toMatchObject([
      { note: 'korunmalı', amount: '500.00', accountId: 2, type: 'INCOME' },
    ])
  })

  it('asks for an account first when none is open', async () => {
    open('/transactions', {
      'GET /accounts': [200, [accounts[1]]],
      'GET /transactions': [200, page([])],
    })

    expect(await screen.findByText(/arşivlenmemiş bir hesabın olmalı/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Yeni işlem' })).toBeDisabled()
  })
})

describe('adding and removing rows', () => {
  it('shows a new row after saving', async () => {
    const { replies } = open('/transactions', {
      'GET /transactions': [200, page([groceries])],
      'POST /transactions': [201, { ...salary, id: 102 }],
    })
    await table()
    await click('Yeni işlem')
    await userEvent.type(inDialog('Tutar'), '5')
    replies['GET /transactions'] = [200, page([{ ...salary, id: 102 }, groceries])]

    await click('Kaydet', dialog())

    expect(await within(await table()).findByText('Açıklama yok')).toBeInTheDocument()
  })

  it('asks before deleting, then removes the row', async () => {
    const { api, replies } = open('/transactions', { 'DELETE /transactions/100': [204] })
    await row('Haftalık alışveriş')
    await click('Haftalık alışveriş: sil')
    expect(dialog()).toHaveTextContent('"Haftalık alışveriş" işlemi (−₺1.234,50)')
    expect(api.sent('DELETE', '/transactions/100')).toEqual([])
    replies['GET /transactions'] = [200, page([salary])]

    await click('Sil', dialog())

    expect(await screen.findByText('İşlem silindi.')).toBeInTheDocument()
    await waitFor(() =>
      expect(within(screen.getByRole('table')).queryByText('Haftalık alışveriş')).toBeNull(),
    )
    expect(api.sent('DELETE', '/transactions/100')).toHaveLength(1)
  })

  it('goes back a page when the last page empties', async () => {
    const { router } = open('/transactions?page=3', {
      'GET /transactions': [200, page([], { page: 2, totalItems: 40, totalPages: 2 })],
    })

    await waitFor(() => expect(router.state.location.search).toBe('?page=2'))
  })
})
