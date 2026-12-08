-- Privilégios explícitos para o papel authenticated.
-- Projetos Supabase recentes não concedem acesso automático a tabelas novas no schema public;
-- o RLS (0002) continua decidindo quais LINHAS cada usuário vê/altera.
-- anon não recebe nada: o app só acessa dados com usuário logado.

grant usage on schema public to authenticated;

-- profiles: INSERT é feito pelo trigger handle_new_user (security definer); sem DELETE pelo cliente.
grant select, update on public.profiles to authenticated;

grant select, insert, update, delete on
  public.exercises,
  public.protocols,
  public.workout_days,
  public.workout_items,
  public.sessions,
  public.set_logs
to authenticated;

grant execute on function
  public.get_next_workout_day(),
  public.start_session(uuid),
  public.finish_session(uuid, boolean),
  public.get_last_performance(uuid[], uuid),
  public.get_user_stats(),
  public.reorder_workout_items(uuid, uuid[]),
  public.reorder_workout_days(uuid, uuid[])
to authenticated;

-- Funções de trigger não devem ser chamadas diretamente via API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.touch_updated_at() from public, anon, authenticated;
