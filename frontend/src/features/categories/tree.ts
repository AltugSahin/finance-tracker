import { compareNames } from '../../lib/compareNames'
import type { Category, CategoryType } from './categoriesApi'

export interface CategoryNode extends Category {
  children: Category[]
}

/** Top-level categories of one type with their subcategories, in Turkish alphabetical order. */
export function categoryTree(categories: Category[], type: CategoryType): CategoryNode[] {
  const ofType = categories.filter((category) => category.type === type).sort(compareNames)
  return ofType
    .filter((category) => category.parentId === null)
    .map((parent) => ({
      ...parent,
      children: ofType.filter((category) => category.parentId === parent.id),
    }))
}
