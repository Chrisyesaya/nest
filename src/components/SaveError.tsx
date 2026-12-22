/** Pesan gagal menyimpan, tepat di atas tombolnya. */
export function SaveError({ message }: { message: string | null }) {
  return (
    <p role="alert" className="px-4 text-caption font-semibold text-danger empty:hidden">
      {message}
    </p>
  )
}
