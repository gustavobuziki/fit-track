'use client'

import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Dumbbell,
  MoreHorizontal,
  MoreVertical,
  Pencil,
  Plus,
  Star,
  Trash2,
} from 'lucide-react'
import Link from 'next/link'
import { useEffect, useMemo, useState, useTransition } from 'react'
import { BottomSheet } from '@/components/ui/BottomSheet'
import { Button } from '@/components/ui/Button'
import { ConfirmSheet } from '@/components/ui/ConfirmSheet'
import { EmptyState } from '@/components/ui/EmptyState'
import { Header, IconButton } from '@/components/ui/Header'
import { MuscleGroupTag } from '@/components/ui/MuscleGroupTag'
import { TextField } from '@/components/ui/TextField'
import { useToast } from '@/components/ui/Toast'
import {
  addWorkoutDay,
  addWorkoutItem,
  deleteWorkoutDay,
  deleteWorkoutItem,
  moveWorkoutDay,
  moveWorkoutItem,
  renameProtocol,
  setActiveProtocol,
  setProtocolArchived,
  updateWorkoutDay,
  updateWorkoutItem,
} from '@/lib/actions/protocols'
import type { ActionResult } from '@/lib/domain/errors'
import type { ExerciseOption } from '@/lib/domain/exercise'
import type { MuscleGroup, TrackingType } from '@/lib/domain/labels'
import { formatPrescriptionShort } from '@/lib/domain/rep-range'
import { cn } from '@/lib/utils'
import { ExercisePicker } from './ExercisePicker'
import { ItemConfigForm } from './ItemConfigForm'

export type EditorItem = {
  id: string
  position: number
  sets: number
  rep_range: string
  rest_seconds: number | null
  notes: string | null
  exercise: { id: string; name: string; muscle_group: MuscleGroup; tracking_type: TrackingType }
}

export type EditorDay = {
  id: string
  label: string
  name: string | null
  position: number
  items: EditorItem[]
}

type ProtocolEditorProps = {
  protocol: { id: string; name: string; status: 'ativo' | 'arquivado' }
  isActive: boolean
  days: EditorDay[]
  exercises: ExerciseOption[]
}

type Sheet =
  | { kind: 'rename' }
  | { kind: 'menu' }
  | { kind: 'archive' }
  | { kind: 'day-menu' }
  | { kind: 'day-edit' }
  | { kind: 'day-delete' }
  | { kind: 'add' }
  | { kind: 'edit-item'; item: EditorItem }
  | { kind: 'delete-item'; item: EditorItem }

