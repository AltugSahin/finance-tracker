import { useMutation } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'
import { ApiError } from '../../api/client'
import { Button } from '../../components/ui/Button'
import { TextField } from '../../components/ui/Field'
import { errorMessage } from '../../lib/errorMessage'
import { login } from './authApi'
import { AuthPage } from './AuthPage'
import { tokenStore } from './tokenStore'
import { validateLogin, type FieldErrors } from './validation'

export function LoginPage() {
  const { t } = useTranslation()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const expired = tokenStore.endReason() === 'expired'

  const signIn = useMutation({
    mutationFn: login,
    // The route guard moves on once the token is there
    onSuccess: (token) => tokenStore.start(token),
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    const found = validateLogin(email, password)
    setErrors(found)
    if (Object.keys(found).length === 0) {
      signIn.mutate({ email, password })
    }
  }

  const failure =
    signIn.error instanceof ApiError && signIn.error.status === 401
      ? ('auth.wrongCredentials' as const)
      : signIn.error && errorMessage(signIn.error)

  return (
    <AuthPage title={t('auth.login')}>
      {expired && !signIn.error && <p role="status">{t('auth.expired')}</p>}
      <form className="form" onSubmit={submit} noValidate>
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
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={errors.password && t(errors.password)}
        />
        {failure && (
          <p role="alert" className="form__error">
            {t(failure)}
          </p>
        )}
        <Button type="submit" disabled={signIn.isPending}>
          {signIn.isPending ? t('auth.loggingIn') : t('auth.login')}
        </Button>
      </form>
      <p>
        {t('auth.noAccount')}{' '}
        <Link to="/register" state={location.state} viewTransition>
          {t('auth.register')}
        </Link>
      </p>
    </AuthPage>
  )
}
