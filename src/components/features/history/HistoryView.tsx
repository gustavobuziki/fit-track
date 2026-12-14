'use client'

import { BicepsFlexed, ChevronRight, Clock, Dumbbell, History, Search } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import { buttonClasses } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatLocal, useIsClient } from '@/components/ui/LocalDate'
import { MuscleGroupTag } from '@/components/ui/MuscleGroupTag'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { CardSkeleton } from '@/components/ui/Skeleton'
import { TextField } from '@/components/ui/TextField'
import { fetchSessionsPage, type SessionSummary } from '@/lib/actions/sessions'
import { formatDuration, formatVolume, groupByDay } from '@/lib/domain/format'
import type { MuscleGroup } from '@/lib/domain/labels'
import { matchesSearch } from '@/lib/domain/text'

type Tab = 'sessoes' | 'exercicios'

export type LoggedExercise = { id: string; name: string; muscle_group: MuscleGroup }

export function HistoryView({
  initialSessions,
  initialHasMore,
  exercises,
}: {
  initialSessions: SessionSummary[]
  initialHasMore: boolean
  exercises: LoggedExercise[]
}) {
  const [tab, setTab] = useState<Tab>('sessoes')
  return (
    <div className="space-y-4">
      <SegmentedControl
        label="Tipo de histórico"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'sessoes', label: 'Sessões' },
          { value: 'exercicios', label: 'Por exercício' },
        ]}
      />
      {tab === 'sessoes' ? (
        <SessionsFeed initialSessions={initialSessions} initialHasMore={initialHasMore} />
      ) : (
        <ExerciseList exercises={exercises} />
      )}
    </div>
  )
}

function SessionsFeed({
  initialSessions,
  initialHasMore,
}: {
  initialSessions: SessionSummary[]
  initialHasMore: boolean
}) {
  const isClient = useIsClient()
  const [items, setItems] = useState(initialSessions)
  const [hasMore, setHasMore] = useState(initialHasMore)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const sentinel = useRef<HTMLDivElement>(null)

  const loadMore = async () => {
    if (loading || !hasMore) return
    setLoading(true)
    setError(null)
    const res = await fetchSessionsPage({ offset: items.length })
    setLoading(false)
    if (!res.ok) {
      setError(res.error)
      return
    }
    setItems((prev) => {
      const seen = new Set(prev.map((p) => p.id))
      return [...prev, ...res.data.items.filter((i) => !seen.has(i.id))]
    })
    setHasMore(res.data.hasMore)
  }
  const loadMoreRef = useRef(loadMore)
  loadMoreRef.current = loadMore

  useEffect(() => {
    const el = sentinel.current
    if (!el) return
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) void loadMoreRef.current()
      },
      { rootMargin: '300px' },
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  // Agrupamento no fuso do dispositivo: só no cliente.
  const groups = useMemo(
    () => (isClient ? groupByDay(items, (s) => new Date(s.startedAt)) : []),
    [items, isClient],
  )

  if (items.length === 0) {
    return (
      <EmptyState
        icon={History}
        title="Nenhum treino concluído"
        description="Seus treinos finalizados aparecem aqui, agrupados por dia."
        action={
          <Link href="/inicio" className={buttonClasses({ fullWidth: true })}>
            Ir para o início
          </Link>
        }
      />
    )
  }

  return (
    <div className="space-y-5">
      {!isClient ? (
        <CardSkeleton />
      ) : (
        groups.map((g) => (
          <section key={g.key} aria-label={g.label}>
            <h2 className="text-ink-500 mb-2 px-1 text-xs font-semibold tracking-wide uppercase">
              {g.label}
            </h2>
            <ul className="grid gap-2 lg:grid-cols-2 lg:gap-3">
              {g.items.map((s) => (
                <li key={s.id}>
                  <Link
                    href={`/historico/${s.id}`}
                    className="border-ink-800 bg-ink-900 hover:border-ink-700 flex items-center gap-3 rounded-2xl border p-4 transition active:scale-[0.99]"
                  >
                    <span className="bg-primary-600/15 text-primary-300 inline-flex size-12 shrink-0 items-center justify-center rounded-xl text-xl font-extrabold">
                      <BicepsFlexed className="size-5" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">
                        Treino {s.label}{' '}
                        <span className="text-ink-400 font-normal">
                          · {formatLocal(s.startedAt, 'time')}
                        </span>
                      </span>
                      <span className="text-ink-400 mt-0.5 flex flex-wrap gap-x-3 text-sm">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="size-3.5" aria-hidden />
                          {s.endedAt
                            ? formatDuration(
                                new Date(s.endedAt).getTime() - new Date(s.startedAt).getTime(),
                              )
                            : '—'}
                        </span>
                        <span>{s.setCount} séries</span>
                        {s.volume > 0 && <span>{formatVolume(s.volume)}</span>}
                      </span>
                    </span>
                    <ChevronRight className="text-ink-600 size-5" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
      <div ref={sentinel} aria-hidden />
      {loading && <CardSkeleton lines={1} />}
      {error && (
        <button
          type="button"
          onClick={() => void loadMore()}
          className={buttonClasses({ variant: 'secondary', fullWidth: true })}
        >
          {error} Tentar novamente
        </button>
      )}
    </div>
  )
}

function ExerciseList({ exercises }: { exercises: LoggedExercise[] }) {
  const [query, setQuery] = useState('')
  const filtered = exercises.filter((e) => matchesSearch(e.name, query))

  if (exercises.length === 0) {
    return (
      <EmptyState
        icon={Dumbbell}
        title="Nenhum exercício registrado"
        description="Depois do primeiro treino você acompanha a evolução de cada exercício aqui."
      />
    )
  }

  return (
    <div className="space-y-3">
      <TextField
        label="Buscar exercício"
        icon={Search}
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Ex.: supino"
      />
      <ul className="flex flex-wrap gap-2">
        {filtered.map((e) => (
          <li key={e.id}>
            <Link
              href={`/historico/exercicio/${e.id}`}
              className="border-ink-700 bg-ink-800 hover:border-primary-500 inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition active:scale-95"
            >
              {e.name}
              <MuscleGroupTag group={e.muscle_group} className="px-1 py-0 text-[10px]" />
            </Link>
          </li>
        ))}
      </ul>
      {filtered.length === 0 && (
        <p className="text-ink-400 text-center text-sm">Nenhum exercício encontrado.</p>
      )}
    </div>
  )
}
