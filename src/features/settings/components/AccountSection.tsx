import { useState } from 'react'
import { LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useSignOut, useUserEmail } from '@/features/auth'
import { useProfile, useUpdateProfile } from '../hooks/useSettings'
import { SettingsRow, SettingsSection } from './SettingsSection'

/** Cuenta: nombre para el saludo, correo y cierre de sesión (solo con Supabase). */
export function AccountSection() {
  const email = useUserEmail()
  const signOut = useSignOut()
  const { data: profile } = useProfile()
  const update = useUpdateProfile()
  const [name, setName] = useState<string | null>(null)
  if (!email) return null

  const value = name ?? profile?.display_name ?? ''
  const commit = () => {
    const next = value.trim()
    if (next && next !== profile?.display_name) update.mutate({ display_name: next })
    setName(null)
  }

  return (
    <SettingsSection title="Cuenta">
      <SettingsRow>
        <span className="bg-primary/15 text-primary text-heading flex size-9 shrink-0 items-center justify-center rounded-full">
          {(value || email).charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <Input
            value={value}
            onChange={(e) => setName(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            aria-label="Tu nombre (se usa en el saludo)"
            placeholder="Tu nombre"
            className="hover:border-border focus-visible:border-border-strong h-8 border-transparent bg-transparent px-1 shadow-none"
          />
          <p className="text-caption text-muted-foreground truncate px-1">{email}</p>
        </div>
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
