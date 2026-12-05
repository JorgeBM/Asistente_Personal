/**
 * Base de datos simulada en memoria (Fase 2).
 * Imita a Supabase: latencia de red, `updated_at` del servidor y eventos tipo Realtime
 * (`postgres_changes`) para que la capa de sincronización del cliente sea la definitiva.
 * ELIMINABLE en Fase 3: solo la usan los ficheros features/* /api.
 */
import * as seed from './seed'
import type { AiSuggestion, EmailMessage, Task, TimeBlock } from '@/lib/supabase/types'

export const db = {
  profile: structuredClone(seed.profile),
  projects: structuredClone(seed.projects),
  goals: structuredClone(seed.goals),
  milestones: structuredClone(seed.milestones),
  tasks: structuredClone(seed.tasks),
  blocks: structuredClone(seed.blocks),
  emails: structuredClone(seed.emails) as EmailMessage[],
  suggestions: structuredClone(seed.suggestions),
  accounts: structuredClone(seed.accounts),
  calendarSources: structuredClone(seed.calendarSources),
  rules: structuredClone(seed.rules),
}

/** Simula ida y vuelta de red (80–220 ms). */
export const latency = (min = 80, max = 220) =>
  new Promise<void>((r) => setTimeout(r, min + Math.random() * (max - min)))

/** Si se activa, las escrituras fallan → sirve para probar el rollback optimista. */
export const failure = { enabled: false }
export function maybeFail() {
  if (failure.enabled) throw new Error('Error de red simulado')
}

export const clone = <T>(v: T): T => structuredClone(v)
export const serverNow = () => new Date().toISOString()

// ---------- Realtime simulado ----------
export type ChangeEvent =
  | { table: 'tasks'; eventType: 'INSERT' | 'UPDATE'; new: Task }
  | { table: 'time_blocks'; eventType: 'INSERT' | 'UPDATE'; new: TimeBlock }
  | { table: 'ai_suggestions'; eventType: 'INSERT' | 'UPDATE'; new: AiSuggestion }

type Listener = (e: ChangeEvent) => void
const listeners = new Set<Listener>()

export function subscribe(l: Listener) {
  listeners.add(l)
  return () => void listeners.delete(l)
}
export function emit(e: ChangeEvent) {
  // Asíncrono, como un evento real que llega después de la respuesta HTTP
  setTimeout(() => listeners.forEach((l) => l(e)), 30)
}

/** Entrega un correo nuevo con una tarea detectada (ids nuevas en cada llamada). */
export function deliverIncomingSuggestion() {
  const now = new Date().toISOString()
  const email = { ...clone(seed.incomingEmail), id: crypto.randomUUID(), received_at: now }
  db.emails.push(email)
  const s = {
    ...seed.incomingSuggestion(),
    id: crypto.randomUUID(),
    email_message_id: email.id,
    created_at: now,
    updated_at: now,
    email: clone(email),
  }
  db.suggestions.push(s)
  emit({ table: 'ai_suggestions', eventType: 'INSERT', new: clone(s) })
}

let demoScheduled = false
/** Demo: a los 20 s "llega" un correo nuevo con una tarea detectada por la IA (una vez). */
export function scheduleIncomingSuggestionDemo(delayMs = 20000) {
  if (demoScheduled) return
  demoScheduled = true
  setTimeout(deliverIncomingSuggestion, delayMs)
}
