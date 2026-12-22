import type { ComponentType } from 'react'
import { BudgetPage } from './pages/BudgetPage'
import { ReportPage } from './pages/ReportPage'
import { TodayPage } from './pages/TodayPage'
import { TransactionsPage } from './pages/TransactionsPage'

/** icon: garis SVG di kanvas 24 x 24. */
type Tab = { path: string; label: string; icon: string; Page: ComponentType }

export const tabs: Tab[] = [
  { path: '/', label: 'Hari ini', icon: 'M4 11l8-7 8 7v8.5a.5.5 0 0 1-.5.5h-15a.5.5 0 0 1-.5-.5zM12 20v-5', Page: TodayPage },
  { path: '/transaksi', label: 'Transaksi', icon: 'M4 6h16M4 12h16M4 18h9', Page: TransactionsPage },
  { path: '/anggaran', label: 'Anggaran', icon: 'M4 8h16M4 16h16M9 5v6M15 13v6', Page: BudgetPage },
  { path: '/laporan', label: 'Laporan', icon: 'M5 20v-8M12 20V4M19 20v-5', Page: ReportPage },
]
