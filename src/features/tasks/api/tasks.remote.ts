import { sb, unwrap } from '@/lib/supabase/client'
import type { Task } from '@/lib/supabase/types'

/** Sin los campos que solo fija el servidor (defaults y trigger de updated_at). */
const forInsert = ({ created_at: _c, updated_at: _u, ...rest }: Task) => rest
const forUpdate = ({ id: _id, created_at: _c, updated_at: _u, ...rest }: Partial<Task>) => rest

export async function listTasks(): Promise<Task[]> {
  return unwrap<Task[]>(await sb().from('tasks').select('*').is('deleted_at', null).order('sort_key'))
}

export async function insertTask(task: Task): Promise<Task> {
  return unwrap<Task>(await sb().from('tasks').insert(forInsert(task)).select().single())
}

export async function updateTask(id: string, patch: Partial<Task>): Promise<Task> {
  return unwrap<Task>(await sb().from('tasks').update(forUpdate(patch)).eq('id', id).select().single())
}
