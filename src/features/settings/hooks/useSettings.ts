import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { qk, useOptimisticMutation } from '@/lib/query'
import type { AutoApproveRule, CalendarSource, Profile, Project } from '@/lib/supabase/types'
import * as api from '../api/settings'

export const useProfile = () => useQuery({ queryKey: qk.profile, queryFn: api.getProfile })
export const useProjects = () => useQuery({ queryKey: qk.projects, queryFn: api.listProjects })
export const useAccounts = () => useQuery({ queryKey: qk.accounts, queryFn: api.listAccounts })
export const useCalendarSources = () =>
  useQuery({ queryKey: qk.calendarSources, queryFn: api.listCalendarSources })
export const useRules = () => useQuery({ queryKey: qk.rules, queryFn: api.listRules })

/** Mapa id → proyecto para pintar colores sin búsquedas repetidas. */
export function useProjectMap(): Map<string, Project> {
  const { data = [] } = useProjects()
  return new Map(data.map((p) => [p.id, p]))
}

export const useUpdateProfile = () =>
  useOptimisticMutation<Partial<Profile>, Profile, Profile>({
    queryKey: qk.profile,
    mutationFn: api.updateProfile,
    apply: (p, patch) => ({ ...(p as Profile), ...patch }),
  })

export const useUpdateCalendarSource = () =>
  useOptimisticMutation<{ id: string; patch: Partial<CalendarSource> }, CalendarSource, CalendarSource[]>({
    queryKey: qk.calendarSources,
    mutationFn: ({ id, patch }) => api.updateCalendarSource(id, patch),
    apply: (l, { id, patch }) => (l ?? []).map((c) => (c.id === id ? { ...c, ...patch } : c)),
  })

export const useUpdateRule = () =>
  useOptimisticMutation<{ id: string; patch: Partial<AutoApproveRule> }, AutoApproveRule, AutoApproveRule[]>({
    queryKey: qk.rules,
    mutationFn: ({ id, patch }) => api.updateRule(id, patch),
    apply: (l, { id, patch }) => (l ?? []).map((r) => (r.id === id ? { ...r, ...patch } : r)),
  })

/** Datos de ejemplo y correo simulado (RPC temporales hasta Fase 4). */
export function useDemoActions() {
  const qc = useQueryClient()
  const seed = useMutation({
    mutationFn: api.seedDemoData,
    onSuccess: () => {
      void qc.invalidateQueries()
      toast.success('Datos de ejemplo cargados', { description: 'Tareas, calendario, plan y bandeja de IA.' })
    },
    onError: (e) => toast.error('No se pudieron cargar', { description: (e as Error).message }),
  })
  const simulate = useMutation({
    mutationFn: api.simulateIncomingEmail,
    onSuccess: () =>
      toast('Correo simulado enviado', { description: 'La sugerencia llegará a todos tus dispositivos.' }),
    onError: (e) => toast.error('No se pudo simular', { description: (e as Error).message }),
  })
  return { seed, simulate }
}
