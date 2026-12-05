import { Mail, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { backend } from '@/lib/supabase/client'
import { useUi } from '@/lib/ui/store'
import { useAccounts } from '@/features/accounts'
import { useProfile } from '../hooks/useSettings'

/**
 * Bienvenida en una cuenta real sin tareas ni correo conectado: invita a conectar Gmail/Outlook.
 * Se oculta en cuanto hay tareas o alguna cuenta de correo.
 */
export function WelcomeCallout({ hasTasks }: { hasTasks: boolean }) {
  const { data: accounts, isSuccess } = useAccounts()
  const { data: profile } = useProfile()
  const setView = useUi((s) => s.setView)
  if (backend !== 'supabase' || !isSuccess || hasTasks || (accounts?.length ?? 0) > 0) return null

  return (
    <div className="border-primary/30 bg-primary/6 flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center">
      <Sparkles className="text-primary size-5 shrink-0" />
      <div className="flex-1 space-y-0.5">
        <p className="text-heading">Bienvenido{profile?.display_name ? `, ${profile.display_name}` : ''}</p>
        <p className="text-small text-muted-foreground">
          Crea tu primera tarea abajo o conecta tu correo: las peticiones que recibas aparecerán en la Bandeja
          como tareas sugeridas.
        </p>
      </div>
      <Button size="sm" onClick={() => setView('settings')} className="shrink-0">
        <Mail /> Conectar correo
      </Button>
    </div>
  )
}
