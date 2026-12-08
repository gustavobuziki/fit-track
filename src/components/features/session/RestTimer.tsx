'use client'

import { BellRing, Plus, SkipForward, Timer } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { formatClock } from '@/lib/domain/format'
import { cn } from '@/lib/utils'

export type RestState = { endsAt: number; total: number; id: number }

type RestTimerProps = {
  rest: RestState
  onAdd: () => void
  onSkip: () => void
}

export function RestTimer({ rest, onAdd, onSkip }: RestTimerProps) {
  const [now, setNow] = useState(() => Date.now())
  const notified = useRef<number | null>(null)
  const remainingMs = Math.max(0, rest.endsAt - now)
  const done = remainingMs === 0

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(t)
  }, [])

  useEffect(() => {
    if (!done || notified.current === rest.id) return
    notified.current = rest.id
    if ('vibrate' in navigator) navigator.vibrate([250, 120, 250])
    const t = window.setTimeout(onSkip, 6000)
    return () => window.clearTimeout(t)
  }, [done, rest.id, onSkip])

  const progress = rest.total > 0 ? remainingMs / rest.total : 0
  const seconds = Math.ceil(remainingMs / 1000)

  return (
    <div
      className={cn(
        'animate-slide-up relative mb-2 overflow-hidden rounded-2xl border px-3 py-2 shadow-xl',
        done ? 'border-accent-400 bg-accent-600/30' : 'border-ink-700 bg-ink-900',
      )}
    >
      <div
        className="bg-primary-600/20 absolute inset-y-0 left-0 transition-[width] duration-300 ease-linear"
        style={{ width: `${progress * 100}%` }}
        aria-hidden
      />
      <div className="relative flex items-center gap-3">
        {done ? (
          <BellRing className="text-accent-300 size-5 animate-bounce" aria-hidden />
        ) : (
          <Timer className="text-primary-400 size-5" aria-hidden />
        )}
        <div className="flex-1" role="timer" aria-live={done ? 'assertive' : 'off'}>
          <p className="text-ink-300 text-xs">{done ? 'Descanso concluído' : 'Descanso'}</p>
          <p className="tabular text-xl font-extrabold">{done ? 'Bora!' : formatClock(seconds)}</p>
        </div>
        {!done && (
          <button
            type="button"
            onClick={onAdd}
            className="border-ink-700 bg-ink-800 inline-flex min-h-11 items-center gap-1 rounded-xl border px-3 text-sm font-semibold active:scale-95"
          >
            <Plus className="size-4" aria-hidden />
            15s
          </button>
        )}
        <button
          type="button"
          onClick={onSkip}
          className="text-ink-300 hover:bg-ink-800 inline-flex min-h-11 items-center gap-1 rounded-xl px-3 text-sm font-semibold active:scale-95"
        >
          {done ? 'Fechar' : 'Pular'}
          {!done && <SkipForward className="size-4" aria-hidden />}
        </button>
      </div>
    </div>
  )
}
