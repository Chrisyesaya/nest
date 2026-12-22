import { afterEach, describe, expect, test, vi } from 'vitest'
import { addDays, daysLeftInMonth, isSameMonth, isValidDate, toLocalDate } from './date'

afterEach(() => vi.unstubAllEnvs())

describe('tanggal mengikuti perangkat, bukan UTC', () => {
  test.each([
    ['Asia/Jakarta', '2026-12-31T16:59:59Z', '2026-12-31'],
    ['Asia/Jakarta', '2026-12-31T17:00:00Z', '2027-01-01'],
    ['Asia/Jayapura', '2026-12-31T15:00:00Z', '2027-01-01'],
    ['America/Los_Angeles', '2027-01-01T07:59:59Z', '2026-12-31'],
    ['UTC', '2026-12-31T23:59:59Z', '2026-12-31'],
  ])('%s, %s menjadi %s', (zone, moment, date) => {
    vi.stubEnv('TZ', zone)
    expect(toLocalDate(new Date(moment))).toBe(date)
  })
})

test.each([
  ['2026-12-01', 31],
  ['2026-12-31', 1],
  ['2026-04-01', 30],
  ['2026-02-01', 28],
  ['2028-02-01', 29],
  ['2028-02-29', 1],
  ['2100-02-01', 28],
])('sisa hari dari %s adalah %d', (date, days) => {
  expect(daysLeftInMonth(date)).toBe(days)
})

test.each([
  ['2026-12-31', 1, '2027-01-01'],
  ['2027-01-01', -1, '2026-12-31'],
  ['2028-03-01', -1, '2028-02-29'],
  ['2026-03-01', -1, '2026-02-28'],
])('%s ditambah %d hari menjadi %s', (date, days, result) => {
  expect(addDays(date, days)).toBe(result)
})

test('bulan yang sama di tahun lain bukan bulan yang sama', () => {
  expect(isSameMonth('2026-12-01', '2026-12-31')).toBe(true)
  expect(isSameMonth('2025-12-01', '2026-12-01')).toBe(false)
})

test('hanya tanggal yang benar-benar ada yang diterima', () => {
  expect(['2026-12-31', '2028-02-29'].every(isValidDate)).toBe(true)
  const invalid = ['', 'kemarin', '2026-02-29', '2026-04-31', '2026-13-01', '2026-00-10', '2026-1-1']
  expect(invalid.filter(isValidDate)).toEqual([])
})
