import { useState } from 'react'
import { Plus } from 'lucide-react'
import { MicButton } from '@/components/common/MicButton'
import { parseTaskInput, scheduleOptions, useVoiceCreate } from '@/features/command-bar'
import { useTaskActions } from '@/features/tasks'
import { cn } from '@/lib/utils'

/** Añadir tarea en línea: Enter crea, Escape limpia. Entiende «mañana a las 10 ~45» y el dictado por voz. */
export function QuickAdd({ day, mobile }: { day: string; mobile: boolean }) {
  const [value, setValue] = useState('')
  const { create } = useTaskActions()
  const voiceCreate = useVoiceCreate(day)

  const submit = () => {
    const raw = value.trim()
    if (!raw) return
    const parsed = parseTaskInput(raw)
    if (!parsed.title) return
    create(parsed.title, scheduleOptions(parsed, day))
    setValue('')
  }

  return (
    <label
      className={cn(
        'group text-muted-foreground focus-within:border-border-strong focus-within:bg-surface-raised hover:bg-surface-overlay/60 flex items-center gap-2.5 rounded-lg border border-transparent px-2 transition-colors duration-120',
        mobile ? 'h-12' : 'h-8',
      )}
    >
      <Plus className="size-4 shrink-0" />
      <input
        data-quick-add
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') submit()
          if (e.key === 'Escape') {
            setValue('')
            e.currentTarget.blur()
          }
        }}
        placeholder="Añadir tarea… o dictarla"
        className={cn(
          'text-foreground placeholder:text-subtle-foreground min-w-0 flex-1 bg-transparent outline-none',
          mobile ? 'text-body-mobile' : 'text-body',
        )}
      />
      <MicButton
        className={mobile ? 'size-11' : 'size-7'}
        onText={(text, final) => {
          if (!final) return setValue(text)
          if (voiceCreate(text)) setValue('')
          else setValue(text)
        }}
      />
    </label>
  )
}
