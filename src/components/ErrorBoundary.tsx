import { Component, type ReactNode } from 'react'
import { Button } from './Button'
import { Cover } from './Cover'

/** Kesalahan yang tidak terduga menampilkan jalan keluar, bukan halaman kosong. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { hasFailed: boolean }> {
  state = { hasFailed: false }

  static getDerivedStateFromError() {
    return { hasFailed: true }
  }

  render() {
    if (!this.state.hasFailed) return this.props.children
    return (
      <Cover title="Berhenti">
        <div role="alert">
          <h1 className="text-title font-bold">Nest berhenti sebentar</h1>
          <p className="mt-2">Yang sudah tersimpan tetap aman. Cek internetmu, lalu muat ulang.</p>
        </div>
        <Button variant="onPanel" onClick={() => location.reload()}>
          Muat ulang
        </Button>
      </Cover>
    )
  }
}
