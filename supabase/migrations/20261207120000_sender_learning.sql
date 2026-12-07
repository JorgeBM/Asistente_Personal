-- La Bandeja IA aprende de las decisiones del usuario por remitente (ADR 0014).
-- Se hace en la base de datos para no tener que redesplegar las Edge Functions:
--   · con >= 3 decisiones previas sobre un remitente, la confianza sube o baja hasta ±0.15
--     según la tasa de aprobación;
--   · si el usuario descartó >= 4 veces a ese remitente y nunca aprobó nada, la sugerencia
--     nace ya descartada (con motivo), de modo que no ensucia la bandeja y se puede deshacer.
create or replace function public.learn_from_sender()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_from  text;
  v_appr  int;
  v_dism  int;
  v_total int;
begin
  if new.email_message_id is null or new.status <> 'pending' then
    return new;
  end if;

  select from_address into v_from from public.email_messages where id = new.email_message_id;
  if v_from is null then
    return new;
  end if;

  select count(*) filter (where d.status = 'approved'),
         count(*) filter (where d.status = 'dismissed')
    into v_appr, v_dism
    from (
      select s.status
        from public.ai_suggestions s
        join public.email_messages m on m.id = s.email_message_id
       where s.user_id = new.user_id
         and m.from_address = v_from
         and s.status in ('approved', 'dismissed')
       order by s.decided_at desc
       limit 40
    ) d;

  v_total := v_appr + v_dism;

  if v_appr = 0 and v_dism >= 4 then
    new.status := 'dismissed';
    new.decided_at := now();
    new.dismiss_reason := 'Descartada sola: sueles descartar las sugerencias de este remitente';
  elsif v_total >= 3 then
    new.confidence := round(
      least(0.95, greatest(0, new.confidence + (v_appr::numeric / v_total - 0.5) * 0.3)), 2);
  end if;
  return new;
end;
$$;

revoke all on function public.learn_from_sender() from public, anon, authenticated;

drop trigger if exists ai_suggestions_learn on public.ai_suggestions;
create trigger ai_suggestions_learn
  before insert on public.ai_suggestions
  for each row execute function public.learn_from_sender();
