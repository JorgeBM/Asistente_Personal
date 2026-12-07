-- Límite de tasa: una cuenta no se sincroniza más de una vez cada 20 s
-- (botón pulsado repetidamente, cron + botón...). Protege cuotas de Gmail/Graph y de la IA.
create or replace function public.claim_accounts_for_sync(
  p_user_id uuid default null,
  p_account_id uuid default null,
  p_limit int default 20
)
returns setof public.email_accounts
language sql
security definer
set search_path = ''
as $$
  update public.email_accounts a
     set sync_lease_until = now() + interval '3 minutes'
   where a.id in (
     select id from public.email_accounts
      where status = 'active'
        and (sync_lease_until is null or sync_lease_until < now())
        and (last_synced_at is null or last_synced_at < now() - interval '20 seconds')
        and (p_user_id is null or user_id = p_user_id)
        and (p_account_id is null or id = p_account_id)
      order by last_synced_at asc nulls first
      limit least(p_limit, 50)
      for update skip locked)
  returning a.*;
$$;
revoke execute on function public.claim_accounts_for_sync(uuid, uuid, int) from public, anon, authenticated;
grant execute on function public.claim_accounts_for_sync(uuid, uuid, int) to service_role;
