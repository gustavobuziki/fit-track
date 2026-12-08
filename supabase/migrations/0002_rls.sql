alter table public.profiles      enable row level security;
alter table public.exercises     enable row level security;
alter table public.protocols     enable row level security;
alter table public.workout_days  enable row level security;
alter table public.workout_items enable row level security;
alter table public.sessions      enable row level security;
alter table public.set_logs      enable row level security;

-- profiles: só o próprio (INSERT é feito pelo trigger; sem DELETE pelo cliente)
create policy profiles_select on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- exercises: catálogo global legível; escrita só nos próprios
create policy exercises_select on public.exercises for select to authenticated
  using (owner_id is null or owner_id = (select auth.uid()));
create policy exercises_insert on public.exercises for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy exercises_update on public.exercises for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy exercises_delete on public.exercises for delete to authenticated
  using (owner_id = (select auth.uid()));

-- protocols
create policy protocols_select on public.protocols for select to authenticated using (owner_id = (select auth.uid()));
create policy protocols_insert on public.protocols for insert to authenticated
  with check (owner_id = (select auth.uid()) and created_by = (select auth.uid()));
create policy protocols_update on public.protocols for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy protocols_delete on public.protocols for delete to authenticated using (owner_id = (select auth.uid()));

-- workout_days: dono via protocolo
create policy workout_days_all_select on public.workout_days for select to authenticated using (
  exists (select 1 from public.protocols p where p.id = protocol_id and p.owner_id = (select auth.uid())));
create policy workout_days_insert on public.workout_days for insert to authenticated with check (
  exists (select 1 from public.protocols p where p.id = protocol_id and p.owner_id = (select auth.uid())));
create policy workout_days_update on public.workout_days for update to authenticated
  using (exists (select 1 from public.protocols p where p.id = protocol_id and p.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.protocols p where p.id = protocol_id and p.owner_id = (select auth.uid())));
create policy workout_days_delete on public.workout_days for delete to authenticated using (
  exists (select 1 from public.protocols p where p.id = protocol_id and p.owner_id = (select auth.uid())));

-- workout_items: dono via dia → protocolo; exercício precisa ser visível (global ou próprio)
create policy workout_items_select on public.workout_items for select to authenticated using (
  exists (select 1 from public.workout_days d join public.protocols p on p.id = d.protocol_id
          where d.id = workout_day_id and p.owner_id = (select auth.uid())));
create policy workout_items_insert on public.workout_items for insert to authenticated with check (
  exists (select 1 from public.workout_days d join public.protocols p on p.id = d.protocol_id
          where d.id = workout_day_id and p.owner_id = (select auth.uid()))
  and exists (select 1 from public.exercises e where e.id = exercise_id
              and (e.owner_id is null or e.owner_id = (select auth.uid()))));
create policy workout_items_update on public.workout_items for update to authenticated
  using (exists (select 1 from public.workout_days d join public.protocols p on p.id = d.protocol_id
                 where d.id = workout_day_id and p.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.workout_days d join public.protocols p on p.id = d.protocol_id
                      where d.id = workout_day_id and p.owner_id = (select auth.uid()))
              and exists (select 1 from public.exercises e where e.id = exercise_id
                          and (e.owner_id is null or e.owner_id = (select auth.uid()))));
create policy workout_items_delete on public.workout_items for delete to authenticated using (
  exists (select 1 from public.workout_days d join public.protocols p on p.id = d.protocol_id
          where d.id = workout_day_id and p.owner_id = (select auth.uid())));

-- sessions
create policy sessions_select on public.sessions for select to authenticated using (user_id = (select auth.uid()));
create policy sessions_insert on public.sessions for insert to authenticated with check (user_id = (select auth.uid()));
create policy sessions_update on public.sessions for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy sessions_delete on public.sessions for delete to authenticated using (user_id = (select auth.uid()));

-- set_logs: dono e sessão do próprio usuário
create policy set_logs_select on public.set_logs for select to authenticated using (user_id = (select auth.uid()));
create policy set_logs_insert on public.set_logs for insert to authenticated with check (
  user_id = (select auth.uid())
  and exists (select 1 from public.sessions s where s.id = session_id and s.user_id = (select auth.uid())));
create policy set_logs_update on public.set_logs for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy set_logs_delete on public.set_logs for delete to authenticated using (user_id = (select auth.uid()));
