# FitTrack — Especificação para desenvolvimento

Crie um app chamado **FitTrack**: um registrador de treinos de academia, mobile-first, focado em **velocidade de registro** (anotar carga e repetições com o mínimo de toques, usando uma mão só). Design premium, tema escuro com azul elétrico, preto profundo e branco.

O usuário configura um **protocolo** (ex.: ABCD) com os exercícios de cada treino. O treino não fica preso a um dia da semana: o app mostra qual é o **próximo treino** da sequência, e na academia o usuário só abre a sessão e anota as cargas.

---

## 1. Stack e setup

- **Next.js 15 (App Router) + TypeScript (strict)**
- **Tailwind CSS v4** (tokens via `@theme` no CSS global)
- **lucide-react** para ícones
- **Supabase** para auth e banco (Postgres + RLS)
  - `@supabase/supabase-js` + `@supabase/ssr` (clients separados para browser, server components/server actions e middleware)
  - **Supabase CLI** para migrations versionadas em `supabase/migrations/`
  - Tipos gerados com `supabase gen types typescript --local > src/types/database.ts`; todo acesso ao banco tipado
- `zod` para validar formulários e payloads de server actions
- `date-fns` com locale `pt-BR` para datas
- `clsx` + `tailwind-merge` (helper `cn()`)
- Fonte **Inter** via `next/font/google`
- Deploy: Vercel + projeto Supabase

### Variáveis de ambiente (`.env.local`)

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=   # anon key em projetos antigos
```

Nunca usar a service role key no front-end.

### Estrutura de pastas

```
src/
  app/
    layout.tsx                    # fonte, tema, metadata, manifest
    page.tsx                      # Welcome (redireciona para /inicio se logado)
    (auth)/login/page.tsx
    (auth)/cadastro/page.tsx
    (tabs)/layout.tsx             # Header + BottomNav
    (tabs)/inicio/page.tsx
    (tabs)/protocolos/page.tsx
    (tabs)/historico/page.tsx
    (tabs)/perfil/page.tsx
    (full)/protocolos/[id]/page.tsx          # editor (sem BottomNav)
    (full)/sessao/[id]/page.tsx              # sessão ativa (sem BottomNav)
    (full)/historico/[id]/page.tsx           # detalhe de sessão
    (full)/historico/exercicio/[exerciseId]/page.tsx
  components/ui/                  # Header, BottomNav, BottomSheet, TextField, NumberField...
  components/features/            # componentes por domínio (session, protocol, history)
  lib/supabase/{client,server,middleware}.ts
  lib/domain/                     # regras puras (volume, formatação, parse de carga)
  lib/actions/                    # server actions
  types/database.ts
middleware.ts                     # refresh de sessão + proteção de rotas
supabase/migrations/
public/manifest.webmanifest + ícones
```

Usar **Server Components** para leitura das telas e **Server Actions** para CRUD de protocolos/exercícios. A tela de **sessão ativa** é um Client Component que fala direto com o Supabase pelo client do browser (salvamento contínuo e otimista).

---

## 2. Design system

### Cores (Tailwind v4, `@theme`)

- **primary** = escala blue do Tailwind (50 `#eff6ff` → 950 `#172554`)
- **accent** = cyan: 400 `#22d3ee`, 500 `#06b6d4`, 600 `#0891b2`
- **ink** = escala slate (50 `#f8fafc` → 950 `#020617`)
- Fundo do app: `ink-950`. Texto principal: `ink-50`. Texto secundário: `ink-400`.

### Padrões visuais

- Cards: `bg-ink-900 border border-ink-800 rounded-2xl`
- Botão primário: `bg-primary-600 shadow-lg shadow-primary-600/20 active:scale-[0.98]`, altura mínima 48px
- Botão secundário: `bg-ink-800 border border-ink-700`
- Inputs: `bg-ink-800 border-ink-700 focus:border-primary-500`, texto 16px no mínimo (evita zoom no iOS)
- Animações: `slide-up` (bottom sheets), `fade-in` (telas), `scale-in` (confirmações). Respeitar `prefers-reduced-motion`.
- Scrollbar oculta, `overscroll-behavior: contain` nos sheets
- Layout: `max-w-md mx-auto`; safe-area insets (`env(safe-area-inset-bottom)`) no BottomNav e no botão fixo da sessão
- Tap targets mínimos de 44px
- Logo: ícone `Dumbbell` dentro de um quadrado arredondado com gradiente `primary-500 → accent-500`

