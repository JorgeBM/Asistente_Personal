import { clone, db, deliverIncomingSuggestion, latency, maybeFail } from '@/mocks/db'
import type { MailProvider } from '@/lib/supabase/types'
import type { SyncResult } from '../model/sync-summary'

export async function listAccounts() {
  await latency()
  return clone(db.accounts)
}

export async function connectAccount(_provider: MailProvider): Promise<void> {
  await latency()
  throw new Error('En el modo demo no se pueden conectar cuentas reales')
}

/** Demo: "llega" un correo con una tarea. */
export async function syncMail(accountId?: string): Promise<SyncResult[]> {
  await latency()
  maybeFail()
  deliverIncomingSuggestion()
  const acc = db.accounts.find((a) => a.id === (accountId ?? db.accounts[0]?.id))
  if (acc) acc.last_synced_at = new Date().toISOString()
  return [{ account_id: acc?.id ?? '', fetched: 1, stored: 1, analyzed: 1, suggestions: 1, auto_approved: 0 }]
}

export async function disconnectAccount(id: string): Promise<void> {
  await latency()
  maybeFail()
  db.accounts = db.accounts.filter((a) => a.id !== id)
}

export async function updateIgnoredSenders(id: string, senders: string[]) {
  await latency()
  maybeFail()
  const acc = db.accounts.find((a) => a.id === id)
  if (!acc) throw new Error('Cuenta no encontrada')
  acc.ignored_senders = senders
  return clone(acc)
}
