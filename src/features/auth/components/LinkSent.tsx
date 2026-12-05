import { MailCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function LinkSent({
  email,
  kind,
  onBack,
}: {
  email: string
  kind: 'magic' | 'confirm'
  onBack: () => void
}) {
  return (
    <div className="flex flex-col items-center gap-4 py-2 text-center" role="status">
      <div className="bg-success/12 flex size-11 items-center justify-center rounded-full">
        <MailCheck className="text-success size-5" />
      </div>
      <div className="space-y-1.5">
        <h2 className="text-heading">Revisa tu correo</h2>
        <p className="text-small text-muted-foreground">
          {kind === 'magic'
            ? 'Te hemos enviado un enlace de acceso a '
            : 'Confirma tu cuenta con el enlace enviado a '}
          <span className="text-foreground font-medium break-all">{email}</span>. Ábrelo en este dispositivo.
        </p>
      </div>
      <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={onBack}>
        Usar otro correo
      </Button>
    </div>
  )
}
