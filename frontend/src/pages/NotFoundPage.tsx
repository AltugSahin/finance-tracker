import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

export function NotFoundPage() {
  const { t } = useTranslation()

  return (
    <main className="centered page">
      <h1>{t('notFound.title')}</h1>
      <Link to="/" viewTransition>
        {t('notFound.back')}
      </Link>
    </main>
  )
}
