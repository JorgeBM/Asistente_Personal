import { useState } from 'react'
import {
  CalendarDays,
  CalendarRange,
  Columns3,
  Crosshair,
  Keyboard,
  ListTodo,
  Monitor,
  Moon,
  Plus,
  Settings,
  Sparkles,
  Sun,
  Target,
  CalendarCheck,
} from 'lucide-react'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from '@/components/ui/command'
import { useTaskActions, useTasks, isDone } from '@/features/tasks'
import { useSuggestions } from '@/features/ai-inbox'
import { useIsMobile } from '@/lib/platform'
import { fmt, fromDateString } from '@/lib/time'
import { useUi, type View } from '@/lib/ui/store'
import { MicButton } from '@/components/common/MicButton'
import { useVoiceCreate } from '../hooks/useVoiceCreate'
import { parseTaskInput, scheduleOptions } from '../model/parse'

/** Barra rápida Ctrl+K: crear en lenguaje natural, navegar, buscar y ajustar. */
export function CommandBar() {
  const mobile = useIsMobile()
  const ui = useUi()
  const [search, setSearch] = useState('')
  const { create } = useTaskActions()
  const voiceCreate = useVoiceCreate(null)
  const { data: tasks = [] } = useTasks()
  const { pending } = useSuggestions()

  const close = () => {
    ui.setCommandOpen(false)
    setSearch('')
  }
  const run = (fn: () => void) => () => {
    fn()
    close()
  }
  const go = (view: View) => run(() => ui.setView(view))

  const parsed = parseTaskInput(search)
  const matches =
    search.trim().length >= 2
      ? tasks
          .filter(
            (t) => !t.deleted_at && !t.parent_task_id && t.title.toLowerCase().includes(search.toLowerCase()),
          )
          .slice(0, 5)
      : []

  return (
    <CommandDialog
      open={ui.commandOpen}
      onOpenChange={(o) => (o ? ui.setCommandOpen(true) : close())}
      title="Barra rápida"
      description="Crea tareas, navega o cambia ajustes"
      showCloseButton={false}
      className="border-border-strong bg-surface-raised shadow-popover top-[18%] translate-y-0 sm:max-w-xl"
    >
      <div className="absolute top-2 right-3 z-10">
        <MicButton
          className="size-8"
          onText={(text, final) => {
            setSearch(text)
            if (final && voiceCreate(text)) close()
          }}
        />
      </div>
      <CommandInput
        value={search}
        onValueChange={setSearch}
        placeholder="Escribe una tarea («Llamar a Ana mañana ~15») o un comando…"
      />
      <CommandList className="max-h-[min(60vh,420px)]">
        {!parsed.title && <CommandEmpty>Sin resultados.</CommandEmpty>}

        {matches.length > 0 && (
          <CommandGroup heading="Tareas">
            {matches.map((t) => (
              <CommandItem
                key={t.id}
                value={`tarea ${t.title} ${t.id}`}
                onSelect={run(() => {
                  if (t.planned_date) ui.setSelectedDate(t.planned_date)
                  ui.setView(mobile ? 'today' : 'calendar')
                  if (!mobile) ui.setRightTab('today')
                })}
              >
                <ListTodo />
                <span className={isDone(t) ? 'text-muted-foreground truncate line-through' : 'truncate'}>
                  {t.title}
                </span>
                <CommandShortcut>
                  {t.planned_date ? fmt(fromDateString(t.planned_date), 'd MMM') : 'Backlog'}
                </CommandShortcut>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        <CommandGroup heading="Ir a">
          <CommandItem onSelect={go('calendar')}>
            <CalendarDays /> Calendario
          </CommandItem>
          <CommandItem
            onSelect={run(() => {
              ui.setView(mobile ? 'today' : 'calendar')
              ui.goToday()
            })}
          >
            <CalendarCheck /> Hoy <CommandShortcut>.</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={go('plan')}>
            <Target /> Plan mensual
          </CommandItem>
          <CommandItem onSelect={go('inbox')}>
            <Sparkles /> Bandeja de IA
            {pending.length > 0 && <CommandShortcut>{pending.length} pendientes</CommandShortcut>}
          </CommandItem>
          <CommandItem onSelect={go('settings')}>
            <Settings /> Ajustes
          </CommandItem>
        </CommandGroup>

        {!mobile && (
          <CommandGroup heading="Vista">
            <CommandItem onSelect={run(() => ui.setCalendarMode('day'))}>
              <CalendarDays /> Vista día <CommandShortcut>T</CommandShortcut>
            </CommandItem>
            <CommandItem onSelect={run(() => ui.setCalendarMode('week'))}>
              <CalendarRange /> Vista semana <CommandShortcut>W</CommandShortcut>
            </CommandItem>
            <CommandItem onSelect={run(() => ui.setCalendarMode('month'))}>
              <CalendarRange /> Vista mes <CommandShortcut>M</CommandShortcut>
            </CommandItem>
            <CommandItem onSelect={run(ui.toggleSidebar)}>
              <Columns3 /> Mostrar/ocultar barra lateral <CommandShortcut>Ctrl [</CommandShortcut>
            </CommandItem>
            <CommandItem onSelect={run(ui.toggleRight)}>
              <Columns3 /> Mostrar/ocultar panel derecho <CommandShortcut>Ctrl ]</CommandShortcut>
            </CommandItem>
            <CommandItem onSelect={run(ui.toggleFocus)}>
              <Crosshair /> Modo foco <CommandShortcut>Ctrl \</CommandShortcut>
            </CommandItem>
          </CommandGroup>
        )}

        <CommandSeparator />
        <CommandGroup heading="Tema">
          <CommandItem onSelect={run(() => ui.setTheme('dark'))}>
            <Moon /> Tema pizarra (oscuro)
          </CommandItem>
          <CommandItem onSelect={run(() => ui.setTheme('light'))}>
            <Sun /> Tema claro
          </CommandItem>
          <CommandItem onSelect={run(() => ui.setTheme('system'))}>
            <Monitor /> Tema del sistema
          </CommandItem>
          {!mobile && (
            <CommandItem onSelect={run(() => ui.setShortcutsOpen(true))}>
              <Keyboard /> Atajos de teclado <CommandShortcut>?</CommandShortcut>
            </CommandItem>
          )}
        </CommandGroup>
        {/* Al final: si nada más coincide, es el primer resultado y Enter crea la tarea */}
        {parsed.title && (
          <CommandGroup heading="Crear" forceMount>
            <CommandItem
              forceMount
              value={`crear ${search}`}
              onSelect={run(() =>
                create(parsed.title, { ...scheduleOptions(parsed, null), source: 'command_bar' }),
              )}
            >
              <Plus />
              <span className="truncate">
                Crear «{parsed.title}»
                <span className="text-muted-foreground">
                  {' '}
                  · {parsed.dayLabel ?? (parsed.time ? 'Hoy' : 'Sin fecha')}
                  {parsed.time ? ` · ${parsed.time}` : ''}
                  {parsed.estimateMinutes ? ` · ${parsed.estimateMinutes} min` : ''}
                </span>
              </span>
              <CommandShortcut>↵</CommandShortcut>
            </CommandItem>
          </CommandGroup>
        )}
      </CommandList>
    </CommandDialog>
  )
}
