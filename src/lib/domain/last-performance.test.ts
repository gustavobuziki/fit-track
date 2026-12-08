import { describe, expect, it } from 'vitest'
import { buildLastPerformance, formatLastPerformance } from './last-performance'

const s = (
  set_number: number,
  weight: number | null,
  reps: number | null,
  duration_seconds: number | null = null,
) => ({
  set_number,
  weight,
  reps,
  duration_seconds,
})

describe('formatLastPerformance', () => {
  it('mesma carga em todas as séries', () => {
    expect(formatLastPerformance([s(1, 40, 10), s(2, 40, 10), s(3, 40, 8)], 'carga_reps')).toBe(
      '40 kg × 10, 10, 8',
    )
  })
  it('cargas diferentes', () => {
    expect(formatLastPerformance([s(1, 40, 10), s(2, 42.5, 8)], 'carga_reps')).toBe(
      '40 kg × 10, 42,5 kg × 8',
    )
  })
  it('só reps e tempo', () => {
    expect(formatLastPerformance([s(1, null, 12), s(2, null, 10)], 'reps')).toBe('12, 10 reps')
    expect(formatLastPerformance([s(1, null, null, 45), s(2, null, null, 40)], 'tempo')).toBe(
      '45, 40 s',
    )
  })
})

describe('buildLastPerformance', () => {
  it('agrupa por exercício e ordena por série', () => {
    const out = buildLastPerformance([
      { exercise_id: 'a', ended_at: 'x', ...s(2, 40, 8) },
      { exercise_id: 'a', ended_at: 'x', ...s(1, 40, 10) },
    ])
    expect(out.a?.sets.map((x) => x.set_number)).toEqual([1, 2])
  })
})
