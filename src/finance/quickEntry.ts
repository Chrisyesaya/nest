import { addDays } from './date'
import { parseAmount } from './rupiah'
import type { Account, Category, LocalDate, Transaction } from './types'

/** Hasil bacaan yang masih bisa dikoreksi. null berarti pengguna perlu mengisinya. */
export type Draft = Pick<Transaction, 'type' | 'date' | 'note' | 'toAccountId' | 'categoryId'> & {
  amount: number | null
  accountId: string | null
}

type Context = {
  accounts: Account[]
  categories: Category[]
  /** Transaksi sebelumnya, untuk menebak kategori dan akun. */
  history: Transaction[]
  today: LocalDate
}

/** Membaca kalimat seperti "kopi 25rb gopay" atau "transfer 500rb bca ke gopay". */
export function parseQuickEntry(text: string, context: Context): Draft {
  const mentions = findAccounts(text, context.accounts)
  const latest = newestFirst(context.history)
  const defaultAccountId = latest[0]?.accountId ?? context.accounts[0]?.id ?? null

  const transfer = findTransfer(text, mentions, defaultAccountId)
  const used = transfer ? mentions : mentions.slice(-1)
  let rest = removeAll(text, used)

  const date = findDate(rest, context.today)
  rest = removeAll(rest, date.matches)

  const amount = findAmount(rest)
  rest = removeAll(rest, amount.matches)

  const common = { amount: amount.value, date: date.value }
  if (transfer) {
    return {
      ...common,
      ...transfer,
      type: 'transfer',
      note: toNote(rest.replace(TRANSFER, ' ')),
      categoryId: null,
    }
  }

  const note = toNote(rest)
  const category = guessCategory(note, context.categories, latest)
  return {
    ...common,
    type: category?.type ?? 'expense',
    note,
    accountId: used[0]?.accountId ?? defaultAccountId,
    toAccountId: null,
    categoryId: category?.id ?? null,
  }
}

type Match = { index: number; length: number }
type Mention = Match & { accountId: string; isDestination: boolean }

const WORD_START = '(?<![\\p{L}\\p{N}])'
const WORD_END = '(?![\\p{L}\\p{N}])'
const TRANSFER = wholeWord('transfer')

function findAccounts(text: string, accounts: Account[]): Mention[] {
  if (accounts.length === 0) return []
  // Nama terpanjang dulu, supaya "BCA Digital" tidak terbaca sebagai "BCA".
  const names = accounts
    .map((account) => escapeRegExp(account.name))
    .sort((a, b) => b.length - a.length)
  const pattern = wholeWord(`(?:(pakai|pake|via|lewat|dari|ke)\\s+)?(${names.join('|')})`)
  return [...text.matchAll(pattern)].map((match) => ({
    index: match.index,
    length: match[0].length,
    accountId: accounts.find((account) => sameText(account.name, match[2]!))!.id,
    isDestination: match[1]?.toLowerCase() === 'ke',
  }))
}

/** Transfer hanya kalau tujuannya akun sendiri. "transfer 500rb ke budi" adalah pengeluaran. */
function findTransfer(text: string, mentions: Mention[], defaultAccountId: string | null) {
  if (text.search(TRANSFER) === -1) return null
  const to = mentions.find((mention) => mention.isDestination) ?? mentions[1]
  if (!to) return null
  const from = mentions.find((mention) => mention !== to)?.accountId ?? defaultAccountId
  return { accountId: from === to.accountId ? null : from, toAccountId: to.accountId }
}

function findDate(text: string, today: LocalDate): { value: LocalDate; matches: Match[] } {
  const matches = findAll(text, wholeWord('kemarin|hari\\s+ini'))
  const isYesterday = matches[0]?.text.toLowerCase() === 'kemarin'
  return { value: isYesterday ? addDays(today, -1) : today, matches }
}

const NUMBER = /(?<![\p{L}\p{N}]|\d[.,])(rp\.?\s*)?(\d+(?:[.,]\d+)*)(\s*(?:ribu|rb|k|juta|jt))?(?![\p{L}\p{N}]|[.,]\d)/giu

/** Angka polos di bawah ini dianggap jumlah barang, bukan harga: "2 kopi 50rb". */
const SMALLEST_PLAIN_AMOUNT = 100

function findAmount(text: string): { value: number | null; matches: Match[] } {
  const numbers = [...text.matchAll(NUMBER)].map((match) => ({
    index: match.index,
    length: match[0].length,
    value: parseAmount(match[0]),
    isMarked: Boolean(match[1] || match[3] || /^\d{1,3}(\.\d{3})+$/.test(match[2]!)),
  }))
  const marked = numbers.filter((number) => number.isMarked)
  const candidates =
    marked.length > 0
      ? marked
      : numbers.filter(({ value }) => value !== null && value >= SMALLEST_PLAIN_AMOUNT)

  // Dua nominal dalam satu kalimat tidak ditebak. Pengguna yang mengisi.
  const [only] = candidates
  if (candidates.length !== 1 || !only || only.value === null) return { value: null, matches: [] }
  return { value: only.value, matches: [only] }
}

/** Dari catatan yang sama sebelumnya, lalu dari kata kunci kategori. */
function guessCategory(
  note: string,
  categories: Category[],
  latest: Transaction[],
): Category | undefined {
  if (note === '') return undefined
  for (const transaction of latest) {
    if (!sameText(transaction.note, note)) continue
    const category = categories.find(({ id }) => id === transaction.categoryId)
    if (category) return category
  }
  return categories.find(({ keywords }) =>
    keywords.some((keyword) => note.search(wholeWord(escapeRegExp(keyword))) !== -1),
  )
}

function newestFirst(transactions: Transaction[]): Transaction[] {
  return transactions.toSorted((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
}

function toNote(text: string): string {
  const note = text.replace(/\s+/g, ' ').replace(/^[\s,.;:-]+|[\s,.;:-]+$/g, '')
  return note.charAt(0).toUpperCase() + note.slice(1)
}

function findAll(text: string, pattern: RegExp) {
  return [...text.matchAll(pattern)].map((match) => ({
    index: match.index,
    length: match[0].length,
    text: match[0],
  }))
}

/** Dihapus dari belakang supaya posisi temuan lain tidak bergeser. */
function removeAll(text: string, matches: Match[]): string {
  return matches.reduceRight(
    (rest, { index, length }) => `${rest.slice(0, index)} ${rest.slice(index + length)}`,
    text,
  )
}

function wholeWord(pattern: string): RegExp {
  return new RegExp(`${WORD_START}(?:${pattern})${WORD_END}`, 'giu')
}

function sameText(a: string, b: string): boolean {
  return a.toLowerCase() === b.toLowerCase()
}

function escapeRegExp(text: string): string {
  return text.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&')
}
