import type { Category } from './types'

const expense = { type: 'expense', isFixed: false, monthlyLimit: null } as const
const bill = { type: 'expense', isFixed: true, monthlyLimit: null } as const
const income = { type: 'income', isFixed: false, monthlyLimit: null } as const

/** Kategori bawaan untuk isian pertama dan mode demo. */
export const defaultCategories: Category[] = [
  { ...expense, id: 'makan', name: 'Makan & minum', keywords: ['makan', 'kopi', 'nasi', 'sarapan', 'bakso', 'ayam', 'mie', 'teh', 'jajan', 'martabak'] },
  { ...expense, id: 'transport', name: 'Transport', keywords: ['bensin', 'parkir', 'ojek', 'tol', 'kereta', 'gojek', 'grab'] },
  { ...expense, id: 'belanja', name: 'Belanja', keywords: ['belanja', 'sabun', 'indomaret', 'alfamart', 'baju'] },
  { ...expense, id: 'hiburan', name: 'Hiburan', keywords: ['nonton', 'bioskop', 'game', 'buku'] },
  { ...expense, id: 'kesehatan', name: 'Kesehatan', keywords: ['obat', 'dokter', 'vitamin'] },
  { ...bill, id: 'kos', name: 'Kos', keywords: ['kos'] },
  { ...bill, id: 'internet', name: 'Internet', keywords: ['internet', 'wifi'] },
  { ...bill, id: 'listrik', name: 'Listrik', keywords: ['listrik', 'token'] },
  { ...income, id: 'gaji', name: 'Gaji', keywords: ['gaji'] },
  { ...income, id: 'lainnya', name: 'Pemasukan lain', keywords: ['bonus', 'cashback', 'refund'] },
]
