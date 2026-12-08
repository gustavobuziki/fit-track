'use client'

import { Minus, Plus } from 'lucide-react'

type StepperProps = {
  label: string
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
}

export function Stepper({ label, value, onChange, min = 1, max = 20 }: StepperProps) {
  return (
    <div>
      <span className="text-ink-300 mb-1.5 block text-sm font-medium" id={`${label}-lbl`}>
        {label}
      </span>
      <div
        className="border-ink-700 bg-ink-800 flex items-center justify-between rounded-xl border p-1"
        role="group"
        aria-labelledby={`${label}-lbl`}
      >
        <button
          type="button"
          aria-label={`Diminuir ${label.toLowerCase()}`}
          onClick={() => onChange(Math.max(min, value - 1))}
          disabled={value <= min}
          className="text-ink-200 hover:bg-ink-700 inline-flex size-11 items-center justify-center rounded-lg transition active:scale-95 disabled:opacity-30"
        >
          <Minus className="size-5" aria-hidden />
        </button>
        <output className="tabular text-2xl font-bold" aria-live="polite">
          {value}
        </output>
        <button
          type="button"
          aria-label={`Aumentar ${label.toLowerCase()}`}
          onClick={() => onChange(Math.min(max, value + 1))}
          disabled={value >= max}
          className="text-ink-200 hover:bg-ink-700 inline-flex size-11 items-center justify-center rounded-lg transition active:scale-95 disabled:opacity-30"
        >
          <Plus className="size-5" aria-hidden />
        </button>
      </div>
    </div>
  )
}
