import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { renderSignedIn, type Replies } from '../../test/renderApp'
import type { Account } from './accountsApi'

const wallet: Account = {
  id: 1,
  name: 'Şahsi cüzdan',
  type: 'CASH',
  currency: 'TRY',
  openingBalance: '100.00',
  archived: false,
}
const dollars: Account = { ...wallet, id: 2, name: 'Dolar', type: 'BANK', currency: 'USD' }
const old: Account = { ...wallet, id: 3, name: 'Eski kart', type: 'CREDIT_CARD', archived: true }

const balances: Replies = {
  'GET /accounts/1/balance': [200, { balance: '1250.50' }],
  'GET /accounts/2/balance': [200, { balance: '-20.00' }],
  'GET /accounts/3/balance': [200, { balance: '0.00' }],
}

function open(accounts: Account[], replies: Replies = {}) {
  return renderSignedIn('/accounts', {
    'GET /accounts': [200, accounts],
    ...balances,
    ...replies,
  })
}

const card = (name: string) => screen.findByRole('listitem', { name })
const dialog = () => screen.getByRole('dialog')
const click = (scope: HTMLElement, name: string) =>
  userEvent.click(within(scope).getByRole('button', { name }))

beforeEach(() => localStorage.clear())

/** Card actions are icons: each needs a name, a tooltip and a hidden picture. */
describe('card actions', () => {
  it('are named icon buttons', async () => {
    open([wallet])
    const item = await card('Şahsi cüzdan')

    for (const name of ['Düzenle', 'Arşivle', 'Sil']) {
      const button = within(item).getByRole('button', { name })
      expect(button).toHaveAttribute('data-tooltip', name)
      expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    }
  })
})

describe('account list', () => {
  it('shows balance, currency and type, with archived accounts apart', async () => {
    open([wallet, old, dollars])

    const walletCard = await card('Şahsi cüzdan')
    expect(await within(walletCard).findByText(/\+₺1\.250,50/)).toBeInTheDocument()
    expect(within(walletCard).getByText('TRY')).toBeInTheDocument()
    expect(within(walletCard).getByText('Nakit')).toBeInTheDocument()
    expect(await within(await card('Dolar')).findByText(/−\$20,00/)).toBeInTheDocument()

    const names = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
    expect(names).toEqual(['Dolar', 'Şahsi cüzdan', 'Eski kart'])
    expect(screen.getByRole('heading', { name: 'Arşivlenen hesaplar' })).toBeInTheDocument()
  })

  it('shows a skeleton while loading, then an empty state', async () => {
    open([])

    expect(screen.queryByText('Henüz hesabın yok')).not.toBeInTheDocument()
    expect(await screen.findByText('Henüz hesabın yok')).toBeInTheDocument()
  })

  it('offers a retry when loading fails', async () => {
    const { replies } = open([], { 'GET /accounts': [400] })
    const retry = await screen.findByRole('button', { name: 'Tekrar dene' })

    expect(screen.getByRole('heading', { name: 'Veriler yüklenemedi' })).toBeInTheDocument()
    replies['GET /accounts'] = [200, []]
    await userEvent.click(retry)

    expect(await screen.findByText('Henüz hesabın yok')).toBeInTheDocument()
  })
})

