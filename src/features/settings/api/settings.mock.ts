import { clone, db, failure, latency, maybeFail, deliverIncomingSuggestion } from '@/mocks/db'
import type { AutoApproveRule, CalendarSource, Profile, Project } from '@/lib/supabase/types'

export async function getProfile() {
  await latency()
  return clone(db.profile)
}
export async function updateProfile(patch: Partial<Profile>) {
  await latency()
  maybeFail()
  Object.assign(db.profile, patch)
  return clone(db.profile)
}
export async function listProjects() {
  await latency()
  return clone(db.projects.filter((p) => !p.deleted_at))
}
export async function listCalendarSources() {
  await latency()
  return clone(db.calendarSources)
}
export async function updateCalendarSource(id: string, patch: Partial<CalendarSource>) {
  await latency()
  maybeFail()
  const row = db.calendarSources.find((c) => c.id === id)!
  Object.assign(row, patch)
  return clone(row)
}
export async function listRules() {
  await latency()
  return clone(db.rules)
}
export async function updateRule(id: string, patch: Partial<AutoApproveRule>) {
  await latency()
  maybeFail()
  const row = db.rules.find((r) => r.id === id)!
  Object.assign(row, patch)
  return clone(row)
}

/** Solo prototipo: fuerza errores de red para comprobar el rollback optimista. */
export const setSimulatedFailure = (enabled: boolean) => {
  failure.enabled = enabled
}
export const getSimulatedFailure = () => failure.enabled

/** En modo demo los datos ya vienen cargados. */
export async function seedDemoData(): Promise<void> {
  await latency()
  throw new Error('El modo demo ya incluye los datos de ejemplo')
}

/** Dispara ya la sugerencia de demostración (llega por el "Realtime" simulado). */
export async function simulateIncomingEmail(): Promise<void> {
  await latency()
  deliverIncomingSuggestion()
}

export async function createProject(
  p: Pick<Project, 'id' | 'name' | 'color' | 'sort_key'>,
): Promise<Project> {
  await latency()
  maybeFail()
  const now = new Date().toISOString()
  const row: Project = { ...p, icon: null, created_at: now, updated_at: now, deleted_at: null }
  db.projects.push(row)
  return clone(row)
}

export async function updateProject(
  id: string,
  patch: Partial<Pick<Project, 'name' | 'color'>>,
): Promise<Project> {
  await latency()
  maybeFail()
  const row = db.projects.find((x) => x.id === id)
  if (!row) throw new Error('Proyecto no encontrado')
  Object.assign(row, patch, { updated_at: new Date().toISOString() })
  return clone(row)
}

export async function deleteProject(id: string, restore = false): Promise<void> {
  await latency()
  maybeFail()
  const row = db.projects.find((x) => x.id === id)
  if (row) row.deleted_at = restore ? null : new Date().toISOString()
}
