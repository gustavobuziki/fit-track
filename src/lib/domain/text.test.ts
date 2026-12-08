import { describe, expect, it } from 'vitest'
import { matchesSearch, nextDayLabel } from './text'
import { isValidRepRange } from './rep-range'

describe('busca', () => {
  it('ignora acento e maiúsculas', () => {
    expect(matchesSearch('Tríceps na Polia', 'TRICEPS')).toBe(true)
    expect(matchesSearch('Búlgaro', 'bulg')).toBe(true)
    expect(matchesSearch('Leg Press', 'supino')).toBe(false)
  })
})

describe('nextDayLabel', () => {
  it('próxima letra livre', () => {
    expect(nextDayLabel([])).toBe('A')
    expect(nextDayLabel(['A', 'B', 'D'])).toBe('C')
  })
})

describe('isValidRepRange', () => {
  it('aceita "10" e "8-12"', () => {
    expect(isValidRepRange('10')).toBe(true)
    expect(isValidRepRange('8-12')).toBe(true)
    expect(isValidRepRange('8 - 12')).toBe(true)
    expect(isValidRepRange('12-8')).toBe(false)
    expect(isValidRepRange('abc')).toBe(false)
  })
})
