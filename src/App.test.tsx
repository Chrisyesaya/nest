import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { describe, expect, test, vi } from 'vitest'
import { App } from './App'
import { tabs } from './tabs'

// Hanya ada di browser. Kabar versi baru diuji di e2e/pwa.e2e.ts.
vi.mock('virtual:pwa-register', () => ({ registerSW: () => async () => {} }))

function render(path: string) {
  return renderToString(
    <MemoryRouter initialEntries={[path]}>
      <App isDemo />
    </MemoryRouter>,
  )
}

test('ada empat tab sesuai PRD', () => {
  expect(tabs.map((tab) => tab.label)).toEqual(['Hari ini', 'Transaksi', 'Anggaran', 'Laporan'])
})

describe.each(tabs)('tab $label', ({ path, label }) => {
  test('punya satu judul besar yang sama dengan nama tabnya', () => {
    const titles = [...render(path).matchAll(/<h1[^>]*>(.*?)<\/h1>/g)].map((match) => match[1])
    expect(titles).toEqual([label])
  })

  test('hanya tab ini yang ditandai aktif', () => {
    const active = [...render(path).matchAll(/<a[^>]*aria-current="page"[^>]*>(.*?)<\/a>/g)]
    expect(active.map((match) => match[1]!.replace(/<svg.*<\/svg>/, ''))).toEqual([label])
  })
})

describe('mode demo', () => {
  test('Hari ini langsung menampilkan jatah tanpa login', () => {
    const page = render('/')
    expect(page).toContain('Masih aman dipakai')
    expect(page).toContain('Mode demo')
  })

  test.each(['ngawur', '2026-13', '2026-10abc', '1999-01', '9999-12'])(
    'bulan %s di alamat Laporan kembali ke bulan ini',
    (month) => {
      expect(render(`/laporan?bulan=${month}`)).toBe(render('/laporan'))
    },
  )

  test('filter yang tidak dikenal menampilkan pesan, bukan halaman kosong', () => {
    expect(render('/transaksi?kategori=ngawur')).toContain('Tidak ada transaksi yang cocok')
  })
})
