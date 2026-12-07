import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { MailProvider } from '@/lib/supabase/types'
import { providerLabel, useAccounts, useConnectAccount } from '@/features/accounts'
import { MailAccountRow } from './MailAccountRow'
import { SettingsSection } from './SettingsSection'

const providers: MailProvider[] = ['gmail', 'outlook']

export function MailAccountsSection() {
  const { data: accounts = [] } = useAccounts()
  const connect = useConnectAccount()

  return (
    <SettingsSection
      title="Cuentas de correo"
      description="La IA lee tus correos nuevos y propone tareas en la Bandeja. Solo se guardan remitente, asunto y un extracto breve; nunca el cuerpo completo."
    >
      {accounts.length === 0 && (
        <p className="text-small text-subtle-foreground">Ninguna cuenta conectada todavía.</p>
      )}
      {accounts.map((a) => (
        <MailAccountRow key={a.id} account={a} />
      ))}
      <div className="flex flex-wrap gap-2 pt-1">
        {providers.map((p) => (
          <Button
            key={p}
            variant="secondary"
            size="sm"
            disabled={connect.isPending}
            onClick={() => connect.mutate(p)}
          >
            <Plus className="size-3.5" />
            Conectar {providerLabel(p)}
          </Button>
        ))}
      </div>
    </SettingsSection>
  )
}
