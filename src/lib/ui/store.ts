import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { addDays, addMonths, addWeeks } from 'date-fns'
import { fromDateString, toDateString } from '@/lib/time'
import type { ThemeMode } from '@/lib/supabase/types'
import { DEFAULT_REMINDERS, type ReminderSettings } from '@/lib/reminders/reminders'

export type View = 'today' | 'calendar' | 'plan' | 'inbox' | 'settings'
export type CalendarMode = 'day' | 'week' | 'month'
export const ACCENTS = ['indigo', 'blue', 'teal', 'green', 'amber', 'pink'] as const
export type Accent = (typeof ACCENTS)[number]
export type RightTab = 'today' | 'inbox'

export const SIDEBAR_WIDTH = 240
export const SIDEBAR_COLLAPSED = 56
export const RIGHT_MIN = 320
export const RIGHT_MAX = 400

interface UiState {
  theme: ThemeMode
  accent: Accent
  view: View
  calendarMode: CalendarMode
  /** Día de referencia de calendario y "Hoy" ('yyyy-MM-dd') */
  selectedDate: string
  sidebarCollapsed: boolean
  rightCollapsed: boolean
  focusMode: boolean
  rightWidth: number
  rightTab: RightTab
  /** Día ('yyyy-MM-dd') en que se cerró el resumen diario por última vez */
  briefingSeenOn: string | null
  /** Recordatorios: ajuste de este dispositivo (no se sincroniza) */
  reminders: ReminderSettings
  commandOpen: boolean
  shortcutsOpen: boolean

  setTheme: (t: ThemeMode) => void
  setAccent: (a: Accent) => void
  setView: (v: View) => void
  setCalendarMode: (m: CalendarMode) => void
  setSelectedDate: (d: string) => void
  goToday: () => void
  step: (dir: 1 | -1) => void
  toggleSidebar: () => void
  toggleRight: () => void
  toggleFocus: () => void
  setRightWidth: (w: number) => void
  setRightTab: (t: RightTab) => void
  setReminders: (r: Partial<ReminderSettings>) => void
  setBriefingSeenOn: (d: string | null) => void
  setCommandOpen: (o: boolean) => void
  setShortcutsOpen: (o: boolean) => void
}

export const useUi = create<UiState>()(
  persist(
    (set, get) => ({
      theme: 'dark',
      accent: 'indigo',
      view: 'today', // "Hoy" es la vista principal en ambas plataformas
      calendarMode: 'week',
      selectedDate: toDateString(new Date()),
      sidebarCollapsed: false,
      rightCollapsed: false,
      focusMode: false,
      rightWidth: 360,
      rightTab: 'today',
      briefingSeenOn: null,
      reminders: DEFAULT_REMINDERS,
      commandOpen: false,
      shortcutsOpen: false,

      setTheme: (theme) => set({ theme }),
      setAccent: (accent) => set({ accent }),
      setView: (view) => set({ view }),
      setCalendarMode: (calendarMode) => set({ calendarMode, view: 'calendar' }),
      setSelectedDate: (selectedDate) => set({ selectedDate }),
      goToday: () => set({ selectedDate: toDateString(new Date()) }),
      step: (dir) => {
        const { view, calendarMode, selectedDate } = get()
        const d = fromDateString(selectedDate)
        const mode = view === 'plan' ? 'month' : view === 'calendar' ? calendarMode : 'day'
        const next =
          mode === 'month' ? addMonths(d, dir) : mode === 'week' ? addWeeks(d, dir) : addDays(d, dir)
        set({ selectedDate: toDateString(next) })
      },
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed, focusMode: false })),
      toggleRight: () => set((s) => ({ rightCollapsed: !s.rightCollapsed, focusMode: false })),
      toggleFocus: () => set((s) => ({ focusMode: !s.focusMode })),
      setRightWidth: (w) => set({ rightWidth: Math.min(RIGHT_MAX, Math.max(RIGHT_MIN, w)) }),
      setRightTab: (rightTab) => set({ rightTab, rightCollapsed: false, focusMode: false }),
      setBriefingSeenOn: (briefingSeenOn) => set({ briefingSeenOn }),
      setReminders: (r) => set((s) => ({ reminders: { ...s.reminders, ...r } })),
      setCommandOpen: (commandOpen) => set({ commandOpen }),
      setShortcutsOpen: (shortcutsOpen) => set({ shortcutsOpen }),
    }),
    {
      name: 'asistente-ui-v2',
      // La fecha y los modales no se persisten: siempre se abre en "hoy"
      partialize: ({
        theme,
        accent,
        view,
        calendarMode,
        sidebarCollapsed,
        rightCollapsed,
        rightWidth,
        rightTab,
        briefingSeenOn,
        reminders,
      }) => ({
        theme,
        accent,
        view,
        calendarMode,
        sidebarCollapsed,
        rightCollapsed,
        rightWidth,
        rightTab,
        briefingSeenOn,
        reminders,
      }),
    },
  ),
)

/** Estado efímero del arrastre: previsualización del bloque fantasma en el calendario. */
interface DragPreviewState {
  preview: { day: string; startMin: number; duration: number; title: string } | null
  setPreview: (p: DragPreviewState['preview']) => void
}
export const useDragPreview = create<DragPreviewState>((set) => ({
  preview: null,
  setPreview: (preview) => set({ preview }),
}))
