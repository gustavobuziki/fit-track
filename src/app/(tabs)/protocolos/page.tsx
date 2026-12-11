import { ChevronRight, ClipboardList } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import {
  NewProtocolButton,
  UseProtocolButton,
} from '@/components/features/protocol/ProtocolActions'
import { EmptyState } from '@/components/ui/EmptyState'
import { Header } from '@/components/ui/Header'
import { LocalDate } from '@/components/ui/LocalDate'
import { requireUser } from '@/lib/supabase/server'

export const metadata: Metadata = { title: 'Protocolos' }

type ProtocolCard = {
  id: string
  name: string
  status: 'ativo' | 'arquivado'
  days: { label: string; position: number }[]
  lastSessionAt: string | null
}

export default async function ProtocolosPage() {
  const { supabase, user } = await requireUser()

  const [{ data: profile }, { data: protocols, error }] = await Promise.all([
    supabase.from('profiles').select('active_protocol_id').eq('id', user.id).single(),
    supabase
      .from('protocols')
      .select('id, name, status, workout_days(label, position)')
      .order('updated_at', { ascending: false }),
  ])
  if (error) throw error

  const lastSessions = await Promise.all(
    protocols.map((p) =>
      supabase
        .from('sessions')
        .select('ended_at')
        .eq('protocol_id', p.id)
        .eq('status', 'concluida')
        .order('ended_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
    ),
  )

  const cards: ProtocolCard[] = protocols.map((p, i) => ({
    id: p.id,
    name: p.name,
    status: p.status,
    days: [...p.workout_days].sort((a, b) => a.position - b.position),
    lastSessionAt: lastSessions[i]?.data?.ended_at ?? null,
  }))

  const activeId = profile?.active_protocol_id ?? null
  const inUse = cards.find((c) => c.id === activeId)
  const others = cards.filter((c) => c.id !== activeId && c.status === 'ativo')
  const archived = cards.filter((c) => c.id !== activeId && c.status === 'arquivado')

  return (
    <>
      <Header title="Protocolos" large />
      {cards.length > 0 && <NewProtocolButton variant="fab" />}
      <main className="animate-fade-in container-app space-y-6 px-4 pt-5 pb-24 md:px-6 md:pt-8 md:pb-28">
        {cards.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="Crie seu primeiro protocolo"
            description="Um protocolo é sua divisão de treinos, como ABCD. Depois é só seguir a sequência."
            action={<NewProtocolButton />}
          />
        ) : (
          <>
            <Section title="Em uso">
              {inUse ? (
                <ProtocolRow card={inUse} active />
              ) : (
                <p className="border-ink-700 text-ink-400 rounded-2xl border border-dashed px-4 py-5 text-center text-sm">
                  Nenhum protocolo em uso. Escolha um abaixo.
                </p>
              )}
            </Section>
            {others.length > 0 && (
              <Section title="Outros">
                {others.map((c) => (
                  <ProtocolRow key={c.id} card={c} />
                ))}
              </Section>
            )}
            {archived.length > 0 && (
              <details className="group">
                <summary className="text-ink-500 flex min-h-11 cursor-pointer list-none items-center gap-2 px-1 text-xs font-semibold tracking-wide uppercase">
                  <ChevronRight className="size-4 transition group-open:rotate-90" aria-hidden />
                  Arquivados ({archived.length})
                </summary>
                <div className="mt-2 grid gap-2 lg:grid-cols-2 lg:gap-3">
                  {archived.map((c) => (
                    <ProtocolRow key={c.id} card={c} />
                  ))}
                </div>
              </details>
            )}
          </>
        )}
      </main>
    </>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-label={title}>
      <h2 className="text-ink-500 mb-2 px-1 text-xs font-semibold tracking-wide uppercase">
        {title}
      </h2>
      <div className="grid gap-2 lg:grid-cols-2 lg:gap-3">{children}</div>
    </section>
  )
}

function ProtocolRow({ card, active = false }: { card: ProtocolCard; active?: boolean }) {
  const count = card.days.length
  return (
    <div
      className={
        active
          ? 'border-primary-600/60 from-primary-950/80 to-ink-900 shadow-primary-600/10 relative rounded-2xl border bg-gradient-to-br shadow-lg'
          : 'border-ink-800 bg-ink-900 relative rounded-2xl border'
      }
    >
      <Link href={`/protocolos/${card.id}`} className="block p-4 pr-28">
        <p className="truncate text-lg font-bold">{card.name}</p>
        <p className="text-ink-300 mt-0.5 text-sm">
          {count} {count === 1 ? 'treino' : 'treinos'}
          {count > 0 && (
            <span className="text-ink-500"> · {card.days.map((d) => d.label).join(' ')}</span>
          )}
        </p>
        <p className="text-ink-500 mt-1 text-xs">
          {card.lastSessionAt ? (
            <>
              Último treino: <LocalDate iso={card.lastSessionAt} variant="relative" />
            </>
          ) : (
            'Nenhum treino registrado'
          )}
        </p>
      </Link>
      <div className="absolute top-1/2 right-3 -translate-y-1/2">
        {active ? (
          <span className="bg-primary-600/20 text-primary-300 rounded-full px-3 py-1 text-xs font-semibold">
            Em uso
          </span>
        ) : (
          <UseProtocolButton id={card.id} />
        )}
      </div>
    </div>
  )
}
