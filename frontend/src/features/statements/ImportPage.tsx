import { Undo2, Upload as UploadIcon, Wallet } from 'lucide-react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { PageHeader } from '../../components/ui/PageHeader'
import { Link } from 'react-router'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { Skeleton } from '../../components/ui/Skeleton'
import { useDialogState } from '../../components/ui/useDialogState'
import { accountKeys, listAccounts } from '../accounts/accountsApi'
import { History } from './History'
import { PreviewStep } from './PreviewStep'
import { uploadProblem } from './problems'
import {
  commitStatement,
  listProfiles,
  previewStatement,
  statementKeys,
  type CommitResult,
  type Preview,
  type Upload,
} from './statementsApi'
import { StepIndicator } from './StepIndicator'
import type { Step } from './steps'
import { UndoImport } from './UndoImport'
import { UploadStep } from './UploadStep'
import { useRefreshAfterImport } from './useRefreshAfterImport'

type Wizard =
  | { step: 'upload'; upload?: Upload }
  | { step: 'preview'; upload: Upload; preview: Preview }
  | { step: 'done'; upload: Upload; result: CommitResult; undone: boolean }

export function ImportPage() {
  const { t } = useTranslation()
  const accounts = useQuery({ queryKey: accountKeys.all, queryFn: listAccounts })
  const profiles = useQuery({ queryKey: statementKeys.profiles, queryFn: listProfiles })
  const refresh = useRefreshAfterImport()
  const [wizard, setWizard] = useState<Wizard>({ step: 'upload' })
  const undoDialog = useDialogState<{ batchId: number; fileName: string }>()

  const preview = useMutation({
    mutationFn: previewStatement,
    onSuccess: (result, upload) => setWizard({ step: 'preview', upload, preview: result }),
  })
  const commit = useMutation({
    mutationFn: commitStatement,
    onSuccess: async (result, upload) => {
      setWizard({ step: 'done', upload, result, undone: false })
      await refresh()
    },
  })

  const step: Step = wizard.step
  const failed = accounts.isError ? accounts : profiles
  const error = accounts.error ?? profiles.error
  const hasOpenAccount = accounts.data?.some((account) => !account.archived)

  function content() {
    if (error) {
      return <ErrorState error={error} onRetry={() => void failed.refetch()} />
    }
    if (!accounts.data || !profiles.data) {
      return (
        <div className="card card--static">
          <Skeleton lines={6} />
        </div>
      )
    }
    if (!hasOpenAccount) {
      return (
        <div className="card card--static">
          <EmptyState icon={Wallet} title={t('statements.needAccount')}>
            <Link to="/accounts" viewTransition>
              {t('transactions.goToAccounts')}
            </Link>
          </EmptyState>
        </div>
      )
    }
    if (wizard.step === 'upload') {
      return (
        <UploadStep
          accounts={accounts.data}
          profiles={profiles.data}
          initial={wizard.upload}
          pending={preview.isPending}
          failure={preview.error ? uploadProblem(preview.error) : undefined}
          onSubmit={(upload) => preview.mutate(upload)}
          onChange={() => preview.reset()}
        />
      )
    }

    const account = accounts.data.find((a) => a.id === wizard.upload.accountId)
    if (wizard.step === 'preview') {
      return (
        <PreviewStep
          preview={wizard.preview}
          upload={wizard.upload}
          account={account}
          pending={commit.isPending}
          failure={commit.error ? uploadProblem(commit.error) : undefined}
          onBack={() => {
            commit.reset()
            preview.reset()
            setWizard({ step: 'upload', upload: wizard.upload })
          }}
          onConfirm={() => commit.mutate(wizard.upload)}
        />
      )
    }

    const { result, undone, upload } = wizard
    return (
      <div className="card card--static">
        <h2>{t(result.imported ? 'statements.result.title' : 'statements.result.nothing')}</h2>
        <dl className="result">
          <div>
            <dt>{t('statements.result.imported')}</dt>
            <dd>{result.imported}</dd>
          </div>
          <div>
            <dt>{t('statements.result.skipped')}</dt>
            <dd>{result.skipped}</dd>
          </div>
          <div>
            <dt>{t('statements.result.invalid')}</dt>
            <dd>{result.errors.length}</dd>
          </div>
        </dl>
        {undone && <p role="status">{t('statements.result.undone')}</p>}
        <div className="actions">
          <Link to={`/transactions?account=${upload.accountId}`} viewTransition>
            {t('statements.result.view')}
          </Link>
        </div>
        <div className="actions actions--end">
          {result.batchId !== null && !undone && (
            <Button
              variant="danger"
              onClick={() =>
                undoDialog.show({ batchId: result.batchId!, fileName: upload.file.name })
              }
            >
              <Undo2 size={18} aria-hidden="true" />
              {t('statements.history.undo')}
            </Button>
          )}
          <Button
            onClick={() => {
              preview.reset()
              commit.reset()
              setWizard({ step: 'upload' })
            }}
          >
            <UploadIcon size={18} aria-hidden="true" />
            {t('statements.result.again')}
          </Button>
        </div>
      </div>
    )
  }

  return (
    <>
      <PageHeader title={t('statements.title')} description={t('statements.intro')} />
      <StepIndicator current={step} />
      {/* Remounted per step, which replays the entrance */}
      <div key={step} className="wizard-panel">
        {content()}
      </div>

      {accounts.data && step !== 'preview' && (
        <History
          accounts={accounts.data}
          onUndo={(batch) => undoDialog.show({ batchId: batch.id, fileName: batch.fileName })}
        />
      )}

      <Dialog
        open={undoDialog.open}
        title={t('statements.history.undoTitle')}
        onClose={undoDialog.close}
      >
        {undoDialog.content && (
          <div key={undoDialog.key}>
            <UndoImport
              batchId={undoDialog.content.batchId}
              fileName={undoDialog.content.fileName}
              onCancel={undoDialog.close}
              onUndone={(batchId) => {
                undoDialog.close()
                setWizard((current) =>
                  current.step === 'done' && current.result.batchId === batchId
                    ? { ...current, undone: true }
                    : current,
                )
              }}
            />
          </div>
        )}
      </Dialog>
    </>
  )
}
