import { useQuery } from '@tanstack/react-query'
import { useRef, useState, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../components/ui/Button'
import { CardSkeletons } from '../../components/ui/CardSkeletons'
import { Dialog } from '../../components/ui/Dialog'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { useDialogState } from '../../components/ui/useDialogState'
import { categoryKeys, listCategories, type Category, type CategoryType } from './categoriesApi'
import { CategoryForm } from './CategoryForm'
import { DeleteCategory } from './DeleteCategory'
import { categoryTree } from './tree'

const tabs = [
  { type: 'EXPENSE', label: 'categories.expense' },
  { type: 'INCOME', label: 'categories.income' },
] as const

type Action =
  { kind: 'create'; parentId?: number } | { kind: 'edit' | 'delete'; category: Category }

const titles = {
  create: 'categories.new',
  edit: 'categories.editTitle',
  delete: 'categories.deleteTitle',
} as const

export function CategoriesPage() {
  const { t } = useTranslation()
  const categories = useQuery({ queryKey: categoryKeys.all, queryFn: listCategories })
  const [type, setType] = useState<CategoryType>('EXPENSE')
  const dialog = useDialogState<Action>()
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  const tree = categoryTree(categories.data ?? [], type)
  const action = dialog.content

  function onTabKey(event: KeyboardEvent) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      const next = type === 'EXPENSE' ? 'INCOME' : 'EXPENSE'
      setType(next)
      tabRefs.current[next]?.focus()
    }
  }

  const row = (category: Category, canHaveChildren: boolean) => (
    <div className="category-row">
      <span
        className="dot"
        style={{ background: category.color ?? 'transparent' }}
        aria-hidden="true"
      />
      <span className="category-row__name">{category.name}</span>
      <div className="actions">
        {canHaveChildren && (
          <Button
            variant="secondary"
            aria-label={t('categories.addChildOf', { name: category.name })}
            onClick={() => dialog.show({ kind: 'create', parentId: category.id })}
          >
            {t('categories.addChild')}
          </Button>
        )}
        <Button
          variant="secondary"
          aria-label={t('categories.editOf', { name: category.name })}
          onClick={() => dialog.show({ kind: 'edit', category })}
        >
          {t('common.edit')}
        </Button>
        <Button
          variant="danger"
          aria-label={t('categories.deleteOf', { name: category.name })}
          onClick={() => dialog.show({ kind: 'delete', category })}
        >
          {t('common.delete')}
        </Button>
      </div>
    </div>
  )

  return (
    <>
      <div className="page-header">
        <h1>{t('categories.title')}</h1>
        <Button onClick={() => dialog.show({ kind: 'create' })}>{t('categories.new')}</Button>
      </div>

      <div
        className="tabs"
        role="tablist"
        aria-label={t('categories.typeTabs')}
        onKeyDown={onTabKey}
      >
        {tabs.map((tab) => (
          <button
            key={tab.type}
            ref={(element) => {
              tabRefs.current[tab.type] = element
            }}
            type="button"
            role="tab"
            id={`tab-${tab.type}`}
            aria-selected={type === tab.type}
            aria-controls="category-panel"
            tabIndex={type === tab.type ? 0 : -1}
            onClick={() => setType(tab.type)}
          >
            {t(tab.label)}
          </button>
        ))}
      </div>

      <div role="tabpanel" id="category-panel" aria-labelledby={`tab-${type}`}>
        {categories.isPending && <CardSkeletons />}
        {categories.isError && (
          <ErrorState error={categories.error} onRetry={() => void categories.refetch()} />
        )}
        {categories.data && tree.length === 0 && (
          <div className="card card--static">
            <EmptyState title={t('categories.empty')}>{t('categories.emptyHint')}</EmptyState>
          </div>
        )}
        {tree.length > 0 && (
          <ul className="category-list">
            {tree.map((node) => (
              <li key={node.id} className="card" aria-label={node.name}>
                {row(node, true)}
                {node.children.length > 0 && (
                  <ul>
                    {node.children.map((child) => (
                      <li key={child.id}>{row(child, false)}</li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <Dialog
        open={dialog.open}
        title={action ? t(titles[action.kind]) : ''}
        onClose={dialog.close}
      >
        {action && (
          <div key={dialog.key}>
            {action.kind === 'delete' ? (
              <DeleteCategory category={action.category} onDone={dialog.close} />
            ) : (
              <CategoryForm
                type={type}
                tree={tree}
                category={action.kind === 'edit' ? action.category : undefined}
                parentId={action.kind === 'create' ? action.parentId : undefined}
                onDone={dialog.close}
              />
            )}
          </div>
        )}
      </Dialog>
    </>
  )
}
