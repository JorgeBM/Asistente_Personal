import { useState } from 'react'
import { Check, LogOut, Pencil } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useSignOut, useUserEmail } from '@/features/auth'
import { useProfile, useUpdateProfile } from '../hooks/useSettings'
import { PasswordRow } from './PasswordRow'
import { SettingsRow, SettingsSection } from './SettingsSection'

/** Cuenta: nombre para el saludo, correo, contraseña y cierre de sesión (solo con Supabase). */
export function AccountSection() {
  const email = useUserEmail()
  const signOut = useSignOut()
  const { data: profile } = useProfile()
  const update = useUpdateProfile()
  const [draft, setDraft] = useState<string | null>(null)
  if (!email) return null

  const current = profile?.display_name ?? ''
  const editing = draft !== null
  const save = () => {
    const next = (draft ?? '').trim().slice(0, 60)
    if (next && next !== current) {
      update.mutate({ display_name: next }, { onSuccess: () => toast.success('Nombre actualizado') })
    }
    setDraft(null)
  }

  return (
    <SettingsSection title="Cuenta" description="Tu nombre aparece en el saludo de Hoy.">
      <SettingsRow>
        <span className="bg-primary/15 text-primary text-heading flex size-9 shrink-0 items-center justify-center rounded-full">
          {(current || email).charAt(0).toUpperCase()}
        </span>
        {editing ? (
          <form
            className="flex min-w-0 flex-1 items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              save()
            }}
          >
            <Input
              autoFocus
              value={draft}
              maxLength={60}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Escape' && setDraft(null)}
              aria-label="Tu nombre"
              placeholder="Tu nombre"
              className="h-8"
            />
            <Button type="submit" size="sm" disabled={!draft.trim()}>
              <Check /> Guardar
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => setDraft(null)}>
              Cancelar
            </Button>
          </form>
        ) : (
          <>
            <div className="min-w-0 flex-1">
              <p className="text-body truncate">{current || 'Sin nombre'}</p>
              <p className="text-caption text-muted-foreground truncate">{email}</p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => setDraft(current)}>
              <Pencil /> Cambiar nombre
            </Button>
          </>
        )}
      </SettingsRow>
      <PasswordRow />
      <SettingsRow>
        <p className="text-body flex-1">Sesión</p>
        <Button
          variant="ghost"
          size="sm"
          className="text-muted-foreground hover:text-danger"
          disabled={signOut.isPending}
          onClick={() => signOut.mutate()}
        >
          <LogOut /> Cerrar sesión
        </Button>
      </SettingsRow>
    </SettingsSection>
  )
}
