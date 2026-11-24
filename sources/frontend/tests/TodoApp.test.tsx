// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TodoApp } from '../src/features/todos/TodoApp'

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

const item = {
  id: '00000000-0000-0000-0000-000000000001',
  title: 'Preparare la riunione',
  description: 'Prendere appunti',
  status: 'Todo',
  creationDate: '2026-03-29T10:00:00Z',
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('todo interface', () => {
  it('validates and creates a todo with the default server status', async () => {
    let created = false
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      if (init?.method === 'POST') {
        expect(JSON.parse(String(init.body))).toEqual({ title: 'Preparare la riunione', description: 'Prendere appunti' })
        created = true
        return jsonResponse(item, 201)
      }
      return jsonResponse({ items: created ? [item] : [], page: 1, total: created ? 1 : 0 })
    })
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    render(<TodoApp />)
    await screen.findByText('La tua lista è vuota')
    await user.click(screen.getByRole('button', { name: 'Nuova attività' }))
    await user.click(screen.getByRole('button', { name: 'Crea attività' }))
    expect(screen.getByText('Inserisci un titolo.')).toBeInTheDocument()
    await user.type(screen.getByLabelText(/Titolo/), 'Preparare la riunione')
    await user.type(screen.getByLabelText(/Descrizione/), 'Prendere appunti')
    await user.click(screen.getByRole('button', { name: 'Crea attività' }))
    expect(await screen.findByText('Attività creata.')).toBeInTheDocument()
    expect(await screen.findByText('Preparare la riunione')).toBeInTheDocument()
    expect(screen.getByText('Da fare', { selector: '.badge' })).toBeInTheDocument()
  })

  it('updates and deletes an item after confirmation', async () => {
    let current = { ...item }
    let deleted = false
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      if (init?.method === 'PUT') {
        const body = JSON.parse(String(init.body)) as { title: string; description: string | null; status: string }
        expect(body.status).toBe('Doing')
        current = { ...current, title: body.title, status: body.status }
        return jsonResponse(current)
      }
      if (init?.method === 'DELETE') {
        deleted = true
        return new Response(null, { status: 204 })
      }
      return jsonResponse({ items: deleted ? [] : [current], page: 1, total: deleted ? 0 : 1 })
    })
    vi.stubGlobal('fetch', fetchMock)
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const user = userEvent.setup()
    render(<TodoApp />)
    await screen.findByText(item.title)
    await user.click(screen.getByRole('button', { name: `Modifica ${item.title}` }))
    await user.selectOptions(screen.getByLabelText('Stato', { selector: '#todo-status' }), 'Doing')
    await user.click(screen.getByRole('button', { name: 'Salva modifiche' }))
    expect(await screen.findByText('In corso', { selector: '.badge' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: `Elimina ${item.title}` }))
    expect(await screen.findByText('Attività eliminata.')).toBeInTheDocument()
    expect(await screen.findByText('La tua lista è vuota')).toBeInTheDocument()
    expect(window.confirm).toHaveBeenCalledOnce()
  })

  it('combines filters and resets pagination when filters change', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      expect(String(input)).toMatch(/^\/api\/todos/)
      return jsonResponse({ items: [item], page: 1, total: 1 })
    })
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    render(<TodoApp />)
    await screen.findByText(item.title)
    await user.type(screen.getByRole('searchbox', { name: 'Cerca' }), 'appunti')
    await user.selectOptions(screen.getByLabelText('Stato', { selector: '#filter-status' }), 'Doing')
    await waitFor(() => {
      const lastUrl = String(fetchMock.mock.lastCall?.[0])
      expect(lastUrl).toContain('search=appunti')
      expect(lastUrl).toContain('status=Doing')
      expect(lastUrl).toContain('page=1')
    })
  })

  it('reports a connection failure and retries', async () => {
    const fetchMock = vi.fn()
      .mockRejectedValueOnce(new TypeError('Network error'))
      .mockResolvedValue(jsonResponse({ items: [], page: 1, total: 0 }))
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    render(<TodoApp />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Impossibile raggiungere il server')
    await user.click(screen.getByRole('button', { name: 'Riprova' }))
    expect(await screen.findByText('La tua lista è vuota')).toBeInTheDocument()
  })

  it('returns to the previous page when the last item is deleted', async () => {
    let deleted = false
    const firstPage = Array.from({ length: 10 }, (_, index) => ({ ...item, id: String(index), title: `Attività ${index}` }))
    const lastItem = { ...item, title: 'Ultima attività' }
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      if (init?.method === 'DELETE') {
        deleted = true
        return new Response(null, { status: 204 })
      }
      const page = Number(new URL(String(input), 'http://localhost').searchParams.get('page'))
      return jsonResponse({
        items: page === 1 ? firstPage : deleted ? [] : [lastItem],
        page,
        total: deleted ? 10 : 11,
      })
    }))
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const user = userEvent.setup()
    render(<TodoApp />)
    await screen.findByText('Attività 0')
    await user.click(screen.getByRole('button', { name: 'Pagina successiva' }))
    await screen.findByText('Ultima attività')
    await user.click(screen.getByRole('button', { name: 'Elimina Ultima attività' }))
    expect(await screen.findByText('Attività 0')).toBeInTheDocument()
    expect(screen.getByText('Pagina 1 di 1')).toBeInTheDocument()
  })

  it('shows save errors without discarding the entered title', async () => {
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      expect(String(input)).toMatch(/^\/api\/todos/)
      return init?.method === 'POST'
        ? jsonResponse({ title: 'Internal Server Error' }, 500)
        : jsonResponse({ items: [], page: 1, total: 0 })
    }))
    const user = userEvent.setup()
    render(<TodoApp />)
    await screen.findByText('La tua lista è vuota')
    await user.click(screen.getByRole('button', { name: 'Nuova attività' }))
    await user.type(screen.getByLabelText(/Titolo/), 'Da salvare')
    await user.click(screen.getByRole('button', { name: 'Crea attività' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Il server non è riuscito')
    expect(screen.getByLabelText(/Titolo/)).toHaveValue('Da salvare')
  })
})
