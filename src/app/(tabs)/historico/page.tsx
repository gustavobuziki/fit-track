import type { Metadata } from 'next'
import { HistoryView, type LoggedExercise } from '@/components/features/history/HistoryView'
import { Header } from '@/components/ui/Header'
import { fetchSessionsPage } from '@/lib/actions/sessions'
import { requireUser } from '@/lib/supabase/server'

export const metadata: Metadata = { title: 'Histórico' }

export default async function HistoricoPage() {
  const { supabase } = await requireUser()

  const [page, { data: exercises, error }] = await Promise.all([
    fetchSessionsPage({ offset: 0 }),
    // Exercícios que o usuário já registrou (RLS limita set_logs ao próprio usuário).
    supabase
      .from('exercises')
      .select('id, name, muscle_group, set_logs!inner(id)')
      .limit(1, { referencedTable: 'set_logs' })
      .order('name'),
  ])
  if (!page.ok) throw new Error(page.error)
  if (error) throw error

  const logged: LoggedExercise[] = (exercises ?? []).map((e) => ({
    id: e.id,
    name: e.name,
    muscle_group: e.muscle_group,
  }))

  return (
    <>
      <Header title="Histórico" large />
      <main className="animate-fade-in container-app px-4 py-5 md:px-6 md:py-8">
        <HistoryView
          initialSessions={page.data.items}
          initialHasMore={page.data.hasMore}
          exercises={logged}
        />
      </main>
    </>
  )
}
