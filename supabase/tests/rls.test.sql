-- =============================================================================
-- Tests de RLS y RPC (pgTAP). Ejecutar con `supabase test db`.
-- Todo ocurre en una transacción que se revierte: no deja datos.
-- =============================================================================
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(39);

-- Filas afectadas por una sentencia (los CTE con UPDATE no se admiten en subconsultas)
create function pg_temp.affected(q text) returns int language plpgsql as $f$
declare n int;
begin
  execute q;
  get diagnostics n = row_count;
  return n;
end $f$;

-- ---------- Usuarios de prueba (el trigger crea sus perfiles) ----------
insert into auth.users (id, email) values
  ('11111111-1111-4111-8111-111111111111', 'ana@test.local'),
  ('22222222-2222-4222-8222-222222222222', 'bruno@test.local');

select is(
  (select count(*)::int from public.profiles
    where id in ('11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222')),
  2, 'El alta de un usuario crea su perfil');

-- ---------- RLS activada en todas las tablas ----------
select is(
  (select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity),
  0, 'Todas las tablas de public tienen RLS activada');

-- ---------- Ana carga sus datos ----------
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';

select lives_ok($$ select public.seed_demo_data() $$, 'Ana puede cargar datos de ejemplo');
select throws_ok($$ select public.seed_demo_data() $$, 'P0001', null,
  'Los datos de ejemplo solo se cargan en una cuenta vacía');
select ok((select count(*) from public.tasks) > 10, 'Ana ve sus tareas');
select ok((select count(*) from public.ai_suggestions where status = 'pending') = 7,
  'Ana ve sus 7 sugerencias pendientes');
select ok((select count(*) from public.email_messages) = 7, 'Ana ve los metadatos de sus correos');

-- Bloques importados: solo lectura
select is(
  pg_temp.affected($$ update public.time_blocks set title = 'hackeado' where source = 'external' $$),
  0, 'Ana no puede editar eventos importados');
select throws_ok(
  $$ insert into public.time_blocks (title, starts_at, ends_at, source, calendar_source_id, external_id)
     select 'x', now(), now() + interval '1 hour', 'external', id, 'ev-x' from public.calendar_sources limit 1 $$,
  '42501', null, 'Ana no puede crear eventos importados');
select is(
  pg_temp.affected($$ update public.time_blocks set title = 'Comida larga' where source = 'manual' $$),
  1, 'Ana sí puede editar sus bloques propios');

-- updated_at lo pone el servidor
update public.tasks set updated_at = '2000-01-01' where title like 'Llamar al dentista%';
select ok(
  (select updated_at > '2000-01-01' from public.tasks where title like 'Llamar al dentista%'),
  'El trigger fija updated_at (el cliente no puede falsearlo)');

-- Aprobar / descartar / deshacer
select is(
  (select (public.approve_ai_suggestion(
     (select id from public.ai_suggestions where title like 'Agendar kick-off%'),
     '33333333-3333-4333-8333-333333333333', current_date, 'b0')).source::text),
  'ai_inbox', 'Aprobar crea la tarea con origen ai_inbox');
select is(
  (select status::text from public.ai_suggestions where title like 'Agendar kick-off%'),
  'approved', 'La sugerencia queda aprobada');
select is(
  (select sort_key from public.tasks where id = '33333333-3333-4333-8333-333333333333'),
  'b0', 'La tarea creada usa el sort_key del cliente');
select throws_ok(
  $$ select public.approve_ai_suggestion((select id from public.ai_suggestions where title like 'Agendar kick-off%')) $$,
  'P0002', null, 'No se puede aprobar dos veces');
select lives_ok(
  $$ select public.undo_ai_suggestion_decision((select id from public.ai_suggestions where title like 'Agendar kick-off%')) $$,
  'Deshacer la aprobación');
select ok(
  (select deleted_at is not null from public.tasks where id = '33333333-3333-4333-8333-333333333333'),
  'Deshacer borra lógicamente la tarea creada');
select lives_ok(
  $$ select public.dismiss_ai_suggestion((select id from public.ai_suggestions where title like 'Pagar la reserva%'), 'spam') $$,
  'Descartar una sugerencia');

-- ---------- Bruno no ve ni toca nada de Ana ----------
set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222222222';

select is((select count(*)::int from public.tasks), 0, 'Bruno no ve las tareas de Ana');
select is((select count(*)::int from public.ai_suggestions), 0, 'Bruno no ve las sugerencias de Ana');
select is((select count(*)::int from public.email_messages), 0, 'Bruno no ve los correos de Ana');
select is((select count(*)::int from public.time_blocks), 0, 'Bruno no ve los bloques de Ana');
select is((select count(*)::int from public.profiles), 1, 'Bruno solo ve su propio perfil');
select throws_ok(
  $$ insert into public.tasks (user_id, title) values ('11111111-1111-4111-8111-111111111111', 'intruso') $$,
  '42501', null, 'Bruno no puede crear tareas a nombre de Ana');
select is(
  pg_temp.affected($$ update public.tasks set title = 'intruso'
                      where user_id = '11111111-1111-4111-8111-111111111111' $$),
  0, 'Bruno no puede modificar tareas de Ana');
select throws_ok(
  $$ select public.approve_ai_suggestion(
       (select id from public.ai_suggestions limit 1)) $$,
  'P0002', null, 'Bruno no puede aprobar sugerencias ajenas');
select throws_ok($$ select public.purge_non_actionable_emails() $$, '42501', null,
  'Un usuario no puede ejecutar la purga de correos');

-- ---------- Secretos OAuth: invisibles para el cliente ----------
reset role;
insert into public.email_account_secrets (account_id, refresh_token_secret_id)
select id, gen_random_uuid() from public.email_accounts limit 1;
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
select is((select count(*)::int from public.email_account_secrets), 0,
  'Ni el propio usuario puede leer las referencias a tokens OAuth');

-- ---------- Fase 4: funciones de servidor fuera del alcance del cliente ----------
select throws_ok($$ select public.get_account_refresh_token((select id from public.email_accounts limit 1)) $$,
  '42501', null, 'Un usuario no puede leer refresh tokens de Vault');
select throws_ok($$ select public.set_account_refresh_token((select id from public.email_accounts limit 1), 'x') $$,
  '42501', null, 'Un usuario no puede escribir refresh tokens');
select throws_ok($$ select public.apply_auto_approve_rules(gen_random_uuid()) $$,
  '42501', null, 'Un usuario no puede forzar la auto-aprobación');
select is((select count(*)::int from public.oauth_states), 0, 'Los estados OAuth son invisibles para el cliente');
select throws_ok($$ select public.get_cron_secret() $$, '42501', null, 'Un usuario no puede leer el secreto del cron');
select throws_ok($$ select public.claim_accounts_for_sync() $$, '42501', null,
  'Un usuario no puede reservar cuentas para sincronizar');
select throws_ok($$ select public.trigger_mail_sync() $$, '42501', null, 'Un usuario no puede disparar el cron');
select throws_ok($$ select * from public.plan_review_candidates() $$, '42501', null,
  'Un usuario no puede listar correos para la revisión con Claude');
select throws_ok($$ select public.apply_plan_review(gen_random_uuid(), '[]'::jsonb) $$, '42501', null,
  'Un usuario no puede aplicar revisiones de Claude');

-- ---------- Anónimo ----------
set local role anon;
set local request.jwt.claim.sub = '';
select is((select count(*)::int from public.tasks), 0, 'Un anónimo no ve tareas');
select throws_ok($$ select public.seed_demo_data() $$, '42501', null,
  'Un anónimo no puede ejecutar las RPC');

select * from finish();
rollback;
