import { useTranslation } from 'react-i18next'
import { steps, type Step } from './steps'

/** Numbered steps with a bar that grows (transform only) as the wizard advances. */
export function StepIndicator({ current }: { current: Step }) {
  const { t } = useTranslation()
  const index = steps.indexOf(current)

  return (
    <div className="stepper">
      <div className="stepper__track" aria-hidden="true">
        <div
          className="stepper__fill"
          style={{ transform: `scaleX(${index / (steps.length - 1)})` }}
        />
      </div>
      <ol aria-label={t('statements.stepsLabel')}>
        {steps.map((step, position) => (
          <li
            key={step}
            aria-current={step === current ? 'step' : undefined}
            className={position <= index ? 'stepper__step stepper__step--reached' : 'stepper__step'}
          >
            <span className="stepper__number">{position + 1}</span>
            {t(`statements.steps.${step}`)}
          </li>
        ))}
      </ol>
    </div>
  )
}
