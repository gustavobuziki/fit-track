'use server'

import { z } from 'zod'
import type { ActionResult } from '@/lib/domain/errors'
import { requireUser } from '@/lib/supabase/server'
import { fail, ok, parseInput, revalidateApp } from './helpers'

export async function updateProfileName(input: { name: string }): Promise<ActionResult> {
  const parsed = parseInput(
    z.object({
      name: z
        .string()
        .trim()
        .min(1, 'Informe seu nome')
        .max(80, 'O nome deve ter no máximo 80 caracteres'),
    }),
    input,
  )
  if (!parsed.ok) return parsed
  const { supabase, user } = await requireUser()
  const { error } = await supabase
    .from('profiles')
    .update({ name: parsed.data.name })
    .eq('id', user.id)
  if (error) return fail(error)
  revalidateApp()
  return ok(undefined)
}
