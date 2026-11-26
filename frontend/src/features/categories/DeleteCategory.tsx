import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '../../api/client'
import { ConfirmPanel } from '../../components/ui/ConfirmPanel'
import { useToast } from '../../components/ui/toastContext'
import { errorMessage } from '../../lib/errorMessage'
import { categoryKeys, deleteCategory, type Category } from './categoriesApi'

export function DeleteCategory({ category, onDone }: { category: Category; onDone: () => void }) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const remove = useMutation({
    mutationFn: () => deleteCategory(category.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: categoryKeys.all })
      toast('Kategori silindi.')
      onDone()
    },
  })

  // The only reason the server gives a conflict here
  if (remove.error instanceof ApiError && remove.error.status === 409) {
    return (
      <ConfirmPanel confirmLabel="Tamam" pending={false} onConfirm={onDone} onCancel={onDone}>
        <div role="alert">
          <p>
            "{category.name}" kullanımda olduğu için silinemez: işlemlerde, tekrarlayan bir işlemde
            kullanılıyor ya da alt kategorileri var. Önce onları değiştir veya sil.
          </p>
          <p lang="en" className="field__hint">
            This category is in use, so it cannot be deleted: it has transactions, a recurring rule
            or subcategories. Change or delete those first.
          </p>
        </div>
      </ConfirmPanel>
    )
  }

  return (
    <ConfirmPanel
      danger
      confirmLabel="Sil"
      pending={remove.isPending}
      onConfirm={() => remove.mutate()}
      onCancel={onDone}
    >
      <p>"{category.name}" kategorisi kalıcı olarak silinecek.</p>
      {remove.error && (
        <p role="alert" className="form__error">
          {errorMessage(remove.error)}
        </p>
      )}
    </ConfirmPanel>
  )
}
