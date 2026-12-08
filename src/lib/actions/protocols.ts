'use server'

import { z } from 'zod'
import type { ActionResult } from '@/lib/domain/errors'
import { isValidRepRange, normalizeRepRange } from '@/lib/domain/rep-range'
import { nextDayLabel } from '@/lib/domain/text'
import { requireUser } from '@/lib/supabase/server'
import { fail, ok, parseInput, revalidateApp } from './helpers'

const id = z.string().uuid('Identificador inválido')
const protocolName = z
  .string()
  .trim()
  .min(1, 'Informe um nome')
  .max(60, 'O nome deve ter no máximo 60 caracteres')

// ---------- Protocolos ----------

export async function createProtocol(input: { name: string }): Promise<ActionResult<string>> {
  const parsed = parseInput(z.object({ name: protocolName }), input)
  if (!parsed.ok) return parsed
  const { supabase, user } = await requireUser()

  const { data: protocol, error } = await supabase
    .from('protocols')
    .insert({ name: parsed.data.name })
    .select('id')
    .single()
  if (error) return fail(error)

  const { error: dayError } = await supabase
    .from('workout_days')
    .insert({ protocol_id: protocol.id, label: 'A', position: 0 })
  if (dayError) return fail(dayError)

  const { data: profile } = await supabase
    .from('profiles')
    .select('active_protocol_id')
    .eq('id', user.id)
    .single()
  if (profile && !profile.active_protocol_id) {
    await supabase.from('profiles').update({ active_protocol_id: protocol.id }).eq('id', user.id)
  }

  revalidateApp()
  return ok(protocol.id)
}

export async function renameProtocol(input: { id: string; name: string }): Promise<ActionResult> {
  const parsed = parseInput(z.object({ id, name: protocolName }), input)
  if (!parsed.ok) return parsed
  const { supabase } = await requireUser()
  const { error } = await supabase
    .from('protocols')
    .update({ name: parsed.data.name })
    .eq('id', parsed.data.id)
  if (error) return fail(error)
  revalidateApp()
  return ok(undefined)
}

export async function setActiveProtocol(input: { id: string }): Promise<ActionResult> {
  const parsed = parseInput(z.object({ id }), input)
  if (!parsed.ok) return parsed
  const { supabase, user } = await requireUser()

  // RLS: só encontra protocolos do próprio usuário.
  const { data: protocol } = await supabase
    .from('protocols')
    .select('id')
    .eq('id', parsed.data.id)
    .maybeSingle()
  if (!protocol) return fail('Protocolo não encontrado.')

  // Usar um protocolo arquivado o desarquiva.
  const { error: statusError } = await supabase
    .from('protocols')
    .update({ status: 'ativo' })
    .eq('id', parsed.data.id)
    .eq('status', 'arquivado')
  if (statusError) return fail(statusError)

  const { error } = await supabase
    .from('profiles')
    .update({ active_protocol_id: parsed.data.id })
    .eq('id', user.id)
  if (error) return fail(error)
  revalidateApp()
  return ok(undefined)
}

export async function setProtocolArchived(input: {
  id: string
  archived: boolean
}): Promise<ActionResult> {
  const parsed = parseInput(z.object({ id, archived: z.boolean() }), input)
  if (!parsed.ok) return parsed
  const { supabase, user } = await requireUser()

  const { error } = await supabase
    .from('protocols')
    .update({ status: parsed.data.archived ? 'arquivado' : 'ativo' })
    .eq('id', parsed.data.id)
  if (error) return fail(error)

  if (parsed.data.archived) {
    const { error: profileError } = await supabase
      .from('profiles')
      .update({ active_protocol_id: null })
      .eq('id', user.id)
      .eq('active_protocol_id', parsed.data.id)
    if (profileError) return fail(profileError)
  }
  revalidateApp()
  return ok(undefined)
}

// ---------- Dias ----------

const dayLabel = z
  .string()
  .trim()
  .min(1, 'Informe a letra do treino')
  .max(10, 'Use no máximo 10 caracteres')
const dayName = z.string().trim().max(40, 'O nome deve ter no máximo 40 caracteres')

export async function addWorkoutDay(input: { protocolId: string }): Promise<ActionResult<string>> {
  const parsed = parseInput(z.object({ protocolId: id }), input)
  if (!parsed.ok) return parsed
  const { supabase } = await requireUser()

  const { data: days, error: listError } = await supabase
    .from('workout_days')
    .select('label, position')
    .eq('protocol_id', parsed.data.protocolId)
  if (listError) return fail(listError)

  const position = days.reduce((max, d) => Math.max(max, d.position + 1), 0)
  const label = nextDayLabel(days.map((d) => d.label))
  const { data, error } = await supabase
    .from('workout_days')
    .insert({ protocol_id: parsed.data.protocolId, label, position })
    .select('id')
    .single()
  if (error) return fail(error)
  revalidateApp()
  return ok(data.id)
}

export async function updateWorkoutDay(input: {
  id: string
  label: string
  name: string
}): Promise<ActionResult> {
  const parsed = parseInput(z.object({ id, label: dayLabel, name: dayName }), input)
  if (!parsed.ok) return parsed
  const { supabase } = await requireUser()
  const { error } = await supabase
    .from('workout_days')
    .update({ label: parsed.data.label.toUpperCase(), name: parsed.data.name || null })
    .eq('id', parsed.data.id)
  if (error) return fail(error)
  revalidateApp()
  return ok(undefined)
}

