import { describe, expect, it } from 'vitest'
import { formatDate, formatDateTime, formatPercent } from './format'

describe('format helpers', () => {
  it('formats a valid ISO date', () => {
    expect(formatDate('2026-12-11T12:00:00Z')).toContain('2026')
  })

  it('returns a dash for invalid dates', () => {
    expect(formatDate('not-a-date')).toBe('—')
    expect(formatDateTime('')).toBe('—')
  })

  it('computes percentages and guards a zero total', () => {
    expect(formatPercent(1, 4)).toBe('25%')
    expect(formatPercent(0, 0)).toBe('0%')
  })
})
