'use client'

import { LogOut, Pencil } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { NameForm } from '@/components/features/protocol/ProtocolEditor'
import { BottomSheet } from '@/components/ui/BottomSheet'
import { Button } from '@/components/ui/Button'
import { ConfirmSheet } from '@/components/ui/ConfirmSheet'
import { IconButton } from '@/components/ui/Header'
import { useToast } from '@/components/ui/Toast'
import { updateProfileName } from '@/lib/actions/profile'
import { createClient } from '@/lib/supabase/client'

export function EditNameButton({ name }: { name: string }) {
  const [open, setOpen] = useState(false)
  const toast = useToast()
  return (
    <>
      <IconButton label="Editar nome" onClick={() => setOpen(true)} className="size-9">
        <Pencil className="size-4" aria-hidden />
      </IconButton>
      <BottomSheet open={open} onClose={() => setOpen(false)} title="Editar nome">
        <NameForm
          initial={name}
          label="Nome"
          maxLength={80}
          onSave={async (value) => {
            const res = await updateProfileName({ name: value })
            if (!res.ok) return res.error
            toast('Nome atualizado')
            setOpen(false)
            return null
          }}
        />
      </BottomSheet>
    </>
  )
}

export function SignOutButton() {
  const [open, setOpen] = useState(false)
  const router = useRouter()
  return (
    <>
      <Button variant="secondary" fullWidth onClick={() => setOpen(true)}>
        <LogOut className="size-4" aria-hidden />
        Sair
      </Button>
      <ConfirmSheet
        open={open}
        onClose={() => setOpen(false)}
        title="Sair da conta?"
        description="Você precisará entrar de novo para registrar seus treinos."
        confirmLabel="Sair"
        destructive
        onConfirm={async () => {
          await createClient().auth.signOut()
          router.replace('/')
          router.refresh()
        }}
      />
    </>
  )
}
