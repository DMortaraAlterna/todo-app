import { useState } from 'react'
import type { FormEvent } from 'react'
import { isTodoStatus, statusLabels, todoStatuses } from './types'
import type { TodoInput, TodoItem, TodoStatus } from './types'

interface TodoFormProps {
  item: TodoItem | null
  busy: boolean
  error: string | null
  onCancel: () => void
  onSave: (input: TodoInput) => void
}

export function TodoForm({ item, busy, error, onCancel, onSave }: TodoFormProps) {
  const [title, setTitle] = useState(item?.title ?? '')
  const [description, setDescription] = useState(item?.description ?? '')
  const [status, setStatus] = useState<TodoStatus>(item?.status ?? 'Todo')
  const [titleError, setTitleError] = useState('')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!title.trim()) {
      setTitleError('Inserisci un titolo.')
      return
    }
    if (/[\r\n]/.test(title.trim())) {
      setTitleError('Il titolo deve essere su una sola riga.')
      return
    }
    setTitleError('')
    onSave({ title: title.trim(), description: description || null, status })
  }

  return (
    <section className="editor card" aria-labelledby="editor-heading">
      <div className="editor-heading">
        <div>
          <span className="eyebrow">{item ? 'MODIFICA ATTIVITÀ' : 'NUOVA ATTIVITÀ'}</span>
          <h2 id="editor-heading">{item ? 'Aggiorna i dettagli' : 'A cosa vuoi dedicarti?'}</h2>
        </div>
        <button className="icon-button close-button" type="button" onClick={onCancel} disabled={busy} aria-label="Chiudi modulo">×</button>
      </div>
      <form onSubmit={submit} noValidate>
        <div className="form-grid">
          <div className="field title-field">
            <label htmlFor="todo-title">Titolo <span aria-hidden="true">*</span></label>
            <input id="todo-title" value={title} onChange={event => { setTitle(event.target.value); setTitleError('') }}
              maxLength={200} disabled={busy} placeholder="Es. Preparare la presentazione" aria-required="true"
              aria-invalid={Boolean(titleError)} aria-describedby={titleError ? 'title-error' : undefined} autoFocus />
            {titleError && <p className="field-error" id="title-error">{titleError}</p>}
          </div>
          {item && <div className="field">
            <label htmlFor="todo-status">Stato</label>
            <select id="todo-status" value={status} disabled={busy} onChange={event => {
              if (isTodoStatus(event.target.value)) setStatus(event.target.value)
            }}>
              {todoStatuses.map(value => <option key={value} value={value}>{statusLabels[value]}</option>)}
            </select>
          </div>}
          <div className="field description-field">
            <label htmlFor="todo-description">Descrizione <span className="optional">facoltativa</span></label>
            <textarea id="todo-description" value={description} onChange={event => setDescription(event.target.value)}
              maxLength={2000} disabled={busy} rows={3} placeholder="Aggiungi qualche dettaglio..." />
          </div>
        </div>
        {error && <p className="notice error" role="alert">{error}</p>}
        <div className="form-actions">
          <span className="form-hint">* Campo obbligatorio</span>
          <div className="action-group">
            <button type="button" className="button secondary" onClick={onCancel} disabled={busy}>Annulla</button>
            <button type="submit" className="button primary" disabled={busy}>{busy ? 'Salvataggio...' : item ? 'Salva modifiche' : 'Crea attività'}</button>
          </div>
        </div>
      </form>
    </section>
  )
}
