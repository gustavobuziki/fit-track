import type { Equipment, MuscleGroup, TrackingType } from './labels'

export type ExerciseOption = {
  id: string
  name: string
  muscle_group: MuscleGroup
  equipment: Equipment
  tracking_type: TrackingType
  owner_id: string | null
  is_custom: boolean
}

export const EXERCISE_COLUMNS =
  'id, name, muscle_group, equipment, tracking_type, owner_id' as const

export function toExerciseOptions(rows: Omit<ExerciseOption, 'is_custom'>[]): ExerciseOption[] {
  return rows
    .map((r) => ({ ...r, is_custom: r.owner_id !== null }))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
}
