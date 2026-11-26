import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <main className="centered page">
      <h1>Sayfa bulunamadı</h1>
      <Link to="/" viewTransition>
        Ana sayfaya dön
      </Link>
    </main>
  )
}
