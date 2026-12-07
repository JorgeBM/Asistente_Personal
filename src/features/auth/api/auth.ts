import type { Provider } from '@supabase/supabase-js'
import { sb } from '@/lib/supabase/client'
import { isNative } from '@/lib/platform'
import { appUrl, PUBLIC_WEB_URL } from '@/lib/utils'
import { authErrorMessage } from '../model/errors'

/** Vuelta a la app tras el enlace del correo / OAuth (debe estar en las Redirect URLs de Supabase). */
const redirectTo = () => (isNative() ? PUBLIC_WEB_URL : appUrl())

const fail = (e: { message: string } | null) => {
  if (e) throw new Error(authErrorMessage(e.message))
}

export async function sendMagicLink(email: string) {
  const { error } = await sb().auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo() } })
  fail(error)
}

export async function signInWithPassword(email: string, password: string) {
  const { error } = await sb().auth.signInWithPassword({ email, password })
  fail(error)
}

/** Devuelve true si hay que confirmar el correo antes de entrar. */
export async function signUp(email: string, password: string): Promise<boolean> {
  const { data, error } = await sb().auth.signUp({
    email,
    password,
    options: { emailRedirectTo: redirectTo() },
  })
  fail(error)
  return !data.session
}

export async function signInWithProvider(provider: Provider) {
  const { error } = await sb().auth.signInWithOAuth({
    provider,
    options: { redirectTo: redirectTo(), ...(provider === 'azure' ? { scopes: 'email' } : {}) },
  })
  fail(error)
}

export async function updatePassword(password: string) {
  const { error } = await sb().auth.updateUser({ password })
  fail(error)
}

export async function signOut() {
  const { error } = await sb().auth.signOut()
  fail(error)
}
