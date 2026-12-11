'use client'

import { ClipboardList, History, House, User } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Logo } from '@/components/ui/Logo'
import { cn } from '@/lib/utils'

const TABS = [
  { href: '/inicio', label: 'Início', icon: House },
  { href: '/protocolos', label: 'Protocolos', icon: ClipboardList },
  { href: '/historico', label: 'Histórico', icon: History },
  { href: '/perfil', label: 'Perfil', icon: User },
] as const

function useIsActive() {
  const pathname = usePathname()
  return (href: string) => pathname === href || pathname.startsWith(`${href}/`)
}

/** Barra inferior: só no celular (abaixo de md). */
export function BottomNav() {
  const isActive = useIsActive()
  return (
    <nav
      aria-label="Navegação principal"
      className="pb-safe border-ink-800 bg-ink-950/90 fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur-xl md:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {TABS.map(({ href, label, icon: Icon }) => {
          const active = isActive(href)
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

/** Menu lateral: trilho de ícones no tablet (md), barra completa no desktop (lg). */
export function SideNav() {
  const isActive = useIsActive()
  return (
    <nav
      aria-label="Navegação principal"
      className="border-ink-800 bg-ink-950 fixed inset-y-0 left-0 z-40 hidden w-20 flex-col border-r px-3 py-6 md:flex lg:w-64 lg:px-4"
    >
      <Link
        href="/inicio"
        className="mb-8 flex items-center justify-center gap-3 lg:justify-start lg:px-2"
        aria-label="FitTrack, início"
      >
        <Logo size="sm" />
        <span className="hidden text-xl font-extrabold tracking-tight lg:inline">FitTrack</span>
      </Link>
      <ul className="space-y-1">
        {TABS.map(({ href, label, icon: Icon }) => {
          const active = isActive(href)
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                title={label}
                className={cn(
                  'flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-2 text-[11px] font-medium transition lg:flex-row lg:justify-start lg:gap-3 lg:px-3 lg:text-sm',
                  active
                    ? 'bg-primary-600/15 text-primary-400'
                    : 'text-ink-400 hover:bg-ink-900 hover:text-ink-100',
                )}
              >
                <Icon className="size-6 lg:size-5" strokeWidth={active ? 2.4 : 2} aria-hidden />
                <span className="lg:text-sm">{label}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
