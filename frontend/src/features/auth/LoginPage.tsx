import { useMutation } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router'
import { ApiError } from '../../api/client'
import { Button } from '../../components/ui/Button'
import { TextField } from '../../components/ui/Field'
import { login } from './authApi'
import { AuthPage } from './AuthPage'
import { errorMessage } from '../../lib/errorMessage'
import { tokenStore } from './tokenStore'
import { validateLogin, type FieldErrors } from './validation'

export function LoginPage() {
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
      ? 'E-posta veya şifre hatalı.'
      : signIn.error && errorMessage(signIn.error)

  return (
    <AuthPage title="Giriş yap">
      {expired && !signIn.error && <p role="status">Oturumunun süresi doldu. Tekrar giriş yap.</p>}
      <form className="form" onSubmit={submit} noValidate>
        <TextField
          label="E-posta"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={errors.email}
        />
        <TextField
          label="Şifre"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={errors.password}
        />
        {failure && (
          <p role="alert" className="form__error">
            {failure}
          </p>
        )}
        <Button type="submit" disabled={signIn.isPending}>
          {signIn.isPending ? 'Giriş yapılıyor…' : 'Giriş yap'}
        </Button>
      </form>
      <p>
        Hesabın yok mu?{' '}
        <Link to="/register" state={location.state} viewTransition>
          Kayıt ol
        </Link>
      </p>
    </AuthPage>
  )
}
