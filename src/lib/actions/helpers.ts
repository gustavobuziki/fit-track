import 'server-only'
import { revalidatePath } from 'next/cache'
import type { z } from 'zod'
import { friendlyError, type ActionResult } from '@/lib/domain/errors'

export function ok<T>(data: T): ActionResult<T> {
  return { ok: true, data }
}

export function fail(error: unknown, fallback?: string): { ok: false; error: string } {
  return { ok: false, error: typeof error === 'string' ? error : friendlyError(error, fallback) }
}

/** Valida input com zod e devolve a primeira mensagem de erro. */
export function parseInput<S extends z.ZodType>(
  schema: S,
  input: unknown,
): { ok: true; data: z.infer<S> } | { ok: false; error: string } {
  const parsed = schema.safeParse(input)
  if (parsed.success) return { ok: true, data: parsed.data }
  return { ok: false, error: parsed.error.issues[0]?.message ?? 'Dados inválidos' }
}

export function revalidateApp() {
  revalidatePath('/', 'layout')
}
