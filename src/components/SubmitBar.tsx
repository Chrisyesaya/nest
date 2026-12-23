import { Button } from './Button'
import { SaveError } from './SaveError'

/** Tombol simpan yang selalu terlihat di dasar sheet, juga saat keyboard HP memakan separuh layar. */
export function SubmitBar({ isSaving, error }: { isSaving: boolean; error: string | null }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-4 flex flex-col gap-2 bg-canvas px-4 py-2">
      <SaveError message={error} />
      <Button type="submit" isBusy={isSaving}>
        {isSaving ? 'Menyimpan…' : 'Simpan'}
      </Button>
    </div>
  )
}
