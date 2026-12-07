/**
 * Datos simulados (Fase 2). Misma forma que las tablas de supabase/schema.sql.
 * Se generan relativos a "hoy" para que el prototipo siempre parezca vivo.
 * ELIMINABLE en Fase 3.
 */
import { addDays, startOfMonth } from 'date-fns'
import { keyAtEnd } from '@/lib/ordering'
import { atMinutes, toDateString } from '@/lib/time'
import type {
  AiSuggestion,
  AutoApproveRule,
  CalendarSource,
  EmailAccount,
  EmailMessage,
  Milestone,
  MonthlyGoal,
  Profile,
  Project,
  Task,
  TimeBlock,
} from '@/lib/supabase/types'

const now = new Date()
const iso = () => new Date().toISOString()
const day = (offset: number) => addDays(now, offset)
const ds = (offset: number) => toDateString(day(offset))
const at = (offset: number, hh: number, mm = 0) => atMinutes(day(offset), hh * 60 + mm).toISOString()
let seq = 0
const id = (prefix: string) => `${prefix}-${(++seq).toString().padStart(4, '0')}-0000-4000-8000-000000000000`

const synced = () => ({ created_at: iso(), updated_at: iso(), deleted_at: null })

export const profile: Profile = {
  id: 'user-0001',
  display_name: 'Jorge',
  avatar_url: null,
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  theme: 'dark',
  week_starts_on: 1,
  daily_capacity_minutes: 360,
  workday_start: '09:00',
  workday_end: '18:00',
}

// ---------- Proyectos ----------
const mkProject = (name: string, color: Project['color'], icon: string, i: number): Project => ({
  id: id('proj'),
  name,
  color,
  icon,
  sort_key: `a${i}`,
  ...synced(),
})
export const projects: Project[] = [
  mkProject('Trabajo', 'blue', 'briefcase', 0),
  mkProject('Personal', 'green', 'heart', 1),
  mkProject('Lanzamiento app', 'violet', 'rocket', 2),
  mkProject('Salud', 'teal', 'activity', 3),
]
const [WORK, PERSONAL, LAUNCH, HEALTH] = projects.map((p) => p.id)

// ---------- Objetivos e hitos del mes ----------
const month = toDateString(startOfMonth(now))
const mkGoal = (
  title: string,
  projectId: string,
  progress: number,
  i: number,
  description?: string,
): MonthlyGoal => ({
  id: id('goal'),
  month,
  title,
  description: description ?? null,
  project_id: projectId,
  status: progress >= 100 ? 'achieved' : 'active',
  progress,
  sort_key: `a${i}`,
  ...synced(),
})
export const goals: MonthlyGoal[] = [
  mkGoal('Lanzar la beta privada', LAUNCH, 45, 0, 'Prototipo validado con 10 usuarios reales.'),
  mkGoal('Cerrar el presupuesto 2027', WORK, 70, 1),
  mkGoal('Entrenar 3 veces por semana', HEALTH, 30, 2),
  mkGoal('Organizar el viaje de Navidad', PERSONAL, 15, 3),
]
const mkMilestone = (goalIdx: number, title: string, offset: number, done = false, i = 0): Milestone => ({
  id: id('mile'),
  goal_id: goals[goalIdx].id,
  title,
  due_date: ds(offset),
  completed_at: done ? iso() : null,
  sort_key: `a${i}`,
  ...synced(),
})
export const milestones: Milestone[] = [
  mkMilestone(0, 'Diseño aprobado', -2, true, 0),
  mkMilestone(0, 'Prototipo navegable', 5, false, 1),
  mkMilestone(0, 'Invitaciones enviadas', 14, false, 2),
  mkMilestone(1, 'Borrador a dirección', 3, false, 0),
  mkMilestone(1, 'Presupuesto firmado', 11, false, 1),
  mkMilestone(3, 'Billetes comprados', 8, false, 0),
]

// ---------- Tareas ----------
const keys: Record<string, string[]> = {}
const nextKey = (bucket: string) => {
  const list = (keys[bucket] ??= [])
  const k = keyAtEnd(list)
  list.push(k)
  return k
}
const mkTask = (title: string, opts: Partial<Task> & { plannedOffset?: number | null } = {}): Task => {
  const { plannedOffset = 0, ...rest } = opts
  const planned_date = plannedOffset === null ? null : ds(plannedOffset)
  return {
    id: id('task'),
    title,
    notes: null,
    status: 'todo',
    priority: 0,
    project_id: null,
    goal_id: null,
    milestone_id: null,
    parent_task_id: null,
    recurrence_rule: null,
    recurrence_template_id: null,
    occurrence_date: null,
    planned_date,
    due_at: null,
    estimate_minutes: 30,
    sort_key: nextKey(planned_date ?? 'backlog'),
    source: 'manual',
    email_message_id: null,
    completed_at: null,
    ...synced(),
    ...rest,
  }
}

