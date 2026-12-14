'use client'

import { ChevronRight, Plus, Search, Trash2 } from 'lucide-react'
import { useMemo, useState, useTransition } from 'react'
import { Button } from '@/components/ui/Button'
import { ConfirmSheet } from '@/components/ui/ConfirmSheet'
import { MuscleGroupBadge } from '@/components/ui/MuscleGroupBadge'
import { MuscleGroupTag } from '@/components/ui/MuscleGroupTag'
import { TextField } from '@/components/ui/TextField'
import { useToast } from '@/components/ui/Toast'
import { createExercise, deleteExercise } from '@/lib/actions/exercises'
import type { ExerciseOption } from '@/lib/domain/exercise'
import {
  EQUIPMENTS,
  MUSCLE_GROUPS,
  TRACKING_TYPES,
  equipmentLabel,
  type Equipment,
  type MuscleGroup,
  type TrackingType,
} from '@/lib/domain/labels'
import { matchesSearch } from '@/lib/domain/text'
import { cn } from '@/lib/utils'

type ExercisePickerProps = {
  exercises: ExerciseOption[]
  onPick: (exercise: ExerciseOption) => void
  /** Exercícios que não podem ser escolhidos (ex.: já estão no treino). */
  disabledIds?: ReadonlySet<string>
  disabledReason?: string
  allowDelete?: boolean
}

