import { useEffect, useState } from 'react'
import { deleteTodo, listTodos, saveTodo } from './api'
import { formatDate } from './dates'
import { TodoForm } from './TodoForm'
import { isTodoStatus, statusLabels, todoStatuses } from './types'
import type { TodoFilters, TodoInput, TodoItem, TodoPage } from './types'

const initialFilters: TodoFilters = { search: '', status: '', createdFrom: '', createdTo: '' }

function message(error: unknown): string {
  return error instanceof Error ? error.message : 'Si è verificato un errore inatteso.'
}

export function TodoApp() {
  const [filters, setFilters] = useState(initialFilters)
  const [page, setPage] = useState(1)
  const [refresh, setRefresh] = useState(0)
  const [result, setResult] = useState<TodoPage | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [operationError, setOperationError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState('')
  const [editor, setEditor] = useState<{ item: TodoItem | null } | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      setLoading(true)
      setLoadError(null)
      try {
        const data = await listTodos(filters, page, controller.signal)
        if (controller.signal.aborted) return
        const lastPage = Math.max(1, Math.ceil(data.total / 10))
        if (page > lastPage) {
          setPage(lastPage)
          return
        }
        setResult(data)
      } catch (error) {
        if (!controller.signal.aborted) setLoadError(message(error))
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    void load()
    return () => controller.abort()
  }, [filters, page, refresh])

  function changeFilters(changes: Partial<TodoFilters>) {
    setPage(1)
    setFilters(current => ({ ...current, ...changes }))
    setFeedback('')
  }

  function openEditor(item: TodoItem | null) {
    setOperationError(null)
    setFeedback('')
    setEditor({ item })
  }

  async function handleSave(input: TodoInput) {
    if (!editor || busy) return
    setBusy(true)
    setOperationError(null)
    try {
      await saveTodo(editor.item?.id ?? null, input)
      setFeedback(editor.item ? 'Attività aggiornata.' : 'Attività creata.')
      setEditor(null)
      if (!editor.item) setPage(1)
      setRefresh(current => current + 1)
    } catch (error) {
      setOperationError(message(error))
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete(item: TodoItem) {
    if (busy || !window.confirm(`Eliminare l'attività "${item.title}"?`)) return
    setBusy(true)
    setOperationError(null)
    setFeedback('')
    try {
      await deleteTodo(item.id)
      if (editor?.item?.id === item.id) setEditor(null)
      setFeedback('Attività eliminata.')
      setRefresh(current => current + 1)
    } catch (error) {
      setOperationError(message(error))
    } finally {
      setBusy(false)
    }
  }

  const total = result?.total ?? 0
  const lastPage = Math.max(1, Math.ceil(total / 10))
  const hasFilters = Boolean(filters.search || filters.status || filters.createdFrom || filters.createdTo)

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true"><CheckIcon /></span>
            <span>focus<span className="brand-dot">.</span></span>
          </div>
          <span className="topbar-label">IL TUO SPAZIO DI LAVORO</span>
        </div>
      </header>

      <main className="workspace">
        <div className="page-heading">
          <div>
            <p className="eyebrow"><span className="eyebrow-dot" /> ORGANIZZA LA TUA GIORNATA</p>
            <h1>Le mie attività<span className="heading-dot">.</span></h1>
            <p className="subtitle">Un po' di ordine, un passo alla volta.</p>
          </div>
          <button className="button primary new-button" type="button" onClick={() => openEditor(null)} disabled={busy}>
            <span className="plus" aria-hidden="true">+</span> Nuova attività
          </button>
        </div>

        {editor && <TodoForm key={editor.item?.id ?? 'new'} item={editor.item} busy={busy} error={operationError}
          onCancel={() => { setEditor(null); setOperationError(null) }} onSave={handleSave} />}

        {feedback && <p className="notice success" role="status">{feedback}</p>}
        {!editor && operationError && <p className="notice error" role="alert">{operationError}</p>}

        <section className="card list-card" aria-labelledby="list-heading">
          <div className="list-heading">
            <div>
              <p className="eyebrow">LA TUA LISTA</p>
              <h2 id="list-heading">Tutte le attività</h2>
            </div>
            {!loading && !loadError && <span className="count-pill">{total} {total === 1 ? 'risultato' : 'risultati'}</span>}
          </div>

          <div className="filters">
            <div className="field search-field">
              <label htmlFor="search">Cerca</label>
              <div className="search-input">
                <SearchIcon />
                <input id="search" type="search" placeholder="Cerca un'attività..." value={filters.search}
                  onChange={event => changeFilters({ search: event.target.value })} />
              </div>
            </div>
            <div className="field">
              <label htmlFor="filter-status">Stato</label>
              <select id="filter-status" value={filters.status} onChange={event => {
                const value = event.target.value
                if (value === '' || isTodoStatus(value)) changeFilters({ status: value })
              }}>
                <option value="">Tutti gli stati</option>
                {todoStatuses.map(value => <option key={value} value={value}>{statusLabels[value]}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="date-from">Dal</label>
              <input id="date-from" type="date" value={filters.createdFrom}
                onChange={event => changeFilters({ createdFrom: event.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="date-to">Al</label>
              <input id="date-to" type="date" value={filters.createdTo}
                onChange={event => changeFilters({ createdTo: event.target.value })} />
            </div>
            {hasFilters && <button className="clear-filters" type="button" onClick={() => { setPage(1); setFilters(initialFilters) }}>Cancella filtri</button>}
          </div>

          <div aria-live="polite" aria-busy={loading}>
            {loading ? <div className="empty-state"><span className="spinner" aria-hidden="true" /><p>Caricamento attività...</p></div> :
              loadError ? <div className="empty-state error-state" role="alert"><p>{loadError}</p>
                <button className="button secondary" type="button" onClick={() => setRefresh(current => current + 1)}>Riprova</button></div> :
                result && result.items.length === 0 ? <div className="empty-state">
                  <div className="empty-icon" aria-hidden="true"><CheckIcon /></div>
                  <h3>{hasFilters ? 'Nessun risultato' : 'La tua lista è vuota'}</h3>
                  <p>{hasFilters ? 'Prova a modificare i filtri di ricerca.' : 'Aggiungi la tua prima attività e inizia da qui.'}</p>
                </div> : <ul className="todo-list">
                  {result?.items.map(item => <li className="todo-row" key={item.id}>
                    <span className={`status-indicator ${item.status}`} aria-hidden="true">{item.status === 'Done' && <CheckIcon />}</span>
                    <div className="todo-content">
                      <div className="todo-title-line">
                        <h3>{item.title}</h3>
                        <span className={`badge ${item.status}`}>{statusLabels[item.status]}</span>
                      </div>
                      {item.description && <p className="todo-description">{item.description}</p>}
                      <p className="todo-date">Creata il {formatDate(item.creationDate)}</p>
                    </div>
                    <div className="row-actions">
                      <button className="icon-button" type="button" onClick={() => openEditor(item)} disabled={busy}
                        aria-label={`Modifica ${item.title}`} title="Modifica"><EditIcon /></button>
                      <button className="icon-button delete-button" type="button" onClick={() => handleDelete(item)} disabled={busy}
                        aria-label={`Elimina ${item.title}`} title="Elimina"><TrashIcon /></button>
                    </div>
                  </li>)}
                </ul>}
          </div>

          {!loading && !loadError && result && total > 0 && <div className="pagination">
            <span>Mostrati {(page - 1) * 10 + 1}–{Math.min(page * 10, total)} di {total}</span>
            <div className="page-controls">
              <button type="button" className="page-button" disabled={page === 1} onClick={() => setPage(current => current - 1)} aria-label="Pagina precedente">‹</button>
              <span>Pagina {page} di {lastPage}</span>
              <button type="button" className="page-button" disabled={page >= lastPage} onClick={() => setPage(current => current + 1)} aria-label="Pagina successiva">›</button>
            </div>
          </div>}
        </section>
        <footer className="footer"><span>FOCUS / TODO APP</span><span>Un'attività alla volta.</span></footer>
      </main>
    </div>
  )
}

function CheckIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 4 4L19 6" /></svg>
}

function SearchIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m16 16 4 4" /></svg>
}

function EditIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" /></svg>
}

function TrashIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3" /></svg>
}
