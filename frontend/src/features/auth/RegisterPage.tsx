import { useMutation } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { ApiError } from '../../api/client'
import { Button } from '../../components/ui/Button'
import { SelectField, TextField } from '../../components/ui/Field'
import { useToast } from '../../components/ui/toastContext'
import { login, register, type Registration } from './authApi'
import { AuthPage } from './AuthPage'
import { errorMessage } from '../../lib/errorMessage'
import { tokenStore } from './tokenStore'
import { validateRegistration, type FieldErrors } from './validation'

export function RegisterPage() {
  const toast = useToast()
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [locale, setLocale] = useState<Registration['locale']>('tr')
  const [errors, setErrors] = useState<FieldErrors>({})

  const signUp = useMutation({
    mutationFn: async (registration: Registration) => {
      await register(registration)
      return login(registration)
    },
    onSuccess: (token) => {
      toast('Hesabın oluşturuldu.')
      tokenStore.start(token)
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        setErrors({ email: 'Bu e-posta zaten kayıtlı.' })
      } else if (error instanceof ApiError) {
        // The server's messages are English; point at the fields instead
        setErrors(
          Object.fromEntries(error.fieldErrors.map(({ field }) => [field, 'Bu alanı kontrol et.'])),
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
    <AuthPage title="Kayıt ol">
      <form className="form" onSubmit={submit} noValidate>
        <TextField
          label="Ad"
          autoComplete="name"
          maxLength={100}
          value={displayName}
          onChange={(event) => setDisplayName(event.target.value)}
          error={errors.displayName}
        />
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
          autoComplete="new-password"
          hint="En az 8 karakter"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={errors.password}
        />
        <SelectField
          label="Kategori dili"
          hint="Hazır kategoriler bu dilde oluşturulur."
          value={locale}
          onChange={(event) => setLocale(event.target.value as Registration['locale'])}
        >
          <option value="tr">Türkçe</option>
          <option value="en">English</option>
        </SelectField>
        {signUp.error && !conflict && (
          <p role="alert" className="form__error">
            {errorMessage(signUp.error)}
          </p>
        )}
        <Button type="submit" disabled={signUp.isPending}>
          {signUp.isPending ? 'Kaydediliyor…' : 'Kayıt ol'}
        </Button>
      </form>
      <p>
        Zaten hesabın var mı?{' '}
        <Link to="/login" viewTransition>
          Giriş yap
        </Link>
      </p>
    </AuthPage>
  )
}
