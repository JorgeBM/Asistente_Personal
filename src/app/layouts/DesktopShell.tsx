import { useEffect } from 'react'
import { PanelRightOpen } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { CommandBar } from '@/features/command-bar'
import { hasCustomTitleBar, onQuickAddRequest } from '@/lib/platform/window'
import { useUi } from '@/lib/ui/store'
import { AppDndContext } from '../dnd/AppDndContext'
import { useGlobalHotkeys } from '../useGlobalHotkeys'
import { MainView } from './MainView'
import { RightPanel } from './RightPanel'
import { ShortcutsDialog } from './ShortcutsDialog'
import { Sidebar, IconButton } from './Sidebar'
import { TitleBar } from './TitleBar'

/** Windows / desktop: 3 columnas colapsables (CLAUDE.md §5.5). */
export function DesktopShell() {
  const { focusMode, rightCollapsed, toggleRight, view } = useUi()
  useGlobalHotkeys(true)
  useEffect(() => onQuickAddRequest(() => useUi.getState().setCommandOpen(true)), [])
  const rightHidden = focusMode || rightCollapsed || view === 'settings'

  return (
    <AppDndContext>
      <div className="bg-background flex h-full flex-col overflow-hidden">
        {hasCustomTitleBar() && <TitleBar />}
        <div className="flex min-h-0 flex-1">
          <Sidebar hidden={focusMode} />
          <main className="relative min-w-[480px] flex-1">
            <MainView />
            <AnimatePresence>
              {rightHidden && view !== 'settings' && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="border-border bg-surface-raised shadow-popover absolute right-4 bottom-4 z-50 rounded-lg border"
                >
                  <IconButton
                    label={focusMode ? 'Salir del modo foco' : 'Mostrar panel'}
                    kbd={focusMode ? 'Ctrl \\' : 'Ctrl ]'}
                    onClick={focusMode ? useUi.getState().toggleFocus : toggleRight}
                  >
                    <PanelRightOpen className="size-4" />
                  </IconButton>
                </motion.div>
              )}
            </AnimatePresence>
          </main>
          <RightPanel hidden={rightHidden} />
        </div>
      </div>
      <CommandBar />
      <ShortcutsDialog />
    </AppDndContext>
  )
}
