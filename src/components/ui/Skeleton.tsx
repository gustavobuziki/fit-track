import { cn } from '@/lib/utils'

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('bg-ink-800/70 animate-pulse rounded-xl', className)} aria-hidden />
}

export function CardSkeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="border-ink-800 bg-ink-900 space-y-3 rounded-2xl border p-4" aria-hidden>
      <Skeleton className="h-5 w-1/3" />
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={cn('h-4', i % 2 ? 'w-2/3' : 'w-5/6')} />
      ))}
    </div>
  )
}

export function PageSkeleton({ cards = 3 }: { cards?: number }) {
  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-6" role="status" aria-label="Carregando">
      <Skeleton className="h-8 w-1/2" />
      {Array.from({ length: cards }, (_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  )
}
