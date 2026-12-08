export type SetLike = {
  weight: number | string | null
  reps: number | null
  duration_seconds?: number | null
}

/** Volume de uma série: carga × reps, só quando ambos preenchidos. */
export function setVolume(set: SetLike): number {
  if (set.weight === null || set.reps === null) return 0
  const w = Number(set.weight)
  if (!Number.isFinite(w)) return 0
  return w * set.reps
}

export function totalVolume(sets: SetLike[]): number {
  return Math.round(sets.reduce((acc, s) => acc + setVolume(s), 0) * 100) / 100
}

/** Série registrada = reps ou segundos preenchidos. */
export function isRegisteredSet(set: SetLike): boolean {
  return set.reps !== null || (set.duration_seconds ?? null) !== null
}

export function countRegisteredSets(sets: SetLike[]): number {
  return sets.filter(isRegisteredSet).length
}
