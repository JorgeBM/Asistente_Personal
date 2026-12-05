-- =============================================================================
-- 0001 · Esquema inicial (Fase 3)
-- Origen: supabase/schema.sql (borrador aprobado en Fase 1), con ajustes de producción:
--   * set_updated_at con search_path fijo (aviso del linter de Supabase).
--   * approve_ai_suggestion acepta p_sort_key (orden calculado en el cliente).
--   * EXECUTE revocado a anon en las RPC; purge solo para service_role.
--   * Índices en claves foráneas consultadas con frecuencia.
-- =============================================================================

-- gen_random_uuid() es nativo en PostgreSQL ≥ 13.
-- create extension if not exists "pg_cron";  -- Fase 4: sincronización periódica de correo
-- Supabase Vault (extensión supabase_vault) viene habilitada por defecto.

-- -----------------------------------------------------------------------------
-- Tipos enumerados
-- -----------------------------------------------------------------------------
create type public.theme_mode        as enum ('dark', 'light', 'system');
create type public.task_status       as enum ('todo', 'in_progress', 'done', 'cancelled');
create type public.task_source       as enum ('manual', 'ai_inbox', 'command_bar');
create type public.goal_status       as enum ('active', 'achieved', 'dropped');
create type public.mail_provider     as enum ('gmail', 'outlook');
create type public.mail_account_status as enum ('active', 'needs_reauth', 'paused', 'revoked');
create type public.suggestion_status as enum ('pending', 'approved', 'dismissed', 'expired');
create type public.block_source      as enum ('task', 'manual', 'external');

-- -----------------------------------------------------------------------------
-- Utilidades: updated_at automático
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- =============================================================================
-- 1. PERFIL
-- =============================================================================
create table public.profiles (
  id                      uuid primary key references auth.users (id) on delete cascade,
  display_name            text,
  avatar_url              text,
  timezone                text        not null default 'Europe/Madrid',
  locale                  text        not null default 'es-ES',
  theme                   public.theme_mode not null default 'dark',
  week_starts_on          smallint    not null default 1 check (week_starts_on between 0 and 6), -- 1 = lunes
  daily_capacity_minutes  integer     not null default 360 check (daily_capacity_minutes between 30 and 1440),
  workday_start           time        not null default '09:00',
  workday_end             time        not null default '18:00',
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

-- Crear perfil automáticamente al registrarse
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =============================================================================
-- 2. PROYECTOS / CATEGORÍAS (color de bloques y etiquetas)
-- =============================================================================
create table public.projects (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 80),
  color       text not null default 'slate'
              check (color in ('slate','blue','violet','pink','red','amber','green','teal')),
  icon        text,                       -- nombre de icono Lucide
  sort_key    text not null default 'a0',
  archived_at timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz
);
create index projects_user_idx on public.projects (user_id) where deleted_at is null;

-- =============================================================================
-- 3. PLANIFICACIÓN MENSUAL
-- =============================================================================
create table public.monthly_goals (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  month       date not null check (extract(day from month) = 1),  -- siempre día 1 del mes
  title       text not null check (char_length(title) between 1 and 200),
  description text,
  project_id  uuid references public.projects (id) on delete set null,
  status      public.goal_status not null default 'active',
  progress    smallint not null default 0 check (progress between 0 and 100), -- manual o calculado
  sort_key    text not null default 'a0',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz
);
create index monthly_goals_user_month_idx on public.monthly_goals (user_id, month) where deleted_at is null;

create table public.milestones (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  goal_id     uuid references public.monthly_goals (id) on delete cascade, -- opcional: hito suelto
  title       text not null check (char_length(title) between 1 and 200),
  due_date    date not null,
  completed_at timestamptz,
  sort_key    text not null default 'a0',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz
);
create index milestones_user_due_idx on public.milestones (user_id, due_date) where deleted_at is null;
create index milestones_goal_idx     on public.milestones (goal_id);

