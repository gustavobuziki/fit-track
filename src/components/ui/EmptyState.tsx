import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

type EmptyStateProps = {
  icon: LucideIcon
  title: string
  description?: string
  action?: ReactNode
  className?: string
}

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'animate-fade-in border-ink-700 bg-ink-900/50 flex flex-col items-center rounded-2xl border border-dashed px-6 py-10 text-center',
        className,
      )}
    >
      <span className="bg-primary-600/15 text-primary-400 mb-4 inline-flex size-14 items-center justify-center rounded-2xl">
        <Icon className="size-7" aria-hidden />
      </span>
      <h2 className="text-lg font-semibold">{title}</h2>
      {description && <p className="text-ink-400 mt-1 max-w-xs text-sm">{description}</p>}
      {action && <div className="mt-5 w-full max-w-xs">{action}</div>}
    </div>
  )
}
