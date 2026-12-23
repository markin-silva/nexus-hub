import { describe, expect, it } from 'vitest'
import { addMonths, formatDate, lastDayOfMonth, monthLabel, todayIn } from './dates'
import { amountToInput, formatMoney, parseAmount } from './money'
import { PERIOD_SHORTCUTS, activeShortcut, normalizePeriod } from './period'

describe('money', () => {
  it('parses Brazilian and plain decimal text into minor units', () => {
    expect(parseAmount('218,90', 'BRL')).toBe(21890)
    expect(parseAmount('1.234,56', 'BRL')).toBe(123456)
    expect(parseAmount('1234.5', 'BRL')).toBe(123450)
    expect(parseAmount('7', 'BRL')).toBe(700)
  })

  it('rejects text that is not an amount for the currency', () => {
    expect(parseAmount('abc', 'BRL')).toBeNull()
    expect(parseAmount('', 'BRL')).toBeNull()
    expect(parseAmount('1,234', 'BRL')).toBeNull()
    expect(parseAmount('10,5', 'JPY')).toBeNull()
    expect(parseAmount('-5,00', 'BRL')).toBeNull()
  })

  it('accepts negative amounts only when asked (balances)', () => {
    expect(parseAmount('-50,00', 'BRL', true)).toBe(-5000)
  })

  it('formats minor units with the currency exponent', () => {
    expect(formatMoney(21890, 'BRL')).toMatch(/R\$\s?218,90/)
    expect(formatMoney(500, 'JPY')).toMatch(/500/)
    expect(amountToInput(21890, 'BRL')).toBe('218,90')
    expect(amountToInput(500, 'JPY')).toBe('500')
  })
})

describe('dates', () => {
  it('uses the time zone to decide what today is', () => {
    const now = new Date('2026-12-01T01:00:00Z')
    expect(todayIn('America/Sao_Paulo', now)).toBe('2026-11-30')
    expect(todayIn('UTC', now)).toBe('2026-12-01')
  })

  it('moves across year boundaries', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01')
    expect(addMonths('2026-01', -1)).toBe('2025-12')
  })

  it('formats calendar dates without shifting the day', () => {
    expect(formatDate('2026-12-15')).toBe('15/12/2026')
    expect(monthLabel('2026-12')).toBe('dezembro de 2026')
    expect(lastDayOfMonth('2028-02')).toBe('2028-02-29')
  })
})

describe('period', () => {
  it('falls back to the current month and keeps the range ordered', () => {
    expect(normalizePeriod('2026-05', '2026-03')).toEqual({ from: '2026-03', to: '2026-05' })
    expect(normalizePeriod('nope', null).from).toMatch(/^\d{4}-\d{2}$/)
  })

  it('offers shortcuts relative to a month and recognizes the active one', () => {
    const year = PERIOD_SHORTCUTS.find((shortcut) => shortcut.id === 'this-year')!
    expect(year.period('2026-12')).toEqual({ from: '2026-01', to: '2026-12' })

    const thisMonth = PERIOD_SHORTCUTS[0].period(todayIn().slice(0, 7))
    expect(activeShortcut(thisMonth)).toBe('this-month')
  })
})
