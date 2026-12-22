import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { describe, expect, test } from 'vitest'
import { App } from './App'
import { tabs } from './tabs'

function render(path: string) {
  return renderToString(
    <MemoryRouter initialEntries={[path]}>
      <App />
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
    expect(active.map((match) => match[1])).toEqual([label])
  })
})
