'use client'

import { AlertTriangle, RotateCcw } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { startTransition } from 'react'
import { Button } from './Button'
import { EmptyState } from './EmptyState'

export function ErrorState({ reset, message }: { reset: () => void; message?: string }) {
  const router = useRouter()
  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <EmptyState
        icon={AlertTriangle}
        title="Não foi possível carregar"
        description={message ?? 'Verifique sua conexão e tente novamente.'}
        action={
          <Button
            fullWidth
            onClick={() =>
              startTransition(() => {
                router.refresh()
                reset()
              })
            }
          >
            <RotateCcw className="size-4" aria-hidden />
            Tentar novamente
          </Button>
        }
      />
    </div>
  )
}
