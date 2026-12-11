import { CalendarCheck, ClipboardList, Dumbbell, Flame, TrendingUp } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import {
  ActiveSessionBanner,
  ChooseWorkoutButton,
  NoticeToast,
  StartWorkoutButton,
  type HomeDay,
} from '@/components/features/home/HomeClient'
import { buttonClasses } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Header } from '@/components/ui/Header'
import { LocalDate } from '@/components/ui/LocalDate'
import { Logo } from '@/components/ui/Logo'
import { MuscleGroupTag } from '@/components/ui/MuscleGroupTag'
import { formatVolume } from '@/lib/domain/format'
import { formatPrescriptionShort } from '@/lib/domain/rep-range'
import { totalVolume } from '@/lib/domain/volume'
import { isStaleSession } from '@/lib/session-rules'
import { requireUser } from '@/lib/supabase/server'

export const metadata: Metadata = { title: 'Início' }

const AUTO_CLOSED_MSG =
  'Seu treino anterior ficou aberto por mais de 6 horas e foi finalizado automaticamente.'

export default async function InicioPage({
  searchParams,
}: {
  searchParams: Promise<{ encerrada?: string }>
}) {
  const { supabase, user } = await requireUser()
  const params = await searchParams
  let notice: string | null = params.encerrada ? AUTO_CLOSED_MSG : null

  // 1. Sessão em andamento (fecha automaticamente se esquecida há mais de 6 h).
  const { data: openRow } = await supabase
    .from('sessions')
    .select('id, workout_day_label, started_at')
    .eq('status', 'em_andamento')
    .maybeSingle()
  let openSession = openRow
  if (openRow && isStaleSession(openRow.started_at)) {
    const { error } = await supabase.rpc('finish_session', {
      p_session_id: openRow.id,
      p_auto: true,
    })
    if (!error) {
      openSession = null
      notice = AUTO_CLOSED_MSG
    }
  }

  const [{ data: profile }, { data: nextDays }, { data: lastSession }, { count: totalSessions }] =
    await Promise.all([
      supabase.from('profiles').select('name, active_protocol_id').eq('id', user.id).single(),
      supabase.rpc('get_next_workout_day'),
      supabase
        .from('sessions')
        .select('id, workout_day_label, ended_at, set_logs(weight, reps, duration_seconds)')
        .eq('status', 'concluida')
        .order('ended_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from('sessions')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'concluida'),
    ])

  const activeId = profile?.active_protocol_id ?? null
  const nextDayRow = nextDays?.[0] ?? null

  const { data: days } = activeId
    ? await supabase
        .from('workout_days')
        .select(
          'id, label, name, position, protocols(name), workout_items(id, position, sets, rep_range, rest_seconds, exercises(name, muscle_group, tracking_type))',
        )
        .eq('protocol_id', activeId)
        .order('position')
        .order('position', { referencedTable: 'workout_items' })
    : { data: null }

  const nextDay = days?.find((d) => d.id === nextDayRow?.id) ?? null
  const homeDays: HomeDay[] = (days ?? []).map((d) => ({
    id: d.id,
    label: d.label,
    name: d.name,
    exerciseCount: d.workout_items.length,
  }))
  const firstName = profile?.name.split(' ')[0] ?? ''
  const hasOpen = openSession !== null

  return (
    <>
      <NoticeToast message={notice} />
      <Header
        left={<Logo size="sm" className="md:hidden" />}
        title={<span className="text-lg font-bold">Olá, {firstName}</span>}
        subtitle={days?.[0]?.protocols?.name ? `Protocolo: ${days[0].protocols.name}` : undefined}
      />
      <main className="animate-fade-in container-app space-y-4 px-4 py-5 md:px-6 md:py-8 lg:grid lg:grid-cols-3 lg:items-start lg:gap-5 lg:space-y-0">
        {openSession && (
          <div className="lg:col-span-3">
            <ActiveSessionBanner
              sessionId={openSession.id}
              label={openSession.workout_day_label}
              startedAt={openSession.started_at}
            />
          </div>
        )}

        {!activeId ? (
          <EmptyState
            className="lg:col-span-2"
            icon={ClipboardList}
            title="Crie seu primeiro protocolo"
            description="Monte sua divisão de treinos (ex.: ABCD) e o FitTrack mostra sempre o próximo treino."
            action={
              <Link href="/protocolos" className={buttonClasses({ fullWidth: true })}>
                Ir para Protocolos
              </Link>
            }
          />
        ) : !nextDay || nextDay.workout_items.length === 0 ? (
          <EmptyState
            className="lg:col-span-2"
            icon={Dumbbell}
            title="Adicione exercícios ao seu protocolo"
            description={
              nextDay
                ? `O Treino ${nextDay.label} ainda não tem exercícios.`
                : 'Seu protocolo ainda não tem treinos.'
            }
            action={
              <Link href={`/protocolos/${activeId}`} className={buttonClasses({ fullWidth: true })}>
                Abrir editor
              </Link>
            }
          />
        ) : (
          <section
            aria-label="Próximo treino"
            className="border-ink-800 bg-ink-900 relative overflow-hidden rounded-3xl border p-5 md:p-7 lg:col-span-2"
          >
            <div
              className="bg-primary-600/20 pointer-events-none absolute -top-20 -right-16 size-56 rounded-full blur-3xl"
              aria-hidden
            />
            <p className="text-accent-400 text-xs font-semibold tracking-wider uppercase">
              Próximo treino
            </p>
            <h2 className="mt-1 text-4xl font-extrabold tracking-tight">Treino {nextDay.label}</h2>
            {nextDay.name && <p className="text-ink-300">{nextDay.name}</p>}

            <ul className="divide-ink-800 border-ink-800 mt-4 divide-y border-y">
              {nextDay.workout_items.map((item) =>
                item.exercises ? (
                  <li key={item.id} className="flex items-center gap-3 py-2.5">
                    <span className="min-w-0 flex-1 truncate font-medium">
                      {item.exercises.name}
                    </span>
                    <MuscleGroupTag group={item.exercises.muscle_group} />
                    <span className="tabular text-ink-400 w-20 shrink-0 text-right text-sm">
                      {formatPrescriptionShort({
                        sets: item.sets,
                        rep_range: item.rep_range,
                        rest_seconds: null,
                        tracking_type: item.exercises.tracking_type,
                      })}
                    </span>
                  </li>
                ) : null,
              )}
            </ul>

            <div className="mt-5 space-y-1">
              <StartWorkoutButton dayId={nextDay.id} disabled={hasOpen} />
              {homeDays.length > 1 && (
                <ChooseWorkoutButton days={homeDays} nextDayId={nextDay.id} disabled={hasOpen} />
              )}
              {hasOpen && (
                <p className="text-ink-500 pt-1 text-center text-xs">
                  Finalize o treino em andamento para iniciar outro.
                </p>
              )}
            </div>
          </section>
        )}

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-1 lg:gap-4">
          <StatCard icon={CalendarCheck} label="Último treino">
            {lastSession?.ended_at ? (
              <>
                <span className="block text-lg font-bold capitalize">
                  <LocalDate iso={lastSession.ended_at} variant="relative" />
                </span>
                <span className="text-ink-400 block text-xs">
                  Treino {lastSession.workout_day_label} ·{' '}
                  {formatVolume(totalVolume(lastSession.set_logs))}
                </span>
              </>
            ) : (
              <span className="text-ink-400 block text-sm">Nenhum ainda</span>
            )}
          </StatCard>
          <StatCard icon={totalSessions ? Flame : TrendingUp} label="Treinos concluídos">
            <span className="tabular block text-2xl font-extrabold">{totalSessions ?? 0}</span>
          </StatCard>
        </div>
      </main>
    </>
  )
}

function StatCard({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof Flame
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="border-ink-800 bg-ink-900 rounded-2xl border p-4">
      <p className="text-ink-400 mb-1.5 flex items-center gap-1.5 text-xs font-medium">
        <Icon className="text-primary-400 size-4" aria-hidden />
        {label}
      </p>
      {children}
    </div>
  )
}
