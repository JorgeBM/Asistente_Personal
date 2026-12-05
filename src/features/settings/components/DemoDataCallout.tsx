import { Database, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { backend } from '@/lib/supabase/client'
import { useDemoActions, useProfile, useProjects } from '../hooks/useSettings'

/**
 * Bienvenida en una cuenta nueva (sin proyectos ni tareas): ofrece cargar datos de ejemplo
 * o empezar en blanco. Se oculta en cuanto hay datos.
 */
export function DemoDataCallout({ hasTasks }: { hasTasks: boolean }) {
  const { data: projects, isSuccess } = useProjects()
  const { data: profile } = useProfile()
  const { seed } = useDemoActions()
  if (backend !== 'supabase' || !isSuccess || hasTasks || (projects?.length ?? 0) > 0) return null

  return (
    <div className="border-primary/30 bg-primary/6 flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center">
      <Sparkles className="text-primary size-5 shrink-0" />
      <div className="flex-1 space-y-0.5">
        <p className="text-heading">Bienvenido{profile?.display_name ? `, ${profile.display_name}` : ''}</p>
        <p className="text-small text-muted-foreground">
          Tu cuenta está vacía. Crea tu primera tarea abajo o carga datos de ejemplo para explorar
          calendario, plan y Bandeja de IA.
        </p>
      </div>
      <Button size="sm" onClick={() => seed.mutate()} disabled={seed.isPending} className="shrink-0">
        <Database /> Cargar datos de ejemplo
      </Button>
    </div>
  )
}
