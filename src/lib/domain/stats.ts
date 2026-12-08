import { z } from 'zod'

const statsSchema = z.object({
  total_sessions: z.coerce.number(),
  total_sets: z.coerce.number(),
  total_volume: z.coerce.number(),
  total_protocols: z.coerce.number(),
})

export type UserStats = z.infer<typeof statsSchema>

export function parseStats(value: unknown): UserStats {
  const parsed = statsSchema.safeParse(value)
  return parsed.success
    ? parsed.data
    : { total_sessions: 0, total_sets: 0, total_volume: 0, total_protocols: 0 }
}