export function ExercisePicker({
  exercises: initial,
  onPick,
  disabledIds,
  disabledReason = 'Já está no treino',
  allowDelete = false,
}: ExercisePickerProps) {
  const [exercises, setExercises] = useState(initial)
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState<MuscleGroup | null>(null)
  const [creating, setCreating] = useState(false)
  const [toDelete, setToDelete] = useState<ExerciseOption | null>(null)
  const toast = useToast()

  const filtered = useMemo(
    () =>
      exercises.filter((e) => (!group || e.muscle_group === group) && matchesSearch(e.name, query)),
    [exercises, group, query],
  )

  const sections = useMemo(() => {
    const custom = filtered.filter((e) => e.is_custom)
    const result: { title: string; items: ExerciseOption[] }[] = []
    if (custom.length) result.push({ title: 'Meus exercícios', items: custom })
    for (const g of MUSCLE_GROUPS) {
      const items = filtered.filter((e) => !e.is_custom && e.muscle_group === g.value)
      if (items.length) result.push({ title: g.label, items })
    }
    return result
  }, [filtered])

  if (creating) {
    return (
      <CreateExerciseForm
        initialName={query}
        initialGroup={group}
        onCancel={() => setCreating(false)}
        onCreated={(ex) => {
          setExercises((list) => [...list, ex])
          setCreating(false)
          toast('Exercício criado')
          onPick(ex)
        }}
      />
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <TextField
        label="Buscar exercício"
        icon={Search}
        type="search"
        placeholder="Ex.: supino, agachamento"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        autoComplete="off"
        data-autofocus
      />
      <div
        className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1"
        role="group"
        aria-label="Filtrar por grupo muscular"
      >
        <MuscleGroupBadge label="Todos" selected={group === null} onClick={() => setGroup(null)} />
        {MUSCLE_GROUPS.map((g) => (
          <MuscleGroupBadge
            key={g.value}
            label={g.label}
            selected={group === g.value}
            onClick={() => setGroup(group === g.value ? null : g.value)}
          />
        ))}
      </div>

      {sections.length === 0 ? (
        <div className="border-ink-700 rounded-2xl border border-dashed px-4 py-8 text-center">
          <p className="text-ink-400 text-sm">Nenhum exercício encontrado.</p>
        </div>
      ) : (
        sections.map((section) => (
          <section key={section.title} aria-label={section.title}>
            <h3 className="text-ink-500 mb-1.5 px-1 text-xs font-semibold tracking-wide uppercase">
              {section.title}
            </h3>
            <ul className="border-ink-800 bg-ink-900 overflow-hidden rounded-2xl border">
              {section.items.map((ex) => {
                const disabled = disabledIds?.has(ex.id) ?? false
                return (
                  <li
                    key={ex.id}
                    className="border-ink-800 flex items-center border-b last:border-0"
                  >
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => onPick(ex)}
                      className="hover:bg-ink-800/60 flex min-h-14 flex-1 items-center gap-3 px-4 py-2 text-left transition disabled:opacity-40"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="truncate font-medium">{ex.name}</span>
                          {ex.is_custom && (
                            <span className="bg-accent-500/15 text-accent-400 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase">
                              Meu
                            </span>
                          )}
                        </span>
                        <span className="text-ink-400 mt-0.5 flex items-center gap-2 text-xs">
                          <MuscleGroupTag group={ex.muscle_group} />
                          {disabled ? disabledReason : equipmentLabel(ex.equipment)}
                        </span>
                      </span>
                      <ChevronRight className="text-ink-600 size-4" aria-hidden />
                    </button>
                    {allowDelete && ex.is_custom && (
                      <button
                        type="button"
                        aria-label={`Excluir ${ex.name}`}
                        onClick={() => setToDelete(ex)}
                        className="text-ink-500 hover:bg-ink-800 mr-1 inline-flex size-11 items-center justify-center rounded-xl hover:text-red-400"
                      >
                        <Trash2 className="size-4" aria-hidden />
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
        ))
      )}

     
      <div className="border-ink-800 bg-ink-900 sticky -bottom-4 rounded-b-2xl z-10 -mx-5 -mb-4 border-t px-5 pt-3 pb-4">
        <Button variant="secondary" fullWidth onClick={() => setCreating(true)}>
          <Plus className="size-4" aria-hidden />
          Criar exercício personalizado
        </Button>
      </div>

      <ConfirmSheet
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        title="Excluir exercício?"
        description={toDelete ? `"${toDelete.name}" será removido da sua lista.` : undefined}
        confirmLabel="Excluir"
        destructive
        onConfirm={async () => {
          if (!toDelete) return
          const res = await deleteExercise({ id: toDelete.id })
          if (!res.ok) {
            toast(res.error, 'error')
          } else {
            setExercises((list) => list.filter((e) => e.id !== toDelete.id))
            toast('Exercício excluído')
          }
          setToDelete(null)
        }}
      />
    </div>
  )
}

function ChoiceGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (v: T) => void
}) {
  return (
    <fieldset>
      <legend className="text-ink-300 mb-1.5 text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={o.value === value}
            onClick={() => onChange(o.value)}
            className={cn(
              'min-h-11 rounded-xl border px-3.5 text-sm font-medium transition active:scale-95',
              o.value === value
                ? 'border-primary-500 bg-primary-600 text-white'
                : 'border-ink-700 bg-ink-800 text-ink-300',
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

function CreateExerciseForm({
  initialName,
  initialGroup,
  onCancel,
  onCreated,
}: {
  initialName: string
  initialGroup: MuscleGroup | null
  onCancel: () => void
  onCreated: (ex: ExerciseOption) => void
}) {
  const [name, setName] = useState(initialName.trim())
  const [muscleGroup, setMuscleGroup] = useState<MuscleGroup>(initialGroup ?? 'peito')
  const [equipment, setEquipment] = useState<Equipment>('maquina')
  const [trackingType, setTrackingType] = useState<TrackingType>('carga_reps')
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        setError(null)
        startTransition(async () => {
          const res = await createExercise({ name, muscleGroup, equipment, trackingType })
          if (res.ok) onCreated(res.data)
          else setError(res.error)
        })
      }}
    >
      <TextField
        label="Nome do exercício"
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={80}
        error={error ?? undefined}
        data-autofocus
      />
      <ChoiceGroup
        label="Grupo muscular"
        options={MUSCLE_GROUPS}
        value={muscleGroup}
        onChange={setMuscleGroup}
      />
      <ChoiceGroup
        label="Equipamento"
        options={EQUIPMENTS}
        value={equipment}
        onChange={setEquipment}
      />
      <ChoiceGroup
        label="Tipo de registro"
        options={TRACKING_TYPES}
        value={trackingType}
        onChange={setTrackingType}
      />
      <div className="flex gap-2 pt-1">
        <Button variant="ghost" onClick={onCancel} disabled={pending}>
          Voltar
        </Button>
        <Button type="submit" fullWidth loading={pending} className="flex-1">
          Criar e usar
        </Button>
      </div>
    </form>
  )
}
