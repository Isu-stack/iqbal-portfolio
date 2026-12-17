import type { ChangeEvent, ReactNode } from 'react'

import { cx } from '../app/lib/cx'

export const inputClass =
  'w-full rounded-[10px] border border-line-strong bg-surface px-3 py-2 text-[14px] text-fg transition-colors focus:border-accent'

export function Field({
  label,
  value,
  onChange,
  hint,
  multiline,
  rows = 3,
  type = 'text',
}: {
  label: string
  value: string
  onChange: (value: string) => void
  hint?: string
  multiline?: boolean
  rows?: number
  type?: string
}) {
  return (
    <label className="block">
      <span className="mb-1 flex items-baseline justify-between gap-3 text-[12px] font-medium text-muted">
        {label}
        {hint && <span className="text-[11px] font-normal text-faint">{hint}</span>}
      </span>
      {multiline ? (
        <textarea className={cx(inputClass, 'resize-y leading-relaxed')} rows={rows} value={value} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input className={inputClass} type={type} value={value} onChange={(e) => onChange(e.target.value)} />
      )}
    </label>
  )
}

export function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="flex items-center gap-2 rounded-[10px] border border-line-strong bg-surface px-2 py-1.5">
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="size-7 cursor-pointer rounded border-0 bg-transparent p-0" aria-label={label} />
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] leading-tight text-muted">{label}</span>
        <input value={value} onChange={(e) => onChange(e.target.value)} className="w-full rounded-[4px] bg-transparent text-[12px] tabular-nums" />
      </span>
    </label>
  )
}

export function Button({
  children,
  onClick,
  tone = 'quiet',
  type = 'button',
  className,
}: {
  children: ReactNode
  onClick?: () => void
  tone?: 'quiet' | 'solid' | 'danger'
  type?: 'button' | 'submit'
  className?: string
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      className={cx(
        'inline-flex items-center gap-1.5 rounded-[10px] px-3 py-2 text-[13px] font-medium transition-colors',
        tone === 'solid' && 'bg-fg text-bg hover:opacity-85',
        tone === 'quiet' && 'border border-line-strong text-muted hover:border-fg hover:text-fg',
        tone === 'danger' && 'border border-accent/40 text-accent hover:bg-accent hover:text-bg',
        className,
      )}
    >
      {children}
    </button>
  )
}

export function ListField({ label, values, onChange, placeholder }: { label: string; values: string[]; onChange: (values: string[]) => void; placeholder?: string }) {
  const update = (index: number, value: string) => onChange(values.map((item, i) => (i === index ? value : item)))
  const move = (index: number, by: number) => {
    const next = [...values]
    const target = index + by
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    onChange(next)
  }
  return (
    <div>
      <p className="mb-1 text-[12px] font-medium text-muted">{label}</p>
      <div className="flex flex-col gap-2">
        {values.map((value, index) => (
          <div key={index} className="flex items-start gap-1.5">
            <textarea className={cx(inputClass, 'resize-y leading-relaxed')} rows={value.length > 90 ? 3 : 1} value={value} placeholder={placeholder} onChange={(e) => update(index, e.target.value)} />
            <div className="flex shrink-0 flex-col">
              <button type="button" aria-label={`Move line ${index + 1} up`} onClick={() => move(index, -1)} className="grid size-7 place-items-center text-faint hover:text-fg">
                ↑
              </button>
              <button type="button" aria-label={`Move line ${index + 1} down`} onClick={() => move(index, 1)} className="grid size-7 place-items-center text-faint hover:text-fg">
                ↓
              </button>
            </div>
            <button type="button" aria-label={`Remove line ${index + 1}`} onClick={() => onChange(values.filter((_, i) => i !== index))} className="grid size-8 shrink-0 place-items-center text-faint hover:text-accent">
              ×
            </button>
          </div>
        ))}
      </div>
      <Button className="mt-2" onClick={() => onChange([...values, ''])}>
        + Add line
      </Button>
    </div>
  )
}

export function Card({ title, children, actions, open }: { title: string; children: ReactNode; actions?: ReactNode; open?: boolean }) {
  return (
    <details className="group rounded-[14px] border border-line bg-surface" open={open}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3">
        <span className="text-[14px] font-medium">{title}</span>
        <span className="flex items-center gap-2">
          {actions}
          <span className="text-faint transition-transform group-open:rotate-90">›</span>
        </span>
      </summary>
      <div className="border-t border-line px-4 py-4">{children}</div>
    </details>
  )
}

export function ImageField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const upload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (file.size > 1_800_000) {
      window.alert('That image is larger than 1.8 MB. Compress it first, or paste a URL instead.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => onChange(String(reader.result))
    reader.readAsDataURL(file)
  }
  return (
    <div className="grid gap-2">
      <Field label={label} value={value.startsWith('data:') ? '(uploaded image)' : value} onChange={onChange} hint="URL or upload" />
      <div className="flex items-center gap-3">
        {value && <img src={value} alt="" className="h-16 w-24 rounded-[8px] border border-line object-cover" />}
        <label className="cursor-pointer rounded-[10px] border border-line-strong px-3 py-2 text-[12px] text-muted hover:border-fg hover:text-fg">
          Upload image
          <input type="file" accept="image/*" className="hidden" onChange={upload} />
        </label>
      </div>
    </div>
  )
}

export function Row({ children, cols = 2 }: { children: ReactNode; cols?: 1 | 2 | 3 }) {
  return <div className={cx('grid gap-3', cols === 2 && 'sm:grid-cols-2', cols === 3 && 'sm:grid-cols-3')}>{children}</div>
}
