import Link from 'next/link'
import { SearchX } from 'lucide-react'
import { buttonClasses } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md items-center px-4">
      <EmptyState
        className="w-full"
        icon={SearchX}
        title="Página não encontrada"
        description="O conteúdo que você procura não existe ou foi removido."
        action={
          <Link href="/inicio" className={buttonClasses({ fullWidth: true })}>
            Voltar ao início
          </Link>
        }
      />
    </main>
  )
}
