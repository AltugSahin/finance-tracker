import { useId, type ComponentProps, type ReactNode } from 'react'

interface CommonProps {
  label: string
  error?: string
  hint?: string
}

/** Connects the label, hint and error message to the control. */
function useDescription({ error, hint }: CommonProps) {
  const id = useId()
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  return {
    id,
    hintId,
    errorId,
    describedBy: [hintId, errorId].filter(Boolean).join(' ') || undefined,
  }
}

function Field({
  label,
  error,
  hint,
  ids,
  children,
}: CommonProps & { ids: ReturnType<typeof useDescription>; children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={ids.id}>{label}</label>
      {children}
      {hint && (
        <span id={ids.hintId} className="field__hint">
          {hint}
        </span>
      )}
      {error && (
        <p id={ids.errorId} className="field__error">
          {error}
        </p>
      )}
    </div>
  )
}

export function TextField({ label, error, hint, ...input }: CommonProps & ComponentProps<'input'>) {
  const ids = useDescription({ label, error, hint })
  return (
    <Field label={label} error={error} hint={hint} ids={ids}>
      <input
        id={ids.id}
        aria-invalid={error ? true : undefined}
        aria-describedby={ids.describedBy}
        {...input}
      />
    </Field>
  )
}

export function SelectField({
  label,
  error,
  hint,
  ...select
}: CommonProps & ComponentProps<'select'>) {
  const ids = useDescription({ label, error, hint })
  return (
    <Field label={label} error={error} hint={hint} ids={ids}>
      <select
        id={ids.id}
        aria-invalid={error ? true : undefined}
        aria-describedby={ids.describedBy}
        {...select}
      />
    </Field>
  )
}
