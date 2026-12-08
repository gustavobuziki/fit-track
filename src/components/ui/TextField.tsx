'use client'

import type { LucideIcon } from 'lucide-react'
import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from 'react'
import { cn } from '@/lib/utils'

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  error?: string
  hint?: string
  icon?: LucideIcon
  trailing?: ReactNode
  ref?: Ref<HTMLInputElement>
}

export function TextField({
  label,
  error,
  hint,
  icon: Icon,
  trailing,
  className,
  id,
  ref,
  ...props
}: TextFieldProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined
  return (
    <div className={className}>
      <label htmlFor={inputId} className="text-ink-300 mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        {Icon && (
          <Icon
            className="text-ink-500 pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2"
            aria-hidden
          />
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            'bg-ink-800 text-ink-50 placeholder:text-ink-500 focus:border-primary-500 focus:ring-primary-500/20 min-h-12 w-full rounded-xl border px-4 text-base transition outline-none focus:ring-2',
            error ? 'border-red-500/70' : 'border-ink-700',
            Icon && 'pl-11',
            trailing && 'pr-12',
          )}
          {...props}
        />
        {trailing && <div className="absolute top-1/2 right-1 -translate-y-1/2">{trailing}</div>}
      </div>
      {error ? (
        <p id={`${inputId}-error`} className="mt-1.5 text-sm text-red-400" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${inputId}-hint`} className="text-ink-500 mt-1.5 text-xs">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
