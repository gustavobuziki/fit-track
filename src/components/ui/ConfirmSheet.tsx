'use client'

import { useState, type ReactNode } from 'react'
import { BottomSheet } from './BottomSheet'
import { Button } from './Button'

type ConfirmSheetProps = {
  open: boolean
  onClose: () => void
  title: string
  description?: ReactNode
  confirmLabel: string
  cancelLabel?: string
  destructive?: boolean
  onConfirm: () => void | Promise<void>
  children?: ReactNode
}

export function ConfirmSheet({
  open,
  onClose,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancelar',
  destructive = false,
  onConfirm,
  children,
}: ConfirmSheetProps) {
  const [loading, setLoading] = useState(false)
  return (
    <BottomSheet open={open} onClose={onClose} title={title} description={description}>
      {children}
      <div className="animate-scale-in mt-4 flex flex-col gap-2">
        <Button
          variant={destructive ? 'danger' : 'primary'}
          fullWidth
          loading={loading}
          onClick={async () => {
            setLoading(true)
            try {
              await onConfirm()
            } finally {
              setLoading(false)
            }
          }}
        >
          {confirmLabel}
        </Button>
        <Button variant="ghost" fullWidth onClick={onClose} disabled={loading}>
          {cancelLabel}
        </Button>
      </div>
    </BottomSheet>
  )
}
