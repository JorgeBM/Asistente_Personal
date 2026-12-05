import { RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAccounts, useSyncMail } from '@/features/accounts'
import { cn } from '@/lib/utils'

/** Fuerza la lectura del correo (además de la sincronización periódica del servidor). */
export function SyncMailButton({ className }: { className?: string }) {
  const { data: accounts = [] } = useAccounts()
  const sync = useSyncMail()
  if (accounts.length === 0) return null
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      className={className}
      aria-label="Buscar tareas en el correo ahora"
      title="Buscar tareas en el correo ahora"
      disabled={sync.isPending}
      onClick={() => sync.mutate(undefined)}
    >
      <RefreshCw className={cn('size-4', sync.isPending && 'animate-spin')} />
    </Button>
  )
}