### Cores por grupo muscular (MuscleGroupTag)

peito = blue, costas = green, pernas = orange, ombros = purple, bracos = cyan, core = red. Rótulos exibidos com acento: Peito, Costas, Pernas, Ombros, Braços, Core.

### PWA

`manifest.webmanifest` com `display: standalone`, `theme_color` e `background_color` `#020617`, ícones 192/512 e `apple-touch-icon`, para o usuário instalar na tela inicial do celular. Service worker/offline completo fica fora do MVP (ver seção 7.4 para a fila de salvamento).

---

## 3. Banco de dados (Supabase)

Crie as migrations abaixo **exatamente nesta ordem**. Nomes de colunas evitam palavras reservadas (`order` → `position`) e valores de enum não têm espaço nem acento.

### 3.1 `0001_schema.sql`

```sql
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
```

**Formato do `snapshot`** (array ordenado, congelado no início da sessão):

```json
[{
  "exercise_id": "uuid",
  "exercise_name": "Supino Reto",
  "muscle_group": "peito",
  "tracking_type": "carga_reps",
  "position": 0,
  "prescribed_sets": 4,
  "rep_range": "8-12",
  "rest_seconds": 90,
  "notes": null,
  "replaced_exercise_id": null
}]
```

`replaced_exercise_id` é preenchido quando o usuário troca o exercício durante a sessão (ver 7.5).

### 3.2 `0002_rls.sql`

RLS habilitado em **todas** as tabelas, com 4 policies (SELECT/INSERT/UPDATE/DELETE) por tabela, todas `to authenticated`. Usar `(select auth.uid())` (avaliado uma vez por query, recomendação de performance do Supabase).

```sql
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
```

### 3.3 `0003_functions.sql`

Todas as funções são `security invoker` (respeitam RLS) e `set search_path = ''`.

```sql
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
```

Erros levantados pelas funções (`sessao_em_andamento`, `treino_nao_encontrado`, `treino_vazio`, `sessao_nao_encontrada`) devem ser mapeados para mensagens amigáveis em português no front.

### 3.4 `0004_seed_exercises.sql` — catálogo global (27 exercícios)

```sql
insert into public.exercises (name, muscle_group, equipment, tracking_type) values
  ('Supino Reto','peito','barra','carga_reps'),
  ('Supino Inclinado com Halteres','peito','halteres','carga_reps'),
  ('Crossover na Polia','peito','cabos','carga_reps'),
  ('Mergulho (Dips)','peito','peso_corporal','reps'),
  ('Levantamento Terra','costas','barra','carga_reps'),
  ('Remada Curvada','costas','barra','carga_reps'),
  ('Puxada Frontal','costas','maquina','carga_reps'),
  ('Barra Fixa','costas','peso_corporal','reps'),
  ('Remada Sentada na Polia','costas','cabos','carga_reps'),
  ('Agachamento Livre','pernas','barra','carga_reps'),
  ('Leg Press','pernas','maquina','carga_reps'),
  ('Stiff','pernas','barra','carga_reps'),
  ('Cadeira Flexora','pernas','maquina','carga_reps'),
  ('Cadeira Extensora','pernas','maquina','carga_reps'),
  ('Elevação de Panturrilha','pernas','maquina','carga_reps'),
  ('Búlgaro','pernas','halteres','carga_reps'),
  ('Desenvolvimento Militar','ombros','barra','carga_reps'),
  ('Elevação Lateral','ombros','halteres','carga_reps'),
  ('Face Pull','ombros','cabos','carga_reps'),
  ('Crucifixo Inverso','ombros','maquina','carga_reps'),
  ('Rosca Direta','bracos','barra','carga_reps'),
  ('Rosca Martelo','bracos','halteres','carga_reps'),
  ('Tríceps na Polia','bracos','cabos','carga_reps'),
  ('Tríceps Francês','bracos','halteres','carga_reps'),
  ('Prancha','core','peso_corporal','tempo'),
  ('Elevação de Pernas na Barra','core','peso_corporal','reps'),
  ('Abdominal na Polia Alta','core','cabos','carga_reps');
```

