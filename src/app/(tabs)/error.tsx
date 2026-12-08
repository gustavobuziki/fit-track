'use client'

import { ErrorState } from '@/components/ui/ErrorState'

export default function TabsError({ reset }: { error: Error; reset: () => void }) {
  return <ErrorState reset={reset} />
}
