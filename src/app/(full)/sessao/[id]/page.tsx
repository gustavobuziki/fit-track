import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { SessionScreen } from '@/components/features/session/SessionScreen'
import { EXERCISE_COLUMNS, toExerciseOptions } from '@/lib/domain/exercise'
import { buildLastPerformance } from '@/lib/domain/last-performance'
import { parseSnapshot } from '@/lib/domain/snapshot'
import { isStaleSession } from '@/lib/session-rules'
import { requireUser } from '@/lib/supabase/server'

export const metadata: Metadata = { title: 'Treino' }

export default async function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()
  const { supabase } = await requireUser()

  const { data: session, error } = await supabase
    .from('sessions')
    .select('id, status, started_at, workout_day_label, snapshot')
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  if (!session) notFound()
  if (session.status !== 'em_andamento') redirect(`/historico/${id}`)

  if (isStaleSession(session.started_at)) {
    await supabase.rpc('finish_session', { p_session_id: id, p_auto: true })
    redirect('/inicio?encerrada=1')
  }

  const snapshot = parseSnapshot(session.snapshot)
  const exerciseIds = [...new Set(snapshot.map((s) => s.exercise_id))]

  const [{ data: logs, error: logsError }, { data: lastRows }, { data: exercises }] =
    await Promise.all([
      supabase
        .from('set_logs')
        .select('exercise_id, set_number, weight, reps, duration_seconds')
        .eq('session_id', id),
      supabase.rpc('get_last_performance', { p_exercise_ids: exerciseIds, p_exclude_session: id }),
      supabase.from('exercises').select(EXERCISE_COLUMNS),
    ])
  if (logsError) throw logsError

  return (
    <SessionScreen
      session={{ id: session.id, label: session.workout_day_label, startedAt: session.started_at }}
      initialSnapshot={snapshot}
      initialLogs={(logs ?? []).map((l) => ({
        ...l,
        weight: l.weight === null ? null : Number(l.weight),
      }))}
      initialLast={buildLastPerformance(lastRows ?? [])}
      exercises={toExerciseOptions(exercises ?? [])}
    />
  )
}
