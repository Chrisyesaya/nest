import { useState } from 'react'
import { AccountForm } from '../components/AccountForm'
import { Button } from '../components/Button'
import { DeleteButton } from '../components/DeleteButton'
import { SelectField } from '../components/fields'
import { FormSection } from '../components/FormSection'
import { Group, rowClass } from '../components/Group'
import { Page, PanelFigure } from '../components/Page'
import { RestoreForm } from '../components/RestoreForm'
import { SaveError } from '../components/SaveError'
import { Sheet } from '../components/Sheet'
import { undo } from '../components/Toast'
import { useBackup } from '../components/useBackup'
import { useSaving } from '../components/useSaving'
import { isWipedWhenUnused } from '../device/storage'
import { download } from '../download'
import { accountBalance, totalBalance } from '../finance/balance'
import { toCsv } from '../finance/csv'
import { toLocalDate } from '../finance/date'
import { formatRupiah } from '../finance/rupiah'
import type { Account } from '../finance/types'
import { formatFullDate } from '../format'
import { hasServer } from '../server/config'
import { useStore } from '../store'

/** Dibuka dari foto profil di kanan atas. */
export function SettingsPage() {
  const { accounts, categories, transactions, today, isDemo, user, backup } = useStore()
  const [sheet, setSheet] = useState<{ account?: Account } | 'delete' | 'restore' | null>(null)
  const saveBackup = useBackup()
  const close = () => setSheet(null)

  const exportCsv = () =>
    // Tanda di awal berkas membuat Excel membaca huruf selain A sampai Z dengan benar.
    download(`nest-${today}.csv`, 'text/csv;charset=utf-8', '\uFEFF', toCsv(transactions, accounts, categories))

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
              <span className="min-w-0 grow basis-24 font-medium break-words">{account.name}</span>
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
        {backup && (
          <>
            <li>
              <button type="button" onClick={() => saveBackup(backup)} className={rowClass}>
                <span className="font-semibold text-accent">Cadangkan ke berkas</span>
                <span className="text-caption text-ink-secondary">
                  {backup.lastAt ? `Terakhir ${formatFullDate(toLocalDate(new Date(backup.lastAt)))}` : 'Belum pernah'}
                </span>
              </button>
            </li>
            <li>
              <button type="button" onClick={() => setSheet('restore')} className={`${rowClass} font-semibold text-accent`}>
                Pulihkan dari cadangan
              </button>
            </li>
          </>
        )}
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
          {user
            ? `Masuk sebagai ${user.email}`
            : isDemo
              ? 'Kamu sedang memakai data contoh.'
              : isWipedWhenUnused()
                ? 'Catatanmu hanya tersimpan di browser ini, dan ikut dihapus kalau Nest seminggu tidak dibuka. Cadangkan, pasang Nest ke layar utama, lalu pulihkan di sana.'
                : 'Catatanmu hanya tersimpan di perangkat ini, dan ikut hilang kalau data browsernya dihapus.'}
        </p>
        {user && (
          <Button variant="quiet" onClick={user.signOut}>
            Keluar
          </Button>
        )}
        {/* Bukan Link: datamu dibuka sebagai halaman terpisah dari demo. */}
        {isDemo && (
          <a href={import.meta.env.BASE_URL} className="flex min-h-13 items-center justify-center rounded-group bg-surface px-4 font-semibold text-accent hover:bg-surface/60">
            {hasServer ? 'Keluar dari demo' : 'Pakai untuk uangmu sendiri'}
          </a>
        )}
      </div>

      <Sheet title={sheetTitle(sheet)} open={sheet !== null} onClose={close}>
        {sheet === 'delete' ? (
          <DeleteEverything onExport={exportCsv} onDone={close} />
        ) : sheet === 'restore' ? (
          backup && <RestoreForm willReplace onRestore={backup.restore} onDone={close} />
        ) : (
          sheet && <AccountForm account={sheet.account} onDone={close} />
        )}
      </Sheet>
    </Page>
  )
}

function sheetTitle(sheet: { account?: Account } | 'delete' | 'restore' | null): string {
  if (sheet === 'delete') return 'Hapus semua data'
  if (sheet === 'restore') return 'Pulihkan cadangan'
  return sheet?.account ? 'Ubah akun' : 'Tambah akun'
}

function PaydaySetting() {
  const { payday, savePayday } = useStore()
  const { isSaving, error, run } = useSaving(() => {})

  const change = (next: number) =>
    run(() => savePayday(next), {
      message: `Gajian tiap tanggal ${next}`,
      action: undo(() => savePayday(payday)),
    })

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
  const { isDemo, user, backup, transactions, deleteEverything } = useStore()
  const { isSaving, error, run } = useSaving(onDone)
  const saveBackup = useBackup()

  return (
    <div className="flex flex-col gap-4">
      <p className="px-4 text-pretty">
        {isDemo
          ? 'Di mode demo, yang kamu ubah akan hilang dan data contohnya kembali seperti semula.'
          : `Semua akun, kategori, dan ${transactions.length} transaksi akan hilang dari ${user ? 'semua perangkatmu' : 'perangkat ini'}.`}
      </p>
      <Button variant="quiet" onClick={backup ? () => saveBackup(backup) : onExport}>
        {backup ? 'Cadangkan dulu' : 'Ekspor ke CSV dulu'}
      </Button>
      <SaveError message={error} />
      <DeleteButton
        label="Hapus semua data"
        consequence={!isDemo ? 'Yakin? Data yang sudah dihapus tidak bisa dikembalikan.' : undefined}
        isBusy={isSaving}
        onDelete={() => run(deleteEverything, !isDemo ? undefined : { message: 'Data contoh kembali seperti semula' })}
      />
    </div>
  )
}
