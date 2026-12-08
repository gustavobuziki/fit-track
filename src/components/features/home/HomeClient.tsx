'use client'

import { Check, ChevronRight, ListChecks, Play, Timer } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition } from 'react'
import { BottomSheet } from '@/components/ui/BottomSheet'
import { Button, buttonClasses } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { startSession } from '@/lib/actions/sessions'
import { cn } from '@/lib/utils'

export type HomeDay = {
  id: string
  label: string
  name: string | null
  exerciseCount: number
}

function useStart() {
  const router = useRouter()
  const toast = useToast()
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [, startTransition] = useTransition()

  const start = (dayId: string) => {
    setPendingId(dayId)
    startTransition(async () => {
      const res = await startSession({ workoutDayId: dayId })
      if (!res.ok) {
        toast(res.error, 'error')
        setPendingId(null)
        return
      }
      router.push(`/sessao/${res.data}`)
    })
  }
  return { start, pendingId }
}

export function StartWorkoutButton({ dayId, disabled }: { dayId: string; disabled: boolean }) {
  const { start, pendingId } = useStart()
  return (
    <Button
      size="lg"
      fullWidth
      disabled={disabled}
      loading={pendingId === dayId}
      onClick={() => start(dayId)}
    >
      <Play className="size-5 fill-current" aria-hidden />
      Iniciar treino
    </Button>
  )
}

export function ChooseWorkoutButton({
  days,
  nextDayId,
  disabled,
}: {
  days: HomeDay[]
  nextDayId: string | null
  disabled: boolean
}) {
  const [open, setOpen] = useState(false)
  const { start, pendingId } = useStart()
  return (
    <>
      <Button variant="ghost" fullWidth disabled={disabled} onClick={() => setOpen(true)}>
        <ListChecks className="size-5" aria-hidden />
        Escolher outro treino
      </Button>
      <BottomSheet open={open} onClose={() => setOpen(false)} title="Escolher treino">
        <ul className="flex flex-col gap-2">
          {days.map((d) => {
            const empty = d.exerciseCount === 0
            return (
              <li key={d.id}>
                <button
                  type="button"
                  disabled={empty || pendingId !== null}
                  onClick={() => start(d.id)}
                  className={cn(
                    'flex min-h-16 w-full items-center gap-4 rounded-2xl border px-4 py-3 text-left transition active:scale-[0.99] disabled:opacity-50',
                    d.id === nextDayId
                      ? 'border-primary-600 bg-primary-950/60'
                      : 'border-ink-800 bg-ink-800/50',
                  )}
                >
                  <span className="bg-ink-800 inline-flex size-11 shrink-0 items-center justify-center rounded-xl text-lg font-extrabold">
                    {d.label}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 font-semibold">
                      Treino {d.label}
                      {d.id === nextDayId && (
                        <span className="bg-primary-600 rounded-full px-2 py-0.5 text-[10px] font-bold text-white uppercase">
                          próximo
                        </span>
                      )}
                    </span>
                    <span className="text-ink-400 block truncate text-sm">
                      {d.name ? `${d.name} · ` : ''}
                      {empty ? 'sem exercícios' : `${d.exerciseCount} exercícios`}
                    </span>
                  </span>
                  {pendingId === d.id ? (
                    <span
                      className="border-ink-500 size-5 animate-spin rounded-full border-2 border-t-white"
                      aria-label="Iniciando"
                    />
                  ) : (
                    <ChevronRight className="text-ink-500 size-5" aria-hidden />
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      </BottomSheet>
    </>
  )
}

export function ActiveSessionBanner({
  sessionId,
  label,
  startedAt,
}: {
  sessionId: string
  label: string
  startedAt: string
}) {
  const [minutes, setMinutes] = useState<number | null>(null)
  useEffect(() => {
    const update = () =>
      setMinutes(Math.max(0, Math.floor((Date.now() - new Date(startedAt).getTime()) / 60000)))
    update()
    const t = window.setInterval(update, 15000)
    return () => window.clearInterval(t)
  }, [startedAt])

  return (
    <div className="animate-scale-in border-accent-500/40 from-accent-600/20 to-primary-600/20 shadow-accent-500/10 flex items-center gap-3 rounded-2xl border bg-gradient-to-r p-4 shadow-lg">
      <span className="bg-accent-500/20 text-accent-400 relative inline-flex size-11 shrink-0 items-center justify-center rounded-xl">
        <Timer className="size-6" aria-hidden />
        <span
          className="bg-accent-400 absolute -top-0.5 -right-0.5 size-3 animate-pulse rounded-full"
          aria-hidden
        />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-bold">Treino {label} em andamento</p>
        <p className="text-ink-300 text-sm" suppressHydrationWarning>
          {minutes === null ? ' ' : `${minutes} min`}
        </p>
      </div>
      <Link href={`/sessao/${sessionId}`} className={buttonClasses({ size: 'sm' })}>
        Continuar
      </Link>
    </div>
  )
}

/** Mostra um toast uma vez (ex.: sessão esquecida fechada automaticamente). */
export function NoticeToast({ message }: { message: string | null }) {
  const toast = useToast()
  const shown = useRef(false)
  const router = useRouter()
  useEffect(() => {
    if (!message || shown.current) return
    shown.current = true
    toast(message, 'info')
    // Remove o parâmetro da URL, se houver.
    if (window.location.search) router.replace('/inicio', { scroll: false })
  }, [message, toast, router])
  return null
}

export function CompletedBadge() {
  return <Check className="text-primary-400 size-4" aria-hidden />
}
