import { ArrowLeftRight } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { DeleteSessionButton } from '@/components/features/history/DeleteSessionButton'
import { BackLink } from '@/components/ui/BackLink'
import { Header } from '@/components/ui/Header'
import { LocalDate } from '@/components/ui/LocalDate'
import { MuscleGroupTag } from '@/components/ui/MuscleGroupTag'
import { formatDuration, formatSet, formatVolume } from '@/lib/domain/format'
import { parseSnapshot } from '@/lib/domain/snapshot'
import { countRegisteredSets, totalVolume } from '@/lib/domain/volume'
import { requireUser } from '@/lib/supabase/server'

export const metadata: Metadata = { title: 'Detalhe do treino' }

export default async function SessionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()
  const { supabase } = await requireUser()

  const [{ data: session, error }, { data: logs }] = await Promise.all([
    supabase
      .from('sessions')
      .select('id, status, started_at, ended_at, workout_day_label, snapshot')
      .eq('id', id)
      .maybeSingle(),
    supabase
      .from('set_logs')
      .select('exercise_id, set_number, weight, reps, duration_seconds')
      .eq('session_id', id)
      .order('set_number'),
  ])
  if (error) throw error
  if (!session) notFound()
  if (session.status === 'em_andamento') redirect(`/sessao/${id}`)

  const snapshot = parseSnapshot(session.snapshot)
  const sets = (logs ?? []).map((l) => ({
    ...l,
    weight: l.weight === null ? null : Number(l.weight),
  }))
  const replacedIds = snapshot.flatMap((s) =>
    s.replaced_exercise_id ? [s.replaced_exercise_id] : [],
  )
  const { data: replaced } = replacedIds.length
    ? await supabase.from('exercises').select('id, name').in('id', replacedIds)
    : { data: [] }
  const replacedName = new Map((replaced ?? []).map((r) => [r.id, r.name]))

  const duration = session.ended_at
    ? new Date(session.ended_at).getTime() - new Date(session.started_at).getTime()
    : 0

  return (
    <>
      <Header
        left={<BackLink href="/historico" label="Voltar para o histórico" />}
        title={`Treino ${session.workout_day_label}`}
        subtitle={<LocalDate iso={session.started_at} variant="dayTime" />}
      />
      <main className="animate-fade-in mx-auto max-w-md space-y-4 px-4 py-5 pb-10">
        {session.status === 'abandonada' && (
          <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
            Treino encerrado sem séries registradas.
          </p>
        )}
        <dl className="grid grid-cols-3 gap-2">
          <Stat label="Duração" value={formatDuration(duration)} />
          <Stat label="Séries" value={String(countRegisteredSets(sets))} />
          <Stat label="Volume" value={formatVolume(totalVolume(sets))} />
        </dl>

        <ol className="space-y-3">
          {snapshot.map((ex) => {
            const exSets = sets.filter((s) => s.exercise_id === ex.exercise_id)
            const done = countRegisteredSets(exSets)
            return (
              <li
                key={`${ex.position}-${ex.exercise_id}`}
                className="border-ink-800 bg-ink-900 rounded-2xl border p-4"
              >
                <div className="flex items-start gap-2">
                  <Link
                    href={`/historico/exercicio/${ex.exercise_id}`}
                    className="hover:text-primary-300 min-w-0 flex-1 font-semibold"
                  >
                    {ex.exercise_name}
                  </Link>
                  <MuscleGroupTag group={ex.muscle_group} />
                </div>
                {ex.replaced_exercise_id && (
                  <p className="text-ink-500 mt-1 flex items-center gap-1 text-xs">
                    <ArrowLeftRight className="size-3" aria-hidden />
                    substituiu {replacedName.get(ex.replaced_exercise_id) ?? 'outro exercício'}
                  </p>
                )}
                <p className="text-ink-400 mt-1 text-sm">
                  <span className={done >= ex.prescribed_sets ? 'text-primary-400' : undefined}>
                    {done}/{ex.prescribed_sets} séries
                  </span>{' '}
                  · {ex.rep_range}
                  {ex.tracking_type === 'tempo' ? 's' : ''}
                </p>
                {exSets.length > 0 ? (
                  <ul className="mt-3 grid grid-cols-2 gap-1.5">
                    {exSets.map((s) => (
                      <li
                        key={s.set_number}
                        className="tabular bg-ink-800/70 flex gap-2 rounded-lg px-3 py-2 text-sm"
                      >
                        <span className="text-ink-500">{s.set_number}</span>
                        <span className="font-semibold">{formatSet(s, ex.tracking_type)}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-ink-500 mt-2 text-sm">Não realizado</p>
                )}
              </li>
            )
          })}
        </ol>

        <div className="pt-2">
          <DeleteSessionButton id={session.id} />
        </div>
      </main>
    </>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-ink-800 bg-ink-900 rounded-2xl border p-3">
      <dt className="text-ink-400 text-xs">{label}</dt>
      <dd className="tabular mt-0.5 text-lg font-extrabold">{value}</dd>
    </div>
  )
}
