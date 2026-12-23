import { type ComponentProps, type ReactNode, useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { type AmountInput, formatRupiah, parseAmount } from '../finance/rupiah'

const controlClass =
  'min-h-12 min-w-0 flex-1 appearance-none bg-transparent text-right font-medium outline-none placeholder:font-normal placeholder:text-ink-secondary'

/** label berupa teks, atau isian lain di sebelah kiri yang punya namanya sendiri. */
type FieldProps = { label: ReactNode; error?: string; hint?: string }
type ControlProps = { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }

/** Satu baris formulir: nama di kiri, isian di kanan, pesan salah atau bantuannya di bawah. */
function Field({
  label,
  error,
  hint,
  children,
}: FieldProps & { children: (control: ControlProps) => ReactNode }) {
  const id = useId()
  const errorId = `${id}-error`
  return (
    <div className="px-4 -outline-offset-2 outline-accent has-focus-visible:rounded-group has-focus-visible:outline-2">
      <div className="flex items-center gap-4">
        {typeof label === 'string' ? (
          <label htmlFor={id} className="shrink-0 text-ink-secondary">
            {label}
          </label>
        ) : (
          label
        )}
        {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': error && errorId })}
      </div>
      {error && (
        <p id={errorId} className="flex items-center justify-end gap-1.5 pb-2.5 text-caption font-semibold">
          <svg aria-hidden viewBox="0 0 16 16" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <circle cx="8" cy="8" r="6.5" />
            <path d="M8 4.75v3.75M8 11.25v.01" />
          </svg>
          {error}
        </p>
      )}
      {hint && !error && <p className="pb-2.5 text-right text-caption text-ink-secondary tabular-nums">{hint}</p>}
    </div>
  )
}

export function TextField({ label, error, hint, ...props }: FieldProps & ComponentProps<'input'>) {
  return (
    <Field label={label} error={error} hint={hint}>
      {(control) => <input {...control} {...props} className={controlClass} />}
    </Field>
  )
}

export function SelectField({ label, error, children, ...props }: FieldProps & ComponentProps<'select'>) {
  return (
    <Field label={label} error={error}>
      {(control) => (
        <>
          <select {...control} {...props} className={`${controlClass} cursor-pointer [text-align-last:right]`}>
            {children}
          </select>
          <Chevron />
        </>
      )}
    </Field>
  )
}

export function Chevron() {
  return (
    <svg aria-hidden viewBox="0 0 12 12" className="pointer-events-none -ml-2 size-3 shrink-0 text-ink-secondary" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="m2.5 4.5 3.5 3.5 3.5-3.5" />
    </svg>
  )
}

/**
 * Menerima "25rb" maupun 25000. Selama diketik teksnya dibiarkan, dan bacaannya ditunjukkan di bawah supaya
 * jumlah nolnya tidak perlu dihitung. Setelah selesai baru dirapikan.
 */
export function AmountField({
  amount,
  onAmountChange,
  parse = parseAmount,
  ...props
}: FieldProps & {
  amount: AmountInput
  onAmountChange: (amount: AmountInput) => void
  parse?: (text: string) => number | null
  placeholder?: string
  'aria-label'?: string
}) {
  const [typed, setTyped] = useState<string | null>(null)
  const isJustFocused = useRef(false)
  return (
    <TextField
      {...props}
      hint={typed !== null && amount != null ? formatRupiah(amount) : undefined}
      inputMode="decimal"
      autoComplete="off"
      value={typed ?? (amount == null ? '' : formatRupiah(amount))}
      // Seluruh nominal dipilih, supaya yang diketik menggantikan angka lama dan tidak menyambungnya.
      onFocus={({ currentTarget: input }) => {
        flushSync(() => setTyped((text) => text ?? (amount == null ? '' : String(amount))))
        input.select()
        isJustFocused.current = true
      }}
      onClick={({ currentTarget: input }) => {
        // Klik pertama menaruh kursor setelah fokus, jadi nominalnya perlu dipilih lagi.
        if (isJustFocused.current) input.select()
        isJustFocused.current = false
      }}
      onChange={(event) => {
        const text = event.target.value
        isJustFocused.current = false
        setTyped(text)
        onAmountChange(text.trim() === '' ? null : (parse(text) ?? undefined))
      }}
      onBlur={() => {
        // Teks yang tidak terbaca dibiarkan supaya bisa diperbaiki, bukan hilang.
        if (!typed?.trim() || parse(typed) !== null) setTyped(null)
      }}
    />
  )
}