export async function moveWorkoutDay(input: {
  protocolId: string
  dayId: string
  direction: -1 | 1
}): Promise<ActionResult> {
  const parsed = parseInput(
    z.object({ protocolId: id, dayId: id, direction: z.union([z.literal(-1), z.literal(1)]) }),
    input,
  )
  if (!parsed.ok) return parsed
  const { supabase } = await requireUser()
  const { protocolId, dayId, direction } = parsed.data

  const { data: days, error } = await supabase
    .from('workout_days')
    .select('id')
    .eq('protocol_id', protocolId)
    .order('position')
  if (error) return fail(error)

  const ids = days.map((d) => d.id)
  const from = ids.indexOf(dayId)
  const to = from + direction
  if (from < 0 || to < 0 || to >= ids.length) return ok(undefined)
  ;[ids[from], ids[to]] = [ids[to]!, ids[from]!]

  const { error: rpcError } = await supabase.rpc('reorder_workout_days', {
    p_protocol_id: protocolId,
    p_day_ids: ids,
  })
  if (rpcError) return fail(rpcError)
  revalidateApp()
  return ok(undefined)
}

export async function deleteWorkoutDay(input: { id: string }): Promise<ActionResult> {
  const parsed = parseInput(z.object({ id }), input)
  if (!parsed.ok) return parsed
  const { supabase } = await requireUser()
  const { error } = await supabase.from('workout_days').delete().eq('id', parsed.data.id)
  if (error) return fail(error)
  revalidateApp()
  return ok(undefined)
}

// ---------- Itens ----------

const itemConfig = z.object({
  sets: z.number().int().min(1, 'Mínimo de 1 série').max(20, 'Máximo de 20 séries'),
  repRange: z
    .string()
    .transform(normalizeRepRange)
    .refine(isValidRepRange, 'Use um número ("10") ou uma faixa ("8-12")'),
  restSeconds: z.number().int().min(0).max(900).nullable(),
  notes: z.string().trim().max(200, 'Notas com no máximo 200 caracteres'),
})

export type ItemConfigInput = z.input<typeof itemConfig>

export async function addWorkoutItem(
  input: { dayId: string; exerciseId: string } & ItemConfigInput,
): Promise<ActionResult> {
  const parsed = parseInput(itemConfig.extend({ dayId: id, exerciseId: id }), input)
  if (!parsed.ok) return parsed
  const { supabase } = await requireUser()
  const { dayId, exerciseId, sets, repRange, restSeconds, notes } = parsed.data

  const { data: items, error: listError } = await supabase
    .from('workout_items')
    .select('exercise_id, position')
    .eq('workout_day_id', dayId)
  if (listError) return fail(listError)
  if (items.some((i) => i.exercise_id === exerciseId)) {
    return fail('Este exercício já está neste treino.')
  }

  const position = items.reduce((max, i) => Math.max(max, i.position + 1), 0)
  const { error } = await supabase.from('workout_items').insert({
    workout_day_id: dayId,
    exercise_id: exerciseId,
    position,
    sets,
    rep_range: repRange,
    rest_seconds: restSeconds,
    notes: notes || null,
  })
  if (error) return fail(error)
  revalidateApp()
  return ok(undefined)
}

export async function updateWorkoutItem(
  input: { id: string } & ItemConfigInput,
): Promise<ActionResult> {
  const parsed = parseInput(itemConfig.extend({ id }), input)
  if (!parsed.ok) return parsed
  const { supabase } = await requireUser()
  const { error } = await supabase
    .from('workout_items')
    .update({
      sets: parsed.data.sets,
      rep_range: parsed.data.repRange,
      rest_seconds: parsed.data.restSeconds,
      notes: parsed.data.notes || null,
    })
    .eq('id', parsed.data.id)
  if (error) return fail(error)
  revalidateApp()
  return ok(undefined)
}

export async function moveWorkoutItem(input: {
  dayId: string
  itemId: string
  direction: -1 | 1
}): Promise<ActionResult> {
  const parsed = parseInput(
    z.object({ dayId: id, itemId: id, direction: z.union([z.literal(-1), z.literal(1)]) }),
    input,
  )
  if (!parsed.ok) return parsed
  const { supabase } = await requireUser()
  const { dayId, itemId, direction } = parsed.data

  const { data: items, error } = await supabase
    .from('workout_items')
    .select('id')
    .eq('workout_day_id', dayId)
    .order('position')
  if (error) return fail(error)

  const ids = items.map((i) => i.id)
  const from = ids.indexOf(itemId)
  const to = from + direction
  if (from < 0 || to < 0 || to >= ids.length) return ok(undefined)
  ;[ids[from], ids[to]] = [ids[to]!, ids[from]!]

  const { error: rpcError } = await supabase.rpc('reorder_workout_items', {
    p_day_id: dayId,
    p_item_ids: ids,
  })
  if (rpcError) return fail(rpcError)
  revalidateApp()
  return ok(undefined)
}

export async function deleteWorkoutItem(input: { id: string }): Promise<ActionResult> {
  const parsed = parseInput(z.object({ id }), input)
  if (!parsed.ok) return parsed
  const { supabase } = await requireUser()
  const { error } = await supabase.from('workout_items').delete().eq('id', parsed.data.id)
  if (error) return fail(error)
  revalidateApp()
  return ok(undefined)
}
