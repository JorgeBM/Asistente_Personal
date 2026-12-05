import { CalendarCheck, CalendarDays, Settings, Sparkles, Target, type LucideIcon } from 'lucide-react'
import type { View } from '@/lib/ui/store'

export interface NavItem {
  view: View
  label: string
  icon: LucideIcon
}

export const desktopNav: NavItem[] = [
  { view: 'today', label: 'Hoy', icon: CalendarCheck },
  { view: 'calendar', label: 'Calendario', icon: CalendarDays },
  { view: 'plan', label: 'Plan mensual', icon: Target },
  { view: 'inbox', label: 'Bandeja de IA', icon: Sparkles },
]

/** Android: 4 destinos en la barra inferior; Ajustes desde el avatar (CLAUDE.md §5.5) */
export const mobileNav: NavItem[] = [
  { view: 'today', label: 'Hoy', icon: CalendarCheck },
  { view: 'calendar', label: 'Calendario', icon: CalendarDays },
  { view: 'plan', label: 'Plan', icon: Target },
  { view: 'inbox', label: 'Bandeja IA', icon: Sparkles },
]

export const settingsNav: NavItem = { view: 'settings', label: 'Ajustes', icon: Settings }
