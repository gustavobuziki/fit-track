import { ClipboardList, Dumbbell, Flame, Weight } from 'lucide-react'
import type { Metadata } from 'next'
import { EditNameButton, SignOutButton } from '@/components/features/profile/ProfileClient'
import { Header } from '@/components/ui/Header'
import { LocalDate } from '@/components/ui/LocalDate'
import { Logo } from '@/components/ui/Logo'
import { formatVolume } from '@/lib/domain/format'
import { parseStats } from '@/lib/domain/stats'
import { requireUser } from '@/lib/supabase/server'
import packageJson from '../../../../package.json'

export const metadata: Metadata = { title: 'Perfil' }

export default async function PerfilPage() {
  const { supabase, user } = await requireUser()
  const [{ data: profile, error }, { data: statsJson }] = await Promise.all([
    supabase.from('profiles').select('name, email, created_at').eq('id', user.id).single(),
    supabase.rpc('get_user_stats'),
  ])
  if (error) throw error
  const stats = parseStats(statsJson)
  const initial = profile.name.trim().charAt(0).toUpperCase() || '?'

  const items = [
    { icon: Flame, label: 'Treinos', value: String(stats.total_sessions) },
    { icon: Weight, label: 'Volume total', value: formatVolume(stats.total_volume) },
    { icon: Dumbbell, label: 'Séries registradas', value: String(stats.total_sets) },
    { icon: ClipboardList, label: 'Protocolos', value: String(stats.total_protocols) },
  ]

  return (
    <>
      <Header title="Perfil" large />
      <main className="animate-fade-in container-app space-y-5 px-4 py-5 md:px-6 md:py-8">
        <section className="border-ink-800 bg-ink-900 flex items-center gap-4 rounded-3xl border p-5">
          <span
            className="from-primary-500 to-accent-500 shadow-primary-600/30 inline-flex size-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-2xl font-extrabold text-white shadow-lg"
            aria-hidden
          >
            {initial}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1">
              <h2 className="truncate text-xl font-bold">{profile.name}</h2>
              <EditNameButton name={profile.name} />
            </div>
            <p className="text-ink-400 truncate text-sm">{profile.email}</p>
            <p className="text-ink-500 mt-0.5 text-xs">
              Membro desde <LocalDate iso={profile.created_at} variant="monthYear" />
            </p>
          </div>
        </section>

        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          {items.map(({ icon: Icon, label, value }) => (
            <div key={label} className="border-ink-800 bg-ink-900 rounded-2xl border p-4">
              <dt className="text-ink-400 flex items-center gap-1.5 text-xs font-medium">
                <Icon className="text-primary-400 size-4" aria-hidden />
                {label}
              </dt>
              <dd className="tabular mt-1 text-2xl font-extrabold">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="lg:max-w-xs">
          <SignOutButton />
        </div>

        <footer className="text-ink-500 flex flex-col items-center gap-2 pt-4 pb-2 text-center text-xs">
          <Logo size="sm" />
          <p>FitTrack v{packageJson.version}</p>
          <p>Feito com Next.js + Supabase</p>
        </footer>
      </main>
    </>
  )
}
