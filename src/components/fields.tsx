import { useState, type ReactNode } from 'react'
import { ts } from '../i18n/caSettings'

interface SwitchProps {
  label: string
  hint?: string
  checked: boolean
  onChange: (checked: boolean) => void
}

export function Switch({ label, hint, checked, onChange }: SwitchProps) {
  return (
    <label className="field">
      <span>
        {label}
        {hint && <small>{hint}</small>}
      </span>
      <input type="checkbox" role="switch" className="toggle" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  )
}

interface SegmentedProps<T extends string | number> {
  label: string
  options: readonly (readonly [T, string])[]
  value: T | undefined
  onChange: (value: T) => void
}

export function Segmented<T extends string | number>({ label, options, value, onChange }: SegmentedProps<T>) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map(([id, text]) => (
        <button key={id} aria-pressed={value === id} onClick={() => onChange(id)}>
          {text}
        </button>
      ))}
    </div>
  )
}

/** A titled group of settings. */
export function Block({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="block">
      <h2>{title}</h2>
      {hint && <p className="muted">{hint}</p>}
      {children}
    </section>
  )
}

interface NumberFieldProps {
  label: string
  hint?: string
  value: number | undefined
  placeholder?: string
  /** Receives undefined only when `optional` is set and the field is emptied. */
  onChange: (value: number | undefined) => void
  optional?: boolean
}

/** Whole numbers from 1. Other text stays on screen but is not saved, and is undone on leaving. */
export function NumberField({ label, hint, value, placeholder, onChange, optional }: NumberFieldProps) {
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <label className="field">
      <span>
        {label}
        {hint && <small>{hint}</small>}
      </span>
      <input
        className="number"
        inputMode="numeric"
        placeholder={placeholder}
        value={draft ?? value ?? ''}
        onChange={(event) => {
          const text = event.target.value.trim()
          setDraft(text)
          if (text === '' && optional) onChange(undefined)
          else if (/^[1-9]\d{0,2}$/.test(text)) onChange(Number(text))
        }}
        onBlur={() => setDraft(null)}
      />
    </label>
  )
}

export function RestoreButton({ confirm, label = ts.restore, onRestore }: { confirm?: string; label?: string; onRestore: () => unknown }) {
  return (
    <button className="button" onClick={() => window.confirm(confirm ?? `${label}?`) && onRestore()}>
      {label}
    </button>
  )
}
