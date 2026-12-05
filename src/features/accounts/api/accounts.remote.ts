import { sb, unwrap } from '@/lib/supabase/client'
import { invokeFunction } from '@/lib/supabase/functions'
import { appUrl } from '@/lib/utils'
import type { EmailAccount, MailProvider } from '@/lib/supabase/types'
import type { SyncResult } from '../model/sync-summary'

const COLUMNS =
  'id, provider, email_address, status, last_synced_at, display_name, last_error, ignored_senders'

export async function listAccounts(): Promise<EmailAccount[]> {
  return unwrap<EmailAccount[]>(await sb().from('email_accounts').select(COLUMNS).order('created_at'))
}

/** Abre el consentimiento del proveedor; al terminar, oauth-callback vuelve a la app. */
export async function connectAccount(provider: MailProvider): Promise<void> {
  const { url } = await invokeFunction<{ url: string }>('oauth-start', {
    provider,
    redirect_to: appUrl(),
  })
  window.location.assign(url)
}

export async function syncMail(accountId?: string): Promise<SyncResult[]> {
  const { results } = await invokeFunction<{ results: SyncResult[] }>(
    'mail-sync',
    accountId ? { account_id: accountId } : {},
  )
  return results
}

export async function disconnectAccount(id: string): Promise<void> {
  await invokeFunction('account-disconnect', { account_id: id })
}

export async function updateIgnoredSenders(id: string, senders: string[]): Promise<EmailAccount> {
  return unwrap<EmailAccount>(
    await sb()
      .from('email_accounts')
      .update({ ignored_senders: senders })
      .eq('id', id)
      .select(COLUMNS)
      .single(),
  )
}
