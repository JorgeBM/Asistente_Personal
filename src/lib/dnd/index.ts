import {
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  pointerWithin,
  closestCenter,
  useSensor,
  useSensors,
  type CollisionDetection,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import type { Task, TimeBlock } from '@/lib/supabase/types'

/** Datos adjuntos a cada elemento arrastrable. */
export type DragData =
  { type: 'task'; task: Task } | { type: 'block'; block: TimeBlock; title: string; durationMinutes: number }

/** Datos de cada zona de destino. */
export type DropData =
  | { type: 'calendar-day'; day: string }
  | { type: 'month-day'; day: string }
  | { type: 'today-list'; day: string }

/** Sensores de CLAUDE.md §5.6 */
export function useAppSensors() {
  return useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
}

/**
 * 1) Columnas del calendario bajo el puntero (hora exacta).
 * 2) Tarea de la lista bajo el puntero (reordenar).
 * 3) Dentro de la lista pero entre filas → la tarea más cercana.
 * 4) Fuera de cualquier zona → nada (no reordena por accidente).
 */
export const collisionDetection: CollisionDetection = (args) => {
  const within = pointerWithin(args)
  const typeOf = (c: (typeof within)[number]) => c.data?.droppableContainer.data.current?.type
  const calendar = within.filter((c) => typeOf(c) === 'calendar-day' || typeOf(c) === 'month-day')
  if (calendar.length) return calendar
  const items = within.filter((c) => typeOf(c) === 'task')
  if (items.length) return items
  if (within.some((c) => typeOf(c) === 'today-list')) {
    const nearest = closestCenter({
      ...args,
      droppableContainers: args.droppableContainers.filter((c) => c.data.current?.type === 'task'),
    })
    return nearest.length ? nearest : within
  }
  return within
}

export const dndAnnouncements = {
  onDragStart: ({ active }: { active: { id: string | number } }) => `Elemento ${active.id} levantado.`,
  onDragOver: ({ over }: { over: { id: string | number } | null }) =>
    over ? `Sobre ${over.id}.` : 'Fuera de una zona válida.',
  onDragEnd: ({ over }: { over: { id: string | number } | null }) =>
    over ? `Soltado en ${over.id}.` : 'Soltado fuera.',
  onDragCancel: () => 'Arrastre cancelado.',
}
