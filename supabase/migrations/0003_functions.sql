-- Próximo treino do protocolo em uso.
-- Pega a última sessão concluída desse protocolo, acha a posição ATUAL do dia feito
-- (ou a posição gravada, se o dia foi apagado) e retorna o próximo, com wrap-around.
-- Sem sessão concluída = primeiro dia.
create or replace function public.get_next_workout_day()
returns setof public.workout_days
language sql stable security invoker set search_path = '' as $$
  with active as (
    select active_protocol_id as pid from public.profiles where id = (select auth.uid())
  ), last as (
    select coalesce(d.position, s.workout_day_position) as pos
    from public.sessions s
    left join public.workout_days d on d.id = s.workout_day_id
    where s.protocol_id = (select pid from active) and s.status = 'concluida'
    order by s.ended_at desc
    limit 1
  )
  select d.* from public.workout_days d
  where d.protocol_id = (select pid from active)
  order by (d.position <= coalesce((select pos from last), -1)), d.position
  limit 1;
$$;

-- Inicia sessão congelando a prescrição no snapshot.
create or replace function public.start_session(p_workout_day_id uuid)
returns public.sessions
language plpgsql security invoker set search_path = '' as $$
declare
  v_day public.workout_days;
  v_snapshot jsonb;
  v_session public.sessions;
begin
  if exists (select 1 from public.sessions where user_id = (select auth.uid()) and status = 'em_andamento') then
    raise exception 'sessao_em_andamento';
  end if;

  select * into v_day from public.workout_days where id = p_workout_day_id;
  if not found then raise exception 'treino_nao_encontrado'; end if;

  select coalesce(jsonb_agg(jsonb_build_object(
           'exercise_id', e.id, 'exercise_name', e.name, 'muscle_group', e.muscle_group,
           'tracking_type', e.tracking_type, 'position', wi.position,
           'prescribed_sets', wi.sets, 'rep_range', wi.rep_range,
           'rest_seconds', wi.rest_seconds, 'notes', wi.notes,
           'replaced_exercise_id', null) order by wi.position), '[]'::jsonb)
    into v_snapshot
  from public.workout_items wi
  join public.exercises e on e.id = wi.exercise_id
  where wi.workout_day_id = v_day.id;

  if jsonb_array_length(v_snapshot) = 0 then raise exception 'treino_vazio'; end if;

  insert into public.sessions (protocol_id, workout_day_id, workout_day_label, workout_day_position, snapshot)
  values (v_day.protocol_id, v_day.id, v_day.label, v_day.position, v_snapshot)
  returning * into v_session;

  return v_session;
end; $$;

-- Finaliza sessão. Concluída se tiver ao menos uma série registrada; senão abandonada.
-- p_auto = true é usado no fechamento automático de sessões esquecidas: ended_at vira o último registro.
create or replace function public.finish_session(p_session_id uuid, p_auto boolean default false)
returns public.sessions
language plpgsql security invoker set search_path = '' as $$
declare
  v_last_log timestamptz;
  v_has_sets boolean;
  v_session public.sessions;
begin
  select max(logged_at), count(*) filter (where reps is not null or duration_seconds is not null) > 0
    into v_last_log, v_has_sets
  from public.set_logs where session_id = p_session_id;

  update public.sessions s set
    ended_at = case when p_auto then coalesce(v_last_log, s.started_at) else now() end,
    status = case when coalesce(v_has_sets, false)
                  then 'concluida'::public.session_status
                  else 'abandonada'::public.session_status end
  where s.id = p_session_id and s.status = 'em_andamento'
  returning * into v_session;

  if not found then raise exception 'sessao_nao_encontrada'; end if;
  return v_session;
end; $$;

-- Última performance de cada exercício (última sessão CONCLUÍDA que teve aquele exercício).
create or replace function public.get_last_performance(p_exercise_ids uuid[], p_exclude_session uuid default null)
returns table (exercise_id uuid, session_id uuid, ended_at timestamptz,
               set_number smallint, weight numeric, reps smallint, duration_seconds smallint)
language sql stable security invoker set search_path = '' as $$
  with last_session as (
    select distinct on (l.exercise_id) l.exercise_id, s.id as session_id, s.ended_at
    from public.set_logs l
    join public.sessions s on s.id = l.session_id
    where l.exercise_id = any(p_exercise_ids)
      and s.status = 'concluida'
      and s.id is distinct from p_exclude_session
    order by l.exercise_id, s.ended_at desc
  )
  select ls.exercise_id, ls.session_id, ls.ended_at, l.set_number, l.weight, l.reps, l.duration_seconds
  from last_session ls
  join public.set_logs l on l.session_id = ls.session_id and l.exercise_id = ls.exercise_id
  order by ls.exercise_id, l.set_number;
$$;

-- Estatísticas do perfil/home
create or replace function public.get_user_stats()
returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'total_sessions', (select count(*) from public.sessions where status = 'concluida'),
    'total_sets', (select count(*) from public.set_logs l join public.sessions s on s.id = l.session_id
                   where s.status = 'concluida' and (l.reps is not null or l.duration_seconds is not null)),
    'total_volume', (select coalesce(sum(l.weight * l.reps), 0) from public.set_logs l
                     join public.sessions s on s.id = l.session_id
                     where s.status = 'concluida' and l.weight is not null and l.reps is not null),
    'total_protocols', (select count(*) from public.protocols where status = 'ativo')
  );
$$;

-- Reordenação atômica (as constraints de posição são deferrable)
create or replace function public.reorder_workout_items(p_day_id uuid, p_item_ids uuid[])
returns void language plpgsql security invoker set search_path = '' as $$
begin
  update public.workout_items wi set position = x.ord - 1
  from unnest(p_item_ids) with ordinality as x(id, ord)
  where wi.id = x.id and wi.workout_day_id = p_day_id;
end; $$;

create or replace function public.reorder_workout_days(p_protocol_id uuid, p_day_ids uuid[])
returns void language plpgsql security invoker set search_path = '' as $$
begin
  update public.workout_days d set position = x.ord - 1
  from unnest(p_day_ids) with ordinality as x(id, ord)
  where d.id = x.id and d.protocol_id = p_protocol_id;
end; $$;
