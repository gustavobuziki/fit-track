'use client'

import { Check } from 'lucide-react'
import { NumberField } from '@/components/ui/NumberField'
import type { TrackingType } from '@/lib/domain/labels'
import { cn } from '@/lib/utils'

export type SetValues = { weight: string; reps: string; duration: string }
export type SetState = SetValues & { confirmed: boolean }

type SetCardProps = {
  setNumber: number
  isExtra: boolean
  tracking: TrackingType
  state: SetState | undefined
  suggestion: SetValues
  weightHint?: string
  invalid: boolean
  onChange: (field: keyof SetValues, value: string) => void
  onToggle: () => void
  onCheckPointerDown: () => void
  onCardBlur: () => void
}

export function SetCard({
  setNumber,
  isExtra,
  tracking,
  state,
  suggestion,
  weightHint,
  invalid,
  onChange,
  onToggle,
  onCheckPointerDown,
  onCardBlur,
}: SetCardProps) {
  const confirmed = state?.confirmed ?? false
  const values = state ?? { weight: '', reps: '', duration: '' }

  return (
    <div
      className={cn(
        'bg-ink-900 flex items-center gap-2 rounded-2xl border p-2 transition',
        confirmed ? 'border-primary-600 bg-primary-950/40' : 'border-ink-800',
        invalid && 'animate-shake border-red-500/70',
      )}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) onCardBlur()
      }}
      role="group"
      aria-label={`Série ${setNumber}${confirmed ? ', confirmada' : ''}`}
    >
      <div className="flex w-9 shrink-0 flex-col items-center">
        <span
          className={cn('text-lg font-extrabold', confirmed ? 'text-primary-400' : 'text-ink-400')}
        >
          {setNumber}
        </span>
        {isExtra && <span className="text-ink-500 text-[9px] font-semibold uppercase">extra</span>}
      </div>

      {tracking === 'carga_reps' && (
        <NumberField
          label={`Carga da série ${setNumber} em kg`}
          hint={weightHint}
          inputMode="decimal"
          suffix={weightHint ? 'kg/un' : 'kg'}
          value={values.weight}
          placeholder={suggestion.weight || '0'}
          highlighted={confirmed}
          onChange={(v) => onChange('weight', v)}
        />
      )}
      {tracking !== 'tempo' && (
        <NumberField
          label={`Repetições da série ${setNumber}`}
          suffix="reps"
          value={values.reps}
          placeholder={suggestion.reps || '0'}
          highlighted={confirmed}
          invalid={invalid}
          onChange={(v) => onChange('reps', v)}
        />
      )}
      {tracking === 'tempo' && (
        <NumberField
          label={`Segundos da série ${setNumber}`}
          suffix="s"
          value={values.duration}
          placeholder={suggestion.duration || '0'}
          highlighted={confirmed}
          invalid={invalid}
          onChange={(v) => onChange('duration', v)}
        />
      )}

      <button
        type="button"
        onPointerDown={onCheckPointerDown}
        onClick={onToggle}
        aria-pressed={confirmed}
        aria-label={confirmed ? `Desmarcar série ${setNumber}` : `Confirmar série ${setNumber}`}
        className={cn(
          'inline-flex size-14 shrink-0 items-center justify-center rounded-xl border-2 transition active:scale-90',
          confirmed
            ? 'animate-scale-in border-primary-500 bg-primary-600 shadow-primary-600/30 text-white shadow-lg'
            : 'border-ink-600 bg-ink-800 text-ink-400 hover:border-primary-500 hover:text-primary-300',
        )}
      >
        <Check className="size-7" strokeWidth={3} aria-hidden />
      </button>
    </div>
  )
}