A migration roda como superusuário, então ignora RLS. Pelo app, o catálogo global é somente leitura (as policies de escrita exigem `owner_id = auth.uid()`).

---

## 4. Autenticação

- Supabase Auth com **email + senha**. Em *Authentication → Providers → Email*, desligar **Confirm email**.
- Cadastro: `supabase.auth.signUp({ email, password, options: { data: { name } } })`. O trigger `handle_new_user` cria o profile.
- Sessão persistida em cookies via `@supabase/ssr`. O `middleware.ts` renova a sessão em toda request e:
  - sem usuário → redireciona rotas de `(tabs)` e `(full)` para `/login`
  - com usuário → redireciona `/`, `/login` e `/cadastro` para `/inicio`
- No servidor, usar sempre `supabase.auth.getUser()` (nunca confiar só em `getSession()`).
- Validação (zod): nome 1–80 caracteres, email válido, senha mínimo 6. Mensagens em português. Traduzir erros comuns do Supabase ("Invalid login credentials" → "Email ou senha incorretos"; "User already registered" → "Este email já está cadastrado").

---

## 5. Telas

Layout geral: mobile-first, `max-w-md` centralizado, **BottomNav fixa com 4 tabs** (Início, Protocolos, Histórico, Perfil) nas telas de `(tabs)`. Telas de `(full)` ocupam a tela inteira, com Header próprio e botão voltar.

Todas as telas têm estado de **loading** (skeletons nos cards), **vazio** (EmptyState com ação) e **erro** (mensagem + "Tentar novamente").

### 5.1 Welcome / Login / Cadastro

- Welcome: logo (Dumbbell em gradiente), nome FitTrack, proposta de valor curta ("Registre seu treino em segundos"), botões "Criar conta" e "Já tenho conta".
- Cadastro: nome, email, senha (com botão mostrar/ocultar). Após cadastro → `/inicio`.
- Login: email, senha.

### 5.2 Início (tab)

- **Banner de sessão em andamento** (prioridade máxima): se existe sessão `em_andamento`, mostrar card fixo no topo "Treino B em andamento · 32 min" com botão "Continuar". Neste caso, "Iniciar treino" fica desabilitado.
- **Card do próximo treino** (`get_next_workout_day()`): label grande ("Treino B"), nome opcional, lista dos exercícios com séries × faixa de reps. Botão **"Iniciar treino"** → `start_session` → navega para `/sessao/[id]`.
- **"Escolher outro treino"** abre BottomSheet com todos os dias do protocolo em uso (o sugerido marcado como "próximo"). Escolher um inicia a sessão daquele dia.
- **Stats**: último treino (data relativa "ontem", label, volume) e total de treinos concluídos.
- **Empty states**:
  - sem protocolo → "Crie seu primeiro protocolo" (leva para Protocolos)
  - protocolo sem dias ou dia sem exercícios → "Adicione exercícios ao seu protocolo" (leva ao editor)

### 5.3 Protocolos (tab)

- Seções "Em uso" (o `profiles.active_protocol_id`), "Outros" (ativos) e "Arquivados" (recolhida por padrão).
- Card: nome, quantidade de treinos (ex.: "4 treinos · A B C D"), data da última sessão.
- Botão "Novo protocolo" → BottomSheet com campo nome. Cria o protocolo já com o **Treino A** vazio e abre o editor. Se o usuário não tiver protocolo em uso, o novo vira o protocolo em uso automaticamente.
- Ação "Usar este protocolo" em protocolos que não estão em uso (atualiza `profiles.active_protocol_id`).
- Tocar no card abre o editor.

### 5.4 Editor de protocolo (tela cheia)

