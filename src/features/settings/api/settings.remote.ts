import { sb, unwrap } from '@/lib/supabase/client'
import { currentUserId } from '@/lib/supabase/session'
import type { Tables } from '@/lib/supabase/database.types'
import type { AutoApproveRule, CalendarSource, Profile, Project } from '@/lib/supabase/types'

/** time de Postgres ('09:00:00') → 'HH:mm' del dominio. */
export function toProfile(row: Tables<'profiles'>): Profile {
  return {
    id: row.id,
    display_name: row.display_name ?? '',
    avatar_url: row.avatar_url,
    timezone: row.timezone,
    theme: row.theme,
    week_starts_on: row.week_starts_on,
    daily_capacity_minutes: row.daily_capacity_minutes,
    workday_start: row.workday_start.slice(0, 5),
    workday_end: row.workday_end.slice(0, 5),
  }
}

const uid = () => {
  const id = currentUserId()
  if (!id) throw new Error('La sesión ha caducado: vuelve a iniciar sesión')
  return id
}

export async function getProfile(): Promise<Profile> {
  return toProfile(
    unwrap<Tables<'profiles'>>(await sb().from('profiles').select('*').eq('id', uid()).single()),
  )
}

export async function updateProfile(patch: Partial<Profile>): Promise<Profile> {
  const { id: _id, ...rest } = patch
  return toProfile(
    unwrap<Tables<'profiles'>>(await sb().from('profiles').update(rest).eq('id', uid()).select().single()),
  )
}

export async function listProjects(): Promise<Project[]> {
  return unwrap<Project[]>(await sb().from('projects').select('*').is('deleted_at', null).order('sort_key'))
}

export async function createProject(
  p: Pick<Project, 'id' | 'name' | 'color' | 'sort_key'>,
): Promise<Project> {
  return unwrap<Project>(await sb().from('projects').insert(p).select().single())
}

export async function updateProject(
  id: string,
  patch: Partial<Pick<Project, 'name' | 'color'>>,
): Promise<Project> {
  return unwrap<Project>(await sb().from('projects').update(patch).eq('id', id).select().single())
}

/** Borrado lógico (se propaga por Realtime). `restore` lo deshace. */
export async function deleteProject(id: string, restore = false): Promise<void> {
  unwrap(
    await sb()
      .from('projects')
      .update({ deleted_at: restore ? null : new Date().toISOString() })
      .eq('id', id)
      .select('id')
      .single(),
  )
}

export async function listCalendarSources(): Promise<CalendarSource[]> {
  return unwrap<CalendarSource[]>(
    await sb()
      .from('calendar_sources')
      .select('id, account_id, name, color, is_enabled, counts_toward_load')
      .order('created_at'),
  )
}

export async function updateCalendarSource(id: string, patch: Partial<CalendarSource>) {
  const { id: _id, account_id: _a, ...rest } = patch
  return unwrap<CalendarSource>(
    await sb().from('calendar_sources').update(rest).eq('id', id).select().single(),
  )
}

export async function listRules(): Promise<AutoApproveRule[]> {
  return unwrap<AutoApproveRule[]>(
    await sb()
      .from('auto_approve_rules')
      .select('id, name, sender_pattern, min_confidence, is_enabled, times_applied')
      .order('created_at'),
  )
}

export async function updateRule(id: string, patch: Partial<AutoApproveRule>) {
  const { id: _id, ...rest } = patch
  return unwrap<AutoApproveRule>(
    await sb().from('auto_approve_rules').update(rest).eq('id', id).select().single(),
  )
}

/** Datos de ejemplo (solo en una cuenta vacía). RPC temporal hasta Fase 4. */
export async function seedDemoData(): Promise<void> {
  unwrap(await sb().rpc('seed_demo_data'))
}

/** Inserta un correo + sugerencia: llega a todos los dispositivos por Realtime. */
export async function simulateIncomingEmail(): Promise<void> {
  unwrap(await sb().rpc('simulate_incoming_email'))
}

/** El fallo simulado solo existe en modo demo (en real: modo avión del navegador). */
export const setSimulatedFailure = (_enabled: boolean) => {}
export const getSimulatedFailure = () => false
