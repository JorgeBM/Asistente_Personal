import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { addMinutes } from 'date-fns'
import { qk, upsertRow, useOptimisticMutation } from '@/lib/query'
import { atMinutes, formatTime, fromDateString } from '@/lib/time'
import { NOT_SYNCED, type Task, type TimeBlock } from '@/lib/supabase/types'
import { insertBlock, listBlocks, updateBlock } from '../api/blocks'
import { tasksApi } from '@/features/tasks'

export function useBlocks() {
  return useQuery({ queryKey: qk.blocks, queryFn: listBlocks })
}

const patchList = (l: TimeBlock[] | undefined, id: string, patch: Partial<TimeBlock>) =>
  (l ?? []).map((b) => (b.id === id ? { ...b, ...patch } : b))

function useUpdateBlock() {
  return useOptimisticMutation<{ id: string; patch: Partial<TimeBlock> }, TimeBlock, TimeBlock[]>({
    queryKey: qk.blocks,
    mutationFn: ({ id, patch }) => updateBlock(id, patch),
    offlineQueue: true,
    apply: (l, { id, patch }) => patchList(l, id, patch),
    reconcile: (l, row) => upsertRow(l, row),
  })
}

/** Programa una tarea: crea el bloque y fija planned_date (dos filas, un gesto). */
function useScheduleTask() {
  const qc = useQueryClient()
  return useOptimisticMutation<{ block: TimeBlock; task: Task; day: string }, TimeBlock, TimeBlock[]>({
    queryKey: qk.blocks,
    alsoSnapshot: [qk.tasks],
    mutationFn: async ({ block, task, day }) => {
      const [row] = await Promise.all([
        insertBlock(block),
        task.planned_date !== day ? tasksApi.updateTask(task.id, { planned_date: day }) : null,
      ])
      return row
    },
    apply: (l, { block, task, day }) => {
      qc.setQueryData<Task[]>(qk.tasks, (ts) =>
        (ts ?? []).map((t) => (t.id === task.id ? { ...t, planned_date: day } : t)),
      )
      return [...(l ?? []), block]
    },
    reconcile: (l, row) => upsertRow(l, row),
    errorMessage: 'No se pudo programar la tarea',
    offlineQueue: true,
  })
}

export function useBlockActions() {
  const { data: blocks = [] } = useBlocks()
  const update = useUpdateBlock()
  const schedule = useScheduleTask()

  return {
    /** Programa una tarea en el día/minuto indicados (desde drag & drop). */
    scheduleTask: (task: Task, day: string, startMin: number) => {
      const start = atMinutes(fromDateString(day), startMin)
      const duration = task.estimate_minutes ?? 30
      const existing = blocks.find((b) => b.task_id === task.id && !b.deleted_at)
      if (existing) {
        // Ya estaba programada: se mueve su bloque
        update.mutate({
          id: existing.id,
          patch: { starts_at: start.toISOString(), ends_at: addMinutes(start, duration).toISOString() },
        })
        return
      }
      const now = new Date().toISOString()
      const block: TimeBlock = {
        id: crypto.randomUUID(),
        task_id: task.id,
        title: null,
        starts_at: start.toISOString(),
        ends_at: addMinutes(start, duration).toISOString(),
        all_day: false,
        source: 'task',
        calendar_source_id: null,
        external_id: null,
        location: null,
        meeting_url: null,
        color: null,
        created_at: now,
        updated_at: NOT_SYNCED,
        deleted_at: null,
      }
      schedule.mutate({ block, task, day })
      toast(`«${task.title}» a las ${formatTime(start)}`, {
        action: {
          label: 'Deshacer',
          onClick: () => update.mutate({ id: block.id, patch: { deleted_at: new Date().toISOString() } }),
        },
      })
    },
    moveBlock: (block: TimeBlock, day: string, startMin: number) => {
      const duration = (new Date(block.ends_at).getTime() - new Date(block.starts_at).getTime()) / 60000
      const start = atMinutes(fromDateString(day), startMin)
      update.mutate({
        id: block.id,
        patch: { starts_at: start.toISOString(), ends_at: addMinutes(start, duration).toISOString() },
      })
    },
    resizeBlock: (block: TimeBlock, endsAt: Date) =>
      update.mutate({ id: block.id, patch: { ends_at: endsAt.toISOString() } }),
    unschedule: (block: TimeBlock) => {
      update.mutate({ id: block.id, patch: { deleted_at: new Date().toISOString() } })
      toast('Bloque quitado del calendario', {
        action: {
          label: 'Deshacer',
          onClick: () => update.mutate({ id: block.id, patch: { deleted_at: null } }),
        },
      })
    },
  }
}