export function ProtocolEditor({ protocol, isActive, days, exercises }: ProtocolEditorProps) {
  const toast = useToast()
  const [selectedId, setSelectedId] = useState<string | null>(days[0]?.id ?? null)
  const [sheet, setSheet] = useState<Sheet | null>(null)
  const [pending, startTransition] = useTransition()
  const [savedAt, setSavedAt] = useState<number | null>(null)

  const selected = days.find((d) => d.id === selectedId) ?? days[0] ?? null
  const selectedIndex = selected ? days.indexOf(selected) : -1
  const close = () => setSheet(null)

  useEffect(() => {
    if (!savedAt) return
    const t = window.setTimeout(() => setSavedAt(null), 2000)
    return () => window.clearTimeout(t)
  }, [savedAt])

  /** Executa uma server action com feedback discreto. */
  function run<T>(action: () => Promise<ActionResult<T>>, onSuccess?: (data: T) => void) {
    startTransition(async () => {
      const res = await action()
      if (!res.ok) {
        toast(res.error, 'error')
        return
      }
      setSavedAt(Date.now())
      onSuccess?.(res.data)
    })
  }

  const status = pending
    ? 'Salvando…'
    : savedAt
      ? 'Salvo'
      : isActive
        ? 'Em uso'
        : protocol.status === 'arquivado'
          ? 'Arquivado'
          : null

  return (
    <div className="flex min-h-dvh flex-col">
      <Header
        left={
          <Link
            href="/protocolos"
            aria-label="Voltar para protocolos"
            className="text-ink-300 hover:bg-ink-800 inline-flex size-11 items-center justify-center rounded-xl"
          >
            <ArrowLeft className="size-5" aria-hidden />
          </Link>
        }
        title={
          <button
            type="button"
            onClick={() => setSheet({ kind: 'rename' })}
            className="flex max-w-full items-center gap-1.5 text-left"
            aria-label={`Renomear protocolo ${protocol.name}`}
          >
            <span className="truncate text-lg font-bold">{protocol.name}</span>
            <Pencil className="text-ink-500 size-3.5 shrink-0" aria-hidden />
          </button>
        }
        subtitle={
          status && (
            <span
              aria-live="polite"
              className={cn(isActive && !pending && !savedAt && 'text-primary-400')}
            >
              {status}
            </span>
          )
        }
        right={
          <IconButton label="Mais opções" onClick={() => setSheet({ kind: 'menu' })}>
            <MoreVertical className="size-5" aria-hidden />
          </IconButton>
        }
      />

      {/* Tabs dos dias */}
      <div className="border-ink-800/60 bg-ink-950/90 sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-20 border-b backdrop-blur-xl">
        <div
          className="mx-auto flex max-w-md items-center gap-2 overflow-x-auto px-4 py-3"
          role="tablist"
          aria-label="Treinos do protocolo"
        >
          {days.map((d) => {
            const active = d.id === selected?.id
            return (
              <button
                key={d.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => (active ? setSheet({ kind: 'day-menu' }) : setSelectedId(d.id))}
                onContextMenu={(e) => {
                  e.preventDefault()
                  setSelectedId(d.id)
                  setSheet({ kind: 'day-menu' })
                }}
                className={cn(
                  'flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1 rounded-xl border px-3 text-base font-bold transition active:scale-95',
                  active
                    ? 'border-primary-500 bg-primary-600 shadow-primary-600/20 text-white shadow-lg'
                    : 'border-ink-700 bg-ink-800 text-ink-300',
                )}
              >
                {d.label}
                {active && <MoreHorizontal className="size-4 opacity-80" aria-label="opções" />}
              </button>
            )
          })}
          <button
            type="button"
            aria-label="Adicionar treino"
            disabled={pending}
            onClick={() =>
              run(
                () => addWorkoutDay({ protocolId: protocol.id }),
                (id) => setSelectedId(id),
              )
            }
            className="border-ink-600 text-ink-400 hover:text-ink-50 inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border border-dashed transition active:scale-95"
          >
            <Plus className="size-5" aria-hidden />
          </button>
        </div>
      </div>

      <main className="animate-fade-in mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-32">
        {!selected ? (
          <EmptyState
            icon={Dumbbell}
            title="Nenhum treino"
            description="Adicione o primeiro treino (A) deste protocolo."
            action={
              <Button
                fullWidth
                onClick={() => run(() => addWorkoutDay({ protocolId: protocol.id }), setSelectedId)}
              >
                Adicionar treino
              </Button>
            }
          />
        ) : (
          <>
            <div className="mb-4">
              <h2 className="text-2xl font-extrabold">Treino {selected.label}</h2>
              {selected.name && <p className="text-ink-400">{selected.name}</p>}
            </div>

            {selected.items.length === 0 ? (
              <EmptyState
                icon={Dumbbell}
                title="Treino vazio"
                description="Adicione os exercícios que você faz neste treino."
              />
            ) : (
              <ol className="flex flex-col gap-2">
                {selected.items.map((item, i) => (
                  <li
                    key={item.id}
                    className="animate-fade-in border-ink-800 bg-ink-900 flex items-center gap-2 rounded-2xl border py-2 pr-1 pl-4"
                  >
                    <div className="min-w-0 flex-1 py-1">
                      <p className="truncate font-semibold">{item.exercise.name}</p>
                      <div className="text-ink-400 mt-1 flex items-center gap-2 text-sm">
                        <MuscleGroupTag group={item.exercise.muscle_group} />
                        <span className="tabular">
                          {formatPrescriptionShort({
                            sets: item.sets,
                            rep_range: item.rep_range,
                            rest_seconds: item.rest_seconds,
                            tracking_type: item.exercise.tracking_type,
                          })}
                        </span>
                      </div>
                      {item.notes && (
                        <p className="text-ink-500 mt-1 truncate text-xs">{item.notes}</p>
                      )}
                    </div>
                    <div className="flex flex-col">
                      <IconButton
                        label={`Subir ${item.exercise.name}`}
                        className="size-9"
                        disabled={i === 0 || pending}
                        onClick={() =>
                          run(() =>
                            moveWorkoutItem({ dayId: selected.id, itemId: item.id, direction: -1 }),
                          )
                        }
                      >
                        <ChevronUp className="size-4" aria-hidden />
                      </IconButton>
                      <IconButton
                        label={`Descer ${item.exercise.name}`}
                        className="size-9"
                        disabled={i === selected.items.length - 1 || pending}
                        onClick={() =>
                          run(() =>
                            moveWorkoutItem({ dayId: selected.id, itemId: item.id, direction: 1 }),
                          )
                        }
                      >
                        <ChevronDown className="size-4" aria-hidden />
                      </IconButton>
                    </div>
                    <IconButton
                      label={`Editar ${item.exercise.name}`}
                      onClick={() => setSheet({ kind: 'edit-item', item })}
                    >
                      <Pencil className="size-4" aria-hidden />
                    </IconButton>
                    <IconButton
                      label={`Remover ${item.exercise.name}`}
                      className="hover:text-red-400"
                      onClick={() => setSheet({ kind: 'delete-item', item })}
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </IconButton>
                  </li>
                ))}
              </ol>
            )}
          </>
        )}
      </main>

      {selected && (
        <div className="pb-safe from-ink-950 via-ink-950/95 fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t to-transparent pt-6">
          <div className="mx-auto max-w-md px-4 pb-4">
            <Button size="lg" fullWidth onClick={() => setSheet({ kind: 'add' })}>
              <Plus className="size-5" aria-hidden />
              Adicionar exercício
            </Button>
          </div>
        </div>
      )}

      {/* ---------- Sheets ---------- */}

      <RenameProtocolSheet
        open={sheet?.kind === 'rename'}
        onClose={close}
        initial={protocol.name}
        onSave={(name) =>
          new Promise<string | null>((resolve) => {
            startTransition(async () => {
              const res = await renameProtocol({ id: protocol.id, name })
              if (res.ok) {
                setSavedAt(Date.now())
                close()
              }
              resolve(res.ok ? null : res.error)
            })
          })
        }
      />

      <BottomSheet open={sheet?.kind === 'menu'} onClose={close} title={protocol.name}>
        <div className="flex flex-col gap-2">
          {!isActive && (
            <MenuButton
              icon={Star}
              label="Usar este protocolo"
              onClick={() =>
                run(
                  () => setActiveProtocol({ id: protocol.id }),
                  () => {
                    toast('Protocolo em uso')
                    close()
                  },
                )
              }
            />
          )}
          {protocol.status === 'ativo' ? (
            <MenuButton
              icon={Archive}
              label="Arquivar"
              onClick={() =>
                isActive
                  ? setSheet({ kind: 'archive' })
                  : run(
                      () => setProtocolArchived({ id: protocol.id, archived: true }),
                      () => {
                        toast('Protocolo arquivado')
                        close()
                      },
                    )
              }
            />
          ) : (
            <MenuButton
              icon={ArchiveRestore}
              label="Desarquivar"
              onClick={() =>
                run(
                  () => setProtocolArchived({ id: protocol.id, archived: false }),
                  () => {
                    toast('Protocolo desarquivado')
                    close()
                  },
                )
              }
            />
          )}
        </div>
      </BottomSheet>

      <ConfirmSheet
        open={sheet?.kind === 'archive'}
        onClose={close}
        title="Arquivar protocolo em uso?"
        description="Você ficará sem protocolo em uso até escolher outro. O histórico não é afetado."
        confirmLabel="Arquivar"
        destructive
        onConfirm={async () => {
          const res = await setProtocolArchived({ id: protocol.id, archived: true })
          if (!res.ok) toast(res.error, 'error')
          else toast('Protocolo arquivado')
          close()
        }}
      />

      {selected && (
        <>
          <BottomSheet
            open={sheet?.kind === 'day-menu'}
            onClose={close}
            title={`Treino ${selected.label}`}
            description={selected.name ?? undefined}
          >
            <div className="flex flex-col gap-2">
              <MenuButton
                icon={Pencil}
                label="Renomear"
                onClick={() => setSheet({ kind: 'day-edit' })}
              />
              <MenuButton
                icon={ChevronLeft}
                label="Mover para a esquerda"
                disabled={selectedIndex <= 0 || pending}
                onClick={() =>
                  run(() =>
                    moveWorkoutDay({ protocolId: protocol.id, dayId: selected.id, direction: -1 }),
                  )
                }
              />
              <MenuButton
                icon={ChevronRight}
                label="Mover para a direita"
                disabled={selectedIndex >= days.length - 1 || pending}
                onClick={() =>
                  run(() =>
                    moveWorkoutDay({ protocolId: protocol.id, dayId: selected.id, direction: 1 }),
                  )
                }
              />
              <MenuButton
                icon={Trash2}
                label="Excluir treino"
                destructive
                onClick={() => setSheet({ kind: 'day-delete' })}
              />
            </div>
          </BottomSheet>

          <DayEditSheet
            key={`day-edit-${selected.id}-${sheet?.kind === 'day-edit'}`}
            open={sheet?.kind === 'day-edit'}
            onClose={close}
            day={selected}
            onSave={async (label, name) => {
              const res = await updateWorkoutDay({ id: selected.id, label, name })
              if (!res.ok) return res.error
              setSavedAt(Date.now())
              close()
              return null
            }}
          />

          <ConfirmSheet
            open={sheet?.kind === 'day-delete'}
            onClose={close}
            title={`Excluir Treino ${selected.label}?`}
            description="Os exercícios deste treino serão removidos do protocolo. Treinos já registrados não são afetados."
            confirmLabel="Excluir treino"
            destructive
            onConfirm={async () => {
              const res = await deleteWorkoutDay({ id: selected.id })
              if (!res.ok) toast(res.error, 'error')
              else {
                toast('Treino excluído')
                setSelectedId(days.find((d) => d.id !== selected.id)?.id ?? null)
              }
              close()
            }}
          />

          <AddExerciseSheet
            key={`add-${sheet?.kind === 'add'}`}
            open={sheet?.kind === 'add'}
            onClose={close}
            exercises={exercises}
            usedIds={new Set(selected.items.map((i) => i.exercise.id))}
            onAdd={async (exercise, values) => {
              const res = await addWorkoutItem({
                dayId: selected.id,
                exerciseId: exercise.id,
                ...values,
              })
              if (!res.ok) return res.error
              setSavedAt(Date.now())
              toast(`${exercise.name} adicionado`)
              close()
              return null
            }}
          />
        </>
      )}

      {sheet?.kind === 'edit-item' && (
        <BottomSheet open onClose={close} title="Editar exercício">
          <ItemConfigForm
            exercise={sheet.item.exercise}
            initial={{
              sets: sheet.item.sets,
              repRange: sheet.item.rep_range,
              restSeconds: sheet.item.rest_seconds,
              notes: sheet.item.notes ?? '',
            }}
            submitLabel="Salvar"
            onSubmit={async (values) => {
              const res = await updateWorkoutItem({ id: sheet.item.id, ...values })
              if (!res.ok) return res.error
              setSavedAt(Date.now())
              close()
              return null
            }}
          />
        </BottomSheet>
      )}

      <ConfirmSheet
        open={sheet?.kind === 'delete-item'}
        onClose={close}
        title="Remover exercício?"
        description={
          sheet?.kind === 'delete-item'
            ? `${sheet.item.exercise.name} será removido deste treino.`
            : undefined
        }
        confirmLabel="Remover"
        destructive
        onConfirm={async () => {
          if (sheet?.kind !== 'delete-item') return
          const res = await deleteWorkoutItem({ id: sheet.item.id })
          if (!res.ok) toast(res.error, 'error')
          else setSavedAt(Date.now())
          close()
        }}
      />
    </div>
  )
}

