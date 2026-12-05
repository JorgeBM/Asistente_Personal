import { useState } from 'react'
import { z } from 'zod'
import { ArrowRight, KeyRound, Loader2, Mail } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { enabledProviders, useMagicLink, useOAuth, usePasswordAuth } from '../hooks/useAuth'

const emailSchema = z.email('Escribe un correo válido')
const PROVIDER_LABEL = { google: 'Continuar con Google', azure: 'Continuar con Microsoft' } as const

export function EmailForm({ onSent }: { onSent: (email: string, kind: 'magic' | 'confirm') => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [usePassword, setUsePassword] = useState(false)
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [invalid, setInvalid] = useState<string | null>(null)
  const magic = useMagicLink()
  const pwd = usePasswordAuth()
  const oauth = useOAuth()
  const busy = magic.isPending || pwd.isPending || oauth.isPending
  const error = invalid ?? (magic.error ?? pwd.error ?? oauth.error)?.message ?? null

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const parsed = emailSchema.safeParse(email.trim())
    if (!parsed.success) return setInvalid(parsed.error.issues[0].message)
    setInvalid(null)
    if (!usePassword) return magic.mutate(parsed.data, { onSuccess: () => onSent(parsed.data, 'magic') })
    pwd.mutate(
      { email: parsed.data, password, mode },
      { onSuccess: (needsConfirm) => needsConfirm && onSent(parsed.data, 'confirm') },
    )
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {enabledProviders.length > 0 && (
        <div className="space-y-2">
          {enabledProviders.map((p) => (
            <Button
              key={p}
              type="button"
              variant="secondary"
              size="lg"
              className="w-full"
              disabled={busy}
              onClick={() => oauth.mutate(p)}
            >
              {PROVIDER_LABEL[p]}
            </Button>
          ))}
          <div className="text-caption text-subtle-foreground flex items-center gap-3 pt-1">
            <span className="bg-border h-px flex-1" /> o con tu correo{' '}
            <span className="bg-border h-px flex-1" />
          </div>
        </div>
      )}

      <label className="block space-y-1.5">
        <span className="text-caption text-muted-foreground">Correo electrónico</span>
        <div className="relative">
          <Mail className="text-subtle-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input
            type="email"
            autoComplete="email"
            inputMode="email"
            autoFocus
            placeholder="tu@correo.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={!!invalid}
            className="md:text-body h-11 pl-9 text-base"
          />
        </div>
      </label>

      {usePassword && (
        <label className="block space-y-1.5">
          <span className="text-caption text-muted-foreground">Contraseña</span>
          <div className="relative">
            <KeyRound className="text-subtle-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              type="password"
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="md:text-body h-11 pl-9 text-base"
            />
          </div>
        </label>
      )}

      {error && (
        <p className="text-small text-danger" role="alert">
          {error}
        </p>
      )}

      <Button type="submit" size="lg" className="w-full" disabled={busy}>
        {busy ? <Loader2 className="animate-spin" /> : <ArrowRight />}
        {!usePassword ? 'Enviar enlace de acceso' : mode === 'signin' ? 'Entrar' : 'Crear cuenta'}
      </Button>

      <div className="text-caption flex items-center justify-between gap-2">
        <button
          type="button"
          className="text-muted-foreground hover:text-foreground rounded-sm"
          onClick={() => setUsePassword((v) => !v)}
        >
          {usePassword ? 'Usar enlace por correo' : 'Usar contraseña'}
        </button>
        {usePassword && (
          <button
            type="button"
            className="text-primary rounded-sm hover:underline"
            onClick={() => setMode((m) => (m === 'signin' ? 'signup' : 'signin'))}
          >
            {mode === 'signin' ? 'Crear cuenta' : 'Ya tengo cuenta'}
          </button>
        )}
      </div>
    </form>
  )
}
