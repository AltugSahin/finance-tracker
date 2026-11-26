import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { ApiError } from '../../api/client'
import { ConfirmPanel } from '../../components/ui/ConfirmPanel'
import { useToast } from '../../components/ui/toastContext'
import { errorMessage } from '../../lib/errorMessage'
import { categoryKeys, deleteCategory, type Category } from './categoriesApi'

export function DeleteCategory({ category, onDone }: { category: Category; onDone: () => void }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const toast = useToast()
  const remove = useMutation({
    mutationFn: () => deleteCategory(category.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: categoryKeys.all })
      toast(t('categories.deleted'))
      onDone()
    },
  })

  // The only reason the server gives a conflict here
  if (remove.error instanceof ApiError && remove.error.status === 409) {
    return (
      <ConfirmPanel
        confirmLabel={t('common.ok')}
        pending={false}
        onConfirm={onDone}
        onCancel={onDone}
      >
        <p role="alert">{t('categories.inUse', { name: category.name })}</p>
      </ConfirmPanel>
    )
  }

  return (
    <ConfirmPanel
      danger
      confirmLabel={t('common.delete')}
      pending={remove.isPending}
      onConfirm={() => remove.mutate()}
      onCancel={onDone}
    >
      <p>{t('categories.deleteConfirm', { name: category.name })}</p>
      {remove.error && (
        <p role="alert" className="form__error">
          {t(errorMessage(remove.error))}
        </p>
      )}
    </ConfirmPanel>
  )
}