function MenuButton({
  icon: Icon,
  label,
  onClick,
  disabled,
  destructive,
}: {
  icon: typeof Star
  label: string
  onClick: () => void
  disabled?: boolean
  destructive?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'border-ink-800 bg-ink-800/60 hover:bg-ink-800 flex min-h-13 items-center gap-3 rounded-xl border px-4 text-left font-medium transition active:scale-[0.99] disabled:opacity-40',
        destructive && 'text-red-300',
      )}
    >
      <Icon className="size-5 shrink-0" aria-hidden />
      {label}
    </button>
  )
}

function RenameProtocolSheet({
  open,
  onClose,
  initial,
  onSave,
}: {
  open: boolean
  onClose: () => void
  initial: string
  onSave: (name: string) => Promise<string | null>
}) {
  return (
    <BottomSheet open={open} onClose={onClose} title="Renomear protocolo">
      <NameForm initial={initial} label="Nome do protocolo" maxLength={60} onSave={onSave} />
    </BottomSheet>
  )
}

export function NameForm({
  initial,
  label,
  maxLength,
  onSave,
  submitLabel = 'Salvar',
}: {
  initial: string
  label: string
  maxLength: number
  onSave: (name: string) => Promise<string | null>
  submitLabel?: string
}) {
  const [value, setValue] = useState(initial)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault()
        if (!value.trim()) {
          setError('Informe um nome')
          return
        }
        setLoading(true)
        const err = await onSave(value.trim())
        setLoading(false)
        setError(err)
      }}
    >
      <TextField
        label={label}
        value={value}
        onChange={(e) => {
          setValue(e.target.value)
          setError(null)
        }}
        maxLength={maxLength}
        error={error ?? undefined}
        data-autofocus
      />
      <Button type="submit" fullWidth loading={loading}>
        {submitLabel}
      </Button>
    </form>
  )
}

