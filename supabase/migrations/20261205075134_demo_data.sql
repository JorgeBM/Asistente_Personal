-- =============================================================================
-- 0002 · Datos de ejemplo (solo desarrollo / demo, se retirará en Fase 4)
-- -----------------------------------------------------------------------------
-- Hasta que existan mail-sync y ai-extract-tasks (Fase 4), el cliente no puede
-- crear correos ni sugerencias (RLS). Estas RPC rellenan SOLO los datos del
-- usuario que llama (auth.uid()), con fechas relativas a "hoy" en su zona.
--   * seed_demo_data()          → carga el mismo contenido que el prototipo.
--   * simulate_incoming_email() → inserta un correo + sugerencia (prueba Realtime).
-- =============================================================================

create or replace function public.seed_demo_data()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  tz  text;
  d0  date;
  -- proyectos
  p_work uuid := gen_random_uuid(); p_personal uuid := gen_random_uuid();
  p_launch uuid := gen_random_uuid(); p_health uuid := gen_random_uuid();
  -- objetivos
  g_beta uuid := gen_random_uuid(); g_budget uuid := gen_random_uuid();
  g_train uuid := gen_random_uuid(); g_trip uuid := gen_random_uuid();
  -- tareas con bloque o subtareas
  t_review uuid := gen_random_uuid(); t_budget uuid := gen_random_uuid();
  -- cuentas y calendarios
  a_gmail uuid := gen_random_uuid(); a_outlook uuid := gen_random_uuid();
  c_work uuid := gen_random_uuid(); c_personal uuid := gen_random_uuid();
  e uuid[];
