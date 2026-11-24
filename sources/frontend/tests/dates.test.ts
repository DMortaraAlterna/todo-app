import process from 'node:process'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { dateRange } from '../src/features/todos/dates'

describe('local date filters', () => {
  const originalTimezone = process.env.TZ

  beforeAll(() => { process.env.TZ = 'Europe/Rome' })
  afterAll(() => {
    if (originalTimezone === undefined) delete process.env.TZ
    else process.env.TZ = originalTimezone
  })

  it('uses the next local midnight across daylight saving changes', () => {
    expect(dateRange('2026-03-29', '2026-03-29')).toEqual({
      createdFrom: '2026-03-28T23:00:00.000Z',
      createdBefore: '2026-03-29T22:00:00.000Z',
    })
    expect(dateRange('2026-10-25', '2026-10-25')).toEqual({
      createdFrom: '2026-10-24T22:00:00.000Z',
      createdBefore: '2026-10-25T23:00:00.000Z',
    })
  })

  it('rejects invalid and reversed dates', () => {
    expect(() => dateRange('2026-02-30', '')).toThrow()
    expect(() => dateRange('2026-04-02', '2026-04-01')).toThrow()
  })
})
