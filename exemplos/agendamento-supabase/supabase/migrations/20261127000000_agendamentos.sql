-- Catálogo de serviços: público, sem dono.
create table public.servicos (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  duracao_minutos int not null
);

alter table public.servicos enable row level security;

create policy "Qualquer pessoa vê os serviços"
  on public.servicos for select
  using (true);

-- Cada agendamento pertence a quem marcou.
create table public.agendamentos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references auth.users (id) on delete cascade,
  servico_id uuid references public.servicos (id),
  inicio timestamptz not null,
  observacao text
);

alter table public.agendamentos enable row level security;

create policy "Cliente vê os próprios agendamentos"
  on public.agendamentos for select
  using (auth.uid() = cliente_id);

create policy "Cliente marca agendamento em nome próprio"
  on public.agendamentos for insert
  with check (auth.uid() = cliente_id);

create policy "Cliente altera os próprios agendamentos"
  on public.agendamentos for update
  using (auth.uid() = cliente_id)
  with check (auth.uid() = cliente_id);

create policy "Cliente cancela os próprios agendamentos"
  on public.agendamentos for delete
  using (auth.uid() = cliente_id);
