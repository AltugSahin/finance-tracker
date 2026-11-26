export type FieldErrors = Partial<Record<'email' | 'password' | 'displayName', string>>

// The server has the final word; these only avoid obvious round trips
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateLogin(email: string, password: string): FieldErrors {
  const errors: FieldErrors = {}
  if (!email.trim()) {
    errors.email = 'E-postanı gir.'
  }
  if (!password) {
    errors.password = 'Şifreni gir.'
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
    errors.displayName = 'Adını gir.'
  }
  if (!EMAIL.test(email.trim())) {
    errors.email = 'Geçerli bir e-posta gir.'
  }
  if (password.length < 8) {
    errors.password = 'Şifre en az 8 karakter olmalı.'
  } else if (new TextEncoder().encode(password).length > 72) {
    // BCrypt's limit, counted in bytes: Turkish letters take two
    errors.password = 'Şifre çok uzun.'
  }
  return errors
}
