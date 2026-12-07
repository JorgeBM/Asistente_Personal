import { useState } from 'react'
import { motion } from 'framer-motion'
import { Moon, Plus, Search, Settings, Sun } from 'lucide-react'
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { Button } from '@/components/ui/button'
import { MicButton } from '@/components/common/MicButton'
import { CommandBar, parseTaskInput, scheduleOptions, useVoiceCreate } from '@/features/command-bar'
import { useSuggestions } from '@/features/ai-inbox'
import { useTaskActions } from '@/features/tasks'
import { hapticTick } from '@/lib/platform'
import { toDateString } from '@/lib/time'
import { useUi } from '@/lib/ui/store'
import { cn } from '@/lib/utils'
import { addDays } from 'date-fns'
import { AppDndContext } from '../dnd/AppDndContext'
import { MainView } from './MainView'
import { mobileNav } from './nav'

/** Android: navegación inferior para una mano + FAB + bottom sheets (CLAUDE.md §5.5). */
export function MobileShell() {
  const ui = useUi()
  const { pending } = useSuggestions()
  const [createOpen, setCreateOpen] = useState(false)
  // El widget de inicio pide la creación rápida a través del store
  const commandOpen = useUi((s) => s.commandOpen)

  return (
    <AppDndContext>
      <div className="bg-background safe-top flex h-full flex-col">
        <main className="min-h-0 flex-1">
          <MainView />
        </main>

        {/* FAB en la zona del pulgar */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={() => {
            hapticTick()
            setCreateOpen(true)
          }}
          className="bg-primary text-primary-foreground shadow-popover fixed right-4 bottom-[calc(76px+env(safe-area-inset-bottom))] z-40 flex size-14 items-center justify-center rounded-2xl"
          aria-label="Crear tarea"
        >
          <Plus className="size-6" />
        </motion.button>

        <nav
          className="border-border bg-surface/95 safe-bottom relative z-30 grid shrink-0 grid-cols-4 border-t backdrop-blur"
          aria-label="Navegación principal"
        >
          {mobileNav.map((item) => {
            const active = ui.view === item.view
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => {
                  if (item.view === 'today') ui.goToday()
                  ui.setView(item.view)
                }}
                aria-current={active ? 'page' : undefined}
                className="relative flex h-16 flex-col items-center justify-center gap-1"
              >
                {active && (
                  <motion.span
                    layoutId="mobile-nav-pill"
                    className="bg-primary/15 absolute top-2 h-8 w-14 rounded-full"
                    transition={{ type: 'spring', stiffness: 400, damping: 34 }}
                  />
                )}
                <span className="relative">
                  <item.icon className={cn('size-5', active ? 'text-primary' : 'text-muted-foreground')} />
                  {item.view === 'inbox' && pending.length > 0 && (
                    <span className="bg-ai text-micro text-background tabular absolute -top-1.5 -right-2.5 min-w-4 rounded-full px-1 text-center font-semibold">
                      {pending.length}
                    </span>
                  )}
                </span>
                <span
                  className={cn(
                    'text-micro relative',
                    active ? 'text-foreground font-semibold' : 'text-muted-foreground',
                  )}
                >
                  {item.label}
                </span>
              </button>
            )
          })}
        </nav>
      </div>

      <QuickCreateSheet
        open={createOpen || commandOpen}
        onOpenChange={(o) => {
          setCreateOpen(o)
          if (!o) useUi.getState().setCommandOpen(false)
        }}
      />
      <CommandBar />
    </AppDndContext>
  )
}

/** Bottom sheet de creación rápida con lenguaje natural. */
function QuickCreateSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const ui = useUi()
  const { create } = useTaskActions()
  const voiceCreate = useVoiceCreate(null)
  const [text, setText] = useState('')
  const parsed = parseTaskInput(text)
  const [day, setDay] = useState<'hoy' | 'mañana' | 'sin'>('hoy')
  const today = toDateString(new Date())
  const chosen =
    parsed.plannedDate ??
    (day === 'hoy' ? today : day === 'mañana' ? toDateString(addDays(new Date(), 1)) : null)
  const dark = ui.theme !== 'light'

  const submit = () => {
    if (!parsed.title) return
    create(parsed.title, scheduleOptions(parsed, chosen))
    hapticTick()
    setText('')
    onOpenChange(false)
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="border-border-strong bg-surface-raised">
        <DrawerHeader className="text-left">
          <DrawerTitle className="text-title">Nueva tarea</DrawerTitle>
          <DrawerDescription>Escribe o dicta: «Llamar a Ana mañana a las 10, 15 minutos»</DrawerDescription>
        </DrawerHeader>
        <div className="space-y-4 px-4 pb-[calc(16px+env(safe-area-inset-bottom))]">
          <div className="relative">
            <input
              autoFocus
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && submit()}
              placeholder="¿Qué tienes que hacer?"
              className="border-border-strong bg-background text-body-mobile focus:border-primary h-12 w-full rounded-xl border pr-14 pl-4 outline-none"
            />
            <MicButton
              className="absolute top-0.5 right-1 size-11"
              onText={(t, final) => {
                setText(t)
                if (final && voiceCreate(t, 'voice')) {
                  setText('')
                  onOpenChange(false)
                }
              }}
            />
          </div>
          <div className="flex gap-2">
            {(['hoy', 'mañana', 'sin'] as const).map((d) => (
              <button
                key={d}
                type="button"
                disabled={!!parsed.plannedDate}
                onClick={() => setDay(d)}
                className={cn(
                  'text-small h-10 flex-1 rounded-full border transition-colors duration-120 disabled:opacity-40',
                  day === d && !parsed.plannedDate
                    ? 'border-primary bg-primary/12 text-foreground'
                    : 'border-border text-muted-foreground',
                )}
              >
                {{ hoy: 'Hoy', mañana: 'Mañana', sin: 'Sin fecha' }[d]}
              </button>
            ))}
          </div>
          {parsed.dayLabel && <p className="text-small text-primary">Detectado: {parsed.dayLabel}</p>}
          <Button size="lg" className="w-full" disabled={!parsed.title} onClick={submit}>
            Crear tarea
          </Button>
          <div className="border-border grid grid-cols-3 gap-2 border-t pt-4">
            <SheetAction
              icon={Search}
              label="Buscar"
              onClick={() => {
                onOpenChange(false)
                ui.setCommandOpen(true)
              }}
            />
            <SheetAction
              icon={dark ? Sun : Moon}
              label={dark ? 'Tema claro' : 'Tema pizarra'}
              onClick={() => ui.setTheme(dark ? 'light' : 'dark')}
            />
            <SheetAction
              icon={Settings}
              label="Ajustes"
              onClick={() => {
                onOpenChange(false)
                ui.setView('settings')
              }}
            />
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  )
}

function SheetAction({
  icon: Icon,
  label,
  onClick,
}: {
  icon: typeof Search
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-caption text-muted-foreground active:bg-surface-overlay flex h-16 flex-col items-center justify-center gap-1 rounded-xl"
    >
      <Icon className="size-5" />
      {label}
    </button>
  )
}
