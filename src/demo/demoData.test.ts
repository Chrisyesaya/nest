import { expect, test } from 'vitest'
import { dailyAllowance } from '../finance/allowance'
import { accountBalance } from '../finance/balance'
import { addDays } from '../finance/date'
import { checkDraft } from '../finance/draft'
import { createDemoData } from './demoData'

test('demo masuk akal kalau dibuka pada hari apa pun', () => {
  for (let today = '2027-01-01'; today < '2028-04-01'; today = addDays(today, 1)) {
    const { accounts, categories, transactions, payday } = createDemoData(today)
    const allowance = dailyAllowance(categories, transactions, today, payday)
    expect(allowance.status === 'available' && allowance.amount, today).toBeGreaterThan(0)
    for (const account of accounts) {
      expect(accountBalance(account, transactions, today), `${account.id} ${today}`).toBeGreaterThanOrEqual(0)
    }
  }
})

test('semua transaksi demo sah dan id-nya unik', () => {
  const { categories, transactions } = createDemoData('2026-12-31')
  expect(new Set(transactions.map(({ id }) => id)).size).toBe(transactions.length)
  for (const transaction of transactions) {
    expect(checkDraft(transaction, categories)).toMatchObject({
      ok: true,
      fields: { categoryId: transaction.categoryId },
    })
  }
})
