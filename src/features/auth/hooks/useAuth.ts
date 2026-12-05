import { useMutation } from '@tanstack/react-query'
import type { Provider } from '@supabase/supabase-js'
import { toast } from 'sonner'
import { useSession } from '@/lib/supabase/session'
import * as api from '../api/auth'

/** Proveedores OAuth activados (VITE_AUTH_PROVIDERS=google,azure). */
export const enabledProviders = (import.meta.env.VITE_AUTH_PROVIDERS ?? '')
  .split(',')
  .map((p) => p.trim())
  .filter((p): p is 'google' | 'azure' => p === 'google' || p === 'azure')

export const useMagicLink = () => useMutation({ mutationFn: (email: string) => api.sendMagicLink(email) })

export const usePasswordAuth = () =>
  useMutation({
    mutationFn: ({
      email,
      password,
      mode,
    }: {
      email: string
      password: string
      mode: 'signin' | 'signup'
    }) =>
      mode === 'signin'
        ? api.signInWithPassword(email, password).then(() => false)
        : api.signUp(email, password),
  })

export const useOAuth = () => useMutation({ mutationFn: (p: Provider) => api.signInWithProvider(p) })

export function useSignOut() {
  return useMutation({
    mutationFn: api.signOut,
    onError: (e) => toast.error('No se pudo cerrar sesión', { description: (e as Error).message }),
  })
}

export function useUpdatePassword() {
  return useMutation({
    mutationFn: api.updatePassword,
    onSuccess: () => toast.success('Contraseña actualizada'),
    onError: (e) => toast.error('No se pudo cambiar la contraseña', { description: (e as Error).message }),
  })
}

/** Correo del usuario conectado (o null en modo demo). */
export const useUserEmail = () => useSession((s) => s.session?.user.email ?? null)