const review = mkTask('Revisar maquetas del onboarding', {
  project_id: LAUNCH,
  goal_id: goals[0].id,
  priority: 3,
  estimate_minutes: 90,
})
const budget = mkTask('Preparar borrador de presupuesto', {
  project_id: WORK,
  goal_id: goals[1].id,
  priority: 2,
  estimate_minutes: 120,
})
export const tasks: Task[] = [
  review,
  mkTask('Anotar feedback de las pantallas', {
    parent_task_id: review.id,
    project_id: LAUNCH,
    estimate_minutes: 20,
  }),
  mkTask('Compartir con el equipo', { parent_task_id: review.id, project_id: LAUNCH, estimate_minutes: 10 }),
  budget,
  mkTask('Responder a Laura sobre la reunión del lunes', {
    project_id: WORK,
    estimate_minutes: 15,
    source: 'ai_inbox',
  }),
  mkTask('Llamar al dentista', { project_id: PERSONAL, estimate_minutes: 10, priority: 1 }),
  mkTask('Entrenamiento de fuerza', {
    project_id: HEALTH,
    estimate_minutes: 60,
    recurrence_rule: 'FREQ=WEEKLY;BYDAY=MO,WE,FR',
  }),
  mkTask('Leer 20 páginas', {
    project_id: PERSONAL,
    estimate_minutes: 30,
    status: 'done',
    completed_at: iso(),
  }),
  mkTask('Enviar factura de noviembre', {
    project_id: WORK,
    plannedOffset: 1,
    priority: 2,
    estimate_minutes: 20,
  }),
  mkTask('Comparar vuelos a Sevilla', {
    project_id: PERSONAL,
    goal_id: goals[3].id,
    plannedOffset: 1,
    estimate_minutes: 45,
  }),
  mkTask('Escribir notas de la versión', { project_id: LAUNCH, plannedOffset: 2, estimate_minutes: 60 }),
  mkTask('Revisión trimestral con Marta', { project_id: WORK, plannedOffset: 3, estimate_minutes: 60 }),
  mkTask('Ideas para la landing', { project_id: LAUNCH, plannedOffset: null, estimate_minutes: 45 }),
  mkTask('Renovar el pasaporte', { project_id: PERSONAL, plannedOffset: null, estimate_minutes: 30 }),
  mkTask('Configurar analítica', { project_id: LAUNCH, plannedOffset: -1, estimate_minutes: 60 }),
]

// ---------- Cuentas y calendarios externos ----------
export const accounts: EmailAccount[] = [
  {
    id: 'acc-gmail',
    provider: 'gmail',
    email_address: 'jorge@gmail.com',
    status: 'active',
    last_synced_at: iso(),
    display_name: 'Jorge',
    last_error: null,
    scopes: [
      'openid',
      'https://www.googleapis.com/auth/gmail.readonly',
      'https://www.googleapis.com/auth/calendar.readonly',
    ],
    ignored_senders: ['*@newsletter.com'],
  },
  {
    id: 'acc-outlook',
    provider: 'outlook',
    email_address: 'jorge@empresa.com',
    status: 'active',
    last_synced_at: iso(),
    display_name: 'Jorge',
    last_error: null,
    scopes: ['openid', 'Mail.Read'],
    ignored_senders: [],
  },
]
export const calendarSources: CalendarSource[] = [
  {
    id: 'cal-work',
    account_id: 'acc-outlook',
    name: 'Trabajo (Outlook)',
    color: 'amber',
    is_enabled: true,
    counts_toward_load: true,
  },
  {
    id: 'cal-personal',
    account_id: 'acc-gmail',
    name: 'Personal (Google)',
    color: 'pink',
    is_enabled: true,
    counts_toward_load: true,
  },
]

