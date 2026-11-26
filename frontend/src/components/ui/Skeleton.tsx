import { useTranslation } from 'react-i18next'

/** Placeholder lines shown while data is loading. */
export function Skeleton({ lines = 3 }: { lines?: number }) {
  const { t } = useTranslation()

  return (
    <div role="status">
      <span className="visually-hidden">{t('common.loading')}</span>
      {Array.from({ length: lines }, (_, index) => (
        <span
          key={index}
          className="skeleton"
          aria-hidden="true"
          style={{ width: `${100 - (index % 3) * 20}%` }}
        />
      ))}
    </div>
  )
}
