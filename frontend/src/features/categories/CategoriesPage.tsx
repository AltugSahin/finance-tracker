import { useQuery } from '@tanstack/react-query'
import { useRef, useState, type KeyboardEvent } from 'react'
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

const tabs: { type: CategoryType; label: string }[] = [
  { type: 'EXPENSE', label: 'Gider' },
  { type: 'INCOME', label: 'Gelir' },
]

type Action =
  { kind: 'create'; parentId?: number } | { kind: 'edit' | 'delete'; category: Category }

const titles = { create: 'Yeni kategori', edit: 'Kategoriyi düzenle', delete: 'Kategoriyi sil' }

export function CategoriesPage() {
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
            aria-label={`${category.name}: alt kategori ekle`}
            onClick={() => dialog.show({ kind: 'create', parentId: category.id })}
          >
            Alt ekle
          </Button>
        )}
        <Button
          variant="secondary"
          aria-label={`${category.name}: düzenle`}
          onClick={() => dialog.show({ kind: 'edit', category })}
        >
          Düzenle
        </Button>
        <Button
          variant="danger"
          aria-label={`${category.name}: sil`}
          onClick={() => dialog.show({ kind: 'delete', category })}
        >
          Sil
        </Button>
      </div>
    </div>
  )

  return (
    <>
      <div className="page-header">
        <h1>Kategoriler</h1>
        <Button onClick={() => dialog.show({ kind: 'create' })}>Yeni kategori</Button>
      </div>

      <div className="tabs" role="tablist" aria-label="Kategori türü" onKeyDown={onTabKey}>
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
            {tab.label}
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
            <EmptyState title="Bu türde kategori yok">"Yeni kategori" ile ilkini ekle.</EmptyState>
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

      <Dialog open={dialog.open} title={action ? titles[action.kind] : ''} onClose={dialog.close}>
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
