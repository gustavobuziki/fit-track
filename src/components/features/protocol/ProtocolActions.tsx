'use client'

import { Plus } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { BottomSheet } from '@/components/ui/BottomSheet'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { createProtocol, setActiveProtocol } from '@/lib/actions/protocols'
import { NameForm } from './ProtocolEditor'

export function NewProtocolButton({ variant = 'primary' }: { variant?: 'primary' | 'header' }) {
  const [open, setOpen] = useState(false)
  const router = useRouter()
  return (
    <>
      {variant === 'header' ? (
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="size-4" aria-hidden />
          Novo
        </Button>
      ) : (
        <Button fullWidth onClick={() => setOpen(true)}>
          <Plus className="size-5" aria-hidden />
          Novo protocolo
        </Button>
      )}
      <BottomSheet
        open={open}
        onClose={() => setOpen(false)}
        title="Novo protocolo"
        description="Ex.: ABCD, Push Pull Legs, Full body"
      >
        <NameForm
          initial=""
          label="Nome do protocolo"
          maxLength={60}
          submitLabel="Criar protocolo"
          onSave={async (name) => {
            const res = await createProtocol({ name })
            if (!res.ok) return res.error
            setOpen(false)
            router.push(`/protocolos/${res.data}`)
            return null
          }}
        />
      </BottomSheet>
    </>
  )
}

export function UseProtocolButton({ id }: { id: string }) {
  const [pending, startTransition] = useTransition()
  const toast = useToast()
  return (
    <Button
      size="sm"
      variant="secondary"
      loading={pending}
      onClick={() =>
        startTransition(async () => {
          const res = await setActiveProtocol({ id })
          toast(res.ok ? 'Protocolo em uso' : res.error, res.ok ? 'success' : 'error')
        })
      }
    >
      Usar este
    </Button>
  )
}
