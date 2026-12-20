# Manual de uso

[Read in English](en/manual.md)

Este manual percorre o caminho inteiro do Alinhavo com um exemplo: uma barbearia que quer um app para os clientes marcarem horário, construído no Lovable com Supabase. O caminho tem duas metades. Antes de construir, você responde a entrevista e leva as regras para a ferramenta de IA. Depois que o app existe, a verificação confere se ele cumpre essas regras.

![Tela inicial do Alinhavo](imagens/inicio.png)

## O que você precisa

Para a entrevista, só o navegador: ela fica em [usealinhavo.vercel.app](https://usealinhavo.vercel.app). Para a verificação no terminal, o Node 22.12 ou mais novo. O comando está no npm, então basta rodar `npx alinhavo` na pasta do projeto, sem instalar nada antes. Os testes de acesso do banco também precisam do Docker, como explica a seção sobre a verificação.

## A entrevista

São 13 perguntas sobre o negócio, uma por tela, sem termo técnico. Algumas só aparecem dependendo da resposta anterior: quem responde que o app não tem contas não vê as perguntas sobre login, e a entrevista cai para 9 perguntas. Toda pergunta aceita "Não sei". Na dúvida, a regra entra, porque é mais barato conferir uma regra a mais do que descobrir depois que faltou uma.

Enquanto você responde, o painel "Regras do seu app" cresce. Cada resposta mostra quais regras ela trouxe, e o rodapé do painel diz quantas ainda dependem das próximas perguntas.

![Entrevista na terceira pergunta, com o painel de regras ao lado](imagens/entrevista.png)

As respostas não saem do navegador. Elas descrevem justamente onde o app pode ser frágil, então não existe conta, servidor nem cookie de rastreamento. O que guarda as respostas é o endereço da página, depois do `#`. Para voltar depois, salve o link.

## As regras do app

No fim, cada regra aparece com o motivo em linguagem simples, a fonte (OWASP ASVS, CWE ou LGPD) e o jeito como ela vai ser conferida. Para a barbearia são 20 regras: 6 críticas, 9 importantes e 5 básicas. Quem responde "Não sei" em tudo recebe as 39 da base.

![Lista de regras da barbearia, separadas por nível](imagens/regras.png)

O Alinhavo não diz que o app está seguro. Ele define requisitos mínimos e, na verificação, mostra um por um o que foi conferido, o que falhou e o que ainda falta conferir.

## Levar as regras para a ferramenta

As regras saem num texto escrito para a IA, no formato que cada ferramenta lê: o Knowledge do Lovable, as instruções do projeto no Bolt, as regras do Cursor, o `CLAUDE.md` do Claude Code ou o `AGENTS.md` dos outros agentes. Colado no lugar certo, o texto vale para todo pedido que você fizer no projeto, sem precisar repetir.

![Tela de entrega com o texto para o Knowledge do Lovable](imagens/entrega.png)

Se o app já existe, cole o texto do mesmo jeito e peça para a IA revisar o que já foi feito contra as regras críticas, uma de cada vez.

## Guardar as respostas no projeto

Quando o código estiver no seu computador ou no GitHub, rode na pasta do projeto o comando que o site mostra no fim da entrevista:

```console
$ npx alinhavo init eyJ2IjoiMjAyNi4xMiIsInIiOnsicHVibGljbyI6ImNsaWVudGVzIiwi...
Respostas salvas em seguranca.json. Seu app tem 20 requisitos para cumprir.
```

O código é só as respostas codificadas. O comando grava o arquivo `seguranca.json`, que é o que a verificação lê. Ele pode ir para o repositório: não tem segredo nenhum, só as respostas da entrevista. Sem o site, dá para escrever o arquivo à mão:

```json
{
  "versao": "2026.12",
  "respostas": {
    "publico": "clientes",
    "contas": "sim",
    "forma_de_entrar": "senha",
    "dados_de_cada_um": "nao",
    "papeis": "sim",
    "outros_negocios": "nao",
    "dados_pessoais": "sim",
    "dados_sensiveis": "nao",
    "pagamento": "nao",
    "arquivos": "nao",
    "texto_visivel": "nao",
    "formulario_aberto": "nao",
    "servicos_externos": "sim"
  }
}
```

Os valores possíveis de cada resposta estão em [packages/regras/perguntas/perguntas.yaml](../packages/regras/perguntas/perguntas.yaml), e toda pergunta aceita `nao_sei`.

No Cursor, no Claude Code e nos agentes que leem `AGENTS.md`, o mesmo comando grava as regras no arquivo que a ferramenta lê, sem precisar copiar do site:

```console
$ npx alinhavo init eyJ2IjoiMjAyNi4xMiIsInIiOnsicHVibGljbyI6ImNsaWVudGVzIiwi... --formato agents
Respostas salvas em seguranca.json. Seu app tem 20 requisitos para cumprir.
Regras acrescentadas ao fim do AGENTS.md, entre marcadores. O que já estava no arquivo ficou como estava.
```

| Formato | Arquivo |
| --- | --- |
| `agents` | `AGENTS.md` |
| `claude` | `CLAUDE.md` |
| `cursor` | `.cursor/rules/alinhavo.mdc` |
| `skill` | `.claude/skills/regras-de-seguranca/SKILL.md` |

No `AGENTS.md` e no `CLAUDE.md`, que costumam ter outras instruções do projeto, as regras ficam entre os comentários `<!-- alinhavo:inicio ... -->` e `<!-- alinhavo:fim -->`. Rodar o comando de novo, com respostas novas, troca só esse trecho. Os arquivos do Cursor e da skill são só das regras e são substituídos inteiros, a menos que já exista um arquivo com o mesmo nome escrito por outra pessoa: aí o comando para sem mexer em nada.

## Conferir no terminal

Na pasta do projeto:

```console
$ npx alinhavo verificar
[não conferido]  AC-01    Cada pessoa só vê e altera os próprios registros
[não conferido]  AC-02    As permissões são checadas no servidor, não só na tela
[falhou]         AC-03    Toda tabela do banco tem regra de acesso ligada
[a conferir]     AC-04    Quem não entrou não lê nem grava os dados de quem tem conta
[a conferir]     AC-05    Os papéis são conferidos no servidor, e ninguém muda o próprio papel
[conferido]      SEG-01   Nenhuma chave secreta fica exposta no navegador ou no repositório
[a conferir]     AUT-01   Tentativas de entrar com senha errada têm limite
...
[a conferir]     SEG-03   Cada chave tem só a permissão que o app precisa

1 problema(s) no código:

1. [AC-03] supabase/migrations/20261205005302_create_appointments_table.sql:27
   A tabela public.appointments é criada aqui e nenhuma migração liga a Row Level Security nela.
   Pedido para colar na IA:
   A tabela public.appointments, criada em supabase/migrations/20261205005302_create_appointments_table.sql, está sem Row Level Security, e com a chave pública do app qualquer pessoa consegue ler e apagar o que está nela. Crie uma migração nova (não edite as que já rodaram) com "alter table public.appointments enable row level security;" e com políticas que liberem só o que cada tipo de visitante precisa. Uma tabela sem política nenhuma fica fechada, o que é melhor do que aberta.

Testes de acesso não conferidos: O projeto tem a pasta supabase, mas não tem o arquivo de configuração (supabase/config.toml ou config.jsonc). Ferramentas como o Bolt não incluem esse arquivo. Rode "supabase init" na pasta do projeto, depois "supabase start", e tente de novo.

16 requisito(s) ainda precisam ser conferidos à mão. Rode "npx alinhavo roteiro" para passar por eles.
```

Essa saída é de um app real feito no Bolt, com a Row Level Security de uma tabela desligada de propósito. Cada regra aparece numa destas situações:

| Situação | O que quer dizer |
| --- | --- |
| conferido | A verificação automática rodou e não achou problema |
| conferido à mão | Você marcou como feito no roteiro guiado |
| falhou | Achou um problema, que vem com o arquivo, a linha e o pedido para colar na IA |
| falta fazer | Você marcou como não feito no roteiro guiado |
| não conferido | A verificação não pôde rodar, por exemplo com o banco parado. Não conta como aprovação |
| a conferir | Não tem verificação automática e ainda não passou pelo roteiro |

Quando algo falha, copie o pedido, cole na ferramenta e rode a verificação de novo. O comando termina com erro sempre que alguma regra falha, o que serve para travar um deploy ou um pull request. O que você marcar como falta fazer no roteiro aparece na lista, mas não faz o comando terminar com erro.

A verificação tem três partes que rodam juntas. A primeira só lê os arquivos do projeto e funciona em qualquer computador. Ela procura chaves secretas em variáveis que vão para o navegador (como `VITE_` e `NEXT_PUBLIC_`) ou em arquivos que vão para o repositório, tabelas criadas sem Row Level Security nas migrações, regras do Firebase abertas para qualquer pessoa e versões do Next.js afetadas pela CVE-2025-29927. A segunda roda os testes de acesso no banco local do Supabase e precisa dele no ar (`npx supabase start`, que usa o Docker). Sem o banco, as regras de acesso saem como "não conferido", e a primeira parte roda do mesmo jeito.

A terceira parte confere as próprias respostas. Se a entrevista diz que o app não tem contas e o código chama `supabase.auth.signInWithPassword`, a lista de regras está incompleta, e conferir uma lista incompleta não adianta. A verificação procura esses sinais: login, colunas com dado pessoal ou de saúde, pacotes de pagamento, de e-mail ou de inteligência artificial, envio de arquivo, tabelas de comentários e políticas do banco que deixam gravar sem login. Quando acha um, mostra onde e quais regras entram com a resposta certa:

```console
1 resposta(s) da entrevista que o código contradiz. Com elas, a lista acima fica incompleta:

1. As pessoas enviam arquivos pelo app, como fotos, documentos ou vídeos?
   Resposta: Não.
   O código indica: Sim.
   src/pages/Perfil.tsx:42, envio de arquivo (type="file")
   Com a correção, entram 4 requisito(s): ARQ-01, ARQ-02, ARQ-03, ARQ-04.

Se o código estiver certo, atualize as respostas. As perguntas que passam a aparecer ficam sem resposta e contam como "Não sei" até você refazer a entrevista:
   npx alinhavo init eyJ2IjoiMjAyNi4xMiIsInIiOnsicHVibGljbyI6ImNsaWVudGVzIiwi...
Se o código estiver errado, tire dele o que não devia estar lá e rode a verificação de novo.
```

Uma resposta contradita faz o comando terminar com erro. Ela só aparece quando corrigir a resposta traz regras novas, então quem respondeu "Não sei" nunca vê esse aviso. Se o aviso estiver errado para o seu app, responda "Não sei" naquela pergunta: a lista fica com as regras a mais e o aviso some.

## Os testes de acesso do banco

As regras críticas de acesso, como "cada pessoa só vê os próprios registros", só se conferem de verdade tentando: a pessoa A tenta ler o agendamento da pessoa B e não pode conseguir. Quem escreve esses testes é a própria ferramenta de IA, a partir do pedido que vem nas regras. Eles são testes pgTAP comuns, com uma marcação na descrição que diz o que cada um confere:

```sql
select is_empty(
  $$ select 1 from public.agendamentos where id = '...' $$,
  'alinhavo: agendamentos negado, Ana não vê o agendamento do Bruno'
);
```

A verificação não confia só no teste passar. Ela roda os testes mais duas vezes, uma com a Row Level Security da tabela desligada e outra sem as políticas, e confere que os testes que dizem bloquear passam a falhar. Assim um teste vazio, escrito só para passar, é pego. Os detalhes estão no [exemplo de agendamento](../exemplos/agendamento-supabase/README.md).

## O relatório

Para ter o resultado num arquivo, rode na pasta do projeto:

```console
$ npx alinhavo relatorio
Relatório gravado em SEGURANCA.md. Conferidos: 2. Conferidos à mão: 5. Falharam: 1. Falta fazer: 1. Não conferidos: 1. A conferir: 10.
```

O comando roda a mesma verificação e grava o `SEGURANCA.md`. Ele tem a data da verificação e a versão da base de regras, a contagem por situação, as respostas que o código contradiz, a tabela com todos os requisitos do app, o que falhou com o arquivo, a linha e o pedido de correção, o que falta conferir com o jeito de conferir cada regra à mão e as respostas da entrevista. Como o `verificar`, ele nunca diz que o app está seguro.

Diferente do `verificar`, o `relatorio` termina sem erro mesmo quando alguma regra falha, porque o trabalho dele é registrar. Para travar um deploy, use o `verificar`. Antes de versionar o relatório num repositório público, lembre que ele mostra o que falhou e onde.

## Conferir no GitHub

A GitHub Action roda a mesma verificação a cada mudança no repositório. Ela sobe o banco do Supabase no próprio GitHub, então os testes de acesso também rodam lá, e o commit ganha um check vermelho quando alguma regra falha. Crie o arquivo `.github/workflows/alinhavo.yml` no seu projeto:

```yaml
name: Alinhavo
on: [push, pull_request]
jobs:
  verificar:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: davicorr3a/alinhavo/packages/action@main
```

Se o app estiver numa subpasta do repositório, informe a pasta com `with: { pasta: caminho/do/app }`. No GitHub, uma verificação que não conseguiu rodar também falha, para um banco que não subiu nunca virar um check verde. Projetos do Bolt, que vêm sem o arquivo de configuração do Supabase, funcionam sem mudança: a Action cria a configuração só para aquela execução.

## O roteiro guiado

Parte das regras depende de olhar a configuração ou usar o app, como o limite de tentativas de login ou a página de privacidade. Para essas, o roteiro guiado diz o que olhar, regra por regra. Quando falta alguma coisa, ele mostra o pedido para colar na IA.

No terminal, rode na pasta do projeto:

```console
$ npx alinhavo roteiro
13 requisito(s) para conferir à mão. Para cada um, responda s (está feito), n (falta fazer), p (pular) ou q (parar). As respostas ficam no seguranca.json.

[2/13] AUT-01. Tentativas de entrar com senha errada têm limite (importante)
Por quê: Sem limite, um robô testa milhares de senhas por minuto, começando pelas que já vazaram de outros sites.
Como conferir: Confere que o login bloqueia ou atrasa depois de várias tentativas erradas, na configuração de autenticação ou numa função do servidor.
Está feito? (s/n/p/q) n
Pedido para colar na IA:
   Limite as tentativas de login com senha errada por conta e por endereço IP, atrasando ou bloqueando por alguns minutos depois de algumas falhas. Use os limites de autenticação da plataforma (no Supabase, Auth > Rate Limits) em vez de contar tentativas no navegador.
```

Cada resposta é gravada na hora, com a data, no `seguranca.json`. Dá para parar no meio com `q` e continuar depois: da próxima vez, o roteiro passa só pelo que ainda não foi marcado como feito. Para passar por tudo de novo, por exemplo depois de uma mudança grande no app, use `npx alinhavo roteiro --tudo`. O `init` mantém as marcações quando grava respostas novas.

As marcações aparecem no `verificar` e no relatório, com a data. Se a verificação automática acha um problema num requisito marcado como feito, vale o problema.

No site, o mesmo roteiro fica na última tela. Lá, como na entrevista, as marcações ficam só no seu navegador.

![Roteiro guiado com duas regras conferidas e uma marcada como falta fazer](imagens/roteiro.png)

## Em inglês

O site tem uma versão em inglês em [usealinhavo.vercel.app/en](https://usealinhavo.vercel.app/en/), e o link no alto de cada página troca de língua sem perder as respostas. O código gerado lá faz o `init` gravar `"idioma": "en"` no `seguranca.json`, e daí em diante a verificação, o roteiro e o relatório (que passa a se chamar `SECURITY-REPORT.md`) saem em inglês. Para trocar a língua de um comando só, use `--lang pt` ou `--lang en`.
