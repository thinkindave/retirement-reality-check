import { useState } from 'react'

// ─── Layout helpers ──────────────────────────────────────────────────────────

const wrapperBase =
  'flex items-stretch rounded-lg border border-line bg-elevated overflow-hidden ' +
  'focus-within:ring-1 focus-within:ring-accent focus-within:border-accent transition-colors'

const innerInput =
  'flex-1 bg-transparent px-3 py-2 text-sm text-ink outline-none placeholder:text-dim min-w-0'

const adorn =
  'flex items-center px-3 text-dim text-sm bg-surface select-none flex-shrink-0'

// ─── FormField wrapper ───────────────────────────────────────────────────────

interface FieldProps {
  label: string
  hint?: string
  error?: string
  children: React.ReactNode
}

export function FormField({ label, hint, error, children }: FieldProps) {
  return (
    <div className="mb-4">
      <label className="block text-xs font-medium text-soft uppercase tracking-wide mb-1.5">
        {label}
      </label>
      {hint && <p className="text-xs text-dim mb-1.5">{hint}</p>}
      {children}
      {error && <p className="text-xs text-danger mt-1">{error}</p>}
    </div>
  )
}

// ─── Plain text input ─────────────────────────────────────────────────────────

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const { className, ...rest } = props
  return (
    <input
      {...rest}
      className={
        `w-full bg-elevated border border-line rounded-lg px-3 py-2 text-sm text-ink ` +
        `placeholder:text-dim focus:outline-none focus:ring-1 focus:ring-accent ` +
        `focus:border-accent transition-colors ${className ?? ''}`
      }
    />
  )
}

// ─── Numeric inputs with local display state ─────────────────────────────────
// All use type="text" to avoid browser spinner weirdness.
// On focus: select-all + show raw number (no commas).
// On blur: format + commit to parent via onChange synthetic event.

function useNumericDisplay(externalValue: unknown, formatBlur: (n: number) => string) {
  const parse = (v: unknown) => parseFloat(String(v ?? '').replace(/,/g, '')) || 0
  const numVal = parse(externalValue)
  const [display, setDisplay] = useState(() => numVal > 0 ? formatBlur(numVal) : '')
  const [focused, setFocused] = useState(false)

  // Sync from external when not focused (handles clearData, importJSON, etc.)
  const [prev, setPrev] = useState(numVal)
  if (!focused && prev !== numVal) {
    setPrev(numVal)
    setDisplay(numVal > 0 ? formatBlur(numVal) : '')
  }

  return { display, setDisplay, focused, setFocused, numVal, parse }
}

function fireChange(numStr: string, onChange: React.ChangeEventHandler<HTMLInputElement> | undefined) {
  if (onChange) {
    const synth = { target: { value: numStr } } as React.ChangeEvent<HTMLInputElement>
    onChange(synth)
  }
}

// Dollar amount — formats with commas on blur
export function CurrencyInput({
  value, onChange, placeholder, ...rest
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'>) {
  const { display, setDisplay, setFocused, numVal, parse } =
    useNumericDisplay(value, n => n.toLocaleString())

  return (
    <div className={wrapperBase}>
      <span className={`${adorn} border-r border-line`}>$</span>
      <input
        type="text"
        inputMode="numeric"
        placeholder={placeholder ?? '0'}
        value={display}
        onFocus={e => {
          setFocused(true)
          const raw = numVal > 0 ? String(numVal) : ''
          setDisplay(raw)
          requestAnimationFrame(() => e.target.select())
        }}
        onChange={e => {
          setDisplay(e.target.value)
          const n = parse(e.target.value)
          fireChange(String(n), onChange)
        }}
        onBlur={() => {
          setFocused(false)
          const n = parse(display)
          setDisplay(n > 0 ? n.toLocaleString() : '')
          const synth = { target: { value: String(n) } } as React.ChangeEvent<HTMLInputElement>
          onChange?.(synth)
        }}
        className={innerInput}
        {...rest}
      />
    </div>
  )
}

// Percentage — no commas, fixed to 2 dp on blur
export function PercentInput({
  value, onChange, placeholder, step, ...rest
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'>) {
  const { display, setDisplay, setFocused, numVal, parse } =
    useNumericDisplay(value, n => {
      const dp = step != null ? String(step).split('.')[1]?.length ?? 1 : 2
      return n.toFixed(dp)
    })

  return (
    <div className={wrapperBase}>
      <input
        type="text"
        inputMode="decimal"
        placeholder={placeholder ?? '0'}
        value={display}
        onFocus={e => {
          setFocused(true)
          setDisplay(numVal > 0 ? String(numVal) : '')
          requestAnimationFrame(() => e.target.select())
        }}
        onChange={e => {
          setDisplay(e.target.value)
          const n = parse(e.target.value)
          fireChange(String(n), onChange)
        }}
        onBlur={() => {
          setFocused(false)
          const n = parse(display)
          const dp = step != null ? String(step).split('.')[1]?.length ?? 1 : 2
          setDisplay(n > 0 ? n.toFixed(dp) : '')
          fireChange(String(n), onChange)
        }}
        className={innerInput}
        {...rest}
      />
      <span className={`${adorn} border-l border-line`}>%</span>
    </div>
  )
}

// Plain number (ages, years) — no formatting, just fixes the "stuck on 0" issue
export function NumberInput({
  value, onChange, placeholder, ...rest
}: React.InputHTMLAttributes<HTMLInputElement>) {
  const parse = (v: unknown) => parseFloat(String(v ?? '').replace(/,/g, '')) || 0
  const numVal = parse(value)
  const [display, setDisplay] = useState(numVal > 0 ? String(numVal) : '')
  const [focused, setFocused] = useState(false)

  const [prev, setPrev] = useState(numVal)
  if (!focused && prev !== numVal) {
    setPrev(numVal)
    setDisplay(numVal > 0 ? String(numVal) : '')
  }

  return (
    <input
      type="text"
      inputMode="numeric"
      placeholder={placeholder ?? '0'}
      value={display}
      onFocus={e => {
        setFocused(true)
        setDisplay(numVal > 0 ? String(numVal) : '')
        requestAnimationFrame(() => e.target.select())
      }}
      onChange={e => {
        setDisplay(e.target.value)
        const n = parse(e.target.value)
        fireChange(String(n), onChange)
      }}
      onBlur={() => {
        setFocused(false)
        const n = parse(display)
        setDisplay(n > 0 ? String(n) : '')
        fireChange(String(n), onChange)
      }}
      className={
        `w-full bg-elevated border border-line rounded-lg px-3 py-2 text-sm text-ink ` +
        `placeholder:text-dim focus:outline-none focus:ring-1 focus:ring-accent ` +
        `focus:border-accent transition-colors`
      }
      {...rest}
    />
  )
}
