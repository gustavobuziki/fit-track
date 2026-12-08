'use client'

import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { useSyncExternalStore } from 'react'
import { formatDayLabel, formatRelativeDate } from '@/lib/domain/format'

type Variant = 'relative' | 'day' | 'time' | 'short' | 'monthYear' | 'dayTime'

const subscribe = () => () => {}

/** true só no cliente: datas são formatadas no fuso do dispositivo, nunca no do servidor. */
export function useIsClient() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
}

export function formatLocal(iso: string, variant: Variant): string {
  const d = new Date(iso)
  switch (variant) {
    case 'relative':
      return formatRelativeDate(d)
    case 'day':
      return formatDayLabel(d)
    case 'time':
      return format(d, 'HH:mm')
    case 'short':
      return format(d, 'dd/MM')
    case 'monthYear':
      return format(d, 'MMM yyyy', { locale: ptBR }).replace('.', '')
    case 'dayTime':
      return `${formatDayLabel(d)} · ${format(d, 'HH:mm')}`
  }
}

export function LocalDate({ iso, variant }: { iso: string; variant: Variant }) {
  const isClient = useIsClient()
  return (
    <time dateTime={iso} suppressHydrationWarning>
      {isClient ? formatLocal(iso, variant) : ' '}
    </time>
  )
}
