-- Aprendizaje por remitente (ADR 0014). Ejecutar con `supabase test db`; se revierte al final.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(4);

insert into auth.users (id, email) values ('33333333-3333-4333-8333-333333333333', 'carla@test.local');
insert into public.email_accounts (id, user_id, provider, email_address)
  values ('aaaaaaaa-0000-4000-8000-000000000001', '33333333-3333-4333-8333-333333333333', 'gmail', 'carla@test.local');

-- Un correo por sugerencia (la deduplicación es por correo + título)
create function pg_temp.suggest(p_from text, p_n int, p_status public.suggestion_status, p_conf numeric default 0.6)
returns void language plpgsql as $f$
declare v_msg uuid;
begin
  v_msg := gen_random_uuid();
  insert into public.email_messages (id, user_id, account_id, provider_message_id, from_address, received_at)
    values (v_msg, '33333333-3333-4333-8333-333333333333', 'aaaaaaaa-0000-4000-8000-000000000001',
            p_from || p_n || p_status, p_from, now());
  insert into public.ai_suggestions (user_id, email_message_id, title, confidence, model, status, decided_at)
    values ('33333333-3333-4333-8333-333333333333', v_msg, 'T' || p_n || p_status, p_conf, 'reglas-v1', p_status,
            case when p_status = 'pending' then null else now() end);
end $f$;

-- Remitente que casi siempre se aprueba: la confianza sube
select pg_temp.suggest('bueno@x.es', i, 'approved') from generate_series(1, 4) i;
select pg_temp.suggest('bueno@x.es', 99, 'pending', 0.6);
select is((select confidence from public.ai_suggestions where title = 'T99pending'), 0.75::numeric,
  'Un remitente aprobado siempre sube la confianza');

-- Sin historial suficiente no cambia
select pg_temp.suggest('nuevo@x.es', 1, 'dismissed');
select pg_temp.suggest('nuevo@x.es', 98, 'pending', 0.6);
select is((select confidence from public.ai_suggestions where title = 'T98pending'), 0.6::numeric,
  'Con pocas decisiones la confianza no cambia');

-- Siempre descartado: la sugerencia nace descartada
select pg_temp.suggest('pesado@x.es', i, 'dismissed') from generate_series(1, 4) i;
select pg_temp.suggest('pesado@x.es', 97, 'pending');
select is((select status::text from public.ai_suggestions where title = 'T97pending'), 'dismissed',
  'Un remitente siempre descartado se silencia');
select ok((select dismiss_reason is not null and decided_at is not null
             from public.ai_suggestions where title = 'T97pending'),
  'La sugerencia silenciada guarda motivo y fecha de decisión');

select * from finish();
rollback;
