import { Eye, FileUp, Upload as UploadIcon } from 'lucide-react'
import { useState, type DragEvent, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../components/ui/Button'
import { SelectField } from '../../components/ui/Field'
import type { MessageKey } from '../../i18n'
import { compareNames } from '../../lib/compareNames'
import type { Account } from '../accounts/accountsApi'
import { fileProblem } from './problems'
import type { Upload } from './statementsApi'

interface UploadStepProps {
  accounts: Account[]
  profiles: string[]
  /** The previous choice, when coming back from the preview. */
  initial?: Upload
  pending: boolean
  failure?: MessageKey
  onSubmit: (upload: Upload) => void
  /** The choice changed, so an earlier failure no longer applies. */
  onChange: () => void
}

const knownProfiles = ['generic-tr', 'generic-en'] as const

export function UploadStep(props: UploadStepProps) {
  const { accounts, profiles, initial, pending, failure, onSubmit, onChange } = props
  const { t, i18n } = useTranslation()
  const open = accounts.filter((account) => !account.archived).sort(compareNames)

  const [file, setFile] = useState(initial?.file)
  const [fileError, setFileError] = useState<MessageKey>()
  const [dragging, setDragging] = useState(false)
  const [accountId, setAccountId] = useState(String(initial?.accountId ?? open[0]?.id ?? ''))
  const [profile, setProfile] = useState(
    initial?.profile ?? (i18n.language === 'en' ? 'generic-en' : 'generic-tr'),
  )
  // A profile added on the server has no translation: show its id
  const profileName = (id: string) => {
    const known = knownProfiles.find((candidate) => candidate === id)
    return known ? t(`statements.profiles.${known}`) : id
  }

  async function choose(files: FileList) {
    onChange()
    const problem = fileProblem(files)
    setFileError(problem)
    if (problem) {
      setFile(undefined)
      return
    }
    // Copy the contents now, so that what is committed is what was previewed
    const [chosen] = Array.from(files)
    setFile(new File([await chosen.arrayBuffer()], chosen.name, { type: 'text/csv' }))
  }

  function drop(event: DragEvent) {
    event.preventDefault()
    setDragging(false)
    void choose(event.dataTransfer.files)
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!file) {
      setFileError((current) => current ?? 'statements.file.required')
      return
    }
    onSubmit({ file, accountId: Number(accountId), profile })
  }

  return (
    <form className="card card--static form" onSubmit={submit} noValidate>
      <div
        className={dragging ? 'dropzone dropzone--active' : 'dropzone'}
        data-testid="dropzone"
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={drop}
      >
        <FileUp className="dropzone__icon" size={32} aria-hidden="true" />
        <p>{t('statements.file.drop')}</p>
        <label className="button button--secondary dropzone__choose">
          <UploadIcon size={18} aria-hidden="true" />
          {t('statements.file.choose')}
          <input
            type="file"
            accept=".csv,text/csv"
            className="visually-hidden"
            onChange={(event) => {
              if (event.target.files?.length) {
                void choose(event.target.files)
              }
              // Choosing the same file again must still be noticed
              event.target.value = ''
            }}
          />
        </label>
        <p className="muted">{t('statements.file.hint')}</p>
        {file && <p role="status">{t('statements.file.selected', { name: file.name })}</p>}
        {fileError && (
          <p role="alert" className="field__error">
            {t(fileError)}
          </p>
        )}
      </div>

      <SelectField
        label={t('statements.account')}
        value={accountId}
        onChange={(event) => {
          onChange()
          setAccountId(event.target.value)
        }}
      >
        {open.map((account) => (
          <option key={account.id} value={account.id}>
            {account.name} ({account.currency})
          </option>
        ))}
      </SelectField>
      <SelectField
        label={t('statements.profile')}
        value={profile}
        onChange={(event) => {
          onChange()
          setProfile(event.target.value)
        }}
      >
        {profiles.map((id) => (
          <option key={id} value={id}>
            {profileName(id)}
          </option>
        ))}
      </SelectField>

      {failure && (
        <p role="alert" className="form__error">
          {t(failure)}
        </p>
      )}
      <div className="actions actions--end">
        <Button type="submit" disabled={pending || open.length === 0}>
          <Eye size={18} aria-hidden="true" />
          {pending ? t('statements.previewing') : t('statements.preview')}
        </Button>
      </div>
      <p className="muted">
        {t('statements.samples')}{' '}
        <a href="/samples/ornek-generic-tr.csv" download>
          {t('statements.sampleTr')}
        </a>
        {' · '}
        <a href="/samples/sample-generic-en.csv" download>
          {t('statements.sampleEn')}
        </a>
      </p>
    </form>
  )
}
