/**
 * Tipos de dominio que reflejan supabase/schema.sql.
 * Fase 3: se sustituirán por los tipos generados (`supabase gen types`) en database.types.ts,
 * manteniendo estos nombres como alias para no tocar los features.
 */

export type UUID = string
/** ISO 8601 con zona (timestamptz) */
export type Timestamp = string
/** 'yyyy-MM-dd' (date) */
export type DateString = string

/**
 * `updated_at` de una fila creada en el cliente que el servidor aún no ha confirmado.
 * Solo el servidor fija `updated_at` (trigger); el cliente nunca lo estampa con su reloj,
 * porque un reloj adelantado haría descartar actualizaciones reales (last-write-wins).
 */
export const NOT_SYNCED: Timestamp = ''

export const CATEGORY_COLORS = ['slate', 'blue', 'violet', 'pink', 'red', 'amber', 'green', 'teal'] as const
export type CategoryColor = (typeof CATEGORY_COLORS)[number]

export type ThemeMode = 'dark' | 'light' | 'system'
export type TaskStatus = 'todo' | 'in_progress' | 'done' | 'cancelled'
export type TaskSource = 'manual' | 'ai_inbox' | 'command_bar'
export type GoalStatus = 'active' | 'achieved' | 'dropped'
export type MailProvider = 'gmail' | 'outlook'
export type SuggestionStatus = 'pending' | 'approved' | 'dismissed' | 'expired'
export type BlockSource = 'task' | 'manual' | 'external'
/** 0 ninguna · 1 baja · 2 media · 3 urgente */
export type Priority = 0 | 1 | 2 | 3

interface Synced {
  id: UUID
  created_at: Timestamp
  updated_at: Timestamp
  deleted_at: Timestamp | null
}

export interface Profile {
  id: UUID
  display_name: string
  avatar_url: string | null
  timezone: string
  theme: ThemeMode
  week_starts_on: number
  daily_capacity_minutes: number
  workday_start: string // 'HH:mm'
  workday_end: string
}

export interface Project extends Synced {
  name: string
  color: CategoryColor
  icon: string | null
  sort_key: string
}

export interface MonthlyGoal extends Synced {
  month: DateString // día 1
  title: string
  description: string | null
  project_id: UUID | null
  status: GoalStatus
  progress: number
  sort_key: string
}

export interface Milestone extends Synced {
  goal_id: UUID | null
  title: string
  due_date: DateString
  completed_at: Timestamp | null
  sort_key: string
}

export interface Task extends Synced {
  title: string
  notes: string | null
  status: TaskStatus
  priority: Priority
  project_id: UUID | null
  goal_id: UUID | null
  milestone_id: UUID | null
  parent_task_id: UUID | null
  recurrence_rule: string | null
  recurrence_template_id: UUID | null
  occurrence_date: DateString | null
  planned_date: DateString | null
  due_at: Timestamp | null
  estimate_minutes: number | null
  sort_key: string
  source: TaskSource
  email_message_id: UUID | null
  completed_at: Timestamp | null
}

export interface TimeBlock extends Synced {
  task_id: UUID | null
  title: string | null
  starts_at: Timestamp
  ends_at: Timestamp
  all_day: boolean
  source: BlockSource
  calendar_source_id: UUID | null
  external_id: string | null
  location: string | null
  meeting_url: string | null
  color: CategoryColor | null
}

export interface EmailAccount {
  id: UUID
  provider: MailProvider
  email_address: string
  status: 'active' | 'needs_reauth' | 'paused' | 'revoked'
  last_synced_at: Timestamp | null
  display_name: string | null
  last_error: string | null
  /** Permisos concedidos por el proveedor (incluye calendario si se aceptó). */
  scopes: string[]
  /** Remitentes que la IA no analiza (glob con '*', p. ej. '*@boletin.com'). */
  ignored_senders: string[]
}

export interface CalendarSource {
  id: UUID
  account_id: UUID
  name: string
  color: CategoryColor
  is_enabled: boolean
  counts_toward_load: boolean
}

export interface EmailMessage {
  id: UUID
  account_id: UUID
  from_name: string | null
  from_address: string | null
  subject: string | null
  snippet: string | null
  received_at: Timestamp
  web_link: string | null
}

export interface AiSuggestion {
  id: UUID
  email_message_id: UUID | null
  title: string
  notes: string | null
  suggested_due_at: Timestamp | null
  suggested_estimate_minutes: number | null
  suggested_priority: Priority | null
  suggested_project_id: UUID | null
  confidence: number
  source_excerpt: string | null
  model: string
  status: SuggestionStatus
  decided_at: Timestamp | null
  created_task_id: UUID | null
  auto_approved_by_rule_id: UUID | null
  created_at: Timestamp
  updated_at: Timestamp
  /** Unión resuelta por la API (en Supabase: select con relación) */
  email?: EmailMessage | null
}

export interface AutoApproveRule {
  id: UUID
  name: string
  sender_pattern: string | null
  min_confidence: number | null
  is_enabled: boolean
  times_applied: number
}
