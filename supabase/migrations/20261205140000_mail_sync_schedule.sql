-- =============================================================================
-- Fase 4: sincronización periódica de correo (pg_cron + pg_net)
--   * El secreto que autentica a pg_cron ante mail-sync se genera aquí y vive en
--     Vault: no hay que copiarlo a mano. Las Edge Functions lo leen por RPC.
--   * "Lease" por cuenta: dos ejecuciones simultáneas (cron + botón) nunca
--     procesan la misma cuenta a la vez (evita llamadas duplicadas a la IA).
-- =============================================================================
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

-- ---------- Secretos en Vault ----------
do $$
begin
  if not exists (select 1 from vault.secrets where name = 'mail_sync_cron_secret') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'mail_sync_cron_secret',
      'Autentica a pg_cron ante la Edge Function mail-sync');
  end if;
  if not exists (select 1 from vault.secrets where name = 'project_url') then
    perform vault.create_secret('https://bjhtcpsyrjlfeprewdnt.supabase.co', 'project_url',
      'URL base del proyecto (para llamar a Edge Functions desde pg_cron)');
  end if;
end $$;

create or replace function public.get_cron_secret()
returns text
language sql
security definer
set search_path = ''
stable
as $$
  select decrypted_secret from vault.decrypted_secrets where name = 'mail_sync_cron_secret';
$$;

-- ---------- Lease de sincronización ----------
alter table public.email_accounts add column sync_lease_until timestamptz;

-- Reserva hasta p_limit cuentas activas (las menos recientes primero) durante 3 min.
-- p_user_id null = todas (pg_cron); p_account_id opcional.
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
        and (p_user_id is null or user_id = p_user_id)
        and (p_account_id is null or id = p_account_id)
      order by last_synced_at asc nulls first
      limit p_limit
      for update skip locked)
  returning a.*;
$$;

revoke execute on function public.get_cron_secret() from public, anon, authenticated;
revoke execute on function public.claim_accounts_for_sync(uuid, uuid, int) from public, anon, authenticated;
grant execute on function public.get_cron_secret() to service_role;
grant execute on function public.claim_accounts_for_sync(uuid, uuid, int) to service_role;

-- ---------- Programación ----------
create or replace function public.trigger_mail_sync()
returns bigint
language sql
security definer
set search_path = ''
as $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/mail-sync',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'mail_sync_cron_secret')),
    body := '{}'::jsonb,
    timeout_milliseconds := 5000);
$$;
revoke execute on function public.trigger_mail_sync() from public, anon, authenticated;

-- Cada minuto: criterio de salida de la Fase 4 (sugerencia en < 2 min). Con sincronización
-- incremental, una ejecución sin correo nuevo apenas hace 1 petición por cuenta.
select cron.schedule('mail-sync', '* * * * *', 'select public.trigger_mail_sync()');
-- Purga diaria de metadatos de correo sin tareas (definida en el esquema inicial).
select cron.schedule('purge-emails', '17 3 * * *', 'select public.purge_non_actionable_emails()');
