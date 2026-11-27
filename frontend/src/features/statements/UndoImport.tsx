import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { ApiError } from '../../api/client'
import { ConfirmPanel } from '../../components/ui/ConfirmPanel'
import { useToast } from '../../components/ui/toastContext'
import { errorMessage } from '../../lib/errorMessage'
import { useRefreshAfterImport } from './useRefreshAfterImport'
import { statementKeys, undoBatch } from './statementsApi'

interface UndoImportProps {
  batchId: number
  fileName: string
  onUndone: (batchId: number) => void
  onCancel: () => void
}

export function UndoImport({ batchId, fileName, onUndone, onCancel }: UndoImportProps) {
  const { t } = useTranslation()
  const toast = useToast()
  const queryClient = useQueryClient()
  const refresh = useRefreshAfterImport()
  const undo = useMutation({
    mutationFn: () => undoBatch(batchId),
    onSuccess: async () => {
      onUndone(batchId)
      toast(t('statements.history.undone'))
      await refresh()
    },
    onError: (error) => {
      // Already gone, for example undone in another tab
      if (error instanceof ApiError && error.status === 404) {
        void queryClient.invalidateQueries({ queryKey: statementKeys.batches })
      }
    },
  })

  return (
    <ConfirmPanel
      danger
      confirmLabel={t('statements.history.undo')}
      pending={undo.isPending}
      onConfirm={() => undo.mutate()}
      onCancel={onCancel}
    >
      <p>{t('statements.history.undoConfirm', { name: fileName })}</p>
      {undo.error && (
        <p role="alert" className="form__error">
          {t(errorMessage(undo.error))}
        </p>
      )}
    </ConfirmPanel>
  )
}
