'use client'

import { CheckCircle2, Info, XCircle } from 'lucide-react'
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { cn } from '@/lib/utils'

type ToastVariant = 'success' | 'error' | 'info'
type ToastItem = { id: number; message: string; variant: ToastVariant }
type ToastFn = (message: string, variant?: ToastVariant) => void

const ToastContext = createContext<ToastFn | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const nextId = useRef(1)

  const toast = useCallback<ToastFn>((message, variant = 'success') => {
    const id = nextId.current++
    setToasts((t) => [...t.slice(-2), { id, message, variant }])
    window.setTimeout(
      () => setToasts((t) => t.filter((x) => x.id !== id)),
      variant === 'error' ? 5000 : 3000,
    )
  }, [])

  const value = useMemo(() => toast, [toast])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex flex-col items-center gap-2 px-4 pt-[calc(env(safe-area-inset-top)+1rem)]"
        aria-live="polite"
        role="status"
      >
        {toasts.map((t) => {
          const Icon =
            t.variant === 'success' ? CheckCircle2 : t.variant === 'error' ? XCircle : Info
          return (
            <div
              key={t.id}
              className={cn(
                'animate-scale-in pointer-events-auto flex w-full max-w-sm items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-xl backdrop-blur-xl',
                t.variant === 'success' && 'border-primary-500/30 bg-ink-900/95 text-ink-50',
                t.variant === 'error' && 'border-red-500/40 bg-red-950/90 text-red-100',
                t.variant === 'info' && 'border-ink-700 bg-ink-900/95 text-ink-100',
              )}
            >
              <Icon
                className={cn(
                  'size-5 shrink-0',
                  t.variant === 'success' && 'text-primary-400',
                  t.variant === 'error' && 'text-red-300',
                  t.variant === 'info' && 'text-accent-400',
                )}
                aria-hidden
              />
              {t.message}
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastFn {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast precisa de <ToastProvider>')
  return ctx
}
