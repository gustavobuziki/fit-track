import { Dumbbell } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Logo({
  size = 'md',
  className,
}: {
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  return (
    <span
      className={cn(
        'from-primary-500 to-accent-500 shadow-primary-600/30 inline-flex items-center justify-center bg-gradient-to-br text-white shadow-lg',
        size === 'sm' && 'size-9 rounded-xl',
        size === 'md' && 'size-12 rounded-2xl',
        size === 'lg' && 'size-20 rounded-3xl',
        className,
      )}
      aria-hidden
    >
      <Dumbbell className={cn(size === 'sm' ? 'size-5' : size === 'md' ? 'size-6' : 'size-10')} />
    </span>
  )
}
