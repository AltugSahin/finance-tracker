import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { setLanguage } from '../../i18n'
import { today } from '../../lib/dates'
import { renderSignedIn, type Replies } from '../../test/renderApp'
import type { RecurringRule } from './recurringApi'
import { createdTransactionsLink, movesToMonthEnd } from './ruleDates'

const account = (id: number, name: string, archived = false) => ({
  id,
  name,
  type: 'BANK',
  currency: 'TRY',
  openingBalance: '0',
  archived,
})
const accounts = [account(1, 'Deneme hesabı'), account(2, 'Eski hesap', true)]
const categories = [
  { id: 10, name: 'Kira', type: 'EXPENSE', parentId: null, color: null },
  { id: 20, name: 'Maaş', type: 'INCOME', parentId: null, color: null },
]

const rent: RecurringRule = {
  id: 100,
  accountId: 1,
  categoryId: 10,
  type: 'EXPENSE',
  amount: '1500.00',
  description: 'Örnek kira',
  frequency: 'MONTHLY',
  interval: 1,
  startDate: '2026-01-31',
  endDate: null,
  nextRunDate: '2099-01-31',
  active: true,
}
const salary: RecurringRule = {
  ...rent,
  id: 101,
  type: 'INCOME',
  categoryId: null,
  amount: '2500.50',
  description: 'Örnek maaş',
  frequency: 'WEEKLY',
  interval: 3,
}

function open(rules: RecurringRule[] = [rent, salary], overrides: Replies = {}) {
  return renderSignedIn('/recurring', {
    'GET /recurring': [200, rules],
    'GET /accounts': [200, accounts],
    'GET /categories': [200, categories],
    ...overrides,
  })
}

const card = (name: string) => screen.findByRole('listitem', { name })
const dialog = () => screen.getByRole('dialog')
const field = (label: string) => within(dialog()).getByLabelText(label)
const press = (name: string | RegExp, scope: HTMLElement = document.body) =>
  userEvent.click(within(scope).getByRole('button', { name }))

beforeEach(() => localStorage.clear())

