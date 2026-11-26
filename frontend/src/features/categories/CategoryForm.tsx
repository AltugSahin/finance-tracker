import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { ApiError } from '../../api/client'
import { Button } from '../../components/ui/Button'
import { SelectField, TextField } from '../../components/ui/Field'
import { useToast } from '../../components/ui/toastContext'
import { errorMessage } from '../../lib/errorMessage'
import {
  categoryKeys,
  createCategory,
  updateCategory,
  type Category,
  type CategoryType,
  type CategoryValues,
} from './categoriesApi'
import { swatches } from './swatches'
import type { CategoryNode } from './tree'

interface CategoryFormProps {
  type: CategoryType
  /** Top-level categories of this type, the possible parents. */
  tree: CategoryNode[]
  category?: Category
  parentId?: number
  onDone: () => void
}

export function CategoryForm({ type, tree, category, parentId, onDone }: CategoryFormProps) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [name, setName] = useState(category?.name ?? '')
  const [parent, setParent] = useState(String(category?.parentId ?? parentId ?? ''))
  const [color, setColor] = useState(category ? category.color : swatches[0].value)
  const [nameError, setNameError] = useState<string>()

  // Only one level of nesting: a category with subcategories stays at the top
  const hasChildren = tree.some((node) => node.id === category?.id && node.children.length > 0)

  const save = useMutation({
    mutationFn: (values: CategoryValues) =>
      category ? updateCategory(category.id, values) : createCategory({ ...values, type }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: categoryKeys.all })
      toast(category ? 'Kategori güncellendi.' : 'Kategori oluşturuldu.')
      onDone()
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        setNameError('Bu adda bir kategori zaten var.')
      }
    },
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    save.reset()
    if (!name.trim()) {
      setNameError('Kategoriye bir ad ver.')
      return
    }
    setNameError(undefined)
    save.mutate({ name: name.trim(), parentId: parent ? Number(parent) : null, color })
  }

  const conflict = save.error instanceof ApiError && save.error.status === 409
  const custom = color !== null && !swatches.some((swatch) => swatch.value === color)

  return (
    <form className="form" onSubmit={submit} noValidate>
      <TextField
        label="Kategori adı"
        maxLength={100}
        value={name}
        onChange={(event) => setName(event.target.value)}
        error={nameError}
      />
      <SelectField
        label="Üst kategori"
        hint={hasChildren ? 'Alt kategorisi olan bir kategori taşınamaz.' : undefined}
        disabled={hasChildren}
        value={parent}
        onChange={(event) => setParent(event.target.value)}
      >
        <option value="">Yok</option>
        {tree
          .filter((node) => node.id !== category?.id)
          .map((node) => (
            <option key={node.id} value={node.id}>
              {node.name}
            </option>
          ))}
      </SelectField>
      <fieldset className="swatches">
        <legend>Renk</legend>
        {swatches.map((swatch) => (
          <label key={swatch.value}>
            <input
              type="radio"
              name="color"
              className="visually-hidden"
              checked={color === swatch.value}
              onChange={() => setColor(swatch.value)}
            />
            <span className="swatch" style={{ background: swatch.value }} />
            <span className="visually-hidden">{swatch.label}</span>
          </label>
        ))}
        <input
          type="color"
          aria-label={custom ? 'Özel renk (seçili)' : 'Özel renk'}
          value={color ?? swatches[0].value}
          onChange={(event) => setColor(event.target.value)}
        />
      </fieldset>
      {save.error && !conflict && (
        <p role="alert" className="form__error">
          {errorMessage(save.error)}
        </p>
      )}
      <div className="actions actions--end">
        <Button variant="secondary" onClick={onDone}>
          Vazgeç
        </Button>
        <Button type="submit" disabled={save.isPending}>
          Kaydet
        </Button>
      </div>
    </form>
  )
}
