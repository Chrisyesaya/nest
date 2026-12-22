const UNIT_ZEROS: Record<string, number> = { rb: 3, ribu: 3, k: 3, jt: 6, juta: 6 }

const PLAIN = /^\d+$/
const GROUPED = /^\d{1,3}(\.\d{3})+$/
const DECIMAL = /^(\d+)[.,](\d+)$/

/** Nominal transaksi: bilangan bulat rupiah dan lebih dari nol. */
export function isValidAmount(amount: number): boolean {
  return Number.isSafeInteger(amount) && amount > 0
}

export function formatRupiah(amount: number): string {
  const digits = Math.abs(amount).toLocaleString('id-ID')
  return amount < 0 ? `-Rp${digits}` : `Rp${digits}`
}

/**
 * Membaca satu nominal, misalnya "25rb", "5,2jt", atau "Rp25.000".
 * Mengembalikan null kalau tidak terbaca atau artinya bisa lebih dari satu.
 */
export function parseAmount(text: string): number | null {
  const match = /^(?:rp\.?\s*)?([\d.,]+)\s*(rb|ribu|k|jt|juta)?$/i.exec(text.trim())
  if (!match) return null
  const digits = toDigits(match[1]!, UNIT_ZEROS[match[2]?.toLowerCase() ?? ''] ?? 0)
  // Angka berawalan nol seperti 0812 adalah nomor, bukan nominal.
  if (digits === null || /^0\d/.test(match[1]!)) return null
  const amount = Number(digits)
  return isValidAmount(amount) ? amount : null
}

/** Isi kolom nominal. null berarti kosong, undefined berarti ada teksnya tapi tidak terbaca. */
export type AmountInput = number | null | undefined

/** Saldo boleh nol atau minus, berbeda dari nominal transaksi. */
export function parseBalance(text: string): number | null {
  const [, minus, rest] = /^(-?)(.*)$/s.exec(text.trim())!
  const amount = /^(?:rp\.?\s*)?0+$/i.test(rest!) ? 0 : parseAmount(rest!)
  return amount && minus ? -amount : amount
}

/** Nol ditambahkan sebagai teks, bukan dikali, supaya 5,2jt tidak kena galat pecahan. */
function toDigits(number: string, zeros: number): string | null {
  if (PLAIN.test(number)) return number + '0'.repeat(zeros)
  if (GROUPED.test(number)) {
    // "1.250jt" bisa berarti 1,25 juta atau 1.250 juta. Lebih aman bertanya.
    return zeros === 0 ? number.replaceAll('.', '') : null
  }
  const decimal = DECIMAL.exec(number)
  if (!decimal || zeros === 0) return null
  const fraction = decimal[2]!.replace(/0+$/, '')
  return fraction.length > zeros ? null : decimal[1]! + fraction.padEnd(zeros, '0')
}
