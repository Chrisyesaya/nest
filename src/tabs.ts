import type { ComponentType } from 'react'
import { BudgetPage } from './pages/BudgetPage'
import { ReportPage } from './pages/ReportPage'
import { TodayPage } from './pages/TodayPage'
import { TransactionsPage } from './pages/TransactionsPage'

type Tab = { path: string; label: string; Page: ComponentType }

export const tabs: Tab[] = [
  { path: '/', label: 'Hari ini', Page: TodayPage },
  { path: '/transaksi', label: 'Transaksi', Page: TransactionsPage },
  { path: '/anggaran', label: 'Anggaran', Page: BudgetPage },
  { path: '/laporan', label: 'Laporan', Page: ReportPage },
]
