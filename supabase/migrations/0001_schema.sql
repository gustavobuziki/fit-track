create type public.muscle_group as enum ('peito','costas','pernas','ombros','bracos','core');
create type public.equipment as enum ('barra','halteres','maquina','cabos','peso_corporal','kettlebell');
create type public.tracking_type as enum ('carga_reps','reps','tempo');
create type public.protocol_status as enum ('ativo','arquivado');
create type public.session_status as enum ('em_andamento','concluida','abandonada');

-- Perfil (1:1 com auth.users)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  email text not null,
  active_protocol_id uuid, -- FK adicionada depois de protocols
  created_at timestamptz not null default now()
);

-- Exercícios: owner_id null = catálogo global (somente leitura)
create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  muscle_group public.muscle_group not null,
  equipment public.equipment not null,
  tracking_type public.tracking_type not null default 'carga_reps',
  owner_id uuid references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create unique index exercises_global_name_uq on public.exercises (lower(name)) where owner_id is null;
create unique index exercises_owner_name_uq on public.exercises (owner_id, lower(name)) where owner_id is not null;

-- Protocolos
create table public.protocols (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  status public.protocol_status not null default 'ativo',
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_by uuid not null default auth.uid() references auth.users(id), -- futuro: personal que criou para o aluno
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.protocols (owner_id, status);

alter table public.profiles
  add constraint profiles_active_protocol_fk
  foreign key (active_protocol_id) references public.protocols(id) on delete set null;

-- Dias de treino (A, B, C...)
create table public.workout_days (
  id uuid primary key default gen_random_uuid(),
  protocol_id uuid not null references public.protocols(id) on delete cascade,
  label text not null check (char_length(label) between 1 and 10),
  name text check (char_length(name) <= 40), -- opcional, ex.: "Peito e tríceps"
  position smallint not null check (position >= 0),
  created_at timestamptz not null default now(),
  constraint workout_days_position_uq unique (protocol_id, position) deferrable initially deferred
);

-- Itens (exercício prescrito dentro de um dia)
create table public.workout_items (
  id uuid primary key default gen_random_uuid(),
  workout_day_id uuid not null references public.workout_days(id) on delete cascade,
  exercise_id uuid not null references public.exercises(id) on delete restrict,
  position smallint not null check (position >= 0),
  sets smallint not null check (sets between 1 and 20),
  rep_range text not null check (rep_range ~ '^\d{1,3}(-\d{1,3})?$'), -- "8-12" ou "10"; segundos quando tracking_type = tempo
  rest_seconds smallint check (rest_seconds between 0 and 900),
  notes text check (char_length(notes) <= 200), -- ex.: "drop set na última"
  constraint workout_items_position_uq unique (workout_day_id, position) deferrable initially deferred
);

-- Sessões
create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  protocol_id uuid references public.protocols(id) on delete set null,
  workout_day_id uuid references public.workout_days(id) on delete set null,
  workout_day_label text not null,
  workout_day_position smallint not null,
  status public.session_status not null default 'em_andamento',
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  snapshot jsonb not null default '[]'::jsonb,
  constraint sessions_ended_consistency check ((status = 'em_andamento') = (ended_at is null))
);
create unique index sessions_one_open_per_user on public.sessions (user_id) where status = 'em_andamento';
create index on public.sessions (user_id, status, ended_at desc);
create index on public.sessions (protocol_id, status, ended_at desc);

-- Séries registradas
create table public.set_logs (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  exercise_id uuid not null references public.exercises(id) on delete restrict,
  set_number smallint not null check (set_number between 1 and 30),
  weight numeric(6,2) check (weight >= 0),
  reps smallint check (reps between 0 and 999),
  duration_seconds smallint check (duration_seconds between 0 and 3600),
  logged_at timestamptz not null default now(),
  constraint set_logs_upsert_uq unique (session_id, exercise_id, set_number)
);
create index on public.set_logs (user_id, exercise_id, logged_at desc);

-- updated_at automático em protocols
create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end; $$;
create trigger protocols_touch before update on public.protocols
for each row execute function public.touch_updated_at();

-- Cria profile ao cadastrar (name vem de options.data.name no signUp)
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name, email)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'name',''), split_part(new.email,'@',1)), new.email);
  return new;
end; $$;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();