-- =============================================================================
-- 4. CUENTAS DE CORREO (Gmail / Outlook)
-- =============================================================================
-- Datos visibles para el cliente (sin tokens).
create table public.email_accounts (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  provider         public.mail_provider not null,
  email_address    text not null,
  display_name     text,
  status           public.mail_account_status not null default 'active',
  scopes           text[] not null default '{}',
  -- Cursor de sincronización incremental: Gmail historyId / Graph deltaLink
  sync_cursor      text,
  last_synced_at   timestamptz,
  last_error       text,
  -- Preferencias de filtrado
  ignored_senders  text[] not null default '{}',
  ignored_labels   text[] not null default '{}',
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (user_id, provider, email_address)
);

-- Referencias a secretos en Supabase Vault. SIN políticas RLS → inaccesible
-- para anon/authenticated; solo Edge Functions con service_role.
create table public.email_account_secrets (
  account_id              uuid primary key references public.email_accounts (id) on delete cascade,
  refresh_token_secret_id uuid not null,   -- vault.secrets.id
  access_token_expires_at timestamptz,
  updated_at              timestamptz not null default now()
);

-- Metadatos mínimos de correos analizados (NUNCA el cuerpo completo).
create table public.email_messages (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null references auth.users (id) on delete cascade,
  account_id           uuid not null references public.email_accounts (id) on delete cascade,
  provider_message_id  text not null,
  provider_thread_id   text,
  from_name            text,
  from_address         text,
  subject              text,
  snippet              text,              -- ≤ 300 caracteres
  received_at          timestamptz not null,
  web_link             text,              -- deep link para abrir el correo original
  processed_at         timestamptz,       -- cuándo lo analizó la IA
  created_at           timestamptz not null default now(),
  unique (account_id, provider_message_id)
);
create index email_messages_user_received_idx on public.email_messages (user_id, received_at desc);

-- =============================================================================
-- 5. TAREAS (To-Do diario y backlog)
-- =============================================================================
create table public.tasks (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title             text not null check (char_length(title) between 1 and 500),
  notes             text,
  status            public.task_status not null default 'todo',
  priority          smallint not null default 0 check (priority between 0 and 3), -- 0 ninguna · 3 urgente
  project_id        uuid references public.projects (id) on delete set null,
  goal_id           uuid references public.monthly_goals (id) on delete set null,
  milestone_id      uuid references public.milestones (id) on delete set null,
  -- Subtareas (decisión 2): un solo nivel de anidamiento recomendado en la UI
  parent_task_id    uuid references public.tasks (id) on delete cascade,
  -- Recurrencia (decisión 1): la tarea "plantilla" lleva recurrence_rule (RRULE RFC 5545,
  -- p. ej. 'FREQ=WEEKLY;BYDAY=MO,WE'). Las instancias concretas apuntan a la plantilla
  -- con recurrence_template_id + occurrence_date y se generan bajo demanda.
  recurrence_rule        text,
  recurrence_template_id uuid references public.tasks (id) on delete cascade,
  occurrence_date        date,
  planned_date      date,              -- día en la lista "Hoy"; null = backlog
  due_at            timestamptz,       -- fecha límite real
  estimate_minutes  integer check (estimate_minutes between 5 and 1440),
  sort_key          text not null default 'a0',  -- orden dentro de planned_date
  source            public.task_source not null default 'manual',
  email_message_id  uuid references public.email_messages (id) on delete set null,
  completed_at      timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  deleted_at        timestamptz,
  constraint tasks_completed_consistency
    check ((status = 'done') = (completed_at is not null))
);
create index tasks_user_planned_idx on public.tasks (user_id, planned_date, sort_key) where deleted_at is null;
create index tasks_user_status_idx  on public.tasks (user_id, status)               where deleted_at is null;
create index tasks_goal_idx         on public.tasks (goal_id);
create index tasks_parent_idx       on public.tasks (parent_task_id) where parent_task_id is not null;
alter table public.tasks
  add constraint tasks_recurrence_shape check (
    (recurrence_template_id is null and occurrence_date is null)
    or (recurrence_template_id is not null and occurrence_date is not null and recurrence_rule is null)
  ),
  add constraint tasks_not_own_parent check (parent_task_id is distinct from id);
-- Una sola instancia por plantilla y día
create unique index tasks_occurrence_uniq
  on public.tasks (recurrence_template_id, occurrence_date) where recurrence_template_id is not null;

