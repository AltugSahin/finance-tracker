import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <>
      <h1>Sayfa bulunamadı</h1>
      <Link to="/">Ana sayfaya dön</Link>
    </>
  )
}
