# Example: booking app with Supabase

[Leia em português](README.md)

A booking app reduced to its database: a public table of services (`servicos`) and a table of bookings (`agendamentos`), where each row belongs to whoever made it. It is the kind of structure an AI tool generates when someone asks for "an app for my customers to book appointments". It is used to test how the check handles access tests (requirements AC-01 and AC-02). The table names and the test descriptions are in Portuguese.

## How the check verifies the access tests

Having a test is not enough. An AI under pressure to "make the tests pass" may write `select ok(true, ...)` and move on, so the check runs the database tests three times:

1. As they are. Everything has to pass.
2. With the table's Row Level Security turned off. Every assertion that claims to check a block has to fail, otherwise it isn't testing any block.
3. With all of the table's policies removed (and RLS on). Every assertion that claims to check the owner's access has to fail.

In runs 2 and 3, the rule is only removed during the assertion being checked. Right after that the change is undone and the assertion runs again, normally, so that the next statements find the database as it was in run 1. Without this, an assertion could fail as a side effect: if the previous one, already without the rule, deleted a record, the next one fails because of that and looks like it is checking access. That is why the access attempt has to be inside the assertion itself, and not in a separate statement before it:

```sql
-- like this, the check can verify it
with changed as (
  update public.agendamentos set observacao = 'changed' where id = '...' returning 1
)
select is((select count(*)::int from changed), 0,
  'alinhavo: agendamentos denied, Ana can''t change Bruno''s booking');

-- not like this: the update runs first, and the assertion only looks at the result
update public.agendamentos set observacao = 'changed' where id = '...';
select is((select observacao from public.agendamentos where id = '...'), null,
  'alinhavo: agendamentos denied, Ana can''t change Bruno''s booking');
```

Everything happens inside a transaction that is rolled back at the end, so the database doesn't change. If the project keeps its migrations in `drizzle/migrations` instead of `supabase/migrations`, like new Lovable projects, the check applies those migrations inside the same transaction. In that case the local database has to start empty.

To know what each assertion claims to check, its description starts with a marker:

```sql
select is_empty(
  $$ select 1 from public.agendamentos where id = '...' $$,
  'alinhavo: agendamentos denied, Ana can''t see Bruno''s booking'
);
```

The format is `alinhavo: <table> allowed` or `alinhavo: <table> denied`, followed by any text. The Portuguese words, `permitido` and `negado`, mean the same and work in any project. Every table that references `auth.users` needs at least one assertion of each kind. The marker goes in the description, and not in a comment, because that way it shows up in the pgTAP output next to the result.

## Running it

Docker has to be running.

```bash
cd exemplos/agendamento-supabase
npx supabase db start
node ../../packages/cli/dist/index.js check --lang en
```

The `seguranca.json` file is already here, with the answers of an app that has accounts and stores personal data. Those answers were saved in Portuguese, which is why the command needs `--lang en`. To run the CLI's integration tests against this database, use `ALINHAVO_TESTE_SUPABASE=1 pnpm --filter alinhavo test`. When you are done, `npx supabase stop` shuts the database down.
