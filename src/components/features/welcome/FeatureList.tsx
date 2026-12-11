import { History, ListChecks, Zap } from 'lucide-react'
import { cn } from '@/lib/utils'

const FEATURES = [
  { icon: Zap, text: 'Carga e repetições com um toque, usando uma mão só' },
  { icon: ListChecks, text: 'Seu protocolo ABCD sempre mostra o próximo treino' },
  { icon: History, text: 'Veja o que fez da última vez em cada exercício' },
] as const

export function FeatureList({ className }: { className?: string }) {
  return (
    <ul className={cn('w-full space-y-3 text-left', className)}>
      {FEATURES.map(({ icon: Icon, text }) => (
        <li
          key={text}
          className="border-ink-800 bg-ink-900/70 text-ink-200 flex items-center gap-3 rounded-2xl border p-4 text-sm lg:text-base"
        >
          <Icon className="text-accent-400 size-5 shrink-0" aria-hidden />
          {text}
        </li>
      ))}
    </ul>
  )
}
