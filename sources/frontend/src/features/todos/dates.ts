function localMidnight(value: string, nextDay: boolean): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) throw new Error('Inserisci una data valida.')

  const [, yearText, monthText, dayText] = match
  const year = Number(yearText)
  const month = Number(monthText)
  const day = Number(dayText)
  const date = new Date(0)
  date.setFullYear(year, month - 1, day)
  date.setHours(0, 0, 0, 0)
  if (year < 1 || date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    throw new Error('Inserisci una data valida.')
  }

  if (nextDay) {
    // Construct the next local midnight independently: a calendar day is not always 24 hours.
    const calendar = new Date(0)
    calendar.setUTCFullYear(year, month - 1, day + 1)
    calendar.setUTCHours(0, 0, 0, 0)
    date.setFullYear(calendar.getUTCFullYear(), calendar.getUTCMonth(), calendar.getUTCDate())
    date.setHours(0, 0, 0, 0)
  }

  if (date.getUTCFullYear() < 1 || date.getUTCFullYear() > 9999) {
    throw new Error('La data selezionata non è supportata.')
  }
  return date
}

export function dateRange(from: string, to: string): { createdFrom?: string; createdBefore?: string } {
  if (from && to && from > to) throw new Error('La data iniziale deve precedere quella finale.')
  return {
    createdFrom: from ? localMidnight(from, false).toISOString() : undefined,
    createdBefore: to ? localMidnight(to, true).toISOString() : undefined,
  }
}

const dateFormatter = new Intl.DateTimeFormat('it-IT', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

export function formatDate(value: string): string {
  return dateFormatter.format(new Date(value))
}
