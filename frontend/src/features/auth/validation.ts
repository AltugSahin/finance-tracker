import type { MessageKey } from '../../i18n'

export type FieldErrors = Partial<Record<'email' | 'password' | 'displayName', MessageKey>>

// The server has the final word; these only avoid obvious round trips
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateLogin(email: string, password: string): FieldErrors {
  const errors: FieldErrors = {}
  if (!email.trim()) {
    errors.email = 'auth.enterEmail'
  }
  if (!password) {
    errors.password = 'auth.enterPassword'
  }
  return errors
}

export function validateRegistration(
  displayName: string,
  email: string,
  password: string,
): FieldErrors {
  const errors: FieldErrors = {}
  if (!displayName.trim()) {
    errors.displayName = 'auth.enterName'
  }
  if (!EMAIL.test(email.trim())) {
    errors.email = 'auth.invalidEmail'
  }
  if (password.length < 8) {
    errors.password = 'auth.passwordTooShort'
  } else if (new TextEncoder().encode(password).length > 72) {
    // BCrypt's limit, counted in bytes: Turkish letters take two
    errors.password = 'auth.passwordTooLong'
  }
  return errors
}
