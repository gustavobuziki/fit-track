'use client'

import { ClipboardList, History, House, User } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

const TABS = [
  { href: '/inicio', label: 'Início', icon: House },
  { href: '/protocolos', label: 'Protocolos', icon: ClipboardList },
  { href: '/historico', label: 'Histórico', icon: History },
  { href: '/perfil', label: 'Perfil', icon: User },
] as const

export function BottomNav() {
  const pathname = usePathname()
  return (
    <nav
      aria-label="Navegação principal"
      className="pb-safe border-ink-800 bg-ink-950/90 fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur-xl"
    >
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {TABS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`)
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition',
                  active ? 'text-primary-500' : 'text-ink-400 hover:text-ink-200',
                )}
              >
                <Icon className="size-6" strokeWidth={active ? 2.4 : 2} aria-hidden />
                {label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
