import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { renderSignedIn, type Replies } from '../../test/renderApp'
import type { Category } from './categoriesApi'

const make = (
  id: number,
  name: string,
  type: Category['type'] = 'EXPENSE',
  parentId: number | null = null,
): Category => ({ id, name, type, parentId, color: '#1565c0' })

const categories = [
  make(1, 'Ulaşım'),
  make(2, 'Çocuk'),
  make(3, 'Isınma'),
  make(4, 'İnternet'),
  make(5, 'Cep'),
  make(6, 'Yakıt', 'EXPENSE', 1),
  make(7, 'Şehir içi', 'EXPENSE', 1),
  make(8, 'Servis', 'EXPENSE', 1),
  make(9, 'Maaş', 'INCOME'),
]

function open(list: Category[] = categories, replies: Replies = {}) {
  return renderSignedIn('/categories', { 'GET /categories': [200, list], ...replies })
}

const dialog = () => screen.getByRole('dialog')
const press = (name: string) => userEvent.click(screen.getByRole('button', { name }))

beforeEach(() => localStorage.clear())

describe('category list', () => {
  it('shows expenses first, in Turkish alphabetical order with subcategories nested', async () => {
    open()
    await screen.findByRole('listitem', { name: 'Ulaşım' })

    const top = screen.getAllByRole('listitem').filter((item) => item.hasAttribute('aria-label'))
    expect(top.map((item) => item.getAttribute('aria-label'))).toEqual([
      'Cep',
      'Çocuk',
      'Isınma',
      'İnternet',
      'Ulaşım',
    ])
    const transport = screen.getByRole('listitem', { name: 'Ulaşım' })
    const children = within(transport).getAllByRole('listitem')
    expect(children.map((item) => item.querySelector('.category-row__name')!.textContent)).toEqual([
      'Servis',
      'Şehir içi',
      'Yakıt',
    ])
    expect(screen.queryByText('Maaş')).not.toBeInTheDocument()
  })

  it('switches between the expense and income tabs, also with the keyboard', async () => {
    open()
    await screen.findByText('Cep')

    await userEvent.click(screen.getByRole('tab', { name: 'Gelir' }))
    expect(screen.getByText('Maaş')).toBeInTheDocument()
    expect(screen.queryByText('Cep')).not.toBeInTheDocument()

    await userEvent.keyboard('{ArrowLeft}')
    expect(screen.getByRole('tab', { name: 'Gider' })).toHaveFocus()
    expect(screen.getByText('Cep')).toBeInTheDocument()
  })

  it('has an empty state and an error state', async () => {
    const { replies } = open([], { 'GET /categories': [400] })
    const retry = await screen.findByRole('button', { name: 'Tekrar dene' })

    replies['GET /categories'] = [200, []]
    await userEvent.click(retry)

    expect(await screen.findByText('Bu türde kategori yok')).toBeInTheDocument()
  })
})

describe('category dialogs', () => {
  it('adds a subcategory with a chosen colour', async () => {
    const { api } = open(categories, { 'POST /categories': [201, make(10, 'Otopark')] })
    await screen.findByText('Cep')

    await press('Ulaşım: alt kategori ekle')
    expect(within(dialog()).getByLabelText('Üst kategori')).toHaveValue('1')
    await userEvent.type(within(dialog()).getByLabelText('Kategori adı'), 'Otopark')
    await userEvent.click(within(dialog()).getByRole('radio', { name: 'Turuncu' }))
    await userEvent.click(within(dialog()).getByRole('button', { name: 'Kaydet' }))

    expect(await screen.findByText('Kategori oluşturuldu.')).toBeInTheDocument()
    expect(api.sent('POST', '/categories')).toEqual([
      { name: 'Otopark', parentId: 1, color: '#ef6c00', type: 'EXPENSE' },
    ])
  })

  it('does not let a category with subcategories move, nor offer subcategories as parents', async () => {
    open()
    await screen.findByText('Cep')

    await press('Ulaşım: düzenle')

    const parent = within(dialog()).getByLabelText('Üst kategori')
    expect(parent).toBeDisabled()
    expect(within(parent).queryByRole('option', { name: 'Yakıt' })).not.toBeInTheDocument()
    expect(within(parent).queryByRole('option', { name: 'Ulaşım' })).not.toBeInTheDocument()
  })

  it('saves an edit and reports a taken name', async () => {
    const { api } = open(categories, { 'PUT /categories/5': [409, {}] })
    await screen.findByText('Cep')
    await press('Cep: düzenle')
    const name = within(dialog()).getByLabelText('Kategori adı')

    await userEvent.clear(name)
    await userEvent.type(name, 'Çocuk')
    await userEvent.click(within(dialog()).getByRole('button', { name: 'Kaydet' }))

    expect(await screen.findByText('Bu adda bir kategori zaten var.')).toBeInTheDocument()
    expect(api.sent('PUT', '/categories/5')).toEqual([
      { name: 'Çocuk', parentId: null, color: '#1565c0' },
    ])
  })

  it('explains why a category in use cannot be deleted', async () => {
    open(categories, { 'DELETE /categories/5': [409, {}] })
    await screen.findByText('Cep')
    await press('Cep: sil')

    await userEvent.click(within(dialog()).getByRole('button', { name: 'Sil' }))

    const alert = await within(dialog()).findByRole('alert')
    expect(alert).toHaveTextContent('kullanımda olduğu için silinemez')
    expect(alert).toHaveTextContent('in use, so it cannot be deleted')
  })

  it('deletes an unused category', async () => {
    const { api } = open(categories, { 'DELETE /categories/5': [204] })
    await screen.findByText('Cep')
    await press('Cep: sil')

    await userEvent.click(within(dialog()).getByRole('button', { name: 'Sil' }))

    expect(await screen.findByText('Kategori silindi.')).toBeInTheDocument()
    expect(api.sent('DELETE', '/categories/5')).toHaveLength(1)
  })
})
