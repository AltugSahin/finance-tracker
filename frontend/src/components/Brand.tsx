import { useTranslation } from 'react-i18next'

export function Brand() {
  const { t } = useTranslation()

  return (
    <span className="brand">
      <span className="brand__mark" aria-hidden="true">
        ₺
      </span>
      {t('app.name')}
    </span>
  )
}
