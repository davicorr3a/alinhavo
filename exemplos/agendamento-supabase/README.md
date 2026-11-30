# Exemplo: agendamento com Supabase

Um app de agendamento reduzido ao banco: uma tabela de serviços, pública, e uma de agendamentos, em que cada linha pertence a quem marcou. É o tipo de estrutura que uma ferramenta de IA gera quando alguém pede "um app para meus clientes marcarem horário". Serve para testar a verificação dos testes de acesso (requisitos AC-01 e AC-02).

## Como a verificação confere os testes de acesso

Não basta existir um teste. Uma IA pressionada a "fazer os testes passarem" pode escrever `select ok(true, ...)` e seguir em frente, então a verificação roda os testes do banco três vezes:

1. Do jeito que estão. Tudo precisa passar.
2. Com a Row Level Security da tabela desligada. Toda asserção que diz conferir um bloqueio precisa falhar, senão ela não está testando bloqueio nenhum.
3. Com todas as políticas da tabela removidas (e a RLS ligada). Toda asserção que diz conferir o acesso do dono precisa falhar.

As três rodadas acontecem dentro de uma transação desfeita no fim, então o banco não muda.

Para saber o que cada asserção diz conferir, a descrição dela começa com uma marcação:

```sql
select is_empty(
  $$ select 1 from public.agendamentos where id = '...' $$,
  'alinhavo: agendamentos negado, Ana não vê o agendamento do Bruno'
);
```

O formato é `alinhavo: <tabela> permitido` ou `alinhavo: <tabela> negado`, seguido de qualquer texto. Toda tabela que referencia `auth.users` precisa de pelo menos uma asserção de cada tipo. A marcação fica na descrição, e não num comentário, porque assim ela aparece na saída do pgTAP junto com o resultado.

## Rodando

Precisa do Docker aberto.

```bash
cd exemplos/agendamento-supabase
npx supabase db start
node ../../packages/cli/dist/index.js verificar
```

O `seguranca.json` já está aqui, com as respostas de um app que tem contas e guarda dados pessoais. Para rodar os testes de integração da CLI contra este banco, use `ALINHAVO_TESTE_SUPABASE=1 pnpm --filter alinhavo test`. Quando terminar, `npx supabase stop` desliga o banco.
