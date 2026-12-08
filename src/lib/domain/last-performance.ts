import type { TrackingType } from './labels'
import { formatWeight } from './weight'

export type LastPerfSet = {
  set_number: number
  weight: number | null
  reps: number | null
  duration_seconds: number | null
}

export type LastPerformance = Record<string, { endedAt: string; sets: LastPerfSet[] }>

export function buildLastPerformance(
  rows: ({ exercise_id: string; ended_at: string } & LastPerfSet)[],
): LastPerformance {
  const out: LastPerformance = {}
  for (const r of rows) {
    const entry = (out[r.exercise_id] ??= { endedAt: r.ended_at, sets: [] })
    entry.sets.push({
      set_number: r.set_number,
      weight: r.weight === null ? null : Number(r.weight),
      reps: r.reps,
      duration_seconds: r.duration_seconds,
    })
  }
  for (const e of Object.values(out)) e.sets.sort((a, b) => a.set_number - b.set_number)
  return out
}

/** "40 kg × 10, 10, 8" · "40 kg × 10, 42,5 kg × 8" · "12, 10 reps" · "45, 40 s" */
export function formatLastPerformance(sets: LastPerfSet[], tracking: TrackingType): string {
  const done = sets.filter((s) => s.reps !== null || s.duration_seconds !== null)
  if (done.length === 0) return '—'
  if (tracking === 'tempo') return `${done.map((s) => s.duration_seconds ?? 0).join(', ')} s`
  const weights = done.map((s) => s.weight)
  const reps = done.map((s) => s.reps ?? 0)
  if (tracking === 'reps' || weights.every((w) => w === null)) return `${reps.join(', ')} reps`
  const first = weights[0]
  if (first !== null && first !== undefined && weights.every((w) => w === first)) {
    return `${formatWeight(first)} kg × ${reps.join(', ')}`
  }
  return done
    .map((s) =>
      s.weight === null ? `${s.reps ?? 0}` : `${formatWeight(s.weight)} kg × ${s.reps ?? 0}`,
    )
    .join(', ')
}
