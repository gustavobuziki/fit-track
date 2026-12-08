'use client'

import { cn } from '@/lib/utils'

type Option<T extends string> = { value: T; label: string }

type SegmentedControlProps<T extends string> = {
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
  label: string
  className?: string
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
  className,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn('border-ink-800 bg-ink-900 flex rounded-xl border p-1', className)}
    >
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              'min-h-10 flex-1 rounded-lg text-sm font-semibold transition',
              active ? 'bg-ink-700 text-ink-50 shadow' : 'text-ink-400 hover:text-ink-200',
            )}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}
