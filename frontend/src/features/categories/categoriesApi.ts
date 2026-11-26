import { api } from '../../api/api'

export type CategoryType = 'INCOME' | 'EXPENSE'

export interface Category {
  id: number
  name: string
  type: CategoryType
  parentId: number | null
  color: string | null
}

export interface CategoryValues {
  name: string
  parentId: number | null
  color: string | null
}

export const categoryKeys = { all: ['categories'] as const }

export const listCategories = () => api<Category[]>('/categories')

export const createCategory = (category: CategoryValues & { type: CategoryType }) =>
  api<Category>('/categories', { method: 'POST', body: category })

export const updateCategory = (id: number, values: CategoryValues) =>
  api<Category>(`/categories/${id}`, { method: 'PUT', body: values })

export const deleteCategory = (id: number) => api<void>(`/categories/${id}`, { method: 'DELETE' })
