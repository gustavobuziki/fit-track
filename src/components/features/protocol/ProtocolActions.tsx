'use client'

import { Plus } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { BottomSheet } from '@/components/ui/BottomSheet'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { createProtocol, setActiveProtocol } from '@/lib/actions/protocols'
import { NameForm } from './ProtocolEditor'

export function NewProtocolButton({ variant = 'primary' }: { variant?: 'primary' | 'fab' }) {
  const [open, setOpen] = useState(false)
  const router = useRouter()
  return (
    <>
      {variant === 'fab' ? (
        // Botão flutuante: no celular fica acima da barra de abas; no tablet/desktop
        // as abas estão na lateral, então vai para o canto inferior direito.
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Novo protocolo"
          title="Novo protocolo"
          className="bg-primary-600 hover:bg-primary-500 shadow-primary-600/40 fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 inline-flex size-14 items-center justify-center gap-2 rounded-2xl font-semibold text-white shadow-xl transition active:scale-95 md:right-8 md:bottom-8 md:h-14 md:w-auto md:px-5"
        >
          <Plus className="size-6" aria-hidden />
          <span className="hidden md:inline">Novo protocolo</span>
        </button>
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
