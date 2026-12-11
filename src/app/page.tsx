import Link from 'next/link'
import { redirect } from 'next/navigation'
import { FeatureList } from '@/components/features/welcome/FeatureList'
import { buttonClasses } from '@/components/ui/Button'
import { Logo } from '@/components/ui/Logo'
import { createClient } from '@/lib/supabase/server'

export default async function WelcomePage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (user) redirect('/inicio')

  return (
    <main className="animate-fade-in pt-safe pb-safe relative min-h-dvh overflow-hidden">
      <div
        className="bg-primary-600/25 pointer-events-none absolute -top-32 left-1/2 size-96 -translate-x-1/2 rounded-full blur-3xl lg:top-1/4 lg:left-1/4 lg:size-144"
        aria-hidden
      />
      <div className="relative mx-auto flex min-h-dvh max-w-md flex-col px-6 lg:grid lg:max-w-6xl lg:grid-cols-[1.2fr_1fr] lg:items-center lg:gap-20 lg:px-12">
        <div className="flex flex-1 flex-col items-center justify-center text-center lg:items-start lg:text-left">
          <Logo size="lg" />
          <h1 className="mt-6 text-4xl font-extrabold tracking-tight lg:text-6xl">FitTrack</h1>
          <p className="text-ink-300 mt-3 text-lg lg:text-2xl">Registre seu treino em segundos.</p>
          <FeatureList className="mt-10" />
        </div>

        <div className="lg:border-ink-800 lg:bg-ink-900/70 flex flex-col gap-3 pt-6 pb-8 lg:rounded-3xl lg:border lg:p-8 lg:shadow-2xl lg:backdrop-blur-xl">
          <div className="mb-3 hidden lg:block">
            <h2 className="text-2xl font-bold">Comece agora</h2>
            <p className="text-ink-400 mt-1">
              Crie sua conta ou entre para continuar seus treinos.
            </p>
          </div>
          <Link href="/cadastro" className={buttonClasses({ size: 'lg', fullWidth: true })}>
            Criar conta
          </Link>
          <Link
            href="/login"
            className={buttonClasses({ variant: 'secondary', size: 'lg', fullWidth: true })}
          >
            Já tenho conta
          </Link>
        </div>
      </div>
    </main>
  )
}
