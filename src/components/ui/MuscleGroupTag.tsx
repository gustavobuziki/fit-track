import { muscleGroupLabel, type MuscleGroup } from '@/lib/domain/labels'
import { cn } from '@/lib/utils'

export const MUSCLE_COLORS: Record<MuscleGroup, string> = {
  peito: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  costas: 'bg-green-500/15 text-green-300 border-green-500/30',
  pernas: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  ombros: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  bracos: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  core: 'bg-red-500/15 text-red-300 border-red-500/30',
}

export function MuscleGroupTag({ group, className }: { group: MuscleGroup; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border px-1.5 py-0.5 text-[11px] font-semibold',
        MUSCLE_COLORS[group],
        className,
      )}
    >
      {muscleGroupLabel(group)}
    </span>
  )
}
