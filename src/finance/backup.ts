import { isValidDate } from './date'
import type { Account, Category, NestData, Transaction } from './types'

const VERSION = 1

/** Isi berkas cadangan: semua data, supaya bisa dilanjutkan di perangkat lain. */
export function toBackup(data: NestData, savedAt: string): string {
  return JSON.stringify({ app: 'Nest', version: VERSION, savedAt, data })
}

export type BackupResult = { ok: true; savedAt: string; data: NestData } | { ok: false; reason: string }

/** Berkasnya bisa berasal dari mana saja, jadi semuanya diperiksa dan yang tidak dikenal tidak ikut dibawa. */
export function readBackup(text: string): BackupResult {
  let file: unknown
  try {
    file = JSON.parse(text)
  } catch {
    return { ok: false, reason: 'Berkas ini bukan cadangan Nest.' }
  }
  if (!isRecord(file) || file.app !== 'Nest' || typeof file.version !== 'number') {
    return { ok: false, reason: 'Berkas ini bukan cadangan Nest.' }
  }
  if (file.version > VERSION) {
    return { ok: false, reason: 'Cadangan ini dari Nest yang lebih baru. Perbarui Nest di sini dulu.' }
  }
  const data = checkData(file.data)
  if (!data || !isMoment(file.savedAt)) return { ok: false, reason: 'Isi cadangan ini rusak, jadi tidak dipulihkan.' }
  return { ok: true, savedAt: file.savedAt, data }
}

/** Aturan yang sama dengan database di supabase/migrations. null kalau ada satu saja yang tidak sah. */
export function checkData(value: unknown): NestData | null {
  if (!isRecord(value)) return null
  const { payday } = value
  const accounts = checkList(value.accounts, toAccount)
  const categories = checkList(value.categories, toCategory)
  const transactions = checkList(value.transactions, toTransaction)
  if (!isAmount(payday) || payday < 1 || payday > 31 || !accounts || !categories || !transactions) return null

  const accountIds = new Set(accounts.map(({ id }) => id))
  const categoryTypes = new Map(categories.map(({ id, type }) => [id, type]))
  const isLinked = transactions.every(
    ({ type, accountId, toAccountId, categoryId }) =>
      accountIds.has(accountId) &&
      (toAccountId === null || accountIds.has(toAccountId)) &&
      (categoryId === null || categoryTypes.get(categoryId) === type),
  )
  return isLinked ? { payday, accounts, categories, transactions } : null
}

function toAccount({ id, name, openingBalance }: Fields): Account | null {
  return isId(id) && isName(name) && isAmount(openingBalance) ? { id, name, openingBalance } : null
}

function toCategory({ id, name, type, monthlyLimit, isFixed, keywords }: Fields): Category | null {
  if (!isId(id) || !isName(name) || (type !== 'expense' && type !== 'income')) return null
  if (monthlyLimit !== null && (!isAmount(monthlyLimit) || monthlyLimit <= 0)) return null
  if (typeof isFixed !== 'boolean' || !Array.isArray(keywords) || !keywords.every((word) => typeof word === 'string')) {
    return null
  }
  if (type === 'income' && (monthlyLimit !== null || isFixed)) return null
  return { id, name, type, monthlyLimit, isFixed, keywords }
}

function toTransaction(fields: Fields): Transaction | null {
  const { id, type, amount, date, note, accountId, toAccountId, categoryId, createdAt } = fields
  if (type !== 'expense' && type !== 'income' && type !== 'transfer') return null
  if (!isId(id) || !isAmount(amount) || amount <= 0) return null
  if (typeof date !== 'string' || !isValidDate(date) || typeof note !== 'string' || note.length > 200) return null
  if (!isId(accountId) || !isIdOrNull(toAccountId) || !isIdOrNull(categoryId) || !isMoment(createdAt)) return null
  if ((type === 'transfer') !== (toAccountId !== null) || toAccountId === accountId) return null
  if (type === 'transfer' && categoryId !== null) return null
  return { id, type, amount, date, note, accountId, toAccountId, categoryId, createdAt }
}

type Fields = Record<string, unknown>

/** null kalau ada isi yang tidak sah, atau id yang sama muncul dua kali. */
function checkList<Item extends { id: string }>(value: unknown, check: (fields: Fields) => Item | null): Item[] | null {
  if (!Array.isArray(value)) return null
  const items: Item[] = []
  for (const entry of value) {
    const item = isRecord(entry) ? check(entry) : null
    if (!item) return null
    items.push(item)
  }
  return new Set(items.map(({ id }) => id)).size === items.length ? items : null
}

const isRecord = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const isId = (value: unknown): value is string => typeof value === 'string' && value !== ''
const isIdOrNull = (value: unknown): value is string | null => value === null || isId(value)
const isName = (value: unknown): value is string =>
  typeof value === 'string' && value.trim() !== '' && value.length <= 60
const isAmount = (value: unknown): value is number => Number.isSafeInteger(value)
const isMoment = (value: unknown): value is string => typeof value === 'string' && !Number.isNaN(Date.parse(value))
