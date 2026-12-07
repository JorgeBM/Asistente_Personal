import { Toaster } from 'sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useIsMobile } from '@/lib/platform'
import { useUi } from '@/lib/ui/store'
import { AuthProvider } from './AuthProvider'
import { QueryProvider } from './QueryProvider'
import { BackButtonSync } from './BackButtonSync'
import { RealtimeSync } from './RealtimeSync'
import { RecurrenceSync } from './RecurrenceSync'
import { RemindersSync } from './RemindersSync'
import { ShareSync } from './ShareSync'
import { ThemeSync } from './ThemeSync'

function AppToaster() {
  const mobile = useIsMobile()
  const theme = useUi((s) => s.theme)
  return (
    <Toaster
      theme={theme}
      position={mobile ? 'top-center' : 'bottom-right'}
      duration={5000}
      offset={mobile ? 16 : 20}
      toastOptions={{
        classNames: {
          toast:
            '!bg-surface-raised !border-border-strong !text-foreground !shadow-popover !rounded-xl !font-sans',
          description: '!text-muted-foreground',
          actionButton: '!bg-primary !text-primary-foreground !font-medium',
        },
      }}
    />
  )
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <QueryProvider>
        <TooltipProvider delayDuration={400}>
          <ThemeSync />
          <RealtimeSync />
          <RemindersSync />
          <ShareSync />
          <RecurrenceSync />
          <BackButtonSync />
          {children}
          <AppToaster />
        </TooltipProvider>
      </QueryProvider>
    </AuthProvider>
  )
}
