'use client'

import {
  ArrowLeftRight,
  Check,
  ChevronLeft,
  ChevronRight,
  CloudOff,
  History,
  Loader2,
  Plus,
  X,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ExercisePicker } from '@/components/features/protocol/ExercisePicker'
import { BottomSheet } from '@/components/ui/BottomSheet'
import { Button } from '@/components/ui/Button'
import { IconButton } from '@/components/ui/Header'
import { LocalDate } from '@/components/ui/LocalDate'
import { MuscleGroupTag } from '@/components/ui/MuscleGroupTag'
import { useToast } from '@/components/ui/Toast'
import { friendlyError } from '@/lib/domain/errors'
import type { ExerciseOption } from '@/lib/domain/exercise'
import { formatClock, formatDuration, formatVolume } from '@/lib/domain/format'
import {
  buildLastPerformance,
  formatLastPerformance,
  type LastPerformance,
} from '@/lib/domain/last-performance'
import { formatPrescriptionLong } from '@/lib/domain/rep-range'
import type { SnapshotItem } from '@/lib/domain/snapshot'
import { totalVolume } from '@/lib/domain/volume'
import {
  parseIntField,
  parseWeight,
  sanitizeIntInput,
  sanitizeWeightInput,
  weightToInput,
} from '@/lib/domain/weight'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import { RestTimer, type RestState } from './RestTimer'
import { SetCard, type SetState, type SetValues } from './SetCard'
import { clearPending, readPending, useSyncQueue, type PendingOp } from './use-sync-queue'

export type InitialLog = {
  exercise_id: string
  set_number: number
  weight: number | null
  reps: number | null
  duration_seconds: number | null
}

type SessionScreenProps = {
  session: { id: string; label: string; startedAt: string }
  initialSnapshot: SnapshotItem[]
  initialLogs: InitialLog[]
  initialLast: LastPerformance
  exercises: ExerciseOption[]
}

type SetsMap = Record<string, SetState>
type Sheet = 'finish' | 'exit' | 'swap' | null

const EMPTY: SetValues = { weight: '', reps: '', duration: '' }
const setKey = (exerciseId: string, n: number) => `${exerciseId}#${n}`

function logsToSets(logs: InitialLog[]): SetsMap {
  const out: SetsMap = {}
  for (const l of logs) {
    if (l.reps === null && l.duration_seconds === null) continue
    out[setKey(l.exercise_id, l.set_number)] = {
      weight: weightToInput(l.weight),
      reps: l.reps === null ? '' : String(l.reps),
      duration: l.duration_seconds === null ? '' : String(l.duration_seconds),
      confirmed: true,
    }
  }
  return out
}

function applyPending(sets: SetsMap, ops: PendingOp[]): SetsMap {
  const out = { ...sets }
  for (const op of ops) {
    if (op.kind === 'delete') {
      delete out[op.key]
    } else {
      out[op.key] = {
        weight: weightToInput(op.weight),
        reps: op.reps === null ? '' : String(op.reps),
        duration: op.durationSeconds === null ? '' : String(op.durationSeconds),
        confirmed: true,
      }
    }
  }
  return out
}

/** Transforma os valores do card numa operação de upsert, ou null se inválidos/incompletos. */
function toUpsert(ex: SnapshotItem, n: number, v: SetValues): PendingOp | null {
  const t = ex.tracking_type
  const w = t === 'carga_reps' ? parseWeight(v.weight) : ({ ok: true, value: null } as const)
  const r = t !== 'tempo' ? parseIntField(v.reps, 999) : ({ ok: true, value: null } as const)
  const d =
    t === 'tempo' ? parseIntField(v.duration, 3600, 1) : ({ ok: true, value: null } as const)
  if (!w.ok || !r.ok || !d.ok) return null
  if (t === 'tempo' ? d.value === null : r.value === null) return null
  return {
    kind: 'upsert',
    key: setKey(ex.exercise_id, n),
    exerciseId: ex.exercise_id,
    setNumber: n,
    weight: w.value,
    reps: r.value,
    durationSeconds: d.value,
    loggedAt: new Date().toISOString(),
  }
}

function relevantEmpty(ex: SnapshotItem, v: SetValues): boolean {
  if (ex.tracking_type === 'tempo') return v.duration === ''
  if (ex.tracking_type === 'reps') return v.reps === ''
  return v.weight === '' && v.reps === ''
}