describe('rule cards', () => {
  it('shows description, amount, direction, account, category, frequency and next date', async () => {
    open()

    const first = await card('Örnek kira')
    expect(first).toHaveTextContent('Gider · Her ay')
    expect(first).toHaveTextContent('−₺1.500,00')
    expect(first).toHaveTextContent('HesapDeneme hesabı')
    expect(first).toHaveTextContent('KategoriKira')
    expect(first).toHaveTextContent('Sonraki tarih31 Oca 2099')
    expect(first).not.toHaveTextContent('vadesi geldi')

    const second = await card('Örnek maaş')
    expect(second).toHaveTextContent('Gelir · 3 haftada bir')
    expect(second).toHaveTextContent('+₺2.500,50')
    expect(second).toHaveTextContent('Kategorisiz')
  })

  it('speaks English', async () => {
    setLanguage('en')
    open()

    expect(await card('Örnek kira')).toHaveTextContent('Expense · Every month')
    expect(await card('Örnek maaş')).toHaveTextContent('Income · Every 3 weeks')
    expect(await card('Örnek kira')).toHaveTextContent('Next dateJan 31, 2099')
  })

  it('marks due, paused, ended and archived-account rules', async () => {
    open([
      { ...rent, id: 1, description: 'Vadeli', nextRunDate: '2020-01-31' },
      { ...rent, id: 2, description: 'Duran', active: false, nextRunDate: '2020-01-31' },
      { ...rent, id: 3, description: 'Biten', nextRunDate: null },
      { ...rent, id: 4, description: 'Arşivde', accountId: 2 },
    ])
    const run = (name: string) => screen.getByRole('button', { name: `${name}: Şimdi çalıştır` })

    expect(await card('Vadeli')).toHaveTextContent('(vadesi geldi)')
    expect(run('Vadeli')).toBeEnabled()
    expect(await card('Duran')).toHaveTextContent('Duraklatıldı')
    expect(await card('Duran')).toHaveTextContent('Sonraki tarih—')
    expect(run('Duran')).toBeDisabled()
    expect(await card('Biten')).toHaveTextContent('Sona erdi')
    expect(run('Biten')).toBeDisabled()
    expect(await card('Arşivde')).toHaveTextContent('günü gelen tarihler atlanır')
    expect(run('Arşivde')).toBeDisabled()
  })

  it('has empty and error states', async () => {
    const { replies } = open([], { 'GET /recurring': [400] })
    const retry = await screen.findByRole('button', { name: 'Tekrar dene' })

    replies['GET /recurring'] = [200, []]
    await userEvent.click(retry)

    expect(await screen.findByText('Henüz tekrarlayan işlem yok')).toBeInTheDocument()
  })

  it('asks for an account first when none is open', async () => {
    open([], { 'GET /accounts': [200, [accounts[1]]] })

    expect(await screen.findByText(/arşivlenmemiş bir hesabın olmalı/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Yeni kural' })).toBeDisabled()
  })
})

describe('rule form', () => {
  async function openForm(overrides: Replies = {}) {
    const result = open([], overrides)
    await screen.findByText('Henüz tekrarlayan işlem yok')
    await press('Yeni kural')
    return result
  }
  const fill = async (label: string, value: string) => {
    await userEvent.clear(field(label))
    if (value) {
      await userEvent.type(field(label), value)
    }
  }
  const startHint = () => field('Başlangıç tarihi').getAttribute('aria-describedby')
  const hintText = () =>
    startHint() ? document.getElementById(startHint()!.split(' ')[0])!.textContent : ''

  it('creates a rule with values in API form', async () => {
    const { api, replies } = await openForm({ 'POST /recurring': [201, rent] })

    await userEvent.type(field('Tutar'), '1.500')
    await userEvent.type(field('Açıklama'), ' Örnek kira ')
    await userEvent.selectOptions(field('Kategori'), 'Kira')
    await userEvent.selectOptions(field('Sıklık'), 'Yıllık')
    await fill('Aralık', '2')
    await fill('Başlangıç tarihi', '2099-01-15')
    await fill('Bitiş tarihi (isteğe bağlı)', '2100-12-31')
    replies['GET /recurring'] = [200, [rent]]
    await press('Kaydet', dialog())

    expect(await screen.findByText('Kural eklendi.')).toBeInTheDocument()
    expect(await card('Örnek kira')).toBeInTheDocument()
    expect(api.sent('POST', '/recurring')).toEqual([
      {
        accountId: 1,
        categoryId: 10,
        type: 'EXPENSE',
        amount: '1500',
        description: 'Örnek kira',
        frequency: 'YEARLY',
        interval: 2,
        startDate: '2099-01-15',
        endDate: '2100-12-31',
      },
    ])
  })

  it('does not offer archived accounts', async () => {
    await openForm()

    expect(within(field('Hesap')).getByRole('option', { name: /Eski hesap/ })).toBeDisabled()
    expect(field('Hesap')).toHaveValue('1')
  })

  it('validates amount, interval and dates before sending', async () => {
    const { api } = await openForm()
    await userEvent.type(field('Tutar'), '-5')
    await fill('Aralık', '0')
    await fill('Başlangıç tarihi', '2099-02-01')
    await fill('Bitiş tarihi (isteğe bağlı)', '2099-01-01')

    await press('Kaydet', dialog())

    expect(dialog()).toHaveTextContent('Sıfırdan büyük bir tutar yaz')
    expect(dialog()).toHaveTextContent('1 ile 365 arasında')
    expect(dialog()).toHaveTextContent('Bitiş tarihi başlangıçtan önce olamaz.')
    expect(api.sent('POST', '/recurring')).toEqual([])

    await fill('Aralık', '366')
    await fill('Başlangıç tarihi', '1999-01-01')
    await press('Kaydet', dialog())
    expect(dialog()).toHaveTextContent('1 ile 365 arasında')
    expect(dialog()).toHaveTextContent('2000 ile 2100 arasında')
  })

  it('explains month ends for the 29th to the 31st only where it applies', async () => {
    await openForm()
    const monthEnd = 'ay sonunda en son güne ayarlanır'

    for (const day of ['29', '30', '31']) {
      await fill('Başlangıç tarihi', `2099-01-${day}`)
      expect(hintText()).toContain(monthEnd)
    }
    await fill('Başlangıç tarihi', '2099-01-28')
    expect(hintText()).not.toContain(monthEnd)

    await fill('Başlangıç tarihi', '2099-01-31')
    await userEvent.selectOptions(field('Sıklık'), 'Haftalık')
    expect(hintText()).not.toContain(monthEnd)
  })

  it('warns that a past start creates the dates in between', async () => {
    await openForm()

    await fill('Başlangıç tarihi', '2020-01-15')
    expect(hintText()).toContain('aradaki tarihler için de işlem oluşturulur')

    await fill('Başlangıç tarihi', '2099-01-15')
    expect(hintText()).not.toContain('aradaki tarihler')
  })

  it('explains an account archived meanwhile', async () => {
    await openForm({ 'POST /recurring': [409, { code: 'ACCOUNT_ARCHIVED' }] })
    await userEvent.type(field('Tutar'), '5')

    await press('Kaydet', dialog())

    expect(await within(dialog()).findByRole('alert')).toHaveTextContent('Bu hesap arşivlenmiş')
  })

  it('edits without touching whether the rule is paused', async () => {
    const paused = { ...rent, active: false }
    const { api } = open([paused], { 'PUT /recurring/100': [200, paused] })
    await card('Örnek kira')

    await press('Örnek kira: Düzenle')
    expect(field('Tutar')).toHaveValue('1500,00')
    await press('Kaydet', dialog())

    await screen.findByText('Kural güncellendi.')
    const [sent] = api.sent('PUT', '/recurring/100') as object[]
    expect(sent).toMatchObject({ amount: '1500.00', startDate: '2026-01-31', interval: 1 })
    expect(sent).not.toHaveProperty('active')
  })
})

describe('pause, resume and delete', () => {
  it('pauses and resumes by sending the whole rule', async () => {
    const { api, replies } = open([rent], {
      'PUT /recurring/100': (body) => [200, { ...rent, ...(body as object) }],
    })
    await card('Örnek kira')

    replies['GET /recurring'] = [200, [{ ...rent, active: false }]]
    await press('Örnek kira: Duraklat')
    expect(await screen.findByText('Kural duraklatıldı.')).toBeInTheDocument()

    replies['GET /recurring'] = [200, [rent]]
    await userEvent.click(await screen.findByRole('button', { name: 'Örnek kira: Devam ettir' }))
    expect(await screen.findByText(/Kural devam ediyor/)).toBeInTheDocument()

    expect(api.sent('PUT', '/recurring/100')).toMatchObject([
      { active: false, amount: '1500.00', accountId: 1 },
      { active: true },
    ])
  })

  it('deletes after confirmation and removes the card', async () => {
    const { api, replies } = open([rent, salary], { 'DELETE /recurring/100': [204] })
    await card('Örnek kira')

    await press('Örnek kira: Sil')
    expect(dialog()).toHaveTextContent('Daha önce oluşturduğu işlemler silinmez.')
    expect(api.sent('DELETE', '/recurring/100')).toEqual([])
    replies['GET /recurring'] = [200, [salary]]
    await press('Sil', dialog())

    expect(await screen.findByText('Kural silindi.')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('listitem', { name: 'Örnek kira' })).toBeNull())
  })
})

describe('run now', () => {
  const due = { ...rent, nextRunDate: '2020-01-31' }

  it('reports how many were created and links to them', async () => {
    const { api } = open([due], {
      'POST /recurring/100/run': [200, { created: 3, nextRunDate: '2099-01-31' }],
    })
    await card('Örnek kira')

    await press('Örnek kira: Şimdi çalıştır')

    expect(await screen.findByText(/3 işlem oluşturuldu\./)).toBeInTheDocument()
    const link = screen.getByRole('link', { name: 'Örnek kira: oluşturulan işlemleri gör' })
    expect(link).toHaveAttribute(
      'href',
      `/transactions?from=2020-01-31&to=${today()}&account=1&type=EXPENSE&q=%C3%96rnek+kira`,
    )
    expect(api.sent('POST', '/recurring/100/run')).toHaveLength(1)
  })

  it('says when nothing is due, without a link', async () => {
    open([due], { 'POST /recurring/100/run': [200, { created: 0, nextRunDate: '2099-01-31' }] })
    await card('Örnek kira')

    await press('Örnek kira: Şimdi çalıştır')

    expect(await screen.findByText('Vadesi gelen işlem yok.')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /oluşturulan işlemleri gör/ })).toBeNull()
  })

  it.each([
    ['RULE_PAUSED', 'Kural duraklatılmış.'],
    ['ACCOUNT_ARCHIVED', 'Bu hesap arşivlenmiş'],
  ])('explains %s', async (code, message) => {
    open([due], { 'POST /recurring/100/run': [409, { code }] })
    await card('Örnek kira')

    await press('Örnek kira: Şimdi çalıştır')

    expect(await screen.findByRole('alert')).toHaveTextContent(message)
  })
})

describe('rule dates', () => {
  it('knows which rules move to the month end', () => {
    expect(movesToMonthEnd('MONTHLY', '2026-01-29')).toBe(true)
    expect(movesToMonthEnd('MONTHLY', '2026-01-28')).toBe(false)
    expect(movesToMonthEnd('YEARLY', '2028-02-29')).toBe(true)
    expect(movesToMonthEnd('YEARLY', '2026-01-31')).toBe(false)
    expect(movesToMonthEnd('DAILY', '2026-01-31')).toBe(false)
  })

  it('leaves the search out of the link without a description', () => {
    const link = createdTransactionsLink({
      accountId: 4,
      type: 'INCOME',
      description: null,
      from: '2026-01-01',
      to: '2026-02-01',
    })

    expect(link).toBe('/transactions?from=2026-01-01&to=2026-02-01&account=4&type=INCOME')
  })
})
