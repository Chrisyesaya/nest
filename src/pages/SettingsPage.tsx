import { useState } from 'react'
import { AccountForm } from '../components/AccountForm'
import { Button } from '../components/Button'
import { DeleteButton } from '../components/DeleteButton'
import { SelectField } from '../components/fields'
import { FormSection } from '../components/FormSection'
import { Group, rowClass } from '../components/Group'
import { Page, PanelFigure } from '../components/Page'
import { SaveError } from '../components/SaveError'
import { Sheet } from '../components/Sheet'
import { useToast } from '../components/Toast'
import { useSaving } from '../components/useSaving'
import { accountBalance, totalBalance } from '../finance/balance'
import { toCsv } from '../finance/csv'
import { formatRupiah } from '../finance/rupiah'
import type { Account } from '../finance/types'
import { hasServer } from '../server/config'
import { useStore } from '../store'

/** Dibuka dari foto profil di kanan atas. */
export function SettingsPage() {
  const { accounts, categories, transactions, today, user } = useStore()
  const [sheet, setSheet] = useState<{ account?: Account } | 'delete' | null>(null)
  const close = () => setSheet(null)

  const exportCsv = () => download(`nest-${today}.csv`, toCsv(transactions, accounts, categories))

  return (
    <Page
      title="Pengaturan"
      isNarrow
      panel={
        <PanelFigure label="Total saldo" detail={`di ${accounts.length} akun`}>
          {formatRupiah(totalBalance(accounts, transactions, today))}
        </PanelFigure>
      }
    >
      <Group title="Akun">
        {accounts.map((account) => (
          <li key={account.id}>
            <button type="button" onClick={() => setSheet({ account })} className={rowClass}>
              <span className="min-w-0 truncate font-medium">{account.name}</span>
              <span className="shrink-0 tabular-nums">
                {formatRupiah(accountBalance(account, transactions, today))}
              </span>
            </button>
          </li>
        ))}
        <li>
          <button type="button" onClick={() => setSheet({})} className={`${rowClass} font-semibold text-accent`}>
            Tambah akun
          </button>
        </li>
      </Group>

      <PaydaySetting />

      <Group title="Data">
        <li>
          <button type="button" onClick={exportCsv} className={`${rowClass} font-semibold text-accent`}>
            Ekspor transaksi ke CSV
          </button>
        </li>
        <li>
          <button type="button" onClick={() => setSheet('delete')} className={`${rowClass} font-semibold text-danger`}>
            Hapus semua data
          </button>
        </li>
      </Group>

      <div className="flex flex-col gap-2 text-center">
        <p className="text-caption break-words text-ink-secondary">
          {user ? `Masuk sebagai ${user.email}` : 'Kamu sedang memakai data contoh.'}
        </p>
        {user && (
          <Button variant="quiet" onClick={user.signOut}>
            Keluar
          </Button>
        )}
        {/* Bukan Link: akun dibuka sebagai halaman terpisah dari demo. */}
        {!user && hasServer && (
          <a href="/" className="flex min-h-13 items-center justify-center rounded-group bg-surface px-4 font-semibold text-accent hover:bg-surface/60">
            Keluar dari demo
          </a>
        )}
      </div>

      <Sheet title={sheet === 'delete' ? 'Hapus semua data' : sheet?.account ? 'Ubah akun' : 'Tambah akun'} open={sheet !== null} onClose={close}>
        {sheet === 'delete' ? (
          <DeleteEverything onExport={exportCsv} onDone={close} />
        ) : (
          sheet && <AccountForm account={sheet.account} onDone={close} />
        )}
      </Sheet>
    </Page>
  )
}

function PaydaySetting() {
  const { payday, savePayday } = useStore()
  const showToast = useToast()
  const { isSaving, error, run } = useSaving()

  async function change(next: number) {
    if (!(await run(() => savePayday(next)))) return
    showToast({ message: `Gajian tiap tanggal ${next}`, onUndo: () => savePayday(payday) })
  }

  return (
    <div>
      <FormSection
        title="Gajian"
        hint="Jatah dan Anggaran dihitung dari gajian ke gajian. Di bulan yang lebih pendek, dipakai hari terakhirnya."
      >
        <SelectField
          label="Tiap tanggal"
          value={payday}
          disabled={isSaving}
          onChange={(event) => change(Number(event.target.value))}
        >
          {Array.from({ length: 31 }, (_, index) => (
            <option key={index} value={index + 1}>
              {index + 1}
            </option>
          ))}
        </SelectField>
      </FormSection>
      <SaveError message={error} />
    </div>
  )
}

function DeleteEverything({ onExport, onDone }: { onExport: () => void; onDone: () => void }) {
  const { user, transactions, deleteEverything } = useStore()
  const showToast = useToast()
  const { isSaving, error, run } = useSaving()

  async function remove() {
    if (!(await run(deleteEverything))) return
    onDone()
    showToast({ message: user ? 'Semua data dihapus' : 'Data contoh kembali seperti semula' })
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="px-4 text-pretty">
        {user
          ? `Semua akun, kategori, dan ${transactions.length} transaksi akan hilang dari semua perangkatmu.`
          : 'Di mode demo, yang kamu ubah akan hilang dan data contohnya kembali seperti semula.'}
      </p>
      <Button variant="quiet" onClick={onExport}>
        Ekspor ke CSV dulu
      </Button>
      <SaveError message={error} />
      <DeleteButton
        label="Hapus semua data"
        consequence={user ? 'Yakin? Data yang sudah dihapus tidak bisa dikembalikan.' : undefined}
        isBusy={isSaving}
        onDelete={remove}
      />
    </div>
  )
}

function download(name: string, text: string) {
  // Tanda di awal berkas membuat Excel membaca huruf selain A sampai Z dengan benar.
  const url = URL.createObjectURL(new Blob(['\uFEFF', text], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  URL.revokeObjectURL(url)
}
