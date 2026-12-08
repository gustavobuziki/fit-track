'use server'

import { z } from 'zod'
import type { ActionResult } from '@/lib/domain/errors'
import type { ExerciseOption } from '@/lib/domain/exercise'
import { EQUIPMENT_VALUES, MUSCLE_GROUP_VALUES, TRACKING_VALUES } from '@/lib/domain/labels'
import { requireUser } from '@/lib/supabase/server'
import { fail, ok, parseInput, revalidateApp } from './helpers'

const createSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'O nome deve ter pelo menos 2 caracteres')
    .max(80, 'O nome deve ter no máximo 80 caracteres'),
  muscleGroup: z.enum(MUSCLE_GROUP_VALUES, { message: 'Escolha o grupo muscular' }),
  equipment: z.enum(EQUIPMENT_VALUES, { message: 'Escolha o equipamento' }),
  trackingType: z.enum(TRACKING_VALUES, { message: 'Escolha o tipo de registro' }),
})

export async function createExercise(
  input: z.input<typeof createSchema>,
): Promise<ActionResult<ExerciseOption>> {
  const parsed = parseInput(createSchema, input)
  if (!parsed.ok) return parsed
  const { supabase, user } = await requireUser()

  const { data, error } = await supabase
    .from('exercises')
    .insert({
      name: parsed.data.name,
      muscle_group: parsed.data.muscleGroup,
      equipment: parsed.data.equipment,
      tracking_type: parsed.data.trackingType,
      owner_id: user.id,
    })
    .select('id, name, muscle_group, equipment, tracking_type, owner_id')
    .single()
  if (error) {
    if (error.code === '23505') return fail('Você já tem um exercício com esse nome.')
    return fail(error)
  }
  revalidateApp()
  return ok({ ...data, is_custom: true })
}

export async function deleteExercise(input: { id: string }): Promise<ActionResult> {
  const parsed = parseInput(z.object({ id: z.string().uuid() }), input)
  if (!parsed.ok) return parsed
  const { supabase } = await requireUser()
  const { error, count } = await supabase
    .from('exercises')
    .delete({ count: 'exact' })
    .eq('id', parsed.data.id)
  if (error) {
    if (error.code === '23503') {
      return fail(
        'Este exercício está em um protocolo ou em treinos registrados e não pode ser excluído.',
      )
    }
    return fail(error)
  }
  if (!count) return fail('Só é possível excluir exercícios criados por você.')
  revalidateApp()
  return ok(undefined)
}
