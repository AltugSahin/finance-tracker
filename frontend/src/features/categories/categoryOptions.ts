import type { Category, CategoryType } from './categoriesApi'
import { categoryTree } from './tree'

// Non-breaking spaces: browsers collapse ordinary ones inside options
const INDENT = String.fromCharCode(160).repeat(3)

/** Categories of a type as select options, subcategories indented under their parent. */
export function categoryOptions(categories: Category[], type: CategoryType) {
  return categoryTree(categories, type).flatMap((parent) => [
    { id: parent.id, label: parent.name },
    ...parent.children.map((child) => ({ id: child.id, label: `${INDENT}${child.name}` })),
  ])
}
