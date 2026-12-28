export function download(name: string, type: string, ...parts: string[]) {
  const url = URL.createObjectURL(new Blob(parts, { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  // Tidak langsung, karena sebagian browser baru membaca isinya setelah ini selesai. Cadangan yang gagal
  // terunduh tidak ketahuan sampai dibutuhkan.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
