import { Trophy, TrendingUp } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { BackLink } from '@/components/ui/BackLink'
import { Header } from '@/components/ui/Header'
import { LocalDate } from '@/components/ui/LocalDate'
import { MuscleGroupTag } from '@/components/ui/MuscleGroupTag'
import { formatSet, formatVolume } from '@/lib/domain/format'
import { setVolume, totalVolume } from '@/lib/domain/volume'
import { formatWeight } from '@/lib/domain/weight'
import { requireUser } from '@/lib/supabase/server'
import { cn } from '@/lib/utils'

export const metadata: Metadata = { title: 'Histórico do exercício' }

type Row = {
  session_id: string
  set_number: number
  weight: number | null
  reps: number | null
  duration_seconds: number | null
}

export default async function ExerciseHistoryPage({
  params,
}: {
  params: Promise<{ exerciseId: string }>
}) {
  const { exerciseId } = await params
  if (!/^[0-9a-f-]{36}$/i.test(exerciseId)) notFound()
  const { supabase } = await requireUser()

  const [{ data: exercise }, { data: logs, error }] = await Promise.all([
    supabase
      .from('exercises')
      .select('id, name, muscle_group, tracking_type')
      .eq('id', exerciseId)
      .maybeSingle(),
    supabase
      .from('set_logs')
      .select(
        'session_id, set_number, weight, reps, duration_seconds, sessions!inner(status, started_at, workout_day_label)',
      )
      .eq('exercise_id', exerciseId)
      .eq('sessions.status', 'concluida')
      .order('logged_at', { ascending: false }),
  ])
  if (error) throw error
  if (!exercise) notFound()

  // Agrupa por sessão, da mais recente para a mais antiga.
  const bySession = new Map<string, { startedAt: string; label: string; sets: Row[] }>()
  for (const l of logs ?? []) {
    if (!l.sessions) continue
    const entry = bySession.get(l.session_id) ?? {
      startedAt: l.sessions.started_at,
      label: l.sessions.workout_day_label,
      sets: [],
    }
    entry.sets.push({ ...l, weight: l.weight === null ? null : Number(l.weight) })
    bySession.set(l.session_id, entry)
  }
  const sessions = [...bySession.entries()]
    .map(([id, s]) => ({
      id,
      ...s,
      sets: s.sets.sort((a, b) => a.set_number - b.set_number),
      volume: totalVolume(s.sets),
    }))
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))

  // Recordes
  let maxSet: (Row & { sessionId: string }) | null = null
  for (const s of sessions) {
    for (const set of s.sets) {
      if (set.weight === null || set.reps === null) continue
      if (
        !maxSet ||
        set.weight > (maxSet.weight ?? 0) ||
        (set.weight === maxSet.weight && setVolume(set) > setVolume(maxSet))
      ) {
        maxSet = { ...set, sessionId: s.id }
      }
    }
  }
  const bestVolume = sessions.reduce<(typeof sessions)[number] | null>(
    (best, s) => (s.volume > 0 && (!best || s.volume > best.volume) ? s : best),
    null,
  )
  const isLoad = exercise.tracking_type === 'carga_reps'

  return (
    <>
      <Header
        left={<BackLink href="/historico" label="Voltar para o histórico" />}
        title={exercise.name}
        subtitle={`${sessions.length} ${sessions.length === 1 ? 'treino' : 'treinos'}`}
      />
      <main className="animate-fade-in mx-auto max-w-md space-y-4 px-4 py-5 pb-10">
        <MuscleGroupTag group={exercise.muscle_group} />

        {isLoad && (maxSet || bestVolume) && (
          <div className="grid grid-cols-2 gap-2">
            {maxSet && maxSet.weight !== null && (
              <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3">
                <p className="flex items-center gap-1 text-xs text-amber-200">
                  <Trophy className="size-3.5" aria-hidden /> Maior carga
                </p>
                <p className="tabular mt-0.5 text-lg font-extrabold">
                  {formatWeight(maxSet.weight)} kg × {maxSet.reps}
                </p>
              </div>
            )}
            {bestVolume && (
              <div className="border-primary-500/30 bg-primary-500/10 rounded-2xl border p-3">
                <p className="text-primary-200 flex items-center gap-1 text-xs">
                  <TrendingUp className="size-3.5" aria-hidden /> Melhor volume
                </p>
                <p className="tabular mt-0.5 text-lg font-extrabold">
                  {formatVolume(bestVolume.volume)}
                </p>
              </div>
            )}
          </div>
        )}

        {sessions.length === 0 ? (
          <p className="border-ink-700 text-ink-400 rounded-2xl border border-dashed px-4 py-8 text-center text-sm">
            Nenhum treino concluído com este exercício.
          </p>
        ) : (
          <ol className="space-y-2">
            {sessions.map((s) => {
              const isBestVolume = bestVolume?.id === s.id
              return (
                <li
                  key={s.id}
                  className={cn(
                    'bg-ink-900 rounded-2xl border p-4',
                    isBestVolume ? 'border-primary-600/60' : 'border-ink-800',
                  )}
                >
                  <Link
                    href={`/historico/${s.id}`}
                    className="flex items-baseline justify-between gap-2"
                  >
                    <span className="font-semibold capitalize">
                      <LocalDate iso={s.startedAt} variant="day" />
                    </span>
                    <span className="text-ink-400 text-xs">
                      Treino {s.label}
                      {s.volume > 0 && ` · ${formatVolume(s.volume)}`}
                    </span>
                  </Link>
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {s.sets.map((set) => {
                      const isMax =
                        maxSet?.sessionId === s.id && maxSet.set_number === set.set_number
                      return (
                        <li
                          key={set.set_number}
                          className={cn(
                            'tabular rounded-lg px-2.5 py-1.5 text-sm font-semibold',
                            isMax ? 'bg-amber-500/20 text-amber-100' : 'bg-ink-800/70',
                          )}
                        >
                          {formatSet(set, exercise.tracking_type)}
                        </li>
                      )
                    })}
                  </ul>
                </li>
              )
            })}
          </ol>
        )}
      </main>
    </>
  )
}
