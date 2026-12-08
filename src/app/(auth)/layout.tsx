import Link from 'next/link'
import { Logo } from '@/components/ui/Logo'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="animate-fade-in pt-safe pb-safe mx-auto flex min-h-dvh max-w-md flex-col px-6">
      <Link
        href="/"
        className="mt-10 mb-8 flex items-center gap-3 self-start"
        aria-label="FitTrack, início"
      >
        <Logo size="sm" />
        <span className="text-xl font-extrabold tracking-tight">FitTrack</span>
      </Link>
      {children}
    </main>
  )
}