begin
  if uid is null then
    raise exception 'Hace falta iniciar sesión' using errcode = '42501';
  end if;
  if exists (select 1 from public.projects where user_id = uid)
     or exists (select 1 from public.tasks where user_id = uid) then
    raise exception 'Ya tienes datos: los datos de ejemplo solo se cargan en una cuenta vacía'
      using errcode = 'P0001';
  end if;

  select coalesce(timezone, 'Europe/Madrid') into tz from public.profiles where id = uid;
  tz := coalesce(tz, 'Europe/Madrid');
  d0 := (now() at time zone tz)::date;

  -- ---------- Proyectos ----------
  insert into public.projects (id, user_id, name, color, icon, sort_key) values
    (p_work,     uid, 'Trabajo',         'blue',   'briefcase', 'a0'),
    (p_personal, uid, 'Personal',        'green',  'heart',     'a1'),
    (p_launch,   uid, 'Lanzamiento app', 'violet', 'rocket',    'a2'),
    (p_health,   uid, 'Salud',           'teal',   'activity',  'a3');

  -- ---------- Objetivos e hitos ----------
  insert into public.monthly_goals (id, user_id, month, title, description, project_id, progress, sort_key) values
    (g_beta,   uid, date_trunc('month', d0)::date, 'Lanzar la beta privada', 'Prototipo validado con 10 usuarios reales.', p_launch, 45, 'a0'),
    (g_budget, uid, date_trunc('month', d0)::date, 'Cerrar el presupuesto 2027', null, p_work, 70, 'a1'),
    (g_train,  uid, date_trunc('month', d0)::date, 'Entrenar 3 veces por semana', null, p_health, 30, 'a2'),
    (g_trip,   uid, date_trunc('month', d0)::date, 'Organizar el viaje de Navidad', null, p_personal, 15, 'a3');

  insert into public.milestones (user_id, goal_id, title, due_date, completed_at, sort_key) values
    (uid, g_beta,   'Diseño aprobado',        d0 - 2,  now(), 'a0'),
    (uid, g_beta,   'Prototipo navegable',    d0 + 5,  null,  'a1'),
    (uid, g_beta,   'Invitaciones enviadas',  d0 + 14, null,  'a2'),
    (uid, g_budget, 'Borrador a dirección',   d0 + 3,  null,  'a0'),
    (uid, g_budget, 'Presupuesto firmado',    d0 + 11, null,  'a1'),
    (uid, g_trip,   'Billetes comprados',     d0 + 8,  null,  'a0');

  -- ---------- Tareas ----------
  insert into public.tasks (id, user_id, title, project_id, goal_id, priority, estimate_minutes, planned_date, sort_key) values
    (t_review, uid, 'Revisar maquetas del onboarding', p_launch, g_beta,   3, 90,  d0, 'a0'),
    (t_budget, uid, 'Preparar borrador de presupuesto', p_work,  g_budget, 2, 120, d0, 'a3');

  insert into public.tasks (user_id, title, project_id, goal_id, parent_task_id, priority, estimate_minutes,
                            planned_date, sort_key, source, recurrence_rule, status, completed_at) values
    (uid, 'Anotar feedback de las pantallas', p_launch, null, t_review, 0, 20, d0, 'a1', 'manual', null, 'todo', null),
    (uid, 'Compartir con el equipo',          p_launch, null, t_review, 0, 10, d0, 'a2', 'manual', null, 'todo', null),
    (uid, 'Responder a Laura sobre la reunión del lunes', p_work, null, null, 0, 15, d0, 'a4', 'ai_inbox', null, 'todo', null),
    (uid, 'Llamar al dentista',               p_personal, null, null, 1, 10, d0, 'a5', 'manual', null, 'todo', null),
    (uid, 'Entrenamiento de fuerza',          p_health, g_train, null, 0, 60, d0, 'a6', 'manual', 'FREQ=WEEKLY;BYDAY=MO,WE,FR', 'todo', null),
    (uid, 'Leer 20 páginas',                  p_personal, null, null, 0, 30, d0, 'a7', 'manual', null, 'done', now()),
    (uid, 'Enviar factura de noviembre',      p_work, null, null, 2, 20, d0 + 1, 'a0', 'manual', null, 'todo', null),
    (uid, 'Comparar vuelos a Sevilla',        p_personal, g_trip, null, 0, 45, d0 + 1, 'a1', 'manual', null, 'todo', null),
    (uid, 'Escribir notas de la versión',     p_launch, null, null, 0, 60, d0 + 2, 'a0', 'manual', null, 'todo', null),
    (uid, 'Revisión trimestral con Marta',    p_work, null, null, 0, 60, d0 + 3, 'a0', 'manual', null, 'todo', null),
    (uid, 'Ideas para la landing',            p_launch, null, null, 0, 45, null, 'a0', 'manual', null, 'todo', null),
    (uid, 'Renovar el pasaporte',             p_personal, null, null, 0, 30, null, 'a1', 'manual', null, 'todo', null),
    (uid, 'Configurar analítica',             p_launch, null, null, 0, 60, d0 - 1, 'a0', 'manual', null, 'todo', null);

  -- ---------- Cuentas de correo y calendarios externos ----------
  insert into public.email_accounts (id, user_id, provider, email_address, display_name, last_synced_at) values
    (a_gmail,   uid, 'gmail',   'demo.personal@gmail.com', 'Personal (demo)', now()),
    (a_outlook, uid, 'outlook', 'demo.trabajo@empresa.com', 'Trabajo (demo)', now());

  insert into public.calendar_sources (id, user_id, account_id, provider_calendar_id, name, color) values
    (c_work,     uid, a_outlook, 'demo-work',     'Trabajo (Outlook)', 'amber'),
    (c_personal, uid, a_gmail,   'demo-personal', 'Personal (Google)', 'pink');

  -- ---------- Bloques ----------
  insert into public.time_blocks (user_id, task_id, title, starts_at, ends_at, source, color) values
    (uid, t_review, null,     ((d0 + time '09:30') at time zone tz), ((d0 + time '11:00') at time zone tz), 'task', null),
    (uid, t_budget, null,     ((d0 + time '15:00') at time zone tz), ((d0 + time '17:00') at time zone tz), 'task', null),
    (uid, null,     'Comida', ((d0 + time '14:00') at time zone tz), ((d0 + time '15:00') at time zone tz), 'manual', 'slate');

  insert into public.time_blocks (user_id, title, starts_at, ends_at, source, calendar_source_id, external_id, location, meeting_url)
  select uid, x.title,
         ((d0 + x.off) + x.t) at time zone tz,
         (((d0 + x.off) + x.t) at time zone tz) + make_interval(mins => x.dur),
         'external', x.cal, 'demo-' || gen_random_uuid(), x.loc, x.url
  from (values
    (c_work,     'Daily del equipo',    0, time '09:00', 15,  null::text, 'https://teams.microsoft.com'),
    (c_work,     'Daily del equipo',    1, time '09:00', 15,  null, null),
    (c_work,     'Daily del equipo',    3, time '09:00', 15,  null, null),
    (c_work,     'Comité de producto',  0, time '12:00', 60,  'Sala Norte', null),
    (c_work,     'Demo con cliente',    2, time '11:00', 90,  null, null),
    (c_work,     'Planificación Q1',    4, time '10:00', 180, null, null),
    (c_work,     'Revisión de diseño', -1, time '16:00', 60,  null, null),
    (c_personal, 'Cena con Ana',        1, time '21:00', 120, 'La Taberna', null),
    (c_personal, 'Pádel',               2, time '19:00', 90,  null, null),
    (c_personal, 'Clase de inglés',     6, time '18:00', 60,  null, null),
    (c_work,     'Offsite de equipo',   9, time '09:00', 480, null, null),
    (c_work,     'Cierre de sprint',   11, time '15:00', 120, null, null),
    (c_work,     'Entrevistas',         7, time '10:00', 240, null, null)
  ) as x(cal, title, off, t, dur, loc, url);

  -- ---------- Correos y sugerencias de IA ----------
  with ins as (
    insert into public.email_messages (user_id, account_id, provider_message_id, from_name, from_address,
                                       subject, snippet, received_at, processed_at)
    select uid, x.acc, 'demo-' || x.n, x.from_name, x.from_addr, x.subject, x.snippet,
           now() - make_interval(hours => x.hours_ago), now()
    from (values
      (1, a_outlook, 'Marta Ruiz', 'marta@empresa.com', 'Presupuesto 2027 — necesito tu parte',
          '¿Podrías enviarme tu parte del presupuesto antes del miércoles?', 2),
      (2, a_gmail, 'Clínica Dental Sonrisa', 'citas@sonrisa.es', 'Recordatorio de revisión',
          'Le recordamos que debe confirmar su cita de revisión anual.', 5),
      (3, a_outlook, 'Diego Martín', 'diego@cliente.com', 'Contrato firmado y próximos pasos',
          'Adjunto el contrato. ¿Podemos agendar el kick-off la semana que viene?', 20),
      (4, a_gmail, 'Iberia', 'no-reply@iberia.com', 'Tu reserva está pendiente de pago',
          'Completa el pago antes de 48 h para mantener el precio.', 26),
      (5, a_outlook, 'RR. HH.', 'rrhh@empresa.com', 'Evaluación de desempeño',
          'Recuerda completar tu autoevaluación en el portal antes del día 15.', 30),
      (6, a_gmail, 'Comunidad de vecinos', 'admin@fincasol.es', 'Junta ordinaria — confirma asistencia',
          'Por favor confirma si asistirás a la junta del jueves a las 19:00.', 8),
      (7, a_outlook, 'Lucía Ferrer', 'lucia@agencia.com', 'Revisión de la landing v2',
          'Te paso el enlace a la v2. ¿Puedes dejar comentarios antes del viernes?', 3)
    ) as x(n, acc, from_name, from_addr, subject, snippet, hours_ago)
    returning id, provider_message_id
  )
  select array_agg(id order by provider_message_id) into e from ins;

  insert into public.ai_suggestions (user_id, email_message_id, title, confidence, source_excerpt, model,
                                     suggested_due_at, suggested_priority, suggested_estimate_minutes,
                                     suggested_project_id, created_at)
  select uid, e[x.n], x.title, x.conf, x.excerpt, 'demo',
         case when x.due_off is null then null else ((d0 + x.due_off) + x.due_t) at time zone tz end,
         x.prio, x.est, x.proj, now() - make_interval(hours => x.hours_ago)
  from (values
    (1, 'Enviar a Marta mi parte del presupuesto 2027', 0.94,
        '«¿Podrías enviarme tu parte del presupuesto antes del miércoles?»', 5, time '18:00', 3, 60, p_work, 2),
    (2, 'Confirmar cita de revisión en el dentista', 0.81,
        '«…debe confirmar su cita de revisión anual.»', null, null, 1, 10, p_personal, 5),
    (3, 'Agendar kick-off con Diego', 0.88,
        '«¿Podemos agendar el kick-off la semana que viene?»', null, null, 2, 15, p_work, 20),
    (4, 'Pagar la reserva de vuelos', 0.62,
        '«Completa el pago antes de 48 h para mantener el precio.»', 1, time '12:00', 2, 10, p_personal, 26),
    (5, 'Completar autoevaluación de desempeño', 0.90,
        '«…completar tu autoevaluación en el portal antes del día 15.»', 11, time '23:59', 1, 45, p_work, 30),
    (6, 'Confirmar asistencia a la junta de vecinos', 0.77,
        '«Por favor confirma si asistirás a la junta del jueves…»', 3, time '19:00', 0, 5, p_personal, 8),
    (7, 'Comentar la landing v2 de Lucía', 0.86,
        '«¿Puedes dejar comentarios antes del viernes?»', 7, time '14:00', 2, 30, p_launch, 3)
  ) as x(n, title, conf, excerpt, due_off, due_t, prio, est, proj, hours_ago);

  -- ---------- Reglas de auto-aprobación ----------
  insert into public.auto_approve_rules (user_id, name, sender_pattern, min_confidence, is_enabled, times_applied) values
    (uid, 'Todo lo de Marta', 'marta@empresa.com', null, true, 4),
    (uid, 'Alta confianza', null, 0.95, false, 0);
