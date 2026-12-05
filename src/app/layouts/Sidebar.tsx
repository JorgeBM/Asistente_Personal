import { motion } from 'framer-motion'
import { Command, Moon, PanelLeftClose, PanelLeftOpen, Search, Sun } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { Kbd } from '@/components/common/Kbd'
import { useSuggestions } from '@/features/ai-inbox'
import { useProjects } from '@/features/settings'
import { categoryClasses } from '@/lib/ui/colors'
import { SIDEBAR_COLLAPSED, SIDEBAR_WIDTH, useUi } from '@/lib/ui/store'
import { transitions } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { desktopNav, settingsNav, type NavItem } from './nav'
import { SyncIndicator } from './SyncIndicator'

export function Sidebar({ hidden }: { hidden: boolean }) {
  const ui = useUi()
  const collapsed = ui.sidebarCollapsed
  const { pending } = useSuggestions()
  const { data: projects = [] } = useProjects()
  const dark =
    ui.theme === 'dark' ||
    (ui.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)

  return (
    <motion.aside
      initial={false}
      animate={{ width: hidden ? 0 : collapsed ? SIDEBAR_COLLAPSED : SIDEBAR_WIDTH, opacity: hidden ? 0 : 1 }}
      transition={transitions.view}
      className="border-border bg-surface flex h-full shrink-0 flex-col overflow-hidden border-r"
      aria-label="Navegación"
    >
      <div className={cn('flex h-12 items-center gap-2 px-3', collapsed && 'justify-center px-0')}>
        <div className="bg-primary text-primary-foreground flex size-7 shrink-0 items-center justify-center rounded-lg">
          <span className="text-small font-bold">A</span>
        </div>
        {!collapsed && <span className="text-heading flex-1 truncate">Asistente</span>}
        {!collapsed && (
          <IconButton label="Contraer barra lateral" kbd="Ctrl [" onClick={ui.toggleSidebar}>
            <PanelLeftClose className="size-4" />
          </IconButton>
        )}
      </div>

      <div className="px-2 pb-2">
        <button
          type="button"
          onClick={() => ui.setCommandOpen(true)}
          className={cn(
            'border-border bg-background text-small text-muted-foreground hover:border-border-strong flex h-8 w-full items-center gap-2 rounded-md border px-2 transition-colors duration-120',
            collapsed && 'justify-center px-0',
          )}
          aria-label="Abrir barra rápida"
        >
          <Search className="size-4 shrink-0" />
          {!collapsed && (
            <>
              <span className="flex-1 truncate text-left whitespace-nowrap">Buscar o crear…</span>
              <span className="flex items-center gap-0.5">
                <Kbd>Ctrl</Kbd>
                <Kbd>K</Kbd>
              </span>
            </>
          )}
        </button>
      </div>

      <nav className="space-y-0.5 px-2">
        {desktopNav.map((item) => (
          <NavButton
            key={item.view}
            item={item}
            collapsed={collapsed}
            active={ui.view === item.view}
            badge={item.view === 'inbox' ? pending.length : undefined}
            onClick={() => ui.setView(item.view)}
          />
        ))}
      </nav>

      {!collapsed && (
        <div className="mt-6 px-2">
          <p className="text-micro text-subtle-foreground px-2 pb-1 font-medium tracking-wide uppercase">
            Proyectos
          </p>
          {projects.map((p) => (
            <div
              key={p.id}
              className="text-small text-muted-foreground flex h-7 items-center gap-2.5 rounded-md px-2"
            >
              <span className={cn('size-2 rounded-full', categoryClasses[p.color].dot)} />
              <span className="truncate">{p.name}</span>
            </div>
          ))}
        </div>
      )}

      <div className="flex-1" />

      <div className={cn('border-border space-y-0.5 border-t p-2')}>
        <NavButton
          item={settingsNav}
          collapsed={collapsed}
          active={ui.view === 'settings'}
          onClick={() => ui.setView('settings')}
        />
        <div className={cn('flex items-center gap-1 px-1 pt-1', collapsed && 'flex-col')}>
          <SyncIndicator collapsed={collapsed} />
          <IconButton
            label={dark ? 'Tema claro' : 'Tema pizarra'}
            onClick={() => ui.setTheme(dark ? 'light' : 'dark')}
          >
            {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </IconButton>
          <IconButton label="Atajos de teclado" kbd="?" onClick={() => ui.setShortcutsOpen(true)}>
            <Command className="size-4" />
          </IconButton>
          {collapsed && (
            <IconButton label="Expandir barra lateral" kbd="Ctrl [" onClick={ui.toggleSidebar}>
              <PanelLeftOpen className="size-4" />
            </IconButton>
          )}
        </div>
      </div>
    </motion.aside>
  )
}

function NavButton({
  item,
  collapsed,
  active,
  badge,
  onClick,
}: {
  item: NavItem
  collapsed: boolean
  active: boolean
  badge?: number
  onClick: () => void
}) {
  const btn = (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'text-body relative flex h-8 w-full items-center gap-2.5 rounded-md px-2 transition-colors duration-120',
        active
          ? 'bg-surface-overlay text-foreground'
          : 'text-muted-foreground hover:bg-surface-overlay/60 hover:text-foreground',
        collapsed && 'justify-center px-0',
      )}
    >
      <item.icon className={cn('size-4 shrink-0', active && item.view === 'inbox' && 'text-ai')} />
      {!collapsed && <span className="flex-1 truncate text-left">{item.label}</span>}
      {!!badge && (
        <span
          className={cn(
            'bg-ai/15 text-micro text-ai tabular rounded-full font-semibold',
            collapsed ? 'bg-ai absolute top-0.5 right-1 size-2 p-0' : 'px-1.5',
          )}
        >
          {!collapsed && badge}
        </span>
      )}
    </button>
  )
  if (!collapsed) return btn
  return (
    <Tooltip>
      <TooltipTrigger asChild>{btn}</TooltipTrigger>
      <TooltipContent side="right">{item.label}</TooltipContent>
    </Tooltip>
  )
}

export function IconButton({
  label,
  kbd,
  onClick,
  children,
}: {
  label: string
  kbd?: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          onClick={onClick}
          className="text-muted-foreground hover:bg-surface-overlay hover:text-foreground flex size-7 shrink-0 items-center justify-center rounded-md transition-colors duration-120"
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent side="right">
        {label} {kbd && <Kbd className="ml-1">{kbd}</Kbd>}
      </TooltipContent>
    </Tooltip>
  )
}
