import type { Enums } from '@/types/database'

export type MuscleGroup = Enums<'muscle_group'>
export type Equipment = Enums<'equipment'>
export type TrackingType = Enums<'tracking_type'>

export const MUSCLE_GROUPS: { value: MuscleGroup; label: string }[] = [
  { value: 'peito', label: 'Peito' },
  { value: 'costas', label: 'Costas' },
  { value: 'pernas', label: 'Pernas' },
  { value: 'ombros', label: 'Ombros' },
  { value: 'bracos', label: 'Braços' },
  { value: 'core', label: 'Core' },
]

export const EQUIPMENTS: { value: Equipment; label: string }[] = [
  { value: 'barra', label: 'Barra' },
  { value: 'halteres', label: 'Halteres' },
  { value: 'maquina', label: 'Máquina' },
  { value: 'cabos', label: 'Cabos' },
  { value: 'peso_corporal', label: 'Peso corporal' },
  { value: 'kettlebell', label: 'Kettlebell' },
]

export const TRACKING_TYPES: { value: TrackingType; label: string }[] = [
  { value: 'carga_reps', label: 'Carga + reps' },
  { value: 'reps', label: 'Só reps' },
  { value: 'tempo', label: 'Tempo' },
]

export const MUSCLE_GROUP_VALUES = MUSCLE_GROUPS.map((g) => g.value) as [
  MuscleGroup,
  ...MuscleGroup[],
]
export const EQUIPMENT_VALUES = EQUIPMENTS.map((e) => e.value) as [Equipment, ...Equipment[]]
export const TRACKING_VALUES = TRACKING_TYPES.map((t) => t.value) as [
  TrackingType,
  ...TrackingType[],
]

export function muscleGroupLabel(value: MuscleGroup): string {
  return MUSCLE_GROUPS.find((g) => g.value === value)?.label ?? value
}

export function equipmentLabel(value: Equipment): string {
  return EQUIPMENTS.find((e) => e.value === value)?.label ?? value
}

export const REST_OPTIONS: { value: number | null; label: string }[] = [
  { value: 30, label: '30s' },
  { value: 60, label: '60s' },
  { value: 90, label: '90s' },
  { value: 120, label: '120s' },
  { value: 180, label: '180s' },
  { value: null, label: 'Sem' },
]
