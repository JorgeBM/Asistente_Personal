/** Resumen que devuelve la Edge Function mail-sync por cuenta. */
export interface SyncResult {
  account_id: string
  fetched: number
  stored: number
  analyzed: number
  suggestions: number
  auto_approved: number
  error?: string
}

export interface SyncSummary {
  suggestions: number
  autoApproved: number
  errors: string[]
}

export function summarizeSync(results: SyncResult[]): SyncSummary {
  return {
    suggestions: results.reduce((n, r) => n + r.suggestions, 0),
    autoApproved: results.reduce((n, r) => n + r.auto_approved, 0),
    errors: results.flatMap((r) => (r.error ? [r.error] : [])),
  }
}

/** Texto del toast tras sincronizar. */
export function syncMessage(s: SyncSummary): string {
  if (s.suggestions === 0) return 'Sin tareas nuevas en tu correo'
  const base = s.suggestions === 1 ? '1 sugerencia nueva' : `${s.suggestions} sugerencias nuevas`
  return s.autoApproved ? `${base} (${s.autoApproved} aprobadas por tus reglas)` : base
}
