import { differenceInCalendarDays, format, isSameYear } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import type { TrackingType } from './labels'
import { formatWeight } from './weight'

/** Duração legível: "45 min", "1h 05min". */
export function formatDuration(ms: number): string {
  const totalMin = Math.max(0, Math.round(ms / 60000))
  if (totalMin < 60) return `${totalMin} min`
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  return `${h}h ${String(m).padStart(2, '0')}min`
}

/** Cronômetro: "07:32" ou "1:07:32". */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(sec).padStart(2, '0')
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

/** Volume: "1.840 kg"; acima de 10.000 kg vira toneladas "12,4 t". */
export function formatVolume(kg: number): string {
  if (kg >= 10000) {
    return `${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 }).format(kg / 1000)} t`
  }
  return `${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 }).format(kg)} kg`
}

/** "40 kg × 10", "12 reps", "45 s". */
export function formatSet(
  set: { weight: number | null; reps: number | null; duration_seconds: number | null },
  tracking: TrackingType,
): string {
  if (tracking === 'tempo' || (set.duration_seconds !== null && set.reps === null)) {
    return `${set.duration_seconds ?? 0} s`
  }
  if (set.weight !== null && tracking === 'carga_reps') {
    return `${formatWeight(Number(set.weight))} kg × ${set.reps ?? 0}`
  }
  return `${set.reps ?? 0} reps`
}

/** Rótulo do dia para agrupamento: "Hoje", "Ontem", "seg, 2 de dez" (ano se diferente). */
export function formatDayLabel(date: Date, now: Date = new Date()): string {
  const diff = differenceInCalendarDays(now, date)
  if (diff === 0) return 'Hoje'
  if (diff === 1) return 'Ontem'
  const pattern = isSameYear(date, now) ? "EEEEEE, d 'de' MMM" : "EEEEEE, d 'de' MMM 'de' yyyy"
  return format(date, pattern, { locale: ptBR }).replace(/\./g, '')
}

/** Data relativa curta: "hoje", "ontem", "há 3 dias", "12/11". */
export function formatRelativeDate(date: Date, now: Date = new Date()): string {
  const diff = differenceInCalendarDays(now, date)
  if (diff <= 0) return 'hoje'
  if (diff === 1) return 'ontem'
  if (diff < 7) return `há ${diff} dias`
  return format(date, isSameYear(date, now) ? 'dd/MM' : 'dd/MM/yy', { locale: ptBR })
}

export type DayGroup<T> = { key: string; label: string; items: T[] }

/** Agrupa itens (já ordenados) por dia local do dispositivo. */
export function groupByDay<T>(
  items: T[],
  getDate: (item: T) => Date,
  now: Date = new Date(),
): DayGroup<T>[] {
  const groups: DayGroup<T>[] = []
  const index = new Map<string, DayGroup<T>>()
  for (const item of items) {
    const d = getDate(item)
    const key = format(d, 'yyyy-MM-dd')
    let group = index.get(key)
    if (!group) {
      group = { key, label: formatDayLabel(d, now), items: [] }
      index.set(key, group)
      groups.push(group)
    }
    group.items.push(item)
  }
  return groups
}
