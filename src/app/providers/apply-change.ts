import type { QueryClient, QueryKey } from '@tanstack/react-query'
import { fetchSuggestion } from '@/features/ai-inbox'
import { qk, upsertRow } from '@/lib/query'
import type { RowChange, SyncedTable } from '@/lib/supabase/realtime'
import type { AiSuggestion } from '@/lib/supabase/types'

type Row = { id: string; updated_at?: string }

/** Caché de lista que corresponde a cada tabla sincronizada. */
const LIST_KEYS: Partial<Record<SyncedTable, QueryKey>> = {
  tasks: qk.tasks,
  time_blocks: qk.blocks,
  monthly_goals: qk.goals,
  milestones: qk.milestones,
  projects: qk.projects,
  calendar_sources: qk.calendarSources,
  auto_approve_rules: qk.rules,
  email_accounts: qk.accounts,
}

/**
 * Parchea la caché con un evento de Realtime (CLAUDE.md §4.1): nunca refetch masivo.
 * Los borrados lógicos llegan como UPDATE con deleted_at; los hooks los filtran.
 */
export function applyChange(qc: QueryClient, c: RowChange) {
  if (c.eventType === 'DELETE') {
    const key = c.table === 'ai_suggestions' ? qk.suggestions : LIST_KEYS[c.table]
    if (key && c.old.id) qc.setQueryData<Row[]>(key, (l) => l?.filter((r) => r.id !== c.old.id))
    return
  }
  const row = c.new as Row
  if (!row.id) return

  if (c.table === 'profiles') return void qc.invalidateQueries({ queryKey: qk.profile })

  if (c.table === 'ai_suggestions') {
    const cached = qc.getQueryData<AiSuggestion[]>(qk.suggestions)?.find((s) => s.id === row.id)
    if (cached?.email !== undefined) {
      // El evento no trae el correo relacionado: se conserva el que ya teníamos
      const merged = { ...(row as AiSuggestion), email: cached.email }
      return void qc.setQueryData<AiSuggestion[]>(qk.suggestions, (l) => upsertRow(l, merged))
    }
    // Sugerencia nueva (p. ej. llega un correo): una sola lectura con su correo
    void fetchSuggestion(row.id).then((s) => {
      if (s) qc.setQueryData<AiSuggestion[]>(qk.suggestions, (l) => upsertRow(l, s))
    })
    return
  }

  const key = LIST_KEYS[c.table]
  if (key) qc.setQueryData<Row[]>(key, (l) => upsertRow(l, row))
}
