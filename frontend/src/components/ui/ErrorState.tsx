import { useTranslation } from 'react-i18next'
import { errorMessage } from '../../lib/errorMessage'
import { Button } from './Button'

export function ErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { t } = useTranslation()

  return (
    <div className="card card--static error-state">
      <h2>{t('errors.loadTitle')}</h2>
      <p role="alert">{t(errorMessage(error))}</p>
      <Button onClick={onRetry}>{t('common.retry')}</Button>
    </div>
  )
}