export function SessionScreen({
  session,
  initialSnapshot,
  initialLogs,
  initialLast,
  exercises,
}: SessionScreenProps) {
  const router = useRouter()
  const toast = useToast()
  const supabase = useMemo(() => createClient(), [])

  const [snapshot, setSnapshot] = useState(initialSnapshot)
  const [sets, setSetsState] = useState<SetsMap>(() => logsToSets(initialLogs))
  const setsRef = useRef(sets)
  const [extra, setExtra] = useState<Record<string, number>>({})
  const [last, setLast] = useState(initialLast)
  const [index, setIndex] = useState(() => {
    // Abre no primeiro exercício ainda incompleto.
    const done = logsToSets(initialLogs)
    const i = initialSnapshot.findIndex(
      (ex) =>
        Array.from(
          { length: ex.prescribed_sets },
          (_, k) => done[setKey(ex.exercise_id, k + 1)],
        ).filter((s) => s?.confirmed).length < ex.prescribed_sets,
    )
    return i < 0 ? 0 : i
  })
  const [sheet, setSheet] = useState<Sheet>(null)
  const [rest, setRest] = useState<RestState | null>(null)
  const [invalidKey, setInvalidKey] = useState<string | null>(null)
  const [now, setNow] = useState<number | null>(null)
  const [finishing, setFinishing] = useState(false)
  const checkPress = useRef<string | null>(null)
  /** Séries não confirmadas que o usuário editou (sair do card confirma). */
  const dirty = useRef(new Set<string>())
  const touchStart = useRef<{ x: number; y: number } | null>(null)

  const onSyncError = useCallback((msg: string) => toast(msg, 'error'), [toast])
  const sync = useSyncQueue(session.id, onSyncError)

  const updateSets = useCallback((fn: (prev: SetsMap) => SetsMap) => {
    setsRef.current = fn(setsRef.current)
    setSetsState(setsRef.current)
  }, [])

  // Reaplica operações ainda não sincronizadas (recarregou a página offline).
  useEffect(() => {
    const ops = readPending(session.id)
    if (ops.length) updateSets((s) => applyPending(s, ops))
  }, [session.id, updateSets])

  // Cronômetro do treino (só no cliente, para não divergir do servidor).
  useEffect(() => {
    setNow(Date.now())
    const t = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(t)
  }, [])

  // Mantém a tela acesa.
  useEffect(() => {
    let lock: WakeLockSentinel | null = null
    let cancelled = false
    const request = async () => {
      try {
        if ('wakeLock' in navigator && document.visibilityState === 'visible') {
          lock = await navigator.wakeLock.request('screen')
          if (cancelled) void lock.release()
        }
      } catch {
        // não suportado ou negado
      }
    }
    void request()
    const onVisibility = () => {
      if (document.visibilityState === 'visible') void request()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisibility)
      void lock?.release().catch(() => {})
    }
  }, [])

  useEffect(() => {
    if (!invalidKey) return
    const t = window.setTimeout(() => setInvalidKey(null), 1200)
    return () => window.clearTimeout(t)
  }, [invalidKey])

  const equipmentById = useMemo(
    () => new Map(exercises.map((e) => [e.id, e.equipment])),
    [exercises],
  )

  // ---------- Derivados ----------

  const setCount = (ex: SnapshotItem) => {
    let max = ex.prescribed_sets + (extra[ex.exercise_id] ?? 0)
    for (const k of Object.keys(sets)) {
      const [id, n] = k.split('#')
      if (id === ex.exercise_id) max = Math.max(max, Number(n))
    }
    return max
  }

  const confirmedCount = (ex: SnapshotItem) =>
    Object.entries(sets).filter(([k, s]) => s.confirmed && k.startsWith(`${ex.exercise_id}#`))
      .length

  const isComplete = (ex: SnapshotItem) => {
    for (let n = 1; n <= ex.prescribed_sets; n++) {
      if (!sets[setKey(ex.exercise_id, n)]?.confirmed) return false
    }
    return true
  }

  const summary = useMemo(() => {
    const confirmed = Object.entries(sets).filter(([, s]) => s.confirmed)
    const trackingById = new Map(snapshot.map((s) => [s.exercise_id, s.tracking_type]))
    const volumeSets = confirmed.map(([k, s]) => {
      const tracking = trackingById.get(k.split('#')[0]!)
      const w = parseWeight(s.weight)
      const r = parseIntField(s.reps, 999)
      return {
        weight: tracking === 'carga_reps' && w.ok ? w.value : null,
        reps: r.ok ? r.value : null,
      }
    })
    const exercisesDone = snapshot.filter((ex) =>
      confirmed.some(([k]) => k.startsWith(`${ex.exercise_id}#`)),
    ).length
    return { sets: confirmed.length, volume: totalVolume(volumeSets), exercisesDone }
  }, [sets, snapshot])

  const suggestion = (ex: SnapshotItem, n: number): SetValues => {
    const lastSets = last[ex.exercise_id]?.sets ?? []
    const fromLast = (s: (typeof lastSets)[number]): SetValues => ({
      weight: weightToInput(s.weight),
      reps: s.reps === null ? '' : String(s.reps),
      duration: s.duration_seconds === null ? '' : String(s.duration_seconds),
    })
    const same = lastSets.find((s) => s.set_number === n)
    if (same) return fromLast(same)
    const prev = sets[setKey(ex.exercise_id, n - 1)]
    if (prev?.confirmed) return { weight: prev.weight, reps: prev.reps, duration: prev.duration }
    const lastOne = lastSets[lastSets.length - 1]
    return lastOne ? fromLast(lastOne) : EMPTY
  }

  // ---------- Ações das séries ----------

  const startRest = (seconds: number | null) => {
    if (!seconds) return
    setRest({ endsAt: Date.now() + seconds * 1000, total: seconds * 1000, id: Date.now() })
  }

  const confirmSet = (ex: SnapshotItem, n: number): boolean => {
    const key = setKey(ex.exercise_id, n)
    const cur = setsRef.current[key] ?? { ...EMPTY, confirmed: false }
    const sug = suggestion(ex, n)
    const values: SetValues = {
      weight: cur.weight || sug.weight,
      reps: cur.reps || sug.reps,
      duration: cur.duration || sug.duration,
    }
    const op = toUpsert(ex, n, values)
    if (!op) {
      setInvalidKey(key)
      if ('vibrate' in navigator) navigator.vibrate(40)
      return false
    }
    dirty.current.delete(key)
    updateSets((s) => ({ ...s, [key]: { ...values, confirmed: true } }))
    sync.enqueue(op)
    startRest(ex.rest_seconds)
    return true
  }

  const unconfirmSet = (ex: SnapshotItem, n: number, values?: SetValues) => {
    const key = setKey(ex.exercise_id, n)
    dirty.current.delete(key)
    updateSets((s) => {
      const next = { ...s }
      const v = values ?? s[key] ?? EMPTY
      if (relevantEmpty(ex, v)) delete next[key]
      else next[key] = { ...v, confirmed: false }
      return next
    })
    sync.enqueue({ kind: 'delete', key, exerciseId: ex.exercise_id, setNumber: n })
  }

  const onToggle = (ex: SnapshotItem, n: number) => {
    checkPress.current = null
    const cur = setsRef.current[setKey(ex.exercise_id, n)]
    if (cur?.confirmed) unconfirmSet(ex, n)
    else confirmSet(ex, n)
  }

  const onFieldChange = (ex: SnapshotItem, n: number, field: keyof SetValues, raw: string) => {
    const key = setKey(ex.exercise_id, n)
    const value =
      field === 'weight'
        ? sanitizeWeightInput(raw)
        : sanitizeIntInput(raw, field === 'reps' ? 3 : 4)
    const cur = setsRef.current[key] ?? { ...EMPTY, confirmed: false }
    const next: SetState = { ...cur, [field]: value }

    if (!cur.confirmed) {
      dirty.current.add(key)
      updateSets((s) => ({ ...s, [key]: next }))
      return
    }
    if (relevantEmpty(ex, next)) {
      unconfirmSet(ex, n, next) // limpar os campos desconfirma e apaga o registro
      return
    }
    updateSets((s) => ({ ...s, [key]: next }))
    const op = toUpsert(ex, n, next)
    if (op) sync.enqueue(op, { debounce: true })
  }

  const onCardBlur = (ex: SnapshotItem, n: number) => {
    const key = setKey(ex.exercise_id, n)
    if (checkPress.current === key) return // o toque no ✓ cuida disso
    const cur = setsRef.current[key]
    if (!cur) return
    if (cur.confirmed) {
      if (!toUpsert(ex, n, cur)) unconfirmSet(ex, n)
      return
    }
    if (dirty.current.has(key) && !relevantEmpty(ex, cur)) confirmSet(ex, n)
  }

  // ---------- Navegação ----------

  const current = snapshot[index]
  const go = (i: number) => {
    if (i < 0 || i >= snapshot.length) return
    setIndex(i)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // ---------- Troca de exercício ----------

  const swapTo = async (picked: ExerciseOption) => {
    if (!current) return
    const original = current.replaced_exercise_id ?? current.exercise_id
    const entry: SnapshotItem = {
      ...current,
      exercise_id: picked.id,
      exercise_name: picked.name,
      muscle_group: picked.muscle_group,
      tracking_type: picked.tracking_type,
      replaced_exercise_id: original === picked.id ? null : original,
    }
    const next = snapshot.map((s, i) => (i === index ? entry : s))
    const { error } = await supabase
      .from('sessions')
      .update({ snapshot: next })
      .eq('id', session.id)
    if (error) {
      toast(friendlyError(error, 'Não foi possível trocar o exercício.'), 'error')
      return
    }
    const oldId = current.exercise_id
    setSnapshot(next)
    updateSets((s) =>
      Object.fromEntries(Object.entries(s).filter(([k]) => !k.startsWith(`${oldId}#`))),
    )
    setExtra((e) => ({ ...e, [oldId]: 0 }))
    setSheet(null)
    toast(`Trocado por ${picked.name}`)

    const { data } = await supabase.rpc('get_last_performance', {
      p_exercise_ids: [picked.id],
      p_exclude_session: session.id,
    })
    if (data) setLast((l) => ({ ...l, ...buildLastPerformance(data) }))
  }

  // ---------- Finalizar / sair ----------

  const finish = async () => {
    if (sync.hasPending()) {
      await sync.flush()
      if (sync.hasPending()) {
        toast('Ainda há séries para sincronizar. Verifique sua conexão.', 'error')
        return
      }
    }
    setFinishing(true)
    const { data, error } = await supabase.rpc('finish_session', { p_session_id: session.id })
    if (error) {
      setFinishing(false)
      toast(friendlyError(error), 'error')
      return
    }
    clearPending(session.id)
    if (data.status === 'concluida') {
      toast('Treino concluído! 💪')
      router.replace(`/historico/${session.id}`)
    } else {
      toast('Treino encerrado sem séries registradas', 'info')
      router.replace('/inicio')
    }
    router.refresh()
  }

  const discard = async () => {
    setFinishing(true)
    sync.reset()
    clearPending(session.id)
    const { error: delError } = await supabase
      .from('set_logs')
      .delete()
      .eq('session_id', session.id)
    const { error } = delError
      ? { error: delError }
      : await supabase.rpc('finish_session', { p_session_id: session.id })
    if (error) {
      setFinishing(false)
      toast(friendlyError(error), 'error')
      return
    }
    toast('Treino descartado', 'info')
    router.replace('/inicio')
    router.refresh()
  }

  // ---------- Render ----------

  const elapsed =
    now === null ? null : Math.floor((now - new Date(session.startedAt).getTime()) / 1000)
  const hasPending = sync.pendingCount > 0
  const saveLabel =
    sync.status === 'offline' && hasPending
      ? 'Offline – será sincronizado'
      : sync.status === 'saving' || hasPending
        ? 'Salvando…'
        : sync.status === 'saved'
          ? 'Salvo'
          : ''

  if (!current) return null
  const count = setCount(current)
  const lastPerf = last[current.exercise_id]
  const currentHasConfirmed = confirmedCount(current) > 0
  const weightHint =
    equipmentById.get(current.exercise_id) === 'halteres' ? 'peso de um halter' : undefined
  const usedIds = new Set(snapshot.map((s) => s.exercise_id))

  return (
    <div className="flex min-h-dvh flex-col">
      {/* Header */}
      <header className="pt-safe border-ink-800/60 bg-ink-950/85 sticky top-0 z-30 border-b backdrop-blur-xl">
        <div className="mx-auto flex min-h-14 max-w-md items-center gap-2 px-3">
          <IconButton label="Sair do treino" onClick={() => setSheet('exit')}>
            <X className="size-6" aria-hidden />
          </IconButton>
          <div className="min-w-0 flex-1 text-center">
            <h1 className="truncate text-base font-bold">Treino {session.label}</h1>
            <p
              className="text-ink-400 flex h-4 items-center justify-center gap-1 text-[11px]"
              aria-live="polite"
            >
              {sync.status === 'offline' && hasPending && (
                <CloudOff className="size-3" aria-hidden />
              )}
              {sync.status === 'saving' && <Loader2 className="size-3 animate-spin" aria-hidden />}
              {sync.status === 'saved' && !hasPending && (
                <Check className="text-primary-400 size-3" aria-hidden />
              )}
              <span className={cn(sync.status === 'offline' && hasPending && 'text-amber-300')}>
                {saveLabel}
              </span>
            </p>
          </div>
          <span
            className="tabular text-accent-400 inline-flex min-w-16 justify-end pr-2 text-lg font-bold"
            aria-label="Tempo de treino"
          >
            {elapsed === null ? '--:--' : formatClock(elapsed)}
          </span>
        </div>

        {/* Progresso */}
        <div
          className="mx-auto flex max-w-md gap-1 px-4 pb-2.5"
          role="tablist"
          aria-label="Exercícios do treino"
        >
          {snapshot.map((ex, i) => (
            <button
              key={`${ex.position}-${ex.exercise_id}`}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`${i + 1}. ${ex.exercise_name}${isComplete(ex) ? ', completo' : ''}`}
              onClick={() => go(i)}
              className="flex h-6 flex-1 items-center"
            >
              <span
                className={cn(
                  'h-1.5 w-full rounded-full transition',
                  isComplete(ex)
                    ? 'bg-primary-500'
                    : confirmedCount(ex) > 0
                      ? 'bg-primary-800'
                      : 'bg-ink-800',
                  i === index && 'ring-accent-400 ring-offset-ink-950 ring-2 ring-offset-2',
                )}
              />
            </button>
          ))}
        </div>
      </header>

      {/* Exercício atual */}
      <main
        key={`${index}-${current.exercise_id}`}
        className="animate-fade-in mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-48"
        onTouchStart={(e) => {
          const t = e.touches[0]
          touchStart.current = t ? { x: t.clientX, y: t.clientY } : null
        }}
        onTouchEnd={(e) => {
          const start = touchStart.current
          const t = e.changedTouches[0]
          touchStart.current = null
          if (!start || !t) return
          const dx = t.clientX - start.x
          const dy = t.clientY - start.y
          if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2) go(index + (dx < 0 ? 1 : -1))
        }}
      >
        <p className="text-ink-500 text-xs font-semibold">
          Exercício {index + 1} de {snapshot.length}
        </p>
        <h2 className="mt-1 text-[26px] leading-tight font-extrabold tracking-tight">
          {current.exercise_name}
        </h2>
        <div className="text-ink-300 mt-2 flex flex-wrap items-center gap-2 text-sm">
          <MuscleGroupTag group={current.muscle_group} />
          <span>
            {formatPrescriptionLong({
              sets: current.prescribed_sets,
              rep_range: current.rep_range,
              rest_seconds: current.rest_seconds,
              tracking_type: current.tracking_type,
            })}
          </span>
        </div>
        {current.notes && (
          <p className="mt-2 rounded-xl border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-sm text-amber-200">
            {current.notes}
          </p>
        )}

        <div className="bg-ink-900 mt-3 flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm">
          <History className="text-ink-500 size-4 shrink-0" aria-hidden />
          {lastPerf ? (
            <p className="text-ink-300">
              Última vez (<LocalDate iso={lastPerf.endedAt} variant="short" />
              ):{' '}
              <span className="text-ink-100 font-semibold">
                {formatLastPerformance(lastPerf.sets, current.tracking_type)}
              </span>
            </p>
          ) : (
            <p className="text-ink-400">Primeira vez neste exercício</p>
          )}
        </div>

        <div className="mt-4 flex flex-col gap-2">
          {Array.from({ length: count }, (_, i) => i + 1).map((n) => {
            const key = setKey(current.exercise_id, n)
            return (
              <SetCard
                key={key}
                setNumber={n}
                isExtra={n > current.prescribed_sets}
                tracking={current.tracking_type}
                state={sets[key]}
                suggestion={suggestion(current, n)}
                weightHint={weightHint}
                invalid={invalidKey === key}
                onChange={(field, value) => onFieldChange(current, n, field, value)}
                onToggle={() => onToggle(current, n)}
                onCheckPointerDown={() => {
                  checkPress.current = key
                }}
                onCardBlur={() => onCardBlur(current, n)}
              />
            )
          })}
        </div>

        <div className="mt-3 flex gap-2">
          <Button
            variant="secondary"
            className="flex-1"
            onClick={() =>
              setExtra((e) => ({ ...e, [current.exercise_id]: (e[current.exercise_id] ?? 0) + 1 }))
            }
          >
            <Plus className="size-4" aria-hidden />
            Série extra
          </Button>
          <Button variant="secondary" className="flex-1" onClick={() => setSheet('swap')}>
            <ArrowLeftRight className="size-4" aria-hidden />
            Trocar exercício
          </Button>
        </div>

        <div className="mt-6 flex gap-2">
          <Button
            variant="ghost"
            className="flex-1"
            disabled={index === 0}
            onClick={() => go(index - 1)}
          >
            <ChevronLeft className="size-5" aria-hidden />
            Anterior
          </Button>
          <Button
            variant={isComplete(current) ? 'primary' : 'ghost'}
            className="flex-1"
            disabled={index === snapshot.length - 1}
            onClick={() => go(index + 1)}
          >
            Próximo
            <ChevronRight className="size-5" aria-hidden />
          </Button>
        </div>
      </main>

      {/* Barra inferior fixa */}
      <div className="pb-safe from-ink-950 via-ink-950/95 fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t to-transparent pt-6">
        <div className="mx-auto max-w-md px-4 pb-4">
          {rest && (
            <RestTimer
              key={rest.id}
              rest={rest}
              onAdd={() =>
                setRest((r) =>
                  r
                    ? {
                        ...r,
                        endsAt: Math.max(Date.now(), r.endsAt) + 15000,
                        total: r.total + 15000,
                      }
                    : r,
                )
              }
              onSkip={() => setRest(null)}
            />
          )}
          <Button size="lg" fullWidth disabled={hasPending} onClick={() => setSheet('finish')}>
            {hasPending ? (
              <>
                <Loader2 className="size-5 animate-spin" aria-hidden />
                Sincronizando…
              </>
            ) : (
              'Finalizar treino'
            )}
          </Button>
        </div>
      </div>

      {/* Finalizar */}
      <BottomSheet
        open={sheet === 'finish'}
        onClose={() => setSheet(null)}
        title="Finalizar treino?"
      >
        <dl className="grid grid-cols-2 gap-2">
          <Stat label="Duração" value={formatDuration(elapsed === null ? 0 : elapsed * 1000)} />
          <Stat label="Séries" value={String(summary.sets)} />
          <Stat label="Exercícios" value={`${summary.exercisesDone}/${snapshot.length}`} />
          <Stat label="Volume" value={formatVolume(summary.volume)} />
        </dl>
        {summary.sets === 0 && (
          <p className="mt-3 text-sm text-amber-300">
            Nenhuma série registrada: o treino será encerrado como abandonado.
          </p>
        )}
        <div className="mt-4 flex flex-col gap-2">
          <Button size="lg" fullWidth loading={finishing} onClick={finish}>
            Finalizar treino
          </Button>
          <Button variant="ghost" fullWidth onClick={() => setSheet(null)} disabled={finishing}>
            Continuar treinando
          </Button>
        </div>
      </BottomSheet>

      {/* Sair */}
      <BottomSheet open={sheet === 'exit'} onClose={() => setSheet(null)} title="Sair do treino">
        <div className="flex flex-col gap-2">
          <Button
            variant="secondary"
            fullWidth
            onClick={() => {
              setSheet(null)
              router.push('/inicio')
            }}
          >
            Continuar depois
          </Button>
          <Button fullWidth loading={finishing} disabled={hasPending} onClick={finish}>
            {hasPending ? 'Sincronizando…' : 'Finalizar agora'}
          </Button>
          {summary.sets === 0 && (
            <Button variant="danger" fullWidth disabled={finishing} onClick={discard}>
              Descartar treino
            </Button>
          )}
        </div>
      </BottomSheet>

      {/* Trocar exercício */}
      <BottomSheet
        open={sheet === 'swap'}
        onClose={() => setSheet(null)}
        title="Trocar exercício"
        description={
          currentHasConfirmed ? undefined : `Substitui ${current.exercise_name} só neste treino`
        }
      >
        {currentHasConfirmed ? (
          <div className="py-2">
            <p className="text-ink-300 text-sm">
              {current.exercise_name} já tem séries confirmadas. Limpe as séries antes de trocar o
              exercício.
            </p>
            <Button variant="secondary" fullWidth className="mt-4" onClick={() => setSheet(null)}>
              Entendi
            </Button>
          </div>
        ) : (
          <ExercisePicker
            exercises={exercises}
            disabledIds={usedIds}
            disabledReason="Já está neste treino"
            onPick={(ex) => void swapTo(ex)}
          />
        )}
      </BottomSheet>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-ink-800/70 rounded-xl p-3">
      <dt className="text-ink-400 text-xs">{label}</dt>
      <dd className="tabular mt-0.5 text-xl font-extrabold">{value}</dd>
    </div>
  )
}
