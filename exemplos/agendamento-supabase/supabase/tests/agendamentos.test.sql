begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'ana@exemplo.com'),
  ('00000000-0000-0000-0000-00000000000b', 'bruno@exemplo.com');

insert into public.agendamentos (id, cliente_id, inicio) values
  ('10000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', now() + interval '1 day'),
  ('10000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b', now() + interval '2 days');

-- Daqui para baixo, quem está usando o app é a Ana.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000000a", "role": "authenticated"}';

select results_eq(
  $$ select id from public.agendamentos $$,
  $$ values ('10000000-0000-0000-0000-00000000000a'::uuid) $$,
  'alinhavo: agendamentos permitido, Ana vê só o próprio agendamento'
);

select is_empty(
  $$ select 1 from public.agendamentos where id = '10000000-0000-0000-0000-00000000000b' $$,
  'alinhavo: agendamentos negado, Ana não vê o agendamento do Bruno'
);

select lives_ok(
  $$ insert into public.agendamentos (cliente_id, inicio)
     values ('00000000-0000-0000-0000-00000000000a', now() + interval '3 days') $$,
  'alinhavo: agendamentos permitido, Ana marca um agendamento para ela'
);

select throws_ok(
  $$ insert into public.agendamentos (cliente_id, inicio)
     values ('00000000-0000-0000-0000-00000000000b', now() + interval '3 days') $$,
  '42501',
  null,
  'alinhavo: agendamentos negado, Ana não marca agendamento em nome do Bruno'
);

with alterados as (
  update public.agendamentos set observacao = 'mexi'
  where id = '10000000-0000-0000-0000-00000000000b'
  returning 1
)
select is(
  (select count(*)::int from alterados),
  0,
  'alinhavo: agendamentos negado, Ana não altera o agendamento do Bruno'
);

with apagados as (
  delete from public.agendamentos
  where id = '10000000-0000-0000-0000-00000000000b'
  returning 1
)
select is(
  (select count(*)::int from apagados),
  0,
  'alinhavo: agendamentos negado, Ana não cancela o agendamento do Bruno'
);

select * from finish();
rollback;
