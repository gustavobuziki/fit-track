'use client'

import { Trash2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { ConfirmSheet } from '@/components/ui/ConfirmSheet'
import { useToast } from '@/components/ui/Toast'
import { deleteSession } from '@/lib/actions/sessions'

export function DeleteSessionButton({ id }: { id: string }) {
  const [open, setOpen] = useState(false)
  const router = useRouter()
  const toast = useToast()
  return (
    <>
      <Button variant="danger" fullWidth onClick={() => setOpen(true)}>
        <Trash2 className="size-4" aria-hidden />
        Excluir sessão
      </Button>
      <ConfirmSheet
        open={open}
        onClose={() => setOpen(false)}
        title="Excluir sessão?"
        description="As séries registradas neste treino serão apagadas. Essa ação não pode ser desfeita."
        confirmLabel="Excluir"
        destructive
        onConfirm={async () => {
          const res = await deleteSession({ id })
          if (!res.ok) {
            toast(res.error, 'error')
            return
          }
          toast('Sessão excluída')
          router.replace('/historico')
        }}
      />
    </>
  )
}
