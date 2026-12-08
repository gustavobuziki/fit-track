export const MAX_WEIGHT = 9999.99

export type ParseResult = { ok: true; value: number | null } | { ok: false }

/** Carga em kg: aceita vírgula ou ponto, até 2 casas, máximo 9999,99. Vazio = null. */
export function parseWeight(raw: string): ParseResult {
  const s = raw.trim().replace(',', '.')
  if (s === '') return { ok: true, value: null }
  if (!/^\d{1,4}(\.\d{0,2})?$|^\.\d{1,2}$/.test(s)) return { ok: false }
  const value = Number(s)
  if (!Number.isFinite(value) || value < 0 || value > MAX_WEIGHT) return { ok: false }
  return { ok: true, value: Math.round(value * 100) / 100 }
}

/** Inteiro entre min e max. Vazio = null. */
export function parseIntField(raw: string, max: number, min = 0): ParseResult {
  const s = raw.trim()
  if (s === '') return { ok: true, value: null }
  if (!/^\d+$/.test(s)) return { ok: false }
  const value = Number(s)
  if (value < min || value > max) return { ok: false }
  return { ok: true, value }
}

/** Filtra o que o usuário digita no campo de carga (dígitos, um separador, 2 casas). */
export function sanitizeWeightInput(raw: string): string {
  let out = ''
  let sep = false
  let decimals = 0
  let intDigits = 0
  for (const ch of raw) {
    if (ch >= '0' && ch <= '9') {
      if (sep) {
        if (decimals >= 2) continue
        decimals++
      } else {
        if (intDigits >= 4) continue
        intDigits++
      }
      out += ch
    } else if ((ch === ',' || ch === '.') && !sep) {
      sep = true
      out += ','
    }
  }
  return out
}

export function sanitizeIntInput(raw: string, maxDigits: number): string {
  return raw.replace(/\D/g, '').slice(0, maxDigits)
}

/** 42.5 -> "42,5"; 40 -> "40". */
export function formatWeight(value: number): string {
  return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 }).format(value)
}

/** Valor numérico do banco -> texto editável no campo ("42,5"). */
export function weightToInput(value: number | null | undefined): string {
  if (value === null || value === undefined) return ''
  return String(Number(value)).replace('.', ',')
}
