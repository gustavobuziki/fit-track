import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Zap, History, ListChecks } from 'lucide-react'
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
    <main className="animate-fade-in pt-safe pb-safe relative mx-auto flex min-h-dvh max-w-md flex-col overflow-hidden px-6">
      <div
        className="bg-primary-600/25 pointer-events-none absolute -top-32 left-1/2 size-96 -translate-x-1/2 rounded-full blur-3xl"
        aria-hidden
      />
      <div className="relative flex flex-1 flex-col items-center justify-center text-center">
        <Logo size="lg" />
        <h1 className="mt-6 text-4xl font-extrabold tracking-tight">FitTrack</h1>
        <p className="text-ink-300 mt-3 text-lg">Registre seu treino em segundos.</p>
        <ul className="mt-10 w-full space-y-3 text-left">
          {[
            { icon: Zap, text: 'Carga e repetições com um toque, usando uma mão só' },
            { icon: ListChecks, text: 'Seu protocolo ABCD sempre mostra o próximo treino' },
            { icon: History, text: 'Veja o que fez da última vez em cada exercício' },
          ].map(({ icon: Icon, text }) => (
            <li
              key={text}
              className="border-ink-800 bg-ink-900/70 text-ink-200 flex items-center gap-3 rounded-2xl border p-4 text-sm"
            >
              <Icon className="text-accent-400 size-5 shrink-0" aria-hidden />
              {text}
            </li>
          ))}
        </ul>
      </div>
      <div className="relative flex flex-col gap-3 pt-6 pb-8">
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
    </main>
  )
}
