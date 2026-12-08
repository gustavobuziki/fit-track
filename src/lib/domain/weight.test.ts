import { describe, expect, it } from 'vitest'
import {
  formatWeight,
  parseIntField,
  parseWeight,
  sanitizeWeightInput,
  weightToInput,
} from './weight'

describe('parseWeight', () => {
  it('aceita vírgula e ponto', () => {
    expect(parseWeight('42,5')).toEqual({ ok: true, value: 42.5 })
    expect(parseWeight('42.5')).toEqual({ ok: true, value: 42.5 })
    expect(parseWeight(' 100 ')).toEqual({ ok: true, value: 100 })
    expect(parseWeight('0,25')).toEqual({ ok: true, value: 0.25 })
  })
  it('vazio vira null', () => {
    expect(parseWeight('')).toEqual({ ok: true, value: null })
  })
  it('rejeita inválidos e acima do máximo', () => {
    expect(parseWeight('abc').ok).toBe(false)
    expect(parseWeight('10000').ok).toBe(false)
    expect(parseWeight('1,234').ok).toBe(false)
    expect(parseWeight('-5').ok).toBe(false)
    expect(parseWeight('9999,99')).toEqual({ ok: true, value: 9999.99 })
  })
})

describe('parseIntField', () => {
  it('valida faixa', () => {
    expect(parseIntField('12', 999)).toEqual({ ok: true, value: 12 })
    expect(parseIntField('', 999)).toEqual({ ok: true, value: null })
    expect(parseIntField('1000', 999).ok).toBe(false)
    expect(parseIntField('1.5', 999).ok).toBe(false)
  })
})

describe('sanitizeWeightInput', () => {
  it('normaliza separador e limita casas', () => {
    expect(sanitizeWeightInput('42.567')).toBe('42,56')
    expect(sanitizeWeightInput('4a2,,5')).toBe('42,5')
    expect(sanitizeWeightInput('123456')).toBe('1234')
  })
})

describe('formatWeight / weightToInput', () => {
  it('formata em pt-BR', () => {
    expect(formatWeight(42.5)).toBe('42,5')
    expect(formatWeight(40)).toBe('40')
    expect(weightToInput(22.5)).toBe('22,5')
    expect(weightToInput(null)).toBe('')
  })
})
