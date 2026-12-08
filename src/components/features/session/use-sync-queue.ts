'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export type PendingOp =
  | {
      kind: 'upsert'
      key: string
      exerciseId: string
      setNumber: number
      weight: number | null
      reps: number | null
      durationSeconds: number | null
      loggedAt: string
    }
  | { kind: 'delete'; key: string; exerciseId: string; setNumber: number }

export type SyncStatus = 'idle' | 'saving' | 'saved' | 'offline'

const RETRY_MS = 10_000
const DEBOUNCE_MS = 500

export function pendingStorageKey(sessionId: string) {
  return `fittrack:pending:${sessionId}`
}

export function readPending(sessionId: string): PendingOp[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(pendingStorageKey(sessionId))
    const parsed: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? (parsed as PendingOp[]) : []
  } catch {
    return []
  }
}

export function clearPending(sessionId: string) {
  try {
    window.localStorage.removeItem(pendingStorageKey(sessionId))
  } catch {
    // ignore
  }
}

/** Erros sem código do Postgres/PostgREST são falhas de rede: ficam na fila. */
function isTransient(error: { code?: string; message?: string }): boolean {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true
  if (!error.code) return true
  return /fetch|network|timeout/i.test(error.message ?? '')
}

/**
 * Fila de gravação das séries: cada operação é persistida em localStorage antes de ir
 * para o Supabase. Operações para a mesma série se substituem (última vence).
 * Reenvia ao voltar o evento `online`, a cada 10 s e ao reabrir a sessão.
 */
export function useSyncQueue(sessionId: string, onPermanentError: (message: string) => void) {
  const supabase = useMemo(() => createClient(), [])
  const queueRef = useRef<PendingOp[]>([])
  const flushingRef = useRef(false)
  const debounceRef = useRef<number | null>(null)
  const errorRef = useRef(onPermanentError)
  const [pendingCount, setPendingCount] = useState(0)
  const [status, setStatus] = useState<SyncStatus>('idle')

  useEffect(() => {
    errorRef.current = onPermanentError
  }, [onPermanentError])

  const persist = useCallback(() => {
    try {
      if (queueRef.current.length) {
        window.localStorage.setItem(pendingStorageKey(sessionId), JSON.stringify(queueRef.current))
      } else {
        window.localStorage.removeItem(pendingStorageKey(sessionId))
      }
    } catch {
      // armazenamento cheio/indisponível: segue só em memória
    }
    setPendingCount(queueRef.current.length)
  }, [sessionId])

  const execute = useCallback(
    async (op: PendingOp) => {
      if (op.kind === 'upsert') {
        return supabase.from('set_logs').upsert(
          {
            session_id: sessionId,
            exercise_id: op.exerciseId,
            set_number: op.setNumber,
            weight: op.weight,
            reps: op.reps,
            duration_seconds: op.durationSeconds,
            logged_at: op.loggedAt,
          },
          { onConflict: 'session_id,exercise_id,set_number' },
        )
      }
      return supabase
        .from('set_logs')
        .delete()
        .eq('session_id', sessionId)
        .eq('exercise_id', op.exerciseId)
        .eq('set_number', op.setNumber)
    },
    [supabase, sessionId],
  )

  const flush = useCallback(async () => {
    if (debounceRef.current) {
      window.clearTimeout(debounceRef.current)
      debounceRef.current = null
    }
    if (flushingRef.current || queueRef.current.length === 0) return
    flushingRef.current = true
    setStatus('saving')
    try {
      while (queueRef.current.length > 0) {
        const op = queueRef.current[0]!
        let error: { code?: string; message?: string } | null = null
        try {
          const res = await execute(op)
          error = res.error
        } catch (e) {
          error = { message: e instanceof Error ? e.message : 'network' }
        }
        if (error && isTransient(error)) {
          setStatus('offline')
          return
        }
        if (error) errorRef.current('Não foi possível salvar uma série. Confira os valores.')
        // A operação pode ter sido substituída enquanto estava em voo; remove só ela.
        queueRef.current = queueRef.current.filter((o) => o !== op)
        persist()
      }
      setStatus('saved')
    } finally {
      flushingRef.current = false
    }
  }, [execute, persist])

  const enqueue = useCallback(
    (op: PendingOp, { debounce = false } = {}) => {
      queueRef.current = [...queueRef.current.filter((o) => o.key !== op.key), op]
      persist()
      if (debounceRef.current) window.clearTimeout(debounceRef.current)
      if (debounce) {
        setStatus('saving')
        debounceRef.current = window.setTimeout(() => void flush(), DEBOUNCE_MS)
      } else {
        void flush()
      }
    },
    [flush, persist],
  )

  /** Descarta tudo que está pendente (usado ao descartar o treino). */
  const reset = useCallback(() => {
    queueRef.current = []
    persist()
    setStatus('idle')
  }, [persist])

  // Carrega a fila salva e tenta reenviar ao abrir a sessão.
  useEffect(() => {
    queueRef.current = readPending(sessionId)
    setPendingCount(queueRef.current.length)
    if (queueRef.current.length) void flush()
  }, [sessionId, flush])

  useEffect(() => {
    const onOnline = () => void flush()
    const onOffline = () => {
      if (queueRef.current.length) setStatus('offline')
    }
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    const interval = window.setInterval(() => {
      if (queueRef.current.length) void flush()
    }, RETRY_MS)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
      window.clearInterval(interval)
    }
  }, [flush])

  // "Salvo" some depois de alguns segundos.
  useEffect(() => {
    if (status !== 'saved') return
    const t = window.setTimeout(() => setStatus((s) => (s === 'saved' ? 'idle' : s)), 2500)
    return () => window.clearTimeout(t)
  }, [status])

  const hasPending = useCallback(() => queueRef.current.length > 0, [])

  return { enqueue, flush, reset, hasPending, pendingCount, status }
}
