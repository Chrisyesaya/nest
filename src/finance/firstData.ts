import { addDays, payPeriod } from './date'
import type { AmountInput } from './rupiah'
import type { Category, LocalDate, NestData, Transaction } from './types'

export type FirstDraft = {
  accounts: { id: string; name: string; balance: AmountInput }[]
  payday: number | null
  /** Batas per id kategori. */
  limits: Record<string, AmountInput>
  /** Belanja sejak gajian terakhir sampai kemarin. */
  spent: AmountInput
  /** Dibuat saat formulir dibuka, dipakai kalau spent diisi. */
  spentId: string
}

/** Pesan per isian: id akun, id kategori, "payday", atau "spent". */
export type FirstErrors = Record<string, string>

/**
 * Baris akun yang kosong dilewati. Tagihan tetap tanpa nominal tidak dibuat, supaya tidak ada
 * tagihan "belum dibayar" yang sebenarnya tidak dipunyai pengguna.
 */
export function checkFirstData(
  { accounts, payday, limits, spent, spentId }: FirstDraft,
  categories: Category[],
  now: Date,
  today: LocalDate,
): { ok: true; data: NestData } | { ok: false; errors: FirstErrors } {
  const errors: FirstErrors = {}

  const filled = accounts.filter(({ name, balance }) => name.trim() !== '' || balance !== null)
  const names = new Set<string>()
  for (const { id, name, balance } of filled) {
    const key = name.trim().toLowerCase()
    if (key === '') errors[id] = 'Isi nama akunnya.'
    else if (names.has(key)) errors[id] = 'Nama akun ini sudah ada.'
    else if (balance === undefined) errors[id] = 'Tulis saldonya, misalnya 250000.'
    names.add(key)
  }
  if (filled.length === 0 && accounts[0]) errors[accounts[0].id] = 'Isi minimal satu akun.'

  for (const { id } of categories) {
    if (id in limits && limits[id] === undefined) errors[id] = 'Tulis nominalnya, misalnya 500000.'
  }
  if (payday === null) errors.payday = 'Pilih tanggal gajianmu.'
  const isMidPeriod = payday !== null && isAfterPayday(today, payday)
  if (isMidPeriod && spent === undefined) errors.spent = 'Tulis nominalnya, misalnya 500000.'

  if (payday === null || Object.keys(errors).length > 0) return { ok: false, errors }
  // Di hari gajian belum ada yang terpakai, jadi isiannya tidak ditampilkan dan tidak dihitung.
  const spentBefore = isMidPeriod ? (spent ?? 0) : 0
  return {
    ok: true,
    data: {
      payday,
      accounts: filled.map(({ id, name, balance }, index) => ({
        id,
        name: name.trim(),
        // Saldo yang diisi sudah berkurang oleh belanja itu, jadi saldo awalnya ditambah lagi.
        openingBalance: (balance ?? 0) + (index === 0 ? spentBefore : 0),
      })),
      transactions: spentBefore ? [spentBeforeNest(spentId, spentBefore, filled[0]!.id, now, today)] : [],
      categories: categories
        .map((category) => ({ ...category, monthlyLimit: limits[category.id] ?? null }))
        .filter(({ isFixed, monthlyLimit }) => !isFixed || monthlyLimit !== null),
    },
  }
}

/** Benar kalau sudah lewat hari gajian, jadi mungkin sudah ada yang terpakai. */
export function isAfterPayday(today: LocalDate, payday: number): boolean {
  return today > payPeriod(today, payday).start
}

/** Satu pengeluaran tanpa kategori, supaya jatah pertama tidak terlalu besar. Bisa diubah seperti yang lain. */
function spentBeforeNest(id: string, amount: number, accountId: string, now: Date, today: LocalDate): Transaction {
  return {
    id,
    type: 'expense',
    amount,
    date: addDays(today, -1),
    note: 'Sebelum memakai Nest',
    accountId,
    toAccountId: null,
    categoryId: null,
    createdAt: now.toISOString(),
  }
}
