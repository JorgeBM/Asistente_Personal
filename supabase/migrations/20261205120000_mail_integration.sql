-- =============================================================================
-- Fase 4: integración de correo (OAuth + sincronización + IA)
-- Todo lo de este archivo es solo para Edge Functions (service_role).
-- =============================================================================

-- ---------- Estados OAuth pendientes (protección CSRF) ----------
create table public.oauth_states (
  state        text primary key,
  user_id      uuid not null references auth.users (id) on delete cascade,
  provider     public.mail_provider not null,
  redirect_to  text not null,
  created_at   timestamptz not null default now()
);
alter table public.oauth_states enable row level security;  -- sin políticas: invisible al cliente
create index oauth_states_created_idx on public.oauth_states (created_at);

-- ---------- Refresh tokens en Supabase Vault ----------
create or replace function public.set_account_refresh_token(p_account_id uuid, p_token text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_secret_id uuid;
begin
  select refresh_token_secret_id into v_secret_id
  from public.email_account_secrets where account_id = p_account_id;

  if v_secret_id is null then
    v_secret_id := vault.create_secret(p_token, 'mail-refresh-' || p_account_id::text);
    insert into public.email_account_secrets (account_id, refresh_token_secret_id)
    values (p_account_id, v_secret_id);
  else
    perform vault.update_secret(v_secret_id, p_token);
    update public.email_account_secrets set updated_at = now() where account_id = p_account_id;
  end if;
end;
$$;

create or replace function public.get_account_refresh_token(p_account_id uuid)
returns text
language sql
security definer
set search_path = ''
stable
as $$
  select d.decrypted_secret
  from public.email_account_secrets s
  join vault.decrypted_secrets d on d.id = s.refresh_token_secret_id
  where s.account_id = p_account_id;
$$;

create or replace function public.delete_account_with_secret(p_account_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_secret_id uuid;
begin
  select refresh_token_secret_id into v_secret_id
  from public.email_account_secrets where account_id = p_account_id;
  delete from public.email_accounts where id = p_account_id;  -- cascada: secretos, correos, sugerencias
  if v_secret_id is not null then
    delete from vault.secrets where id = v_secret_id;
  end if;
end;
$$;

-- ---------- Auto-aprobación (la evalúa ai-extract-tasks tras insertar) ----------
-- Devuelve el id de la regla aplicada o null.
create or replace function public.apply_auto_approve_rules(p_suggestion_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  s     public.ai_suggestions;
  m     public.email_messages;
  r     public.auto_approve_rules;
  tz    text;
  v_day date;
  v_task_id uuid := gen_random_uuid();
  v_key text;
begin
  select * into s from public.ai_suggestions where id = p_suggestion_id and status = 'pending';
  if not found then return null; end if;
  select * into m from public.email_messages where id = s.email_message_id;
  select timezone into tz from public.profiles where id = s.user_id;

  select * into r
  from public.auto_approve_rules ar
  where ar.user_id = s.user_id
    and ar.is_enabled
    and (ar.account_id is null or ar.account_id = m.account_id)
    and (ar.min_confidence is null or s.confidence >= ar.min_confidence)
    and (ar.sender_pattern is null or lower(coalesce(m.from_address, ''))
         like replace(replace(lower(ar.sender_pattern), '%', '\%'), '*', '%'))
  order by ar.created_at
  limit 1;
  if not found then return null; end if;

  v_day := case r.plan_for
    when 'today' then (now() at time zone coalesce(tz, 'UTC'))::date
    when 'due_date' then (s.suggested_due_at at time zone coalesce(tz, 'UTC'))::date
    else null end;

  -- Clave fraccional al final de la lista del día: añadir un dígito a la parte
  -- fraccional de la mayor clave da otra clave válida y mayor (fractional-indexing).
  select max(sort_key) into v_key from public.tasks
   where user_id = s.user_id and deleted_at is null
     and planned_date is not distinct from v_day;
  v_key := coalesce(v_key || 'V', 'a0');

  insert into public.tasks (
    id, user_id, title, notes, priority, project_id, planned_date,
    due_at, estimate_minutes, source, email_message_id, sort_key
  ) values (
    v_task_id, s.user_id, s.title, s.notes, coalesce(s.suggested_priority, 0),
    coalesce(r.target_project_id, s.suggested_project_id), v_day, s.suggested_due_at,
    s.suggested_estimate_minutes, 'ai_inbox', s.email_message_id, v_key
  );

  update public.ai_suggestions
     set status = 'approved', decided_at = now(), created_task_id = v_task_id,
         auto_approved_by_rule_id = r.id
   where id = s.id;
  update public.auto_approve_rules set times_applied = times_applied + 1 where id = r.id;
  return r.id;
end;
$$;

-- Solo service_role
revoke execute on function public.set_account_refresh_token(uuid, text) from public, anon, authenticated;
revoke execute on function public.get_account_refresh_token(uuid) from public, anon, authenticated;
revoke execute on function public.delete_account_with_secret(uuid) from public, anon, authenticated;
revoke execute on function public.apply_auto_approve_rules(uuid) from public, anon, authenticated;
grant execute on function public.set_account_refresh_token(uuid, text) to service_role;
grant execute on function public.get_account_refresh_token(uuid) to service_role;
grant execute on function public.delete_account_with_secret(uuid) to service_role;
grant execute on function public.apply_auto_approve_rules(uuid) to service_role;
