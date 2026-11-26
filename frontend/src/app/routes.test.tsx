import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { routes } from './routes'

function open(path: string) {
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />)
}

describe('routes', () => {
  it('shows the home page', () => {
    open('/')

    expect(screen.getByRole('heading', { name: 'Hoş geldin' })).toBeInTheDocument()
  })

  it('shows a not found page with a way back', async () => {
    open('/nowhere')
    expect(screen.getByRole('heading', { name: 'Sayfa bulunamadı' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('link', { name: 'Ana sayfaya dön' }))

    expect(await screen.findByRole('heading', { name: 'Hoş geldin' })).toBeInTheDocument()
  })
})
