import { useState } from 'react'
import { formatDistanceToNow } from 'date-fns'
import { es } from 'date-fns/locale'
import { AlertTriangle, CalendarOff, ChevronDown, Mail, RefreshCw, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import type { EmailAccount } from '@/lib/supabase/types'
import {
  addSender,
  hasCalendarAccess,
  providerLabel,
  useConnectAccount,
  useDisconnectAccount,
  useSyncMail,
  useUpdateIgnoredSenders,
} from '@/features/accounts'

function StatusLabel({ account }: { account: EmailAccount }) {
  if (account.status === 'needs_reauth')
    return (
      <span className="text-caption text-warning flex items-center gap-1.5">
        <AlertTriangle className="size-3.5" /> Reconectar
      </span>
    )
  if (account.last_error)
    return (
      <span className="text-caption text-danger flex items-center gap-1.5">
        <span className="border-danger size-1.5 rounded-full border" /> Error
      </span>
    )
  return (
    <span className="text-caption text-success flex items-center gap-1.5">
      <span className="bg-success size-1.5 rounded-full" /> Activa
    </span>
  )
}

export function MailAccountRow({ account }: { account: EmailAccount }) {
  const [open, setOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [pattern, setPattern] = useState('')
  const sync = useSyncMail()
  const connect = useConnectAccount()
  const disconnect = useDisconnectAccount()
  const updateSenders = useUpdateIgnoredSenders()
  const reauth = account.status === 'needs_reauth'
  const noCalendar = !reauth && !hasCalendarAccess(account.scopes)

  const lastSync = account.last_synced_at
    ? `sincronizada ${formatDistanceToNow(new Date(account.last_synced_at), { locale: es, addSuffix: true })}`
    : 'pendiente de primera sincronización'

  const add = () => {
    const next = addSender(account.ignored_senders, pattern)
    if (next) updateSenders.mutate({ id: account.id, senders: next })
    setPattern('')
  }

  return (
    <div className="border-border bg-surface rounded-lg border">
      <div className="flex min-h-12 items-center gap-3 px-3 py-2">
        <Mail className="text-muted-foreground size-4 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-body truncate">{account.email_address}</p>
          <p className="text-caption text-muted-foreground truncate">
            {providerLabel(account.provider)} · {lastSync}
            {noCalendar && <span className="text-warning"> · sin calendario</span>}
          </p>
        </div>
        <StatusLabel account={account} />
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Opciones de la cuenta"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <ChevronDown className={cn('size-4 transition-transform duration-120', open && 'rotate-180')} />
        </Button>
      </div>

      {open && (
        <div className="border-border space-y-4 border-t p-3">
          {(reauth || account.last_error) && (
            <p className="text-small text-muted-foreground">
              {reauth
                ? 'El proveedor ha retirado el acceso. Vuelve a conectar la cuenta para seguir recibiendo sugerencias.'
                : `Último error: ${account.last_error}`}
            </p>
          )}

          {noCalendar && (
            <div className="border-border bg-surface-overlay/50 flex items-start gap-2.5 rounded-md border p-2.5">
              <CalendarOff className="text-warning mt-0.5 size-4 shrink-0" />
              <div className="space-y-1.5">
                <p className="text-small text-muted-foreground">
                  Esta cuenta no ha dado permiso para leer el calendario, así que sus eventos no aparecen en
                  Tempo. Vuelve a conectarla y deja marcado el permiso de calendario.
                </p>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => connect.mutate(account.provider)}
                  disabled={connect.isPending}
                >
                  Dar acceso al calendario
                </Button>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {reauth ? (
              <Button size="sm" onClick={() => connect.mutate(account.provider)} disabled={connect.isPending}>
                Reconectar
              </Button>
            ) : (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => sync.mutate(account.id)}
                disabled={sync.isPending}
              >
                <RefreshCw className={cn('size-3.5', sync.isPending && 'animate-spin')} />
                Sincronizar ahora
              </Button>
            )}
            {confirming ? (
              <>
                <Button size="sm" variant="destructive" onClick={() => disconnect.mutate(account)}>
                  Confirmar desconexión
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>
                  Cancelar
                </Button>
              </>
            ) : (
              <Button size="sm" variant="ghost" onClick={() => setConfirming(true)}>
                Desconectar
              </Button>
            )}
          </div>
          {confirming && (
            <p className="text-caption text-muted-foreground">
              Se revoca el acceso y se borran los correos analizados y las sugerencias pendientes. Las tareas
              ya aprobadas se conservan.
            </p>
          )}

          <div className="space-y-2">
            <p className="text-small text-muted-foreground">
              Remitentes ignorados (la IA no analiza sus correos)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {account.ignored_senders.map((s) => (
                <span
                  key={s}
                  className="bg-surface-overlay text-caption flex items-center gap-1 rounded-full py-0.5 pr-1 pl-2.5"
                >
                  {s}
                  <button
                    type="button"
                    aria-label={`Dejar de ignorar ${s}`}
                    className="hover:text-danger rounded-full p-0.5"
                    onClick={() =>
                      updateSenders.mutate({
                        id: account.id,
                        senders: account.ignored_senders.filter((x) => x !== s),
                      })
                    }
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ))}
            </div>
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                add()
              }}
            >
              <Input
                value={pattern}
                onChange={(e) => setPattern(e.target.value)}
                placeholder="boletin@tienda.com o tienda.com"
                aria-label="Añadir remitente ignorado"
              />
              <Button type="submit" size="sm" variant="secondary" disabled={!pattern.trim()}>
                Añadir
              </Button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
