export const todoStatuses = ['Todo', 'Doing', 'Done'] as const
export type TodoStatus = (typeof todoStatuses)[number]

export function isTodoStatus(value: string): value is TodoStatus {
  return todoStatuses.some(status => status === value)
}

export const statusLabels: Record<TodoStatus, string> = {
  Todo: 'Da fare',
  Doing: 'In corso',
  Done: 'Completata',
}

export interface TodoItem {
  id: string
  title: string
  description: string | null
  status: TodoStatus
  creationDate: string
}

export interface TodoPage {
  items: TodoItem[]
  page: number
  total: number
}

export interface TodoFilters {
  search: string
  status: TodoStatus | ''
  createdFrom: string
  createdTo: string
}

export interface TodoInput {
  title: string
  description: string | null
  status: TodoStatus
}
