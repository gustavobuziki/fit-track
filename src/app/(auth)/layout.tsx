import Link from 'next/link'
import { FeatureList } from '@/components/features/welcome/FeatureList'
import { Logo } from '@/components/ui/Logo'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-2">
      {/* Painel da marca: só no desktop */}
      <aside className="border-ink-800 bg-ink-900/40 relative hidden overflow-hidden border-r p-12 lg:flex lg:flex-col">
        <div
          className="bg-primary-600/25 pointer-events-none absolute -top-24 -left-24 size-128 rounded-full blur-3xl"
          aria-hidden
        />
        <Link href="/" className="relative flex items-center gap-3" aria-label="FitTrack, início">
          <Logo size="sm" />
          <span className="text-xl font-extrabold tracking-tight">FitTrack</span>
        </Link>
        <div className="relative my-auto max-w-lg">
          <p className="text-4xl font-extrabold tracking-tight">Registre seu treino em segundos.</p>
          <FeatureList className="mt-10" />
        </div>
      </aside>

      <main className="animate-fade-in pt-safe pb-safe mx-auto flex min-h-dvh w-full max-w-md flex-col px-6 lg:justify-center lg:py-12">
        <Link
          href="/"
          className="mt-10 mb-8 flex items-center gap-3 self-start lg:hidden"
          aria-label="FitTrack, início"
        >
          <Logo size="sm" />
          <span className="text-xl font-extrabold tracking-tight">FitTrack</span>
        </Link>
        {children}
      </main>
    </div>
  )
}
