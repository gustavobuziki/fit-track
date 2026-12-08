/** Normaliza para busca: sem acento, minúsculo, espaços colapsados. */
export function normalizeText(value: string): string {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()
}

export function matchesSearch(name: string, query: string): boolean {
  const q = normalizeText(query)
  if (!q) return true
  return normalizeText(name).includes(q)
}

/** Próxima letra livre para um novo dia de treino (A, B, C... e depois A2, B2...). */
export function nextDayLabel(used: string[]): string {
  const taken = new Set(used.map((l) => l.trim().toUpperCase()))
  for (let round = 1; round < 10; round++) {
    for (let i = 0; i < 26; i++) {
      const label = String.fromCharCode(65 + i) + (round > 1 ? String(round) : '')
      if (!taken.has(label)) return label
    }
  }
  return String(used.length + 1)
}
