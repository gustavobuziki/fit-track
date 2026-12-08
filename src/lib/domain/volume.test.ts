import { describe, expect, it } from 'vitest'
import { countRegisteredSets, setVolume, totalVolume } from './volume'

describe('volume', () => {
  it('carga × reps só quando ambos existem', () => {
    expect(setVolume({ weight: 40, reps: 10 })).toBe(400)
    expect(setVolume({ weight: '42.5', reps: 8 })).toBe(340)
    expect(setVolume({ weight: null, reps: 10 })).toBe(0)
    expect(setVolume({ weight: 40, reps: null })).toBe(0)
  })
  it('soma o total', () => {
    expect(
      totalVolume([
        { weight: 40, reps: 10 },
        { weight: 40, reps: 8 },
        { weight: null, reps: 15 },
      ]),
    ).toBe(720)
  })
  it('conta séries registradas (reps ou segundos)', () => {
    expect(
      countRegisteredSets([
        { weight: 40, reps: 10, duration_seconds: null },
        { weight: null, reps: null, duration_seconds: 45 },
        { weight: 20, reps: null, duration_seconds: null },
      ]),
    ).toBe(2)
  })
})
