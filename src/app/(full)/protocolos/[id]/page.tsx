import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ProtocolEditor, type EditorDay } from '@/components/features/protocol/ProtocolEditor'
import { EXERCISE_COLUMNS, toExerciseOptions } from '@/lib/domain/exercise'
import { requireUser } from '@/lib/supabase/server'

export const metadata: Metadata = { title: 'Editor de protocolo' }

export default async function ProtocolEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()
  const { supabase, user } = await requireUser()

  const [
    { data: protocol, error },
    { data: days, error: daysError },
    { data: exercises },
    { data: profile },
  ] = await Promise.all([
    supabase.from('protocols').select('id, name, status').eq('id', id).maybeSingle(),
    supabase
      .from('workout_days')
      .select(
        'id, label, name, position, workout_items(id, position, sets, rep_range, rest_seconds, notes, exercises(id, name, muscle_group, tracking_type))',
      )
      .eq('protocol_id', id)
      .order('position')
      .order('position', { referencedTable: 'workout_items' }),
    supabase.from('exercises').select(EXERCISE_COLUMNS),
    supabase.from('profiles').select('active_protocol_id').eq('id', user.id).single(),
  ])
  if (error || daysError) throw error ?? daysError
  if (!protocol) notFound()

  const editorDays: EditorDay[] = (days ?? []).map((d) => ({
    id: d.id,
    label: d.label,
    name: d.name,
    position: d.position,
    items: d.workout_items.flatMap((i) =>
      i.exercises
        ? [
            {
              id: i.id,
              position: i.position,
              sets: i.sets,
              rep_range: i.rep_range,
              rest_seconds: i.rest_seconds,
              notes: i.notes,
              exercise: i.exercises,
            },
          ]
        : [],
    ),
  }))

  return (
    <ProtocolEditor
      protocol={protocol}
      isActive={profile?.active_protocol_id === protocol.id}
      days={editorDays}
      exercises={toExerciseOptions(exercises ?? [])}
    />
  )
}
