'use client'

import { ErrorState } from '@/components/ui/ErrorState'

export default function FullError({ reset }: { error: Error; reset: () => void }) {
  return <ErrorState reset={reset} />
}
