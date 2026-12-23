import { AnimatePresence, motion, useDragControls } from 'motion/react'
import { type ReactNode, useId, useLayoutEffect, useRef, useState } from 'react'

type SheetProps = { title: string; onClose: () => void; children: ReactNode }

/** Sheet yang naik dari bawah, di atas layar yang sedang dibuka. */
export function Sheet({ open, ...props }: SheetProps & { open: boolean }) {
  // Browser bisa menutup dialognya sendiri, misalnya saat tombol Kembali di Android ditekan dua kali.
  // Kalau dibuka lagi sebelum animasi tutupnya selesai, dialog yang sudah tertutup itu yang dipakai lagi,
  // dan tidak ada yang muncul. Jadi semuanya dilepas dan dimulai dari awal.
  const [generation, setGeneration] = useState(0)
  return (
    <AnimatePresence key={generation}>
      {open && <SheetDialog {...props} onVanish={() => setGeneration((count) => count + 1)} />}
    </AnimatePresence>
  )
}

function SheetDialog({ title, onClose, onVanish, children }: SheetProps & { onVanish: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const dragControls = useDragControls()

  // <dialog> bawaan browser sudah mengurus fokus, tombol Escape, dan halaman di belakangnya.
  // close() sebelum dilepas mengembalikan fokus ke tombol yang membuka sheet.
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault() // biarkan animasi turun selesai dulu
        onClose()
      }}
      onClose={(event) => {
        if (event.currentTarget.open) return
        onVanish()
        onClose()
      }}
      // clip, bukan hidden: browser menggulir hidden ke isian yang difokus, lalu gerakan naiknya hilang.
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-clip bg-transparent text-ink backdrop:bg-transparent"
    >
      <motion.div
        aria-hidden
        onClick={onClose}
        className="absolute inset-0 bg-ink/40"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
      />
      <motion.div
        className="absolute inset-x-0 bottom-0 mx-auto max-h-[calc(100dvh-1.5rem)] max-w-xl scroll-pb-24 overflow-y-auto rounded-t-group bg-canvas px-4"
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ duration: 0.35, ease: [0.32, 0.72, 0, 1] }}
        drag="y"
        dragListener={false}
        dragControls={dragControls}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 1 }}
        onDragEnd={(_, { offset, velocity }) => {
          if (offset.y > 120 || velocity.y > 500) onClose()
        }}
      >
        {/* Hanya bagian atas yang bisa ditarik, supaya isi sheet tetap bisa digulir. */}
        <header
          onPointerDown={(event) => dragControls.start(event)}
          className="grid cursor-grab touch-none grid-cols-[1fr_auto_1fr] items-center pb-2 active:cursor-grabbing"
        >
          <span aria-hidden className="col-span-3 mx-auto mt-2 h-1 w-9 rounded-full bg-ink-secondary/50" />
          <button
            type="button"
            onClick={onClose}
            className="min-h-touch min-w-touch justify-self-start text-accent -outline-offset-2"
          >
            Tutup
          </button>
          <h2 id={titleId} className="font-semibold">
            {title}
          </h2>
        </header>
        {/* Jaraknya di sini, bukan di pembungkusnya, supaya tombol Simpan bisa menempel di dasar sheet. */}
        <div className="pb-[max(1rem,env(safe-area-inset-bottom))]">{children}</div>
      </motion.div>
    </dialog>
  )
}
