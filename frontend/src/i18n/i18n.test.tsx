import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { renderSignedIn } from '../test/renderApp'
import i18n, { setLanguage } from '.'
import { en } from './en'
import { tr } from './tr'

const wallet = {
  id: 1,
  name: 'Wallet',
  type: 'CASH',
  currency: 'USD',
  openingBalance: '1234.50',
  archived: false,
}

function openAccounts() {
  return renderSignedIn('/accounts', {
    'GET /accounts': [200, [wallet]],
    'GET /accounts/1/balance': [200, { balance: '1234.50' }],
    'DELETE /accounts/1': [409, { code: 'ACCOUNT_HAS_TRANSACTIONS' }],
  })
}

/** Letters that only Turkish uses; none of the test data contains them. */
const turkishLetters = /[çğışÇĞİŞ]/

beforeEach(() => localStorage.clear())

describe('interface language', () => {
  it('is Turkish by default and switches everything, remembering the choice', async () => {
    openAccounts()
    expect(await screen.findByRole('heading', { name: 'Hesaplar' })).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('tr')

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Dil' }), 'English')

    expect(screen.getByRole('heading', { name: 'Accounts' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'New account' })).toBeInTheDocument()
    expect(await screen.findByText('+$1,234.50')).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('en')
    expect(document.title).toBe('Finance Tracker')
    expect(localStorage.getItem('language')).toBe('en')
  })

  it('shows the blocked delete message in English only', async () => {
    setLanguage('en')
    openAccounts()
    const card = await screen.findByRole('listitem', { name: 'Wallet' })
    await userEvent.click(within(card).getByRole('button', { name: 'Delete' }))

    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }),
    )

    const alert = await within(screen.getByRole('dialog')).findByRole('alert')
    expect(alert).toHaveTextContent('has transactions, so it cannot be deleted')
    expect(alert.textContent).not.toMatch(turkishLetters)
  })

  it('translates a validation error that is already on screen', async () => {
    openAccounts()
    await userEvent.click(await screen.findByRole('button', { name: 'Yeni hesap' }))
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Kaydet' }),
    )
    expect(screen.getByText('Hesaba bir ad ver.')).toBeInTheDocument()

    setLanguage('en')

    expect(await screen.findByText('Give the account a name.')).toBeInTheDocument()
  })

  it('uses the interface language for default categories unless one is chosen', async () => {
    setLanguage('en')
    openAccounts()
    await userEvent.click(await screen.findByRole('button', { name: 'Log out' }))

    await userEvent.click(await screen.findByRole('link', { name: 'Sign up' }))

    expect(await screen.findByLabelText('Category language')).toHaveValue('en')
  })
})

/** Flattens a dictionary to "key -> text". */
function entries(node: object, prefix = ''): [string, string][] {
  return Object.entries(node).flatMap(([key, value]) =>
    typeof value === 'string'
      ? [[prefix + key, value] as [string, string]]
      : entries(value as object, `${prefix}${key}.`),
  )
}

describe('dictionaries', () => {
  it('have the same keys and the same placeholders', () => {
    const shape = (dictionary: object) =>
      entries(dictionary).map(([key, text]) => [key, (text.match(/\{\{\w+\}\}/g) ?? []).sort()])

    expect(shape(en)).toEqual(shape(tr))
  })

  it('have no Turkish left in the English texts', () => {
    const leftovers = entries(en).filter(([, text]) => turkishLetters.test(text))

    expect(leftovers).toEqual([])
  })

  it('count correctly', () => {
    expect(i18n.t('transactions.pagination.total', { count: 1, lng: 'en' })).toBe('1 transaction')
    expect(i18n.t('transactions.pagination.total', { count: 2, lng: 'en' })).toBe('2 transactions')
  })
})

const sources = import.meta.glob(['../**/*.tsx', '!../**/*.test.tsx', '!../test/**'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

describe('components', () => {
  it('contain no hard-coded interface text', () => {
    const offenders = Object.entries(sources).flatMap(([file, code]) => {
      const withoutComments = code.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')
      // Text between JSX tags, literal user-facing attributes, or Turkish letters anywhere
      const found = [
        ...withoutComments.matchAll(
          /<[A-Za-z][^<>]*>\s*([A-Za-zÇĞİÖŞÜçğıöşü][^<>{}()=;]*?)\s*<\//g,
        ),
        ...withoutComments.matchAll(
          /\b(?:label|title|placeholder|hint|aria-label|confirmLabel)="([^"]+)"/g,
        ),
        ...withoutComments.matchAll(new RegExp(`.*${turkishLetters.source}.*`, 'g')),
      ]
      return found.map((match) => `${file}: ${match[1] ?? match[0].trim()}`)
    })

    expect(Object.keys(sources).length).toBeGreaterThan(20)
    expect(offenders).toEqual([])
  })
})
