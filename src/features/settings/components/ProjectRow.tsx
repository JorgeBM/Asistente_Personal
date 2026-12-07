import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { categoryClasses } from '@/lib/ui/colors'
import { CATEGORY_COLORS, type CategoryColor, type Project } from '@/lib/supabase/types'
import { cn } from '@/lib/utils'
import { useDeleteProject, useUpdateProject } from '../hooks/useSettings'
import { SettingsRow } from './SettingsSection'

const colorNames: Record<CategoryColor, string> = {
  slate: 'Pizarra',
  blue: 'Azul',
  violet: 'Violeta',
  pink: 'Rosa',
  red: 'Rojo',
  amber: 'Ámbar',
  green: 'Verde',
  teal: 'Turquesa',
}

export function ProjectRow({ project }: { project: Project }) {
  const update = useUpdateProject()
  const remove = useDeleteProject()
  const [draft, setDraft] = useState<string | null>(null)
  const [open, setOpen] = useState(false)

  const commit = () => {
    const next = (draft ?? '').trim().slice(0, 80)
    if (next && next !== project.name) update.mutate({ id: project.id, patch: { name: next } })
    setDraft(null)
  }

  return (
    <SettingsRow>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          aria-label={`Color de ${project.name}: ${colorNames[project.color]}`}
          className="focus-visible:ring-ring flex size-7 shrink-0 items-center justify-center rounded-md outline-none focus-visible:ring-2"
        >
          <span className={cn('size-3 rounded-full', categoryClasses[project.color].dot)} />
        </PopoverTrigger>
        <PopoverContent align="start" className="grid w-auto grid-cols-4 gap-1 p-2">
          {CATEGORY_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              title={colorNames[c]}
              aria-label={colorNames[c]}
              aria-pressed={project.color === c}
              onClick={() => {
                if (c !== project.color) update.mutate({ id: project.id, patch: { color: c } })
                setOpen(false)
              }}
              className={cn(
                'hover:bg-surface-overlay flex size-8 items-center justify-center rounded-md',
                project.color === c && 'bg-surface-overlay',
              )}
            >
              <span className={cn('size-4 rounded-full', categoryClasses[c].dot)} />
            </button>
          ))}
        </PopoverContent>
      </Popover>
      <Input
        value={draft ?? project.name}
        maxLength={80}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
          if (e.key === 'Escape') setDraft(null)
        }}
        aria-label={`Nombre del proyecto ${project.name}`}
        className="hover:border-border h-8 flex-1 border-transparent bg-transparent px-2 shadow-none"
      />
      <Button
        variant="ghost"
        size="icon"
        className="text-muted-foreground hover:text-danger size-8"
        aria-label={`Eliminar ${project.name}`}
        onClick={() => remove(project)}
      >
        <Trash2 />
      </Button>
    </SettingsRow>
  )
}
