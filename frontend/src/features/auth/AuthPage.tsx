import type { ReactNode } from 'react'
import { ThemeSwitch } from '../../theme/ThemeSwitch'

export function AuthPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="centered page">
      <span className="brand">Finans Takip</span>
      <div className="card card--static">
        <h1>{title}</h1>
        {children}
      </div>
      <ThemeSwitch />
    </main>
  )
}
