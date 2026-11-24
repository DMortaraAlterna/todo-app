import { dateRange } from './dates'
import { todoStatuses } from './types'
import type { TodoFilters, TodoInput, TodoItem, TodoPage, TodoStatus } from './types'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isTodoItem(value: unknown): value is TodoItem {
  return isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    (typeof value.description === 'string' || value.description === null) &&
    todoStatuses.some(status => status === value.status) &&
    typeof value.creationDate === 'string' &&
    !Number.isNaN(Date.parse(value.creationDate))
}

function isTodoPage(value: unknown): value is TodoPage {
  return isRecord(value) && Array.isArray(value.items) && value.items.every(isTodoItem) &&
    Number.isInteger(value.page) && Number.isInteger(value.total) &&
    typeof value.page === 'number' && value.page > 0 &&
    typeof value.total === 'number' && value.total >= 0
}

async function request(path: string, options?: RequestInit): Promise<Response> {
  let response: Response
  try {
    response = await fetch(path, options)
  } catch (error) {
    if (options?.signal?.aborted) throw error
    throw new Error('Impossibile raggiungere il server. Verifica che il backend sia avviato.', { cause: error })
  }
  if (!response.ok) {
    if (response.status === 400) throw new Error('I dati inviati non sono validi. Controlla i campi e riprova.')
    if (response.status === 404) throw new Error('Attività non trovata. Aggiorna la lista e riprova.')
    throw new Error('Il server non è riuscito a completare la richiesta. Riprova.')
  }
  return response
}

export async function listTodos(filters: TodoFilters, page: number, signal: AbortSignal): Promise<TodoPage> {
  const dates = dateRange(filters.createdFrom, filters.createdTo)
  const params = new URLSearchParams({ page: String(page) })
  if (filters.search.trim()) params.set('search', filters.search.trim())
  if (filters.status) params.set('status', filters.status)
  if (dates.createdFrom) params.set('createdFrom', dates.createdFrom)
  if (dates.createdBefore) params.set('createdBefore', dates.createdBefore)

  const response = await request(`/api/todos?${params}`, { signal })
  const result: unknown = await response.json()
  if (!isTodoPage(result)) throw new Error('Il server ha restituito dati non validi.')
  return result
}

export async function saveTodo(itemId: string | null, input: TodoInput): Promise<void> {
  const body: { title: string; description: string | null; status?: TodoStatus } = {
    title: input.title,
    description: input.description,
  }
  if (itemId) body.status = input.status
  await request(itemId ? `/api/todos/${encodeURIComponent(itemId)}` : '/api/todos', {
    method: itemId ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

export async function deleteTodo(id: string): Promise<void> {
  await request(`/api/todos/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
