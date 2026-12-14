'use client'

import { X } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/utils'

type BottomSheetProps = {
  open: boolean
  onClose: () => void
  title: string
  description?: ReactNode
  children?: ReactNode
  footer?: ReactNode
  /** Esconde o título visualmente (continua acessível). */
  hideTitle?: boolean
  className?: string
}

// Pilha de sheets abertos: só o do topo reage a Esc/Tab.
const sheetStack: string[] = []
let scrollLocks = 0

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function BottomSheet(props: BottomSheetProps) {
  if (!props.open || typeof document === 'undefined') return null
  return createPortal(<SheetPanel {...props} />, document.body)
}

function SheetPanel({
  onClose,
  title,
  description,
  children,
  footer,
  hideTitle,
  className,
}: BottomSheetProps) {
  const id = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  const [dragY, setDragY] = useState(0)
  const dragStart = useRef<number | null>(null)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null
    sheetStack.push(id)
    scrollLocks++
    document.body.style.overflow = 'hidden'

    const panel = panelRef.current
    const first = panel?.querySelector<HTMLElement>('[data-autofocus]') ?? panel
    first?.focus({ preventScroll: true })

    const onKeyDown = (e: KeyboardEvent) => {
      if (sheetStack[sheetStack.length - 1] !== id || !panel) return
      if (e.key === 'Escape') {
        e.preventDefault()
        onCloseRef.current()
        return
      }
      if (e.key !== 'Tab') return
      const nodes = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE))
      if (nodes.length === 0) {
        e.preventDefault()
        return
      }
      const firstNode = nodes[0]!
      const lastNode = nodes[nodes.length - 1]!
      if (
        e.shiftKey &&
        (document.activeElement === firstNode || document.activeElement === panel)
      ) {
        e.preventDefault()
        lastNode.focus()
      } else if (!e.shiftKey && document.activeElement === lastNode) {
        e.preventDefault()
        firstNode.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      const idx = sheetStack.lastIndexOf(id)
      if (idx >= 0) sheetStack.splice(idx, 1)
      scrollLocks = Math.max(0, scrollLocks - 1)
      if (scrollLocks === 0) document.body.style.overflow = ''
      previouslyFocused?.focus?.({ preventScroll: true })
    }
  }, [id])

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div
        className="animate-fade-in absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={() => onClose()}
        aria-hidden
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        tabIndex={-1}
        style={dragY ? { transform: `translateY(${dragY}px)`, transition: 'none' } : undefined}
        className={cn(
          'animate-slide-up sm:animate-scale-in pb-safe border-ink-800 bg-ink-900 relative flex max-h-[90vh] w-full max-w-md flex-col rounded-t-3xl border border-b-0 shadow-2xl transition-transform outline-none sm:max-h-[85vh] sm:rounded-3xl sm:border-b sm:pb-0',
          className,
        )}
      >
        <div
          className="shrink-0 cursor-grab touch-none px-5 pt-3 pb-2 sm:cursor-auto sm:pt-5"
          onTouchStart={(e) => {
            dragStart.current = e.touches[0]?.clientY ?? null
          }}
          onTouchMove={(e) => {
            if (dragStart.current === null) return
            const y = e.touches[0]?.clientY ?? dragStart.current
            setDragY(Math.max(0, y - dragStart.current))
          }}
          onTouchEnd={() => {
            if (dragY > 90) onClose()
            setDragY(0)
            dragStart.current = null
          }}
        >
          <div className="bg-ink-700 mx-auto mb-3 h-1.5 w-10 rounded-full sm:hidden" aria-hidden />
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <h2 id={`${id}-title`} className={cn('text-lg font-bold', hideTitle && 'sr-only')}>
                {title}
              </h2>
              {description && <div className="text-ink-400 mt-0.5 text-sm">{description}</div>}
            </div>
            <button
              type="button"
              onClick={() => onClose()}
              aria-label="Fechar"
              className="text-ink-400 hover:bg-ink-800 hover:text-ink-50 -mt-1 -mr-2 inline-flex size-11 items-center justify-center rounded-xl"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4">
          {children}
        </div>
        {footer && <div className="border-ink-800 shrink-0 border-t px-5 pt-3 pb-4">{footer}</div>}
      </div>
    </div>
  )
}
