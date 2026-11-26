import { errorMessage } from '../../lib/errorMessage'
import { Button } from './Button'

export function ErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <div className="card card--static error-state">
      <h2>Veriler yüklenemedi</h2>
      <p role="alert">{errorMessage(error)}</p>
      <Button onClick={onRetry}>Tekrar dene</Button>
    </div>
  )
}
