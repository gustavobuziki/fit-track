'use server'

import { z } from 'zod'
import type { ActionResult } from '@/lib/domain/errors'
import { countRegisteredSets, totalVolume } from '@/lib/domain/volume'
import { requireUser } from '@/lib/supabase/server'
import { fail, ok, parseInput, revalidateApp } from './helpers'

export async function startSession(input: { workoutDayId: string }): Promise<ActionResult<string>> {
  const parsed = parseInput(z.object({ workoutDayId: z.string().uuid() }), input)
  if (!parsed.ok) return parsed
  const { supabase } = await requireUser()
  const { data, error } = await supabase.rpc('start_session', {
    p_workout_day_id: parsed.data.workoutDayId,
  })
  if (error) return fail(error)
  revalidateApp()
  return ok(data.id)
}

export async function deleteSession(input: { id: string }): Promise<ActionResult> {
  const parsed = parseInput(z.object({ id: z.string().uuid() }), input)
  if (!parsed.ok) return parsed
  const { supabase } = await requireUser()
  const { error } = await supabase.from('sessions').delete().eq('id', parsed.data.id)
  if (error) return fail(error)
  revalidateApp()
  return ok(undefined)
}

export type SessionSummary = {
  id: string
  label: string
  startedAt: string
  endedAt: string | null
  setCount: number
  volume: number
}

const HISTORY_PAGE_SIZE = 20

export async function fetchSessionsPage(input: {
  offset: number
}): Promise<ActionResult<{ items: SessionSummary[]; hasMore: boolean }>> {
  const parsed = parseInput(z.object({ offset: z.number().int().min(0) }), input)
  if (!parsed.ok) return parsed
  const { supabase } = await requireUser()
  const { offset } = parsed.data

  const { data, error } = await supabase
    .from('sessions')
    .select('id, workout_day_label, started_at, ended_at, set_logs(weight, reps, duration_seconds)')
    .eq('status', 'concluida')
    .order('started_at', { ascending: false })
    .range(offset, offset + HISTORY_PAGE_SIZE - 1)
  if (error) return fail(error)

  const items = data.map((s) => ({
    id: s.id,
    label: s.workout_day_label,
    startedAt: s.started_at,
    endedAt: s.ended_at,
    setCount: countRegisteredSets(s.set_logs),
    volume: totalVolume(s.set_logs),
  }))
  return ok({ items, hasMore: items.length === HISTORY_PAGE_SIZE })
}
