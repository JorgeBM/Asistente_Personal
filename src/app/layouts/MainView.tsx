import { AnimatePresence, motion } from 'framer-motion'
import { CalendarView } from '@/features/calendar'
import { InboxView } from '@/features/ai-inbox'
import { PlanView } from '@/features/planning'
import { SettingsView } from '@/features/settings'
import { TodayDashboard } from '@/features/today'
import { useUi } from '@/lib/ui/store'

/** Vista principal con transición suave al cambiar de sección. */
export function MainView() {
  const view = useUi((s) => s.view)
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={view}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
        className="h-full min-h-0"
      >
        {view === 'calendar' && <CalendarView />}
        {view === 'today' && <TodayDashboard />}
        {view === 'plan' && <PlanView />}
        {view === 'inbox' && <InboxView />}
        {view === 'settings' && <SettingsView />}
      </motion.div>
    </AnimatePresence>
  )
}
