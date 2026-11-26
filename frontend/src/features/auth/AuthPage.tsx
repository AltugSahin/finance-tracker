import type { ReactNode } from 'react'
import { Brand } from '../../components/Brand'
import { LanguageSwitch } from '../../i18n/LanguageSwitch'
import { ThemeSwitch } from '../../theme/ThemeSwitch'

export function AuthPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="centered page">
      <Brand />
      <div className="card card--static">
        <h1>{title}</h1>
        {children}
      </div>
      <LanguageSwitch />
      <ThemeSwitch />
    </main>
  )
}
