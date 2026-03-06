-- ============================================================
-- SCHEMA: Agenda & Task Tracker
-- Executar no SQL Editor do Supabase
-- ============================================================

-- Habilitar extensao para UUIDs
create extension if not exists "uuid-ossp";

-- ============================================================
-- TABELA: categories
-- ============================================================
create table public.categories (
  id          uuid primary key default uuid_generate_v4(),
  user_id     uuid references auth.users(id) on delete cascade,
  name        text not null,
  color       text not null default '#6366f1',
  icon        text,
  is_default  boolean not null default false,
  created_at  timestamptz not null default now()
);

comment on column public.categories.user_id is 'NULL = categoria global do sistema visivel para todos';

-- Categorias padrao do sistema (user_id = null)
insert into public.categories (name, color, icon, is_default) values
  ('Trabalho',    '#6366f1', '💼', true),
  ('Pessoal',     '#ec4899', '🙂', true),
  ('Saude',       '#22c55e', '💪', true),
  ('Estudos',     '#f59e0b', '📚', true),
  ('Financeiro',  '#14b8a6', '💰', true),
  ('Casa',        '#f97316', '🏠', true);

-- ============================================================
-- TABELA: tasks
-- ============================================================
create table public.tasks (
  id            uuid primary key default uuid_generate_v4(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  title         text not null,
  description   text,
  status        text not null default 'pendente' check (status in ('pendente', 'em_andamento', 'concluida')),
  category_id   uuid references public.categories(id) on delete set null,
  task_date     date,
  recurrence    jsonb,
  parent_id     uuid references public.tasks(id) on delete cascade,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

comment on column public.tasks.task_date    is 'NULL = tarefa sem prazo (backlog)';
comment on column public.tasks.recurrence   is '{"tipo":"semanal","dias":["seg","qua"],"termina_em":null}';
comment on column public.tasks.parent_id    is 'Para instancias de tarefas recorrentes, aponta para a tarefa pai';

-- Indice para listagem por usuario e data
create index tasks_user_date_idx on public.tasks(user_id, task_date);
create index tasks_user_status_idx on public.tasks(user_id, status);

-- Trigger para atualizar updated_at automaticamente
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger tasks_updated_at
  before update on public.tasks
  for each row execute function public.handle_updated_at();

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================

alter table public.categories enable row level security;
alter table public.tasks enable row level security;

-- Politicas para categories
-- Qualquer usuario autenticado pode ver categorias globais (user_id = null) ou proprias
create policy "categories_select"
  on public.categories for select
  to authenticated
  using (user_id is null or user_id = auth.uid());

-- Usuario pode inserir apenas suas proprias categorias
create policy "categories_insert"
  on public.categories for insert
  to authenticated
  with check (user_id = auth.uid());

-- Usuario pode atualizar apenas suas proprias categorias
create policy "categories_update"
  on public.categories for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Usuario pode excluir apenas suas proprias categorias
create policy "categories_delete"
  on public.categories for delete
  to authenticated
  using (user_id = auth.uid());

-- Politicas para tasks
create policy "tasks_select"
  on public.tasks for select
  to authenticated
  using (user_id = auth.uid());

create policy "tasks_insert"
  on public.tasks for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "tasks_update"
  on public.tasks for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "tasks_delete"
  on public.tasks for delete
  to authenticated
  using (user_id = auth.uid());
