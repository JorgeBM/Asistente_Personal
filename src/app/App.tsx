import { useOAuthReturn } from '@/features/accounts'
import { LoginScreen } from '@/features/auth'
import { useIsMobile } from '@/lib/platform'
import { backend } from '@/lib/supabase/client'
import { useSession } from '@/lib/supabase/session'
import { AppProviders } from './providers/AppProviders'
import { DesktopShell } from './layouts/DesktopShell'
import { MobileShell } from './layouts/MobileShell'

/** Con Supabase: espera a resolver la sesión (sin parpadeo) y pide acceso si no la hay. */
function AuthGate() {
  const mobile = useIsMobile()
  const ready = useSession((s) => s.ready)
  const signedIn = useSession((s) => !!s.session)
  useOAuthReturn()
  if (backend === 'supabase' && !ready) return <div className="bg-background h-full" aria-busy="true" />
  if (backend === 'supabase' && !signedIn) return <LoginScreen />
  return mobile ? <MobileShell /> : <DesktopShell />
}

export function App() {
  return (
    <AppProviders>
      <AuthGate />
    </AppProviders>
  )
}
