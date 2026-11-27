import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { setLanguage } from '../../i18n'
import { renderSignedIn, type Replies } from '../../test/renderApp'
import { PAGE_OF_ROWS } from './PreviewStep'
import { MAX_FILE_BYTES, type Preview, type PreviewRow } from './statementsApi'

// Every name and figure here is invented
const accounts = [
  {
    id: 1,
    name: 'Deneme cüzdanı',
    type: 'CASH',
    currency: 'TRY',
    openingBalance: '0',
    archived: false,
  },
  { id: 2, name: 'Eski hesap', type: 'BANK', currency: 'TRY', openingBalance: '0', archived: true },
]

const row = (line: number, extra: Partial<PreviewRow> = {}): PreviewRow => ({
  row: line,
  date: '2026-11-03',
  type: 'EXPENSE',
  amount: '45.00',
  description: `Örnek satır ${line}`,
  duplicate: false,
  ...extra,
})

const preview: Preview = {
  newCount: 2,
  duplicateCount: 1,
  rows: [row(2), row(3, { duplicate: true }), row(5, { type: 'INCOME', amount: '12500.00' })],
  errors: [{ row: 4, code: 'INVALID_DATE' }],
}

const batch = {
  id: 7,
  accountId: 1,
  fileName: 'ornek-eski.csv',
  profile: 'generic-tr',
  rowCount: 3,
  imported: 3,
  skipped: 0,
  createdAt: '2026-11-01T09:30:00Z',
}

function open(overrides: Replies = {}) {
  return renderSignedIn('/import', {
    'GET /accounts': [200, accounts],
    'GET /imports/profiles': [200, ['generic-en', 'generic-tr']],
    'GET /imports': [200, []],
    'POST /imports/preview': [200, preview],
    'POST /imports/commit': [200, { batchId: 9, imported: 2, skipped: 1, errors: preview.errors }],
    ...overrides,
  })
}

const csv = (name = 'ornek.csv', content = 'Tarih;Açıklama;Tutar\n03.11.2026;Örnek;-45,00\n') =>
  new File([content], name, { type: 'text/csv' })

const input = () => screen.findByLabelText('Dosya seç')
const press = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }))
const currentStep = () => document.querySelector('[aria-current="step"]')!.textContent

async function chooseAndPreview(file = csv()) {
  await userEvent.upload(await input(), file)
  await screen.findByText(`Seçilen dosya: ${file.name}`)
  await press('Önizle')
}

beforeEach(() => localStorage.clear())