describe('account dialogs', () => {
  it('creates an account, sending the amount in API form', async () => {
    const { api } = open([], { 'POST /accounts': [201, wallet] })

    await userEvent.click(await screen.findByRole('button', { name: 'Yeni hesap' }))
    await userEvent.type(within(dialog()).getByLabelText('Hesap adı'), ' Birikim ')
    await userEvent.selectOptions(within(dialog()).getByLabelText('Tür'), 'Birikim')
    await userEvent.selectOptions(within(dialog()).getByLabelText('Para birimi'), 'EUR')
    await userEvent.type(within(dialog()).getByLabelText('Açılış bakiyesi'), '1.234,5')
    await click(dialog(), 'Kaydet')

    expect(await screen.findByText('Hesap oluşturuldu.')).toBeInTheDocument()
    expect(api.sent('POST', '/accounts')).toEqual([
      { name: 'Birikim', type: 'SAVINGS', currency: 'EUR', openingBalance: '1234.5' },
    ])
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('validates the name and the amount, and reports a taken name', async () => {
    const { api } = open([], { 'POST /accounts': [409, { detail: 'exists' }] })
    await userEvent.click(await screen.findByRole('button', { name: 'Yeni hesap' }))
    await userEvent.type(within(dialog()).getByLabelText('Açılış bakiyesi'), '12.50')

    await click(dialog(), 'Kaydet')

    expect(screen.getByText('Hesaba bir ad ver.')).toBeInTheDocument()
    expect(screen.getByText('Tutarı 1.234,56 biçiminde yaz.')).toBeInTheDocument()
    expect(api.sent('POST', '/accounts')).toEqual([])

    await userEvent.type(within(dialog()).getByLabelText('Hesap adı'), 'Banka')
    await userEvent.clear(within(dialog()).getByLabelText('Açılış bakiyesi'))
    await click(dialog(), 'Kaydet')

    expect(await screen.findByText('Bu adda bir hesabın zaten var.')).toBeInTheDocument()
  })

  it('edits without changing the currency', async () => {
    const { api } = open([wallet], { 'PUT /accounts/1': [200, wallet] })
    await click(await card('Şahsi cüzdan'), 'Düzenle')

    expect(within(dialog()).getByLabelText('Para birimi')).toBeDisabled()
    expect(within(dialog()).getByLabelText('Açılış bakiyesi')).toHaveValue('100,00')
    await click(dialog(), 'Kaydet')

    await screen.findByText('Hesap güncellendi.')
    expect(api.sent('PUT', '/accounts/1')).toEqual([
      { name: 'Şahsi cüzdan', type: 'CASH', openingBalance: '100.00', archived: false },
    ])
  })

  it('archives after confirmation, and can bring an account back', async () => {
    const { api } = open([wallet, old], {
      'PUT /accounts/1': [200, wallet],
      'PUT /accounts/3': [200, old],
    })

    await click(await card('Şahsi cüzdan'), 'Arşivle')
    await click(dialog(), 'Arşivle')
    await screen.findByText('Hesap arşivlendi.')
    await click(await card('Eski kart'), 'Arşivden çıkar')
    await click(dialog(), 'Arşivden çıkar')
    await screen.findByText('Hesap arşivden çıkarıldı.')

    expect(api.sent('PUT', '/accounts/1')).toMatchObject([{ archived: true }])
    expect(api.sent('PUT', '/accounts/3')).toMatchObject([{ archived: false }])
  })

  it('deletes after confirmation', async () => {
    const { api } = open([wallet], { 'DELETE /accounts/1': [204] })

    await click(await card('Şahsi cüzdan'), 'Sil')
    await click(dialog(), 'Sil')

    expect(await screen.findByText('Hesap silindi.')).toBeInTheDocument()
    expect(api.sent('DELETE', '/accounts/1')).toHaveLength(1)
  })

  it('explains a blocked delete in the interface language and offers archiving', async () => {
    const { api } = open([wallet], {
      'DELETE /accounts/1': [409, { code: 'ACCOUNT_HAS_TRANSACTIONS' }],
      'PUT /accounts/1': [200, wallet],
    })
    await click(await card('Şahsi cüzdan'), 'Sil')

    await click(dialog(), 'Sil')

    const alert = await within(dialog()).findByRole('alert')
    expect(alert).toHaveTextContent('işlem kayıtları olduğu için silinemez')
    expect(alert).toHaveTextContent('arşivleyebilirsin')
    expect(alert).not.toHaveTextContent('cannot be deleted')

    await click(dialog(), 'Arşivle')
    expect(dialog()).toHaveAccessibleName('Hesabı arşivle')
    await click(dialog(), 'Arşivle')

    await screen.findByText('Hesap arşivlendi.')
    await waitFor(() => expect(api.sent('PUT', '/accounts/1')).toMatchObject([{ archived: true }]))
  })
})
