import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pencil, Plus, Tags, Trash2 } from 'lucide-react'
import { PageHeader } from '../../components/ui/PageHeader'
import { Button } from '../../components/ui/Button'
import { IconButton } from '../../components/ui/IconButton'
import { CardSkeletons } from '../../components/ui/CardSkeletons'
import { Dialog } from '../../components/ui/Dialog'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { Tabs } from '../../components/ui/Tabs'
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
  const tree = categoryTree(categories.data ?? [], type)
  const action = dialog.content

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
          <IconButton
            icon={Plus}
            label={t('categories.addChildOf', { name: category.name })}
            tooltip={t('categories.addChild')}
            onClick={() => dialog.show({ kind: 'create', parentId: category.id })}
          />
        )}
        <IconButton
          icon={Pencil}
          label={t('categories.editOf', { name: category.name })}
          tooltip={t('common.edit')}
          onClick={() => dialog.show({ kind: 'edit', category })}
        />
        <IconButton
          icon={Trash2}
          danger
          label={t('categories.deleteOf', { name: category.name })}
          tooltip={t('common.delete')}
          onClick={() => dialog.show({ kind: 'delete', category })}
        />
      </div>
    </div>
  )

  return (
    <>
      <PageHeader
        title={t('categories.title')}
        description={t('categories.description')}
        action={
          <Button onClick={() => dialog.show({ kind: 'create' })}>
            <Plus size={18} aria-hidden="true" />
            {t('categories.new')}
          </Button>
        }
      />

      <Tabs
        label={t('categories.typeTabs')}
        tabs={tabs.map((tab) => ({ value: tab.type, label: t(tab.label) }))}
        selected={type}
        onSelect={setType}
      >
        {categories.isPending && <CardSkeletons />}
        {categories.isError && (
          <ErrorState error={categories.error} onRetry={() => void categories.refetch()} />
        )}
        {categories.data && tree.length === 0 && (
          <div className="card card--static">
            <EmptyState icon={Tags} title={t('categories.empty')}>
              {t('categories.emptyHint')}
            </EmptyState>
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
      </Tabs>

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