- **Header**: voltar, nome do protocolo (editável ao tocar), menu com "Usar este protocolo", "Arquivar" / "Desarquivar". Arquivar o protocolo em uso limpa `active_protocol_id` (pedir confirmação).
- **Tabs horizontais** com os dias (A, B, C...) + botão "+" para adicionar dia. Novo dia recebe a próxima letra livre e `position` no fim. Long-press ou menu no dia: renomear (label e nome opcional), mover para esquerda/direita, excluir (confirmação; sessões passadas não são afetadas porque têm snapshot).
- **Lista de itens do dia selecionado**: nome do exercício, MuscleGroupTag, "4 × 8-12 · 90s". Ações: subir/descer (chamam `reorder_workout_items`), editar (abre o mesmo sheet de configuração), excluir.
- **Adicionar exercício** → BottomSheet em duas etapas:
  1. **Escolher**: busca por nome (ignora acento e maiúsculas), chips de grupo muscular, lista agrupada (personalizados primeiro, marcados com selo "Meu"). No fim da lista e no estado sem resultado: "Criar exercício personalizado" (nome pré-preenchido com o texto da busca, grupo, equipamento, tipo de registro: carga + reps / só reps / tempo).
  2. **Configurar**: séries (stepper, padrão 3), faixa de reps (padrão "8-12"; aceita "10" ou "8-12"; para tipo tempo, rótulo "segundos"), descanso (chips 30s / 60s / 90s / 120s / 180s / sem). Botão "Adicionar".
- Salvamento imediato de cada alteração (server actions), com feedback discreto.

### 5.5 Sessão ativa (tela cheia, core do app)

Ver também a seção 7 (comportamento detalhado).

- **Header**: X (sair), label do treino ("Treino B"), timer decorrido (`mm:ss`, a partir de `started_at`, continua certo após recarregar a página), indicador de salvamento ("Salvando…" / "Salvo" / "Offline – será sincronizado").
- **Barra de progresso**: um segmento por exercício do snapshot; preenchido = exercício com todas as séries prescritas registradas; tocar no segmento pula para o exercício.
- **Exercício atual**: nome grande, MuscleGroupTag, prescrição ("4 séries · 8-12 reps · 90s descanso"), notas se houver.
- **Referência da última vez**: "Última vez (12/11): 40 kg × 10, 10, 8". Sem histórico: "Primeira vez neste exercício".
- **Cards de série** (um por série prescrita): número da série, campos grandes lado a lado de **carga (kg)** e **reps** (ou só reps, ou segundos, conforme `tracking_type`), e um botão **✓** grande para confirmar.
  - Valores da última vez aparecem **pré-preenchidos como sugestão** (texto em `ink-500`). Tocar em ✓ confirma a série com esses valores em **um toque**. Editar um campo e sair dele também confirma.
  - Série confirmada: card com borda `primary-600`, ✓ preenchido. Tocar de novo permite editar.
- Botão "+ Série extra".
- Ações do exercício: **Trocar exercício** (abre o mesmo seletor do editor; ver 7.5) e **Anterior / Próximo** (swipe horizontal também funciona).
- **Timer de descanso**: ao confirmar uma série de um exercício com `rest_seconds`, aparece uma barra fixa acima do botão de finalizar com contagem regressiva, "+15s" e "Pular". Ao zerar: vibração (`navigator.vibrate`) e destaque visual.
- **Botão fixo inferior "Finalizar treino"** → BottomSheet de confirmação com duração, séries registradas, exercícios feitos/total e volume. Confirmar chama `finish_session` e abre o detalhe da sessão no Histórico.
- **X (sair)** → BottomSheet com:
  - "Continuar depois" (mantém `em_andamento`; volta para o Início com o banner)
  - "Finalizar agora" (mesma regra do finalizar: com séries = concluída, sem séries = abandonada)
  - "Descartar treino" (só aparece se não há séries registradas; marca como abandonada)

### 5.6 Histórico (tab)

