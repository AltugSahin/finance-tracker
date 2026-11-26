import { useMutation } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ApiError } from '../../api/client'
import { Button } from '../../components/ui/Button'
import { SelectField, TextField } from '../../components/ui/Field'
import { useToast } from '../../components/ui/toastContext'
import { currentLanguage, languages, type Language } from '../../i18n'
import { errorMessage } from '../../lib/errorMessage'
import { login, register, type Registration } from './authApi'
import { AuthPage } from './AuthPage'
import { tokenStore } from './tokenStore'
import { validateRegistration, type FieldErrors } from './validation'

export function RegisterPage() {
  const { t } = useTranslation()
  const toast = useToast()
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  // Follows the interface language until the user picks one
  const [chosenLocale, setChosenLocale] = useState<Language>()
  const locale = chosenLocale ?? currentLanguage()
  const [errors, setErrors] = useState<FieldErrors>({})

  const signUp = useMutation({
    mutationFn: async (registration: Registration) => {
      await register(registration)
      return login(registration)
    },
    onSuccess: (token) => {
      toast(t('auth.created'))
      tokenStore.start(token)
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        setErrors({ email: 'auth.emailTaken' })
      } else if (error instanceof ApiError) {
        setErrors(
          Object.fromEntries(
            error.fieldErrors.map(({ field }) => [field, 'errors.checkField' as const]),
          ),
        )
      }
    },
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    const found = validateRegistration(displayName, email, password)
    setErrors(found)
    signUp.reset()
    if (Object.keys(found).length === 0) {
      signUp.mutate({ displayName, email, password, locale })
    }
  }

  const conflict = signUp.error instanceof ApiError && signUp.error.status === 409

  return (
    <AuthPage title={t('auth.register')}>
      <form className="form" onSubmit={submit} noValidate>
        <TextField
          label={t('auth.name')}
          autoComplete="name"
          maxLength={100}
          value={displayName}
          onChange={(event) => setDisplayName(event.target.value)}
          error={errors.displayName && t(errors.displayName)}
        />
        <TextField
          label={t('auth.email')}
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={errors.email && t(errors.email)}
        />
        <TextField
          label={t('auth.password')}
          type="password"
          autoComplete="new-password"
          hint={t('auth.passwordHint')}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={errors.password && t(errors.password)}
        />
        <SelectField
          label={t('auth.categoryLanguage')}
          hint={t('auth.categoryLanguageHint')}
          value={locale}
          onChange={(event) => setChosenLocale(event.target.value as Language)}
        >
          {languages.map((language) => (
            <option key={language.code} value={language.code}>
              {language.name}
            </option>
          ))}
        </SelectField>
        {signUp.error && !conflict && (
          <p role="alert" className="form__error">
            {t(errorMessage(signUp.error))}
          </p>
        )}
        <Button type="submit" disabled={signUp.isPending}>
          {signUp.isPending ? t('auth.registering') : t('auth.register')}
        </Button>
      </form>
      <p>
        {t('auth.haveAccount')}{' '}
        <Link to="/login" viewTransition>
          {t('auth.login')}
        </Link>
      </p>
    </AuthPage>
  )
}