// ---------- Bloques de calendario ----------
const mkBlock = (b: Partial<TimeBlock> & Pick<TimeBlock, 'starts_at' | 'ends_at'>): TimeBlock => ({
  id: id('blk'),
  task_id: null,
  title: null,
  all_day: false,
  source: 'task',
  calendar_source_id: null,
  external_id: null,
  location: null,
  meeting_url: null,
  color: null,
  ...synced(),
  ...b,
})
const ext = (
  calendar: string,
  title: string,
  offset: number,
  h: number,
  m: number,
  durMin: number,
  extra: Partial<TimeBlock> = {},
) =>
  mkBlock({
    source: 'external',
    calendar_source_id: calendar,
    external_id: `ev-${seq}`,
    title,
    starts_at: at(offset, h, m),
    ends_at: new Date(new Date(at(offset, h, m)).getTime() + durMin * 60000).toISOString(),
    ...extra,
  })

export const blocks: TimeBlock[] = [
  mkBlock({ task_id: review.id, starts_at: at(0, 9, 30), ends_at: at(0, 11, 0) }),
  mkBlock({ task_id: budget.id, starts_at: at(0, 15, 0), ends_at: at(0, 17, 0) }),
  mkBlock({
    source: 'manual',
    title: 'Comida',
    color: 'slate',
    starts_at: at(0, 14, 0),
    ends_at: at(0, 15, 0),
  }),
  ext('cal-work', 'Daily del equipo', 0, 9, 0, 15, { meeting_url: 'https://teams.microsoft.com' }),
  ext('cal-work', 'Daily del equipo', 1, 9, 0, 15),
  ext('cal-work', 'Daily del equipo', 3, 9, 0, 15),
  ext('cal-work', 'Comité de producto', 0, 12, 0, 60, { location: 'Sala Norte' }),
  ext('cal-work', 'Demo con cliente', 2, 11, 0, 90),
  ext('cal-work', 'Planificación Q1', 4, 10, 0, 180),
  ext('cal-work', 'Revisión de diseño', -1, 16, 0, 60),
  ext('cal-personal', 'Cena con Ana', 1, 21, 0, 120, { location: 'La Taberna' }),
  ext('cal-personal', 'Pádel', 2, 19, 0, 90),
  ext('cal-personal', 'Clase de inglés', 6, 18, 0, 60),
  ext('cal-work', 'Offsite de equipo', 9, 9, 0, 480),
  ext('cal-work', 'Cierre de sprint', 11, 15, 0, 120),
  ext('cal-work', 'Entrevistas', 7, 10, 0, 240),
]

