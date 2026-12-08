import { z } from 'zod'
import { MUSCLE_GROUP_VALUES, TRACKING_VALUES } from './labels'

export const snapshotItemSchema = z.object({
  exercise_id: z.string(),
  exercise_name: z.string(),
  muscle_group: z.enum(MUSCLE_GROUP_VALUES),
  tracking_type: z.enum(TRACKING_VALUES),
  position: z.number(),
  prescribed_sets: z.number(),
  rep_range: z.string(),
  rest_seconds: z.number().nullable(),
  notes: z.string().nullable(),
  replaced_exercise_id: z.string().nullable(),
})

export type SnapshotItem = z.infer<typeof snapshotItemSchema>

export function parseSnapshot(value: unknown): SnapshotItem[] {
  const parsed = z.array(snapshotItemSchema).safeParse(value)
  if (!parsed.success) return []
  return [...parsed.data].sort((a, b) => a.position - b.position)
}
