import type { TrackingType } from './labels'

export const REP_RANGE_REGEX = /^\d{1,3}(-\d{1,3})?$/

export function normalizeRepRange(raw: string): string {
  return raw.replace(/\s+/g, '').replace(/[–—]/g, '-')
}

export function isValidRepRange(raw: string): boolean {
  const s = normalizeRepRange(raw)
  if (!REP_RANGE_REGEX.test(s)) return false
  const [a, b] = s.split('-').map(Number)
  return b === undefined || (a !== undefined && a <= b)
}

type Prescription = {
  sets: number
  rep_range: string
  rest_seconds: number | null
  tracking_type: TrackingType
}

/** "4 × 8-12 · 90s" */
export function formatPrescriptionShort(p: Prescription): string {
  const unit = p.tracking_type === 'tempo' ? 's' : ''
  const rest = p.rest_seconds ? ` · ${p.rest_seconds}s` : ''
  return `${p.sets} × ${p.rep_range}${unit}${rest}`
}

/** "4 séries · 8-12 reps · 90s descanso" */
export function formatPrescriptionLong(p: Prescription): string {
  const parts = [
    `${p.sets} ${p.sets === 1 ? 'série' : 'séries'}`,
    `${p.rep_range} ${p.tracking_type === 'tempo' ? 'segundos' : 'reps'}`,
  ]
  if (p.rest_seconds) parts.push(`${p.rest_seconds}s descanso`)
  return parts.join(' · ')
}
