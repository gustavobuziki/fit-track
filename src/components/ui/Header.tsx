import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

type HeaderProps = {
  title?: ReactNode
  subtitle?: ReactNode
  left?: ReactNode
  right?: ReactNode
  className?: string
  large?: boolean
}

export function Header({ title, subtitle, left, right, className, large = false }: HeaderProps) {
  return (
    <header
      className={cn(
        'pt-safe border-ink-800/60 bg-ink-950/80 sticky top-0 z-30 border-b backdrop-blur-xl',
        className,
      )}
    >
      <div className="mx-auto flex min-h-14 max-w-md items-center gap-2 px-3">
        {left && <div className="flex shrink-0 items-center">{left}</div>}
        <div className={cn('min-w-0 flex-1', !left && 'pl-1')}>
          {typeof title === 'string' ? (
            <h1 className={cn('truncate font-bold', large ? 'text-2xl' : 'text-lg')}>{title}</h1>
          ) : (
            title
          )}
          {subtitle && <div className="text-ink-400 truncate text-xs">{subtitle}</div>}
        </div>
        {right && <div className="flex shrink-0 items-center gap-1">{right}</div>}
      </div>
    </header>
  )
}

export function IconButton({
  label,
  className,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        'text-ink-300 hover:bg-ink-800 hover:text-ink-50 inline-flex size-11 items-center justify-center rounded-xl transition active:scale-95 disabled:opacity-40',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}
