'use client'

import { useId, type Ref } from 'react'
import { cn } from '@/lib/utils'

type NumberFieldProps = {
  label: string
  value: string
  onChange: (value: string) => void
  suffix?: string
  placeholder?: string
  inputMode?: 'decimal' | 'numeric'
  hint?: string
  disabled?: boolean
  highlighted?: boolean
  invalid?: boolean
  onBlur?: () => void
  ref?: Ref<HTMLInputElement>
  className?: string
}

/** Campo numérico grande e centralizado; seleciona tudo ao focar. Placeholder = sugestão. */
export function NumberField({
  label,
  value,
  onChange,
  suffix,
  placeholder,
  inputMode = 'numeric',
  hint,
  disabled,
  highlighted,
  invalid,
  onBlur,
  ref,
  className,
}: NumberFieldProps) {
  const id = useId()
  return (
    <div className={cn('min-w-0 flex-1', className)}>
      <label htmlFor={id} className="sr-only">
        {label}
        {hint ? ` (${hint})` : ''}
      </label>
      <div
        className={cn(
          'bg-ink-800 focus-within:border-primary-500 focus-within:ring-primary-500/20 relative flex min-h-14 items-baseline justify-center rounded-xl border px-2 transition focus-within:ring-2',
          invalid ? 'border-red-500/70' : highlighted ? 'border-primary-700' : 'border-ink-700',
        )}
      >
        <input
          ref={ref}
          id={id}
          type="text"
          inputMode={inputMode}
          autoComplete="off"
          enterKeyHint="done"
          value={value}
          placeholder={placeholder}
          disabled={disabled}
          aria-invalid={invalid || undefined}
          onChange={(e) => onChange(e.target.value)}
          onFocus={(e) => e.currentTarget.select()}
          onBlur={onBlur}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
          }}
          className="tabular text-ink-50 placeholder:text-ink-500 w-full min-w-0 bg-transparent py-3 text-center text-2xl font-bold outline-none placeholder:font-semibold"
        />
        {suffix && (
          <span className="text-ink-500 pointer-events-none absolute right-2 bottom-1.5 text-[11px] font-medium">
            {suffix}
          </span>
        )}
      </div>
    </div>
  )
}
