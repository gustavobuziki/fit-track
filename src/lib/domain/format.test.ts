import { describe, expect, it } from 'vitest'
import {
  formatClock,
  formatDayLabel,
  formatDuration,
  formatRelativeDate,
  formatVolume,
  groupByDay,
} from './format'

describe('formatDuration', () => {
  it('minutos e horas', () => {
    expect(formatDuration(32 * 60000)).toBe('32 min')
    expect(formatDuration(65 * 60000)).toBe('1h 05min')
    expect(formatDuration(-1)).toBe('0 min')
  })
})

describe('formatClock', () => {
  it('mm:ss e h:mm:ss', () => {
    expect(formatClock(0)).toBe('00:00')
    expect(formatClock(452)).toBe('07:32')
    expect(formatClock(3600 + 61)).toBe('1:01:01')
  })
})

describe('formatVolume', () => {
  it('kg e toneladas acima de 10.000', () => {
    expect(formatVolume(1840)).toBe('1.840 kg')
    expect(formatVolume(12400)).toBe('12,4 t')
  })
})

describe('datas', () => {
  const now = new Date(2026, 11, 3, 15, 0) // qui, 3 de dez 2026
  it('rótulo do dia', () => {
    expect(formatDayLabel(new Date(2026, 11, 3, 7), now)).toBe('Hoje')
    expect(formatDayLabel(new Date(2026, 11, 2, 23, 59), now)).toBe('Ontem')
    expect(formatDayLabel(new Date(2026, 10, 30, 10), now)).toBe('seg, 30 de nov')
    expect(formatDayLabel(new Date(2025, 11, 1, 10), now)).toBe('seg, 1 de dez de 2025')
  })
  it('data relativa', () => {
    expect(formatRelativeDate(new Date(2026, 11, 2), now)).toBe('ontem')
    expect(formatRelativeDate(new Date(2026, 10, 30), now)).toBe('há 3 dias')
    expect(formatRelativeDate(new Date(2026, 10, 12), now)).toBe('12/11')
  })
  it('agrupa por dia local preservando a ordem', () => {
    const items = [
      new Date(2026, 11, 3, 18),
      new Date(2026, 11, 3, 7),
      new Date(2026, 11, 2, 20),
      new Date(2026, 10, 30, 9),
    ]
    const groups = groupByDay(items, (d) => d, now)
    expect(groups.map((g) => [g.label, g.items.length])).toEqual([
      ['Hoje', 2],
      ['Ontem', 1],
      ['seg, 30 de nov', 1],
    ])
  })
})
