-- =============================================================
-- PAINEL FINANCEIRO — Schema Supabase
-- Execute este arquivo inteiro no SQL Editor do Supabase
-- =============================================================


-- -------------------------------------------------------------
-- TABELA: transactions
-- Armazena cada linha do extrato CSV importado
-- -------------------------------------------------------------
create table if not exists public.transactions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  date        date not null,
  description text not null,
  amount      numeric(12, 2) not null,  -- negativo = gasto, positivo = receita
  category    text not null default 'Outros',
  month_year  text not null,            -- formato: '2026-03'
  created_at  timestamptz default now()
);

-- Índices para acelerar consultas por usuário e mês
create index if not exists idx_transactions_user_id    on public.transactions(user_id);
create index if not exists idx_transactions_month_year on public.transactions(month_year);


-- -------------------------------------------------------------
-- TABELA: settings
-- Armazena a meta financeira do usuário (uma linha por usuário)
-- -------------------------------------------------------------
create table if not exists public.settings (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null unique references auth.users(id) on delete cascade,
  target_amount numeric(12, 2) not null default 500000.00,
  target_date   date not null default '2033-05-01',
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);


-- =============================================================
-- ROW LEVEL SECURITY (RLS)
-- Garante que cada usuário só vê e mexe nos próprios dados
-- =============================================================

alter table public.transactions enable row level security;
alter table public.settings     enable row level security;


-- --- Políticas para transactions ---

create policy "Usuário lê próprias transações"
  on public.transactions for select
  using (auth.uid() = user_id);

create policy "Usuário insere próprias transações"
  on public.transactions for insert
  with check (auth.uid() = user_id);

create policy "Usuário atualiza próprias transações"
  on public.transactions for update
  using (auth.uid() = user_id);

create policy "Usuário deleta próprias transações"
  on public.transactions for delete
  using (auth.uid() = user_id);


-- --- Políticas para settings ---

create policy "Usuário lê próprias configurações"
  on public.settings for select
  using (auth.uid() = user_id);

create policy "Usuário insere próprias configurações"
  on public.settings for insert
  with check (auth.uid() = user_id);

create policy "Usuário atualiza próprias configurações"
  on public.settings for update
  using (auth.uid() = user_id);


-- =============================================================
-- FUNÇÃO: atualiza updated_at automaticamente em settings
-- =============================================================
create or replace function public.handle_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_settings_updated_at
  before update on public.settings
  for each row execute function public.handle_updated_at();
