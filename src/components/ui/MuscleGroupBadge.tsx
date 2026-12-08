import { cn } from '@/lib/utils'

type MuscleGroupBadgeProps = {
  label: string
  selected: boolean
  onClick: () => void
}

/** Chip selecionável usado nos filtros. */
export function MuscleGroupBadge({ label, selected, onClick }: MuscleGroupBadgeProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        'min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium transition active:scale-95',
        selected
          ? 'border-primary-500 bg-primary-600 text-white'
          : 'border-ink-700 bg-ink-800 text-ink-300 hover:text-ink-50',
      )}
    >
      {label}
    </button>
  )
}