-- =============================================================================
-- 5b. CALENDARIOS EXTERNOS (decisión 3: se leen e importan)
-- -----------------------------------------------------------------------------
-- Reutiliza la conexión OAuth de email_accounts (scopes adicionales:
-- Google calendar.readonly · Microsoft Calendars.Read). Los eventos importados
-- se guardan en time_blocks con source = 'external' y son de solo lectura.
-- =============================================================================
create table public.calendar_sources (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid not null references auth.users (id) on delete cascade,
  account_id            uuid not null references public.email_accounts (id) on delete cascade,
  provider_calendar_id  text not null,
  name                  text not null,
  color                 text not null default 'blue'
                        check (color in ('slate','blue','violet','pink','red','amber','green','teal')),
  is_enabled            boolean not null default true,   -- el usuario puede ocultar calendarios
  counts_toward_load    boolean not null default true,   -- ¿suma en el heatmap de carga?
  sync_cursor           text,                            -- Google syncToken / Graph deltaLink
  last_synced_at        timestamptz,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  unique (account_id, provider_calendar_id)
);

-- =============================================================================
-- 6. BLOQUES DE CALENDARIO (time blocking)
-- =============================================================================
create table public.time_blocks (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  task_id       uuid references public.tasks (id) on delete cascade, -- null = evento propio
  title         text,               -- si task_id es null; si no, se muestra el de la tarea
  starts_at     timestamptz not null,
  ends_at       timestamptz not null,
  all_day       boolean not null default false,
  source        public.block_source not null default 'task',
  calendar_source_id uuid references public.calendar_sources (id) on delete cascade,
  external_id   text,               -- id del evento en Google/Outlook Calendar
  location      text,
  meeting_url   text,
  color         text check (color in ('slate','blue','violet','pink','red','amber','green','teal')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  deleted_at    timestamptz,
  constraint time_blocks_range check (ends_at > starts_at),
  constraint time_blocks_title_or_task check (task_id is not null or title is not null)
);
create index time_blocks_user_range_idx on public.time_blocks (user_id, starts_at, ends_at) where deleted_at is null;
create index time_blocks_task_idx       on public.time_blocks (task_id);
alter table public.time_blocks
  add constraint time_blocks_external_shape check (
    (source = 'external') = (calendar_source_id is not null and external_id is not null)
  );
create unique index time_blocks_external_uniq
  on public.time_blocks (calendar_source_id, external_id) where calendar_source_id is not null;

-- =============================================================================
-- 7. BANDEJA DE IA (sugerencias extraídas de correos)
-- =============================================================================
create table public.ai_suggestions (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null references auth.users (id) on delete cascade,
  email_message_id     uuid references public.email_messages (id) on delete cascade,
  title                text not null check (char_length(title) between 1 and 500),
  notes                text,
  suggested_due_at     timestamptz,
  suggested_estimate_minutes integer check (suggested_estimate_minutes between 5 and 1440),
  suggested_priority   smallint check (suggested_priority between 0 and 3),
  suggested_project_id uuid references public.projects (id) on delete set null,
  confidence           numeric(3,2) not null check (confidence between 0 and 1),
  source_excerpt       text,              -- frase del correo que justifica la tarea
  model                text not null,     -- modelo de IA usado (trazabilidad)
  status               public.suggestion_status not null default 'pending',
  decided_at           timestamptz,
  created_task_id      uuid references public.tasks (id) on delete set null,
  dismiss_reason       text,              -- feedback opcional para mejorar el prompt
  auto_approved_by_rule_id uuid,          -- FK añadida abajo (decisión 5)
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  constraint ai_suggestions_decision_consistency
    check ((status = 'pending') = (decided_at is null))
);
create index ai_suggestions_user_pending_idx
  on public.ai_suggestions (user_id, created_at desc) where status = 'pending';
-- Evita duplicar la misma tarea del mismo correo
create unique index ai_suggestions_dedupe_idx
  on public.ai_suggestions (email_message_id, lower(title)) where email_message_id is not null;

-- =============================================================================
-- 7b. REGLAS DE AUTO-APROBACIÓN (decisión 5)
-- -----------------------------------------------------------------------------
-- Las evalúa ai-extract-tasks tras crear la sugerencia. Si una regla coincide,
-- la sugerencia se aprueba sola (aparece en "Hoy" con badge ✦ IA y se puede
-- deshacer). Coincide si TODAS las condiciones no nulas se cumplen.
-- =============================================================================
create table public.auto_approve_rules (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name             text not null,
  account_id       uuid references public.email_accounts (id) on delete cascade, -- null = todas
  sender_pattern   text,           -- p. ej. '*@miempresa.com' o 'jefa@x.com' (glob)
  min_confidence   numeric(3,2) check (min_confidence between 0 and 1),
  target_project_id uuid references public.projects (id) on delete set null,
  plan_for         text not null default 'inbox' check (plan_for in ('inbox','today','due_date')),
  is_enabled       boolean not null default true,
  times_applied    integer not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint auto_approve_rules_has_condition
    check (sender_pattern is not null or min_confidence is not null)
);
alter table public.ai_suggestions
  add constraint ai_suggestions_rule_fk foreign key (auto_approved_by_rule_id)
  references public.auto_approve_rules (id) on delete set null;

-- =============================================================================
-- 8. TRIGGERS updated_at
-- =============================================================================
do $$
declare t text;
begin
  foreach t in array array[
    'profiles','projects','monthly_goals','milestones','email_accounts',
    'email_account_secrets','tasks','time_blocks','ai_suggestions',
    'calendar_sources','auto_approve_rules'
  ] loop
    execute format(
      'create trigger %I before update on public.%I
         for each row execute function public.set_updated_at();',
      t || '_set_updated_at', t
    );
  end loop;
end $$;

-- =============================================================================
-- 9. ROW LEVEL SECURITY
-- =============================================================================
alter table public.profiles              enable row level security;
alter table public.projects              enable row level security;
alter table public.monthly_goals         enable row level security;
alter table public.milestones            enable row level security;
alter table public.email_accounts        enable row level security;
alter table public.email_account_secrets enable row level security; -- sin políticas a propósito
alter table public.email_messages        enable row level security;
alter table public.tasks                 enable row level security;
alter table public.time_blocks           enable row level security;
alter table public.ai_suggestions        enable row level security;
alter table public.calendar_sources      enable row level security;
alter table public.auto_approve_rules    enable row level security;

-- Perfil: solo el propio
create policy "profiles: select own" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "profiles: update own" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- CRUD completo sobre filas propias
do $$
declare t text;
begin
  foreach t in array array['projects','monthly_goals','milestones','tasks','auto_approve_rules'] loop
    execute format($f$
      create policy "%1$s: owner all" on public.%1$I
        for all to authenticated
        using (user_id = (select auth.uid()))
        with check (user_id = (select auth.uid()));
    $f$, t);
  end loop;
end $$;

-- Cuentas de correo: el cliente puede leer, actualizar preferencias y borrar.
-- La inserción la hace la Edge Function oauth-callback (service_role).
create policy "email_accounts: select own" on public.email_accounts
  for select to authenticated using (user_id = (select auth.uid()));
create policy "email_accounts: update own" on public.email_accounts
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "email_accounts: delete own" on public.email_accounts
  for delete to authenticated using (user_id = (select auth.uid()));

-- Mensajes: solo lectura para el cliente (los escribe mail-sync).
create policy "email_messages: select own" on public.email_messages
  for select to authenticated using (user_id = (select auth.uid()));

-- Sugerencias IA: lectura y decisión (update) por el cliente; inserción vía Edge Function.
create policy "ai_suggestions: select own" on public.ai_suggestions
  for select to authenticated using (user_id = (select auth.uid()));
-- Bloques: los eventos importados (source = 'external') son de solo lectura;
-- los escribe la Edge Function calendar-sync.
create policy "time_blocks: select own" on public.time_blocks
  for select to authenticated using (user_id = (select auth.uid()));
create policy "time_blocks: insert own" on public.time_blocks
  for insert to authenticated with check (user_id = (select auth.uid()) and source <> 'external');
create policy "time_blocks: update own" on public.time_blocks
  for update to authenticated
  using (user_id = (select auth.uid()) and source <> 'external')
  with check (user_id = (select auth.uid()) and source <> 'external');
create policy "time_blocks: delete own" on public.time_blocks
  for delete to authenticated using (user_id = (select auth.uid()) and source <> 'external');

-- Calendarios externos: el cliente solo los ve y activa/desactiva.
create policy "calendar_sources: select own" on public.calendar_sources
  for select to authenticated using (user_id = (select auth.uid()));
create policy "calendar_sources: update own" on public.calendar_sources
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "ai_suggestions: update own" on public.ai_suggestions
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- =============================================================================
-- 10. RPC: aprobar / descartar sugerencia (atómico, 1 clic)
-- =============================================================================
create or replace function public.approve_ai_suggestion(
  p_suggestion_id uuid,
  p_task_id       uuid default gen_random_uuid(),  -- id generado en el cliente (UI optimista)
  p_planned_date  date default null,
  p_sort_key      text default 'a0'
)
returns public.tasks
language plpgsql
security invoker
set search_path = ''
as $$
declare
  s public.ai_suggestions;
  t public.tasks;
begin
  select * into s
  from public.ai_suggestions
  where id = p_suggestion_id and status = 'pending'
  for update;

  if not found then
    raise exception 'Sugerencia no encontrada o ya decidida' using errcode = 'P0002';
  end if;

  insert into public.tasks (
    id, user_id, title, notes, priority, project_id, planned_date,
    due_at, estimate_minutes, source, email_message_id, sort_key
  ) values (
    p_task_id, s.user_id, s.title, s.notes, coalesce(s.suggested_priority, 0),
    s.suggested_project_id, p_planned_date, s.suggested_due_at,
    s.suggested_estimate_minutes, 'ai_inbox', s.email_message_id, p_sort_key
  )
  returning * into t;

  update public.ai_suggestions
     set status = 'approved', decided_at = now(), created_task_id = t.id
   where id = s.id;

  return t;
end;
$$;

create or replace function public.dismiss_ai_suggestion(
  p_suggestion_id uuid,
  p_reason        text default null
)
returns void
language sql
security invoker
set search_path = ''
as $$
  update public.ai_suggestions
     set status = 'dismissed', decided_at = now(), dismiss_reason = p_reason
   where id = p_suggestion_id and status = 'pending';
$$;

-- Deshacer (toast de 5 s): vuelve a 'pending' y borra lógicamente la tarea creada.
create or replace function public.undo_ai_suggestion_decision(p_suggestion_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare s public.ai_suggestions;
begin
  select * into s from public.ai_suggestions where id = p_suggestion_id for update;
  if s.created_task_id is not null then
    update public.tasks set deleted_at = now() where id = s.created_task_id;
  end if;
  update public.ai_suggestions
     set status = 'pending', decided_at = null, created_task_id = null, dismiss_reason = null
   where id = p_suggestion_id;
end;
$$;

-- =============================================================================
-- 11. VISTA: carga diaria (heatmap del plan mensual)
-- -----------------------------------------------------------------------------
-- minutos_planificados = bloques del calendario + estimación de tareas del día
-- que aún no tienen bloque. El día se calcula en la zona horaria del usuario.
-- =============================================================================
create or replace view public.daily_load
with (security_invoker = true)  -- respeta la RLS del usuario que consulta
as
with blocks as (
  select b.user_id,
         (b.starts_at at time zone p.timezone)::date as day,
         sum(extract(epoch from (b.ends_at - b.starts_at)) / 60)::int as minutes
  from public.time_blocks b
  join public.profiles p on p.id = b.user_id
  left join public.calendar_sources cs on cs.id = b.calendar_source_id
  where b.deleted_at is null and not b.all_day
    and (cs.id is null or (cs.is_enabled and cs.counts_toward_load))
  group by 1, 2
),
unblocked_tasks as (
  select t.user_id, t.planned_date as day, sum(coalesce(t.estimate_minutes, 30))::int as minutes
  from public.tasks t
  where t.deleted_at is null
    and t.planned_date is not null
    and t.status in ('todo', 'in_progress')
    and not exists (
      select 1 from public.time_blocks b
      where b.task_id = t.id and b.deleted_at is null
    )
  group by 1, 2
),
combined as (
  select user_id, day, sum(minutes)::int as planned_minutes
  from (select * from blocks union all select * from unblocked_tasks) u
  group by 1, 2
)
select c.user_id,
       c.day,
       c.planned_minutes,
       p.daily_capacity_minutes,
       round(c.planned_minutes::numeric / p.daily_capacity_minutes, 2) as load_ratio,
       case
         when c.planned_minutes = 0                                         then 0
         when c.planned_minutes <= p.daily_capacity_minutes * 0.40          then 1
         when c.planned_minutes <= p.daily_capacity_minutes * 0.75          then 2
         when c.planned_minutes <= p.daily_capacity_minutes                 then 3
         else 4
       end::smallint as load_level
from combined c
join public.profiles p on p.id = c.user_id;

-- =============================================================================
-- 12. REALTIME
-- -----------------------------------------------------------------------------
-- Tablas emitidas por postgres_changes. Gracias al borrado lógico, las
-- eliminaciones llegan como UPDATE y respetan RLS.
-- =============================================================================
alter publication supabase_realtime add table
  public.tasks,
  public.time_blocks,
  public.ai_suggestions,
  public.monthly_goals,
  public.milestones,
  public.projects,
  public.email_accounts,
  public.calendar_sources,
  public.auto_approve_rules,
  public.profiles;

-- =============================================================================
-- 13. RETENCIÓN DE CORREOS (decisión 4: solo se conservan si contienen tareas)
-- -----------------------------------------------------------------------------
-- * mail-sync solo inserta en email_messages los correos en los que la IA
--   detecta al menos una tarea; el resto se analiza en memoria y se descarta.
-- * Si TODAS las sugerencias de un correo se descartan, el correo se purga
--   pasados 7 días (margen para "Deshacer").
-- * Si alguna se aprobó, se conserva mientras exista la tarea (enlace al origen).
-- =============================================================================
create or replace function public.purge_non_actionable_emails()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare n integer;
begin
  delete from public.email_messages m
  where m.processed_at < now() - interval '7 days'
    and not exists (
      select 1 from public.ai_suggestions s
      where s.email_message_id = m.id and s.status in ('pending', 'approved')
    )
    and not exists (
      select 1 from public.tasks t
      where t.email_message_id = m.id and t.deleted_at is null
    );
  get diagnostics n = row_count;
  return n;
end;
$$;
revoke all on function public.purge_non_actionable_emails() from public, anon, authenticated;
-- Fase 4: select cron.schedule('purge-emails', '17 3 * * *', 'select public.purge_non_actionable_emails()');

-- =============================================================================
-- 14. PERMISOS DE RPC E ÍNDICES ADICIONALES
-- =============================================================================
revoke execute on function public.approve_ai_suggestion(uuid, uuid, date, text) from public, anon;
revoke execute on function public.dismiss_ai_suggestion(uuid, text) from public, anon;
revoke execute on function public.undo_ai_suggestion_decision(uuid) from public, anon;
grant execute on function public.approve_ai_suggestion(uuid, uuid, date, text) to authenticated;
grant execute on function public.dismiss_ai_suggestion(uuid, text) to authenticated;
grant execute on function public.undo_ai_suggestion_decision(uuid) to authenticated;

create index tasks_project_idx            on public.tasks (project_id);
create index tasks_milestone_idx          on public.tasks (milestone_id);
create index tasks_email_idx              on public.tasks (email_message_id);
create index tasks_template_idx           on public.tasks (recurrence_template_id);
create index time_blocks_source_idx       on public.time_blocks (calendar_source_id);
create index monthly_goals_project_idx    on public.monthly_goals (project_id);
create index ai_suggestions_email_idx     on public.ai_suggestions (email_message_id);
create index ai_suggestions_user_idx      on public.ai_suggestions (user_id);
create index ai_suggestions_project_idx   on public.ai_suggestions (suggested_project_id);
create index ai_suggestions_task_idx      on public.ai_suggestions (created_task_id);
create index ai_suggestions_rule_idx      on public.ai_suggestions (auto_approved_by_rule_id);
create index email_messages_account_idx   on public.email_messages (account_id);
create index calendar_sources_user_idx    on public.calendar_sources (user_id);
create index auto_approve_rules_user_idx  on public.auto_approve_rules (user_id);
create index auto_approve_rules_account_idx on public.auto_approve_rules (account_id);
create index auto_approve_rules_project_idx on public.auto_approve_rules (target_project_id);
create index email_accounts_user_idx      on public.email_accounts (user_id);
