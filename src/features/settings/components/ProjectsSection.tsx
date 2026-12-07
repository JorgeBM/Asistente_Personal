import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { keyAtEnd } from '@/lib/ordering'
import { CATEGORY_COLORS } from '@/lib/supabase/types'
import { useCreateProject, useProjects } from '../hooks/useSettings'
import { ProjectRow } from './ProjectRow'
import { SettingsSection } from './SettingsSection'

/** Proyectos: dan color a tareas y bloques. Crear, renombrar, recolorear y eliminar. */
export function ProjectsSection() {
  const { data: projects = [] } = useProjects()
  const create = useCreateProject()
  const [name, setName] = useState('')

  const add = () => {
    const clean = name.trim().slice(0, 80)
    if (!clean) return
    create.mutate({
      id: crypto.randomUUID(),
      name: clean,
      color: CATEGORY_COLORS[projects.length % CATEGORY_COLORS.length],
      sort_key: keyAtEnd(projects.map((p) => p.sort_key)),
    })
    setName('')
  }

  return (
    <SettingsSection title="Proyectos" description="Dan color a tus tareas y bloques del calendario.">
      {projects.map((p) => (
        <ProjectRow key={p.id} project={p} />
      ))}
      <form
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
      >
        <Input
          value={name}
          maxLength={80}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nuevo proyecto…"
          aria-label="Nombre del nuevo proyecto"
          className="h-8"
        />
        <Button type="submit" variant="secondary" size="sm" disabled={!name.trim()}>
          <Plus /> Añadir
        </Button>
      </form>
    </SettingsSection>
  )
}
