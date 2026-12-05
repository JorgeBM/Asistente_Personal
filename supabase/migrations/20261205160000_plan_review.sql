-- =============================================================================
-- Revisión con Claude por encima de las reglas (ADR 0004).
-- Una tarea programada de Claude (con el plan del usuario) lee cada hora los correos
-- recientes con el conector de Gmail y propone tareas mejores que las de las reglas.
-- No escribe SQL con texto de correos: solo llama a estas dos funciones.
-- =============================================================================
alter table public.email_messages add column ai_reviewed_at timestamptz;
create index email_messages_review_idx on public.email_messages (received_at desc)
  where ai_reviewed_at is null;

-- Correos de Gmail ya procesados por las reglas y aún sin revisar por Claude.
create or replace function public.plan_review_candidates(p_hours int default 3, p_limit int default 20)
returns table (
  email_message_id uuid,
  gmail_message_id text,
  from_name text,
  from_address text,
  subject text,
  received_at timestamptz,
  timezone text
)
language sql
security definer
set search_path = ''
stable
as $$
  select m.id, m.provider_message_id, m.from_name, m.from_address, m.subject, m.received_at,
         coalesce(p.timezone, 'Europe/Madrid')
    from public.email_messages m
    join public.email_accounts a on a.id = m.account_id and a.provider = 'gmail'
    left join public.profiles p on p.id = m.user_id
   where m.ai_reviewed_at is null
     and m.processed_at is not null
     and m.received_at > now() - make_interval(hours => least(greatest(p_hours, 1), 48))
   order by m.received_at desc
   limit least(greatest(p_limit, 1), 50);
$$;

-- Aplica la revisión de un correo. p_tasks: array JSON de
--   {title, notes?, due_at?, estimate_minutes?, priority?, confidence, source_excerpt?}
-- * Si el usuario ya decidió sobre alguna sugerencia de ese correo, no toca nada.
-- * Una sugerencia pendiente de las reglas con el mismo título se mejora en su sitio;
--   el resto de pendientes de las reglas se marcan 'expired' (desaparecen de la Bandeja).
-- * Lo inválido se descarta en silencio. Devuelve cuántas sugerencias quedan propuestas.
create or replace function public.apply_plan_review(p_email_message_id uuid, p_tasks jsonb)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  m        public.email_messages;
  t        jsonb;
  v_title  text;
  v_due    timestamptz;
  v_conf   numeric;
  v_est    int;
  v_prio   int;
  v_id     uuid;
  v_kept   uuid[] := '{}';
  v_count  int := 0;
begin
  select * into m from public.email_messages where id = p_email_message_id;
  if not found then return 0; end if;

  if exists (select 1 from public.ai_suggestions
              where email_message_id = m.id and status in ('approved', 'dismissed')) then
    update public.email_messages set ai_reviewed_at = now() where id = m.id;
    return 0;
  end if;

  if jsonb_typeof(p_tasks) = 'array' then
    for t in select value from jsonb_array_elements(p_tasks) limit 5 loop
      v_title := left(btrim(coalesce(t->>'title', '')), 200);
      v_conf  := case when jsonb_typeof(t->'confidence') = 'number' then (t->>'confidence')::numeric end;
      continue when v_title = '' or v_conf is null or v_conf < 0.35 or v_conf > 1;

      begin
        v_due := nullif(t->>'due_at', '')::timestamptz;
      exception when others then v_due := null;
      end;
      v_est  := case when jsonb_typeof(t->'estimate_minutes') = 'number'
                     then least(greatest(round((t->>'estimate_minutes')::numeric / 5) * 5, 5), 1440)::int end;
      v_prio := case when jsonb_typeof(t->'priority') = 'number'
                     then least(greatest(round((t->>'priority')::numeric), 0), 3)::int end;

      -- ¿Ya existe (de las reglas o de una revisión anterior) con el mismo título?
      update public.ai_suggestions
         set title = v_title,
             notes = left(t->>'notes', 2000),
             suggested_due_at = v_due,
             suggested_estimate_minutes = v_est,
             suggested_priority = v_prio,
             confidence = round(v_conf, 2),
             source_excerpt = left(t->>'source_excerpt', 300),
             model = 'claude-revision-plan'
       where email_message_id = m.id and lower(title) = lower(v_title) and status = 'pending'
      returning id into v_id;

      if v_id is null then
        insert into public.ai_suggestions (
          user_id, email_message_id, title, notes, suggested_due_at, suggested_estimate_minutes,
          suggested_priority, confidence, source_excerpt, model
        ) values (
          m.user_id, m.id, v_title, left(t->>'notes', 2000), v_due, v_est, v_prio,
          round(v_conf, 2), left(t->>'source_excerpt', 300), 'claude-revision-plan'
        )
        on conflict do nothing
        returning id into v_id;
        if v_id is not null then perform public.apply_auto_approve_rules(v_id); end if;
      end if;

      if v_id is not null then
        v_kept := v_kept || v_id;
        v_count := v_count + 1;
      end if;
      v_id := null;
    end loop;
  end if;

  -- Lo que propusieron las reglas y Claude no confirma, se retira.
  update public.ai_suggestions
     set status = 'expired', decided_at = now()
   where email_message_id = m.id and status = 'pending' and model like 'reglas%'
     and not (id = any (v_kept));

  update public.email_messages set ai_reviewed_at = now() where id = m.id;
  return v_count;
end;
$$;

revoke execute on function public.plan_review_candidates(int, int) from public, anon, authenticated;
revoke execute on function public.apply_plan_review(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.plan_review_candidates(int, int) to service_role;
grant execute on function public.apply_plan_review(uuid, jsonb) to service_role;
