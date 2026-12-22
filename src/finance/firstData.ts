import type { AmountInput } from './rupiah'
import type { Category, NestData } from './types'

/** Yang diisi pengguna baru sebelum mulai mencatat. */
export type FirstData = Omit<NestData, 'transactions'>

export type FirstDraft = {
  accounts: { id: string; name: string; balance: AmountInput }[]
  payday: number | null
  /** Batas per id kategori. */
  limits: Record<string, AmountInput>
}

/** Pesan per isian: id akun, id kategori, atau "payday". */
export type FirstErrors = Record<string, string>

/**
 * Baris akun yang kosong dilewati. Tagihan tetap tanpa nominal tidak dibuat, supaya tidak ada
 * tagihan "belum dibayar" yang sebenarnya tidak dipunyai pengguna.
 */
export function checkFirstData(
  { accounts, payday, limits }: FirstDraft,
  categories: Category[],
): { ok: true; data: FirstData } | { ok: false; errors: FirstErrors } {
  const errors: FirstErrors = {}

  const filled = accounts.filter(({ name, balance }) => name.trim() !== '' || balance !== null)
  const names = new Set<string>()
  for (const { id, name, balance } of filled) {
    const key = name.trim().toLowerCase()
    if (key === '') errors[id] = 'Isi nama akunnya.'
    else if (names.has(key)) errors[id] = 'Nama akun ini sudah ada.'
    else if (balance === undefined) errors[id] = 'Tulis saldonya, misalnya 250rb.'
    names.add(key)
  }
  if (filled.length === 0 && accounts[0]) errors[accounts[0].id] = 'Isi minimal satu akun.'

  for (const { id } of categories) {
    if (id in limits && limits[id] === undefined) errors[id] = 'Tulis nominalnya, misalnya 500rb.'
  }
  if (payday === null) errors.payday = 'Pilih tanggal gajianmu.'

  if (payday === null || Object.keys(errors).length > 0) return { ok: false, errors }
  return {
    ok: true,
    data: {
      payday,
      accounts: filled.map(({ id, name, balance }) => ({ id, name: name.trim(), openingBalance: balance ?? 0 })),
      categories: categories
        .map((category) => ({ ...category, monthlyLimit: limits[category.id] ?? null }))
        .filter(({ isFixed, monthlyLimit }) => !isFixed || monthlyLimit !== null),
    },
  }
}
