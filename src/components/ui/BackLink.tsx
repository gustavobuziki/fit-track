import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'

export function BackLink({ href, label = 'Voltar' }: { href: string; label?: string }) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="text-ink-300 hover:bg-ink-800 hover:text-ink-50 inline-flex size-11 items-center justify-center rounded-xl"
    >
      <ArrowLeft className="size-5" aria-hidden />
    </Link>
  )
}
