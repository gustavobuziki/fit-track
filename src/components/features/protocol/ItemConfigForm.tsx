'use client'

import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/Button'
import { MuscleGroupTag } from '@/components/ui/MuscleGroupTag'
import { Stepper } from '@/components/ui/Stepper'
import { TextField } from '@/components/ui/TextField'
import { REST_OPTIONS, type MuscleGroup, type TrackingType } from '@/lib/domain/labels'
import { isValidRepRange, normalizeRepRange } from '@/lib/domain/rep-range'
import { cn } from '@/lib/utils'

export type ItemConfigValues = {
  sets: number
  repRange: string
  restSeconds: number | null
  notes: string
}

type ItemConfigFormProps = {
  exercise: { name: string; muscle_group: MuscleGroup; tracking_type: TrackingType }
  initial?: ItemConfigValues
  submitLabel: string
  onSubmit: (values: ItemConfigValues) => Promise<string | null>
  onBack?: () => void
}

export function ItemConfigForm({
  exercise,
  initial,
  submitLabel,
  onSubmit,
  onBack,
}: ItemConfigFormProps) {
  const isTime = exercise.tracking_type === 'tempo'
  const [sets, setSets] = useState(initial?.sets ?? 3)
  const [repRange, setRepRange] = useState(initial?.repRange ?? (isTime ? '30' : '8-12'))
  const [restSeconds, setRestSeconds] = useState<number | null>(initial ? initial.restSeconds : 90)
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault()
        const range = normalizeRepRange(repRange)
        if (!isValidRepRange(range)) {
          setError(isTime ? 'Use segundos ("30") ou uma faixa ("30-45")' : 'Use "10" ou "8-12"')
          return
        }
        setError(null)
        startTransition(async () => {
          const err = await onSubmit({ sets, repRange: range, restSeconds, notes })
          if (err) setError(err)
        })
      }}
    >
      <div className="border-ink-800 bg-ink-950/50 flex items-center gap-2 rounded-2xl border px-4 py-3">
        <span className="min-w-0 flex-1 truncate font-semibold">{exercise.name}</span>
        <MuscleGroupTag group={exercise.muscle_group} />
      </div>

      <Stepper label="Séries" value={sets} onChange={setSets} min={1} max={20} />

      <TextField
        label={isTime ? 'Segundos' : 'Faixa de repetições'}
        value={repRange}
        onChange={(e) => setRepRange(e.target.value)}
        inputMode="numeric"
        placeholder={isTime ? '30' : '8-12'}
        hint={isTime ? 'Ex.: "30" ou "30-45"' : 'Ex.: "10" ou "8-12"'}
        error={error ?? undefined}
        maxLength={7}
      />

      <fieldset>
        <legend className="text-ink-300 mb-1.5 text-sm font-medium">Descanso</legend>
        <div className="grid grid-cols-6 gap-1.5">
          {REST_OPTIONS.map((o) => (
            <button
              key={o.label}
              type="button"
              aria-pressed={restSeconds === o.value}
              onClick={() => setRestSeconds(o.value)}
              className={cn(
                'min-h-11 rounded-xl border text-sm font-semibold transition active:scale-95',
                restSeconds === o.value
                  ? 'border-primary-500 bg-primary-600 text-white'
                  : 'border-ink-700 bg-ink-800 text-ink-300',
              )}
            >
              {o.label}
            </button>
          ))}
        </div>
      </fieldset>

      <TextField
        label="Notas (opcional)"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Ex.: drop set na última"
        maxLength={200}
      />

      <div className="flex gap-2">
        {onBack && (
          <Button variant="ghost" onClick={onBack} disabled={pending}>
            Voltar
          </Button>
        )}
        <Button type="submit" fullWidth loading={pending} className="flex-1">
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}
