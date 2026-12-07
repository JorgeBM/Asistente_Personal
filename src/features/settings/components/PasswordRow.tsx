import { useState } from 'react'
import { KeyRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useUpdatePassword } from '@/features/auth'
import { SettingsRow } from './SettingsSection'

const MIN_LENGTH = 8

/** Cambio de contraseña de la sesión actual. */
export function PasswordRow() {
  const update = useUpdatePassword()
  const [value, setValue] = useState<string | null>(null)

  if (value === null) {
    return (
      <SettingsRow>
        <p className="text-body flex-1">Contraseña</p>
        <Button variant="secondary" size="sm" onClick={() => setValue('')}>
          <KeyRound /> Cambiar contraseña
        </Button>
      </SettingsRow>
    )
  }

  return (
    <SettingsRow>
      <form
        className="flex min-w-0 flex-1 items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          update.mutate(value, { onSuccess: () => setValue(null) })
        }}
      >
        <Input
          autoFocus
          type="password"
          autoComplete="new-password"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => e.key === 'Escape' && setValue(null)}
          aria-label="Nueva contraseña"
          placeholder={`Nueva contraseña (mín. ${MIN_LENGTH} caracteres)`}
          className="h-8"
        />
        <Button type="submit" size="sm" disabled={value.length < MIN_LENGTH || update.isPending}>
          Guardar
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setValue(null)}>
          Cancelar
        </Button>
      </form>
    </SettingsRow>
  )
}