- `SegmentedControl` no topo: **Sessões** | **Por exercício**.
- **Sessões**: só concluídas, agrupadas por dia no fuso do usuário ("Hoje", "Ontem", "seg, 2 de dez"). Card: label do treino, hora de início, duração, nº de séries, volume. Paginação infinita (20 por página).
- **Detalhe da sessão**: resumo (duração, séries, volume), lista de exercícios do snapshot com séries feitas vs. prescrito ("3/4 séries · 8-12") e cada série (40 kg × 10). Exercícios trocados mostram "substituiu X". Ação "Excluir sessão" (confirmação).
- **Por exercício**: chips com os exercícios que o usuário já registrou (busca no topo). Tocar abre a tela do exercício: lista de todas as sessões concluídas com aquele exercício, da mais recente para a mais antiga, com as séries (carga × reps) de cada uma, e destaque da **maior carga** e do **melhor volume** já registrados.

### 5.7 Perfil (tab)

- Avatar com a inicial do nome (gradiente), nome (editável), email, "Membro desde dez 2026".
- Stats (`get_user_stats()`): total de treinos, volume total (formatado: "12,4 t" acima de 10.000 kg), séries registradas, protocolos.
- Botão "Sair" com confirmação (`supabase.auth.signOut()` → `/`).
- Info do app: versão, "Feito com Next.js + Supabase".

---

## 6. Componentes reutilizáveis

| Componente | Props / comportamento |
|---|---|
| `Header` | sticky, `backdrop-blur`, título, slot esquerdo (voltar/X) e direito (ações) |
| `BottomNav` | 4 tabs com ícone + label, tab ativa em `primary-500`, safe-area |
| `BottomSheet` | slide-up, overlay, fechar por swipe para baixo/overlay/Esc, trava scroll do body, foco preso dentro (acessibilidade), altura máx. 90vh |
| `TextField` | label, error, ícone à esquerda, `aria-invalid` |
| `NumberField` | label, sufixo ("kg", "reps", "s"), centralizado, fonte grande, `inputMode="decimal"` para carga e `"numeric"` para reps/segundos, seleciona tudo ao focar, placeholder de sugestão |
| `Stepper` | − valor + para séries |
| `EmptyState` | ícone, título, descrição, ação |
| `SegmentedControl` | opções, valor, onChange |
| `MuscleGroupBadge` | chip selecionável (filtros) |
| `MuscleGroupTag` | tag colorida por grupo (cores na seção 2) |
| `ConfirmSheet` | BottomSheet de confirmação padrão (título, descrição, ação destrutiva opcional) |
| `Skeleton` | blocos de carregamento |
| `Toast` | feedback breve de sucesso/erro |

---

## 7. Regras de negócio

### 7.1 Protocolo em uso

- O usuário tem no máximo **um protocolo em uso** (`profiles.active_protocol_id`). Pode ter vários protocolos com status `ativo` (salvos) e outros `arquivados` (ocultos).
- Próximo treino, Início e "Escolher outro treino" usam sempre o protocolo em uso.

### 7.2 Próximo treino

- Deriva da **última sessão concluída do protocolo em uso**: o próximo é o dia com a menor `position` maior que a do dia feito; se era o último, volta para o primeiro (A → B → C → D → A).
- Sem sessão concluída → primeiro dia.
- Se o usuário escolher outro treino manualmente, a sequência segue a partir do que ele fez (fez C em vez de B → próximo é D).
- Sessões abandonadas não contam para a sequência.
- Implementado em `get_next_workout_day()`.

### 7.3 Snapshot

- No início da sessão a prescrição é copiada para `sessions.snapshot`. Editar ou excluir o protocolo, dias ou itens depois **não altera** sessões passadas nem a sessão em andamento.
- Telas de sessão e histórico leem a prescrição **sempre do snapshot**, nunca de `workout_items`.

### 7.4 Registro das séries (salvamento contínuo)

- Uma série só é gravada em `set_logs` quando o usuário a **confirma** (✓ ou edição de campo). Sugestões pré-preenchidas da última vez **não são gravadas** até a confirmação — assim elas não inflam volume nem fazem uma sessão sem treino real virar "concluída".
- Gravação por **upsert** em `(session_id, exercise_id, set_number)`, com atualização otimista na UI e debounce de 500 ms ao digitar.
- **Fila offline**: se a gravação falhar (sinal ruim na academia), guardar a operação em `localStorage` (`fittrack:pending:<sessionId>`) e tentar de novo ao voltar o evento `online`, a cada 10 s e ao reabrir a sessão. O indicador do header reflete o estado. Finalizar o treino só é permitido com a fila vazia (o botão mostra "Sincronizando…").
- Desconfirmar uma série (limpar os campos) apaga o `set_log` correspondente.
- **Carga**: aceitar vírgula ou ponto ("42,5"), passo livre, máximo 9999,99. Em halteres, registrar o peso de **um** halter (dica no campo).
- Manter a tela acesa durante a sessão com a **Screen Wake Lock API** (quando suportada).