describe('choosing a file', () => {
  it('offers open accounts, both formats and sample files', async () => {
    open()
    await input()

    expect(currentStep()).toBe('1Dosya')
    const account = screen.getByLabelText('Hesap')
    expect(within(account).getAllByRole('option')).toHaveLength(1)
    expect(screen.getByLabelText('Dosya biçimi')).toHaveValue('generic-tr')
    expect(screen.getByRole('link', { name: 'Türkçe biçim örneği' })).toHaveAttribute(
      'href',
      '/samples/ornek-generic-tr.csv',
    )
    expect(await screen.findByText('Henüz içe aktarma yok.')).toBeInTheDocument()
  })

  it.each([
    [
      'a file that is too large',
      csv('big.csv', 'x'.repeat(MAX_FILE_BYTES + 1)),
      /2 MB sınırından büyük/,
    ],
    ['another kind of file', csv('statement.xlsx'), /CSV dosyası değil/],
    ['an empty file', csv('empty.csv', ''), /Dosya boş/],
  ])('refuses %s without uploading it', async (_, file, message) => {
    const { api } = open()
    const user = userEvent.setup({ applyAccept: false })

    await user.upload(await input(), file)

    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    await press('Önizle')
    expect(api.sent('POST', '/imports/preview')).toEqual([])
  })

  it('asks for a file before previewing', async () => {
    open()
    await input()

    await press('Önizle')

    expect(screen.getByRole('alert')).toHaveTextContent('Bir CSV dosyası seç.')
  })

  it('accepts one dropped file and refuses several', async () => {
    open()
    await input()
    const zone = screen.getByTestId('dropzone')

    fireEvent.dragOver(zone)
    expect(zone).toHaveClass('dropzone--active')
    fireEvent.drop(zone, { dataTransfer: { files: [csv('a.csv'), csv('b.csv')] } })
    expect(zone).not.toHaveClass('dropzone--active')
    expect(await screen.findByRole('alert')).toHaveTextContent('tek dosya')

    fireEvent.drop(zone, { dataTransfer: { files: [csv('birakilan.csv')] } })
    expect(await screen.findByText('Seçilen dosya: birakilan.csv')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it.each([
    [[400, { code: 'NO_HEADER_ROW' }], /sütun başlıkları bulunamadı/],
    [[400, { code: 'UNREADABLE_FILE' }], /CSV olarak okunamadı/],
    [[400, { code: 'TOO_MANY_ROWS' }], /5000 satırdan fazlası/],
    [[409, { code: 'ACCOUNT_ARCHIVED' }], /arşivlenmiş/],
    [[413, {}], /2 MB sınırından büyük/],
  ] as const)('explains the rejection %j', async (reply, message) => {
    open({ 'POST /imports/preview': [...reply] })

    await chooseAndPreview()

    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(currentStep()).toBe('1Dosya')
  })

  it('asks for an account first when none is open', async () => {
    open({ 'GET /accounts': [200, [accounts[1]]] })

    expect(await screen.findByText(/arşivlenmemiş bir hesabın olmalı/)).toBeInTheDocument()
    expect(screen.queryByLabelText('Dosya seç')).not.toBeInTheDocument()
  })

  it('offers a retry when loading fails', async () => {
    const { replies } = open({ 'GET /imports/profiles': [400] })
    const retry = await screen.findByRole('button', { name: 'Tekrar dene' })

    replies['GET /imports/profiles'] = [200, ['generic-tr']]
    await userEvent.click(retry)

    expect(await input()).toBeInTheDocument()
  })
})

describe('preview', () => {
  const bodyRows = () =>
    within(screen.getByRole('table', { name: 'Önizleme' }))
      .getAllByRole('row')
      .slice(1)

  it('marks new, skipped and broken rows in file order, with reasons', async () => {
    const { api } = open()

    await chooseAndPreview()
    await screen.findByRole('table', { name: 'Önizleme' })

    expect(currentStep()).toBe('2Önizleme')
    const rows = bodyRows()
    expect(rows.map((r) => r.className.split('--')[1])).toEqual([
      'new',
      'duplicate',
      'invalid',
      'new',
    ])
    expect(rows[0]).toHaveTextContent('Eklenecek')
    expect(rows[0]).toHaveTextContent('−₺45,00')
    expect(rows[1]).toHaveTextContent('Zaten bu hesapta')
    expect(rows[2]).toHaveTextContent('4HatalıTarih okunamadı')
    expect(rows[3]).toHaveTextContent('+₺12.500,00')

    const sent = api.sent('POST', '/imports/preview')[0] as FormData
    expect(sent.get('accountId')).toBe('1')
    expect(sent.get('profile')).toBe('generic-tr')
    expect((sent.get('file') as File).name).toBe('ornek.csv')
  })

  it('filters the rows by status', async () => {
    open()
    await chooseAndPreview()
    await screen.findByRole('table', { name: 'Önizleme' })

    await press('Hatalı 1')
    expect(bodyRows()).toHaveLength(1)
    await press('Atlanacak 1')
    expect(bodyRows()[0]).toHaveTextContent('Örnek satır 3')
    await press('Tümü 4')
    expect(bodyRows()).toHaveLength(4)
  })

  it('shows long files in steps', async () => {
    const many = Array.from({ length: PAGE_OF_ROWS + 5 }, (_, index) => row(index + 2))
    open({
      'POST /imports/preview': [
        200,
        { newCount: many.length, duplicateCount: 0, rows: many, errors: [] },
      ],
    })
    await chooseAndPreview()
    await screen.findByRole('table', { name: 'Önizleme' })
    expect(bodyRows()).toHaveLength(PAGE_OF_ROWS)

    await press('Daha fazla göster')

    expect(bodyRows()).toHaveLength(PAGE_OF_ROWS + 5)
  })

  it('does not allow confirming when nothing is new', async () => {
    open({
      'POST /imports/preview': [
        200,
        { newCount: 0, duplicateCount: 1, rows: [row(2, { duplicate: true })], errors: [] },
      ],
    })

    await chooseAndPreview()

    expect(await screen.findByText('Eklenecek yeni satır yok.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '0 işlemi içe aktar' })).toBeDisabled()
  })

  it('goes back keeping the file and the choices', async () => {
    open()
    await chooseAndPreview()

    await userEvent.click(await screen.findByRole('button', { name: 'Geri' }))

    expect(screen.getByText('Seçilen dosya: ornek.csv')).toBeInTheDocument()
    expect(screen.getByLabelText('Dosya biçimi')).toHaveValue('generic-tr')
  })

  it('explains row problems in English', async () => {
    setLanguage('en')
    open()
    await userEvent.upload(await screen.findByLabelText('Choose a file'), csv())
    await screen.findByText('Selected file: ornek.csv')
    expect(screen.getByLabelText('File format')).toHaveValue('generic-en')

    await press('Preview')

    expect(await screen.findByText(/The date could not be read/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Import 2 transactions' })).toBeEnabled()
  })
})

describe('confirming and undoing', () => {
  async function importFile(overrides: Replies = {}) {
    const result = open({ 'DELETE /imports/9': [204], ...overrides })
    await chooseAndPreview()
    await userEvent.click(await screen.findByRole('button', { name: '2 işlemi içe aktar' }))
    return result
  }

  it('commits the previewed file and summarises the result', async () => {
    const { api } = await importFile()

    expect(
      await screen.findByRole('heading', { name: 'İçe aktarma tamamlandı' }),
    ).toBeInTheDocument()
    expect(currentStep()).toBe('3Sonuç')
    expect(document.querySelector('.result')!.textContent).toBe('Eklenen2Atlanan1Hatalı1')
    expect(screen.getByRole('link', { name: 'İşlemleri gör' })).toHaveAttribute(
      'href',
      '/transactions?account=1',
    )

    const [previewed] = api.sent('POST', '/imports/preview') as FormData[]
    const [committed] = api.sent('POST', '/imports/commit') as FormData[]
    expect(committed.get('file')).toBe(previewed.get('file'))
    expect(committed.get('accountId')).toBe('1')
  })

  it('undoes the import after confirmation', async () => {
    const { api } = await importFile()
    await userEvent.click(await screen.findByRole('button', { name: 'Geri al' }))
    expect(screen.getByRole('dialog')).toHaveTextContent('sonradan düzenlediklerin de')
    expect(api.sent('DELETE', '/imports/9')).toEqual([])

    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Geri al' }),
    )

    expect(await screen.findByText('Bu içe aktarma geri alındı.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Geri al' })).not.toBeInTheDocument()
    expect(api.sent('DELETE', '/imports/9')).toHaveLength(1)
  })

  it('keeps the preview when committing fails', async () => {
    await importFile({ 'POST /imports/commit': [409, {}] })

    expect(await screen.findByRole('alert')).toHaveTextContent('aynı anda içe aktarılıyordu')
    expect(currentStep()).toBe('2Önizleme')
  })

  it('has nothing to undo when nothing was imported', async () => {
    await importFile({
      'POST /imports/commit': [200, { batchId: null, imported: 0, skipped: 3, errors: [] }],
    })

    expect(await screen.findByRole('heading', { name: 'Yeni işlem eklenmedi' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Geri al' })).not.toBeInTheDocument()
  })

  it('can undo a past import from the history', async () => {
    const { api, replies } = open({ 'GET /imports': [200, [batch]], 'DELETE /imports/7': [204] })
    const entry = await screen.findByRole('listitem', { name: 'ornek-eski.csv' })
    expect(entry).toHaveTextContent('3 eklendi, 0 atlandı')
    expect(entry).toHaveTextContent('Deneme cüzdanı')

    await press('ornek-eski.csv: geri al')
    replies['GET /imports'] = [200, []]
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Geri al' }),
    )

    expect(await screen.findByText('İçe aktarma geri alındı.')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByText('Henüz içe aktarma yok.')).toBeInTheDocument())
    expect(api.sent('DELETE', '/imports/7')).toHaveLength(1)
  })
})
