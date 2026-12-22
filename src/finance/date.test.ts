import { afterEach, describe, expect, test, vi } from 'vitest'
import { addDays, countDays, isValidDate, payPeriod, toLocalDate } from './date'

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
  ['2026-12-22', 1, '2026-12-01', '2026-12-31'],
  ['2026-12-24', 25, '2026-11-25', '2026-12-24'],
  ['2026-12-25', 25, '2026-12-25', '2027-01-24'],
  ['2027-01-10', 25, '2026-12-25', '2027-01-24'],
  // Gajian tanggal 31 mengikuti hari terakhir bulan yang lebih pendek.
  ['2026-02-27', 31, '2026-01-31', '2026-02-27'],
  ['2026-02-28', 31, '2026-02-28', '2026-03-30'],
  ['2028-02-29', 30, '2028-02-29', '2028-03-29'],
  ['2026-04-30', 31, '2026-04-30', '2026-05-30'],
])('%s dengan gajian tanggal %d masuk periode %s sampai %s', (today, payday, start, end) => {
  expect(payPeriod(today, payday)).toEqual({ start, end })
})

test('periode gajian selalu bersambung, tanpa hari yang hilang atau dobel', () => {
  for (let payday = 1; payday <= 31; payday++) {
    let { end } = payPeriod('2026-01-01', payday)
    while (end < '2028-12-31') {
      const next = payPeriod(addDays(end, 1), payday)
      expect(next.start).toBe(addDays(end, 1))
      expect(payPeriod(next.end, payday)).toEqual(next)
      expect(countDays(next)).toBeGreaterThanOrEqual(28)
      expect(countDays(next)).toBeLessThanOrEqual(31)
      end = next.end
    }
  }
})

test.each([
  ['2026-12-31', 1, '2027-01-01'],
  ['2027-01-01', -1, '2026-12-31'],
  ['2028-03-01', -1, '2028-02-29'],
  ['2026-03-01', -1, '2026-02-28'],
])('%s ditambah %d hari menjadi %s', (date, days, result) => {
  expect(addDays(date, days)).toBe(result)
})

test('hanya tanggal yang benar-benar ada yang diterima', () => {
  expect(['2026-12-31', '2028-02-29'].every(isValidDate)).toBe(true)
  const invalid = ['', 'kemarin', '2026-02-29', '2026-04-31', '2026-13-01', '2026-00-10', '2026-1-1']
  expect(invalid.filter(isValidDate)).toEqual([])
})