### 7.5 Troca de exercício durante a sessão

- "Trocar exercício" substitui a entrada do snapshot **da sessão atual** (atualiza `sessions.snapshot`), mantendo `position`, séries, faixa e descanso, e grava `replaced_exercise_id` com o original.
- Só é permitido se o exercício atual ainda não tem séries confirmadas (senão, pedir para limpar antes).
- O protocolo não é alterado.

### 7.6 Fim de sessão

- `finish_session`: com ao menos uma série registrada → `concluida`; sem nenhuma → `abandonada`.
- Só existe **uma sessão `em_andamento` por usuário** (índice único parcial). Ao abrir o app, se a sessão em andamento começou há mais de **6 horas**, fechá-la automaticamente com `finish_session(id, p_auto => true)` e avisar com um Toast.

### 7.7 Volume e métricas

- Volume de uma série = `carga × reps`, só para séries com carga e reps preenchidas. Exercícios só de reps ou tempo não somam volume.
- "Séries registradas" = `set_logs` com reps ou segundos preenchidos, de sessões concluídas.
- Duração = `ended_at − started_at`.
- Datas agrupadas e exibidas no fuso do dispositivo (`Intl` / date-fns), banco sempre em UTC (`timestamptz`).

### 7.8 Exercícios

- Catálogo global é somente leitura.
- Usuário cria exercícios personalizados (`owner_id = user`), com nome único por usuário (sem diferenciar maiúsculas).
- Exercício personalizado em uso por algum protocolo ou registro não pode ser excluído (FK `restrict`); mostrar mensagem explicando.

---

## 8. Qualidade e acessibilidade

- TypeScript strict, sem `any`; ESLint + Prettier.
- Testes unitários (Vitest) para as funções puras de `lib/domain` (volume, parse de carga com vírgula, formatação de duração, agrupamento de datas).
- Contraste AA, labels em todos os inputs, `aria-live` no indicador de salvamento e no timer de descanso.
- Todo texto da interface em **português do Brasil**.
- Nenhuma query sem RLS; nenhum dado de outro usuário visível (testar com duas contas).

---

## 9. Fora do escopo do MVP (não implementar, mas não bloquear)

- Relação personal/aluno (o campo `protocols.created_by` já prepara isso)
- Gráficos de evolução de carga
- Modo offline completo com service worker
- Login social, recuperação de senha por email
- Exportação de dados

---

## 10. Ordem de entrega e critérios de aceite

1. **Setup**: projeto Next.js, Tailwind com tokens, fonte, Supabase CLI, migrations 0001–0004 aplicadas, tipos gerados. *Aceite*: `supabase db reset` cria tudo e o catálogo tem 27 exercícios.
2. **Auth**: Welcome, Cadastro, Login, middleware, Perfil com sair. *Aceite*: cadastro cria profile com nome; rotas protegidas redirecionam.
3. **Protocolos + Editor**: CRUD completo, dias, itens, reordenação, exercícios personalizados. *Aceite*: montar um ABCD completo pelo celular em poucos minutos.
4. **Início + Sessão ativa**: próximo treino, iniciar, registrar séries com sugestão da última vez, timer de descanso, trocar exercício, finalizar/sair. *Aceite*: registrar um treino inteiro com uma mão; recarregar a página no meio não perde nada; modo avião durante o treino sincroniza ao voltar.
5. **Histórico + Perfil stats**. *Aceite*: sessões agrupadas por dia, detalhe correto, histórico por exercício mostra cargas ao longo do tempo.
6. **Polimento**: animações, skeletons, PWA instalável, revisão de acessibilidade.