// ---------- Correos y Bandeja de IA ----------
const mkEmail = (
  account: string,
  fromName: string,
  from: string,
  subject: string,
  snippet: string,
  hoursAgo: number,
): EmailMessage => ({
  id: id('mail'),
  account_id: account,
  from_name: fromName,
  from_address: from,
  subject,
  snippet,
  received_at: new Date(now.getTime() - hoursAgo * 3600e3).toISOString(),
  web_link: 'https://mail.google.com',
})
export const emails: EmailMessage[] = [
  mkEmail(
    'acc-outlook',
    'Marta Ruiz',
    'marta@empresa.com',
    'Presupuesto 2027 — necesito tu parte',
    '¿Podrías enviarme tu parte del presupuesto antes del miércoles?',
    2,
  ),
  mkEmail(
    'acc-gmail',
    'Clínica Dental Sonrisa',
    'citas@sonrisa.es',
    'Recordatorio de revisión',
    'Le recordamos que debe confirmar su cita de revisión anual.',
    5,
  ),
  mkEmail(
    'acc-outlook',
    'Diego Martín',
    'diego@cliente.com',
    'Contrato firmado y próximos pasos',
    'Adjunto el contrato. ¿Podemos agendar el kick-off la semana que viene?',
    20,
  ),
  mkEmail(
    'acc-gmail',
    'Iberia',
    'no-reply@iberia.com',
    'Tu reserva está pendiente de pago',
    'Completa el pago antes de 48 h para mantener el precio.',
    26,
  ),
  mkEmail(
    'acc-outlook',
    'RR. HH.',
    'rrhh@empresa.com',
    'Evaluación de desempeño',
    'Recuerda completar tu autoevaluación en el portal antes del día 15.',
    30,
  ),
  mkEmail(
    'acc-gmail',
    'Comunidad de vecinos',
    'admin@fincasol.es',
    'Junta ordinaria — confirma asistencia',
    'Por favor confirma si asistirás a la junta del jueves a las 19:00.',
    8,
  ),
  mkEmail(
    'acc-outlook',
    'Lucía Ferrer',
    'lucia@agencia.com',
    'Revisión de la landing v2',
    'Te paso el enlace a la v2. ¿Puedes dejar comentarios antes del viernes?',
    3,
  ),
]
const mkSuggestion = (
  emailIdx: number,
  title: string,
  confidence: number,
  excerpt: string,
  opts: Partial<AiSuggestion> = {},
): AiSuggestion => ({
  id: id('sug'),
  email_message_id: emails[emailIdx].id,
  title,
  notes: null,
  suggested_due_at: null,
  suggested_estimate_minutes: 30,
  suggested_priority: 1,
  suggested_project_id: null,
  confidence,
  source_excerpt: excerpt,
  model: 'claude-sonnet',
  status: 'pending',
  decided_at: null,
  created_task_id: null,
  auto_approved_by_rule_id: null,
  created_at: emails[emailIdx].received_at,
  updated_at: emails[emailIdx].received_at,
  ...opts,
})
export const suggestions: AiSuggestion[] = [
  mkSuggestion(
    0,
    'Enviar a Marta mi parte del presupuesto 2027',
    0.94,
    '«¿Podrías enviarme tu parte del presupuesto antes del miércoles?»',
    {
      suggested_due_at: at(5, 18),
      suggested_priority: 3,
      suggested_estimate_minutes: 60,
      suggested_project_id: WORK,
    },
  ),
  mkSuggestion(
    1,
    'Confirmar cita de revisión en el dentista',
    0.81,
    '«…debe confirmar su cita de revisión anual.»',
    {
      suggested_estimate_minutes: 10,
      suggested_project_id: PERSONAL,
    },
  ),
  mkSuggestion(2, 'Agendar kick-off con Diego', 0.88, '«¿Podemos agendar el kick-off la semana que viene?»', {
    suggested_priority: 2,
    suggested_estimate_minutes: 15,
    suggested_project_id: WORK,
  }),
  mkSuggestion(
    3,
    'Pagar la reserva de vuelos',
    0.62,
    '«Completa el pago antes de 48 h para mantener el precio.»',
    {
      suggested_due_at: at(1, 12),
      suggested_priority: 2,
      suggested_estimate_minutes: 10,
      suggested_project_id: PERSONAL,
    },
  ),
  mkSuggestion(
    4,
    'Completar autoevaluación de desempeño',
    0.9,
    '«…completar tu autoevaluación en el portal antes del día 15.»',
    {
      suggested_due_at: at(11, 23, 59),
      suggested_estimate_minutes: 45,
      suggested_project_id: WORK,
    },
  ),
  mkSuggestion(
    5,
    'Confirmar asistencia a la junta de vecinos',
    0.77,
    '«Por favor confirma si asistirás a la junta del jueves…»',
    {
      suggested_due_at: at(3, 19),
      suggested_estimate_minutes: 5,
      suggested_project_id: PERSONAL,
      suggested_priority: 0,
    },
  ),
  mkSuggestion(6, 'Comentar la landing v2 de Lucía', 0.86, '«¿Puedes dejar comentarios antes del viernes?»', {
    suggested_due_at: at(7, 14),
    suggested_estimate_minutes: 30,
    suggested_project_id: LAUNCH,
    suggested_priority: 2,
  }),
]

/** Sugerencia que "llega" por Realtime durante la demo. */
export const incomingEmail = mkEmail(
  'acc-outlook',
  'Laura Gómez',
  'laura@empresa.com',
  'Slides para el comité',
  '¿Me pasas las slides actualizadas mañana por la mañana?',
  0,
)
export const incomingSuggestion = (): AiSuggestion => ({
  ...mkSuggestion(
    0,
    'Enviar a Laura las slides del comité',
    0.91,
    '«¿Me pasas las slides actualizadas mañana por la mañana?»',
    {
      suggested_due_at: at(1, 10),
      suggested_priority: 2,
      suggested_estimate_minutes: 45,
      suggested_project_id: WORK,
    },
  ),
  email_message_id: incomingEmail.id,
  created_at: iso(),
  updated_at: iso(),
})

export const rules: AutoApproveRule[] = [
  {
    id: 'rule-1',
    name: 'Todo lo de Marta',
    sender_pattern: 'marta@empresa.com',
    min_confidence: null,
    is_enabled: true,
    times_applied: 4,
  },
  {
    id: 'rule-2',
    name: 'Alta confianza',
    sender_pattern: null,
    min_confidence: 0.95,
    is_enabled: false,
    times_applied: 0,
  },
]
