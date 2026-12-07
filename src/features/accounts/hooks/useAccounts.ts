import { isNative, onAppResume } from '@/lib/platform'
import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { qk, useOptimisticMutation } from '@/lib/query'
import type { EmailAccount, MailProvider } from '@/lib/supabase/types'
import * as api from '../api/accounts'
import { parseOAuthReturn, providerLabel, stripOAuthParams } from '../model/oauth-return'
import { summarizeSync, syncMessage } from '../model/sync-summary'

export const useAccounts = () => useQuery({ queryKey: qk.accounts, queryFn: api.listAccounts })

/** Abre el consentimiento de Google / Microsoft (la página navega fuera de la app). */
export const useConnectAccount = () =>
  useMutation({
    mutationFn: (provider: MailProvider) => api.connectAccount(provider),
    onError: (e) => toast.error('No se pudo iniciar la conexión', { description: (e as Error).message }),
  })

/** Sincroniza el correo ahora (botón de la Bandeja / pull-to-refresh). */
export function useSyncMail() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (accountId?: string) => api.syncMail(accountId),
    onSuccess: (results) => {
      const s = summarizeSync(results)
      if (s.errors.length) toast.warning('Algunas cuentas no se sincronizaron', { description: s.errors[0] })
      else toast(syncMessage(s))
      // Las sugerencias llegan por Realtime; esto solo refresca el estado de las cuentas.
      void qc.invalidateQueries({ queryKey: qk.accounts })
    },
    onError: (e) => toast.error('No se pudo sincronizar', { description: (e as Error).message }),
  })
}

export const useDisconnectAccount = () =>
  useOptimisticMutation<EmailAccount, void, EmailAccount[]>({
    queryKey: qk.accounts,
    mutationFn: (a) => api.disconnectAccount(a.id),
    apply: (l, a) => (l ?? []).filter((x) => x.id !== a.id),
    reconcile: (l, _r, a) => {
      toast(`${providerLabel(a.provider)} desconectado`, {
        description: 'Se han borrado el acceso, los correos analizados y sus sugerencias pendientes.',
      })
      return l ?? []
    },
    errorMessage: 'No se pudo desconectar la cuenta',
  })

export const useUpdateIgnoredSenders = () =>
  useOptimisticMutation<{ id: string; senders: string[] }, EmailAccount, EmailAccount[]>({
    queryKey: qk.accounts,
    mutationFn: ({ id, senders }) => api.updateIgnoredSenders(id, senders),
    apply: (l, { id, senders }) =>
      (l ?? []).map((a) => (a.id === id ? { ...a, ignored_senders: senders } : a)),
  })

/** Muestra el resultado al volver de Google / Microsoft y limpia la URL. */
export function useOAuthReturn() {
  const qc = useQueryClient()
  // Apps nativas: la conexión termina en el navegador del sistema; al volver, se refresca.
  useEffect(() => {
    if (!isNative()) return
    return onAppResume(() => void qc.invalidateQueries({ queryKey: qk.accounts }))
  }, [qc])
  useEffect(() => {
    const result = parseOAuthReturn(window.location.search)
    if (!result) return
    const { pathname, hash, search } = window.location
    window.history.replaceState(null, '', `${pathname}${stripOAuthParams(search)}${hash}`)
    if (result.kind === 'connected') {
      toast.success(`${providerLabel(result.provider)} conectado`, {
        description:
          'Analizando tus correos de los últimos 2 días. Las sugerencias aparecerán en la Bandeja.',
      })
      void qc.invalidateQueries({ queryKey: qk.accounts })
    } else {
      toast.error(result.reason === 'denied' ? 'Conexión cancelada' : 'No se pudo conectar la cuenta', {
        description: result.reason === 'denied' ? 'No se concedió acceso al correo.' : 'Inténtalo de nuevo.',
      })
    }
  }, [qc])
}