end;
$$;

-- Simula la llegada de un correo con una tarea detectada (prueba de Realtime).
create or replace function public.simulate_incoming_email()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  tz  text;
  acc uuid;
  msg uuid;
  sug uuid;
  proj uuid;
begin
  if uid is null then
    raise exception 'Hace falta iniciar sesión' using errcode = '42501';
  end if;
  select id into acc from public.email_accounts
   where user_id = uid order by (provider = 'outlook') desc, created_at limit 1;
  if acc is null then
    raise exception 'Carga primero los datos de ejemplo (no hay cuentas de correo)' using errcode = 'P0001';
  end if;
  select coalesce(timezone, 'Europe/Madrid') into tz from public.profiles where id = uid;
  tz := coalesce(tz, 'Europe/Madrid');
  select id into proj from public.projects
   where user_id = uid and deleted_at is null order by sort_key limit 1;

  insert into public.email_messages (user_id, account_id, provider_message_id, from_name, from_address,
                                     subject, snippet, received_at, processed_at)
  values (uid, acc, 'demo-' || gen_random_uuid(), 'Laura Gómez', 'laura@empresa.com', 'Slides para el comité',
          '¿Me pasas las slides actualizadas mañana por la mañana?', now(), now())
  returning id into msg;

  insert into public.ai_suggestions (user_id, email_message_id, title, confidence, source_excerpt, model,
                                     suggested_due_at, suggested_priority, suggested_estimate_minutes,
                                     suggested_project_id)
  values (uid, msg, 'Enviar a Laura las slides del comité', 0.91,
          '«¿Me pasas las slides actualizadas mañana por la mañana?»', 'demo',
          ((((now() at time zone tz)::date + 1) + time '10:00') at time zone tz), 2, 45, proj)
  returning id into sug;
  return sug;
end;
$$;

revoke execute on function public.seed_demo_data() from public, anon;
revoke execute on function public.simulate_incoming_email() from public, anon;
grant execute on function public.seed_demo_data() to authenticated;
grant execute on function public.simulate_incoming_email() to authenticated;