function DayEditSheet({
  open,
  onClose,
  day,
  onSave,
}: {
  open: boolean
  onClose: () => void
  day: EditorDay
  onSave: (label: string, name: string) => Promise<string | null>
}) {
  const [label, setLabel] = useState(day.label)
  const [name, setName] = useState(day.name ?? '')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  return (
    <BottomSheet open={open} onClose={onClose} title="Renomear treino">
      <form
        className="flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault()
          if (!label.trim()) {
            setError('Informe a letra do treino')
            return
          }
          setLoading(true)
          const err = await onSave(label.trim(), name.trim())
          setLoading(false)
          setError(err)
        }}
      >
        <TextField
          label="Letra / rótulo"
          value={label}
          onChange={(e) => setLabel(e.target.value.toUpperCase())}
          maxLength={10}
          error={error ?? undefined}
          autoCapitalize="characters"
          data-autofocus
        />
        <TextField
          label="Nome (opcional)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ex.: Peito e tríceps"
          maxLength={40}
        />
        <Button type="submit" fullWidth loading={loading}>
          Salvar
        </Button>
      </form>
    </BottomSheet>
  )
}

function AddExerciseSheet({
  open,
  onClose,
  exercises,
  usedIds,
  onAdd,
}: {
  open: boolean
  onClose: () => void
  exercises: ExerciseOption[]
  usedIds: ReadonlySet<string>
  onAdd: (
    exercise: ExerciseOption,
    values: { sets: number; repRange: string; restSeconds: number | null; notes: string },
  ) => Promise<string | null>
}) {
  const [chosen, setChosen] = useState<ExerciseOption | null>(null)
  const title = useMemo(() => (chosen ? 'Configurar' : 'Escolher exercício'), [chosen])
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={title}
      description={chosen ? undefined : 'Passo 1 de 2'}
    >
      {chosen ? (
        <ItemConfigForm
          exercise={chosen}
          submitLabel="Adicionar"
          onBack={() => setChosen(null)}
          onSubmit={(values) => onAdd(chosen, values)}
        />
      ) : (
        <ExercisePicker
          exercises={exercises}
          disabledIds={usedIds}
          onPick={setChosen}
          allowDelete
        />
      )}
    </BottomSheet>
  )
}
