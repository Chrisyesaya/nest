import { addDays } from './date'
import type { Draft } from './draft'
import { parseAmount } from './rupiah'
import type { Account, Category, LocalDate, Transaction } from './types'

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
      note: toNote(rest.replace(TRANSFER, ' ').replace(TOP_UP, ' ')),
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
type Mention = Match & { accountId: string; role: 'from' | 'to' | null }

const WORD_START = '(?<![\\p{L}\\p{N}])'
const WORD_END = '(?![\\p{L}\\p{N}])'
const TRANSFER = wholeWord('transfer')
const TOP_UP = wholeWord('top\\s*up')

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
    role: match[1] ? (match[1].toLowerCase() === 'ke' ? 'to' : 'from') : null,
  }))
}

/** Transfer hanya kalau tujuannya akun sendiri. "transfer 500rb ke budi" adalah pengeluaran. */
function findTransfer(text: string, mentions: Mention[], defaultAccountId: string | null) {
  const topUp = findTopUpTarget(text, mentions)
  if (topUp) {
    // Asal top up tidak ditebak dari akun terakhir, karena sering kali itu e-wallet-nya sendiri.
    const from = mentions.find((mention) => mention !== topUp)?.accountId ?? null
    return { accountId: from === topUp.accountId ? null : from, toAccountId: topUp.accountId }
  }

  if (text.search(TRANSFER) === -1) return null
  const hasSource = mentions.some((mention) => mention.role === 'from')
  const to =
    mentions.find((mention) => mention.role === 'to') ??
    (hasSource ? mentions.find((mention) => mention.role === null) : mentions[1])
  if (!to) return null
  const from = mentions.find((mention) => mention !== to)?.accountId ?? defaultAccountId
  return { accountId: from === to.accountId ? null : from, toAccountId: to.accountId }
}

/** "top up gopay" mengisi GoPay, tapi "top up game gopay" adalah belanja memakai GoPay. */
function findTopUpTarget(text: string, mentions: Mention[]): Mention | undefined {
  const [topUp] = findAll(text, TOP_UP)
  if (!topUp) return undefined
  const end = topUp.index + topUp.length
  return mentions.find(
    ({ index, role }) =>
      role === 'to' ||
      (role === null && index >= end && /^\s*(saldo\s*)?$/i.test(text.slice(end, index))),
  )
}

const DATE_WORDS = wholeWord(
  [
    'kemarin\\s+(?:lusa|dulu)',
    'kemarin',
    'hari\\s+ini',
    'besok',
    'lusa',
    '(?:minggu|bulan)\\s+(?:lalu|depan)',
    '(?:tanggal|tgl)\\s*\\d{1,2}',
    '\\d{1,2}[/-]\\d{1,2}(?:[/-]\\d{2,4})?',
  ].join('|'),
)

/** Hanya "kemarin" dan "hari ini" yang dibaca. Keterangan waktu lain diisi pengguna, bukan ditebak. */
function findDate(text: string, today: LocalDate): { value: LocalDate | null; matches: Match[] } {
  const matches = findAll(text, DATE_WORDS)
  if (matches.length === 0) return { value: today, matches }
  const words = new Set(matches.map((match) => match.text.toLowerCase().replace(/\s+/g, ' ')))
  if (words.size > 1) return { value: null, matches }
  if (words.has('hari ini')) return { value: today, matches }
  return { value: words.has('kemarin') ? addDays(today, -1) : null, matches }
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
