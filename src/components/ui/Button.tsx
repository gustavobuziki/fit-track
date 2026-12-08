import { Loader2 } from 'lucide-react'
import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-primary-600 text-white shadow-lg shadow-primary-600/20 hover:bg-primary-500 disabled:bg-primary-900 disabled:text-primary-300 disabled:shadow-none',
  secondary: 'bg-ink-800 border border-ink-700 text-ink-50 hover:bg-ink-700 disabled:text-ink-500',
  ghost: 'text-ink-300 hover:bg-ink-800/60 hover:text-ink-50 disabled:text-ink-600',
  danger:
    'bg-red-600/15 border border-red-500/30 text-red-300 hover:bg-red-600/25 disabled:opacity-50',
}

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  size?: 'md' | 'lg' | 'sm'
  loading?: boolean
  fullWidth?: boolean
}

export function buttonClasses({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
}: Pick<ButtonProps, 'variant' | 'size' | 'fullWidth'> = {}) {
  return cn(
    'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:active:scale-100',
    size === 'lg' && 'min-h-14 px-6 text-base',
    size === 'md' && 'min-h-12 px-5 text-[15px]',
    size === 'sm' && 'min-h-11 px-3 text-sm',
    fullWidth && 'w-full',
    VARIANTS[variant],
  )
}

export function Button({
  variant,
  size,
  loading = false,
  fullWidth,
  className,
  disabled,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonClasses({ variant, size, fullWidth }), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  )
}
