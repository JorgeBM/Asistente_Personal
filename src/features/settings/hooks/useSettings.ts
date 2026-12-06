import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { qk, upsertRow, useOptimisticMutation } from '@/lib/query'
import { bySortKey } from '@/lib/ordering'
import { NOT_SYNCED } from '@/lib/supabase/types'
import type { AutoApproveRule, CalendarSource, Profile, Project } from '@/lib/supabase/types'
import * as api from '../api/settings'

export const useProfile = () => useQuery({ queryKey: qk.profile, queryFn: api.getProfile })
export const useProjects = () => useQuery({ queryKey: qk.projects, queryFn: api.listProjects })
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

type ProjectInput = Pick<Project, 'id' | 'name' | 'color' | 'sort_key'>

export const useCreateProject = () =>
  useOptimisticMutation<ProjectInput, Project, Project[]>({
    queryKey: qk.projects,
    mutationFn: api.createProject,
    apply: (l, p) => [
      ...(l ?? []),
      { ...p, icon: null, created_at: NOT_SYNCED, updated_at: NOT_SYNCED, deleted_at: null },
    ],
    reconcile: (l, row) => upsertRow(l, row),
    errorMessage: 'No se pudo crear el proyecto',
  })

export const useUpdateProject = () =>
  useOptimisticMutation<{ id: string; patch: Partial<Pick<Project, 'name' | 'color'>> }, Project, Project[]>({
    queryKey: qk.projects,
    mutationFn: ({ id, patch }) => api.updateProject(id, patch),
    apply: (l, { id, patch }) => (l ?? []).map((p) => (p.id === id ? { ...p, ...patch } : p)),
  })

/** Borrado lógico con Deshacer (CLAUDE.md §5.6). Las tareas del proyecto se conservan sin color. */
export function useDeleteProject() {
  const qc = useQueryClient()
  const remove = useOptimisticMutation<Project, void, Project[]>({
    queryKey: qk.projects,
    mutationFn: (p) => api.deleteProject(p.id),
    apply: (l, p) => (l ?? []).filter((x) => x.id !== p.id),
    errorMessage: 'No se pudo eliminar el proyecto',
  })
  // El toast se lanza ya: la fila se desmonta al quitarla y perdería el callback de mutate().
  return (project: Project) => {
    remove.mutate(project)
    toast(`Proyecto «${project.name}» eliminado`, {
      duration: 5000,
      action: {
        label: 'Deshacer',
        onClick: () => {
          qc.setQueryData<Project[]>(qk.projects, (l) =>
            [...(l ?? []).filter((x) => x.id !== project.id), project].sort(bySortKey),
          )
          api
            .deleteProject(project.id, true)
            .catch(() => void qc.invalidateQueries({ queryKey: qk.projects }))
        },
      },
    })
  }
}
