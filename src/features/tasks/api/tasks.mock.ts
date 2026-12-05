import { clone, db, emit, latency, maybeFail, serverNow } from '@/mocks/db'
import type { Task } from '@/lib/supabase/types'

/** Fase 3: supabase.from('tasks').select('*').is('deleted_at', null) */
export async function listTasks(): Promise<Task[]> {
  await latency()
  return clone(db.tasks.filter((t) => !t.deleted_at))
}

export async function insertTask(task: Task): Promise<Task> {
  await latency()
  maybeFail()
  const row = { ...task, created_at: serverNow(), updated_at: serverNow() }
  db.tasks.push(row)
  emit({ table: 'tasks', eventType: 'INSERT', new: clone(row) })
  return clone(row)
}

export async function updateTask(id: string, patch: Partial<Task>): Promise<Task> {
  await latency()
  maybeFail()
  const row = db.tasks.find((t) => t.id === id)
  if (!row) throw new Error('Tarea no encontrada')
  Object.assign(row, patch, { updated_at: serverNow() })
  emit({ table: 'tasks', eventType: 'UPDATE', new: clone(row) })
  return clone(row)
}
