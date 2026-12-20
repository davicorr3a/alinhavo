# Alinhavo

[Read in English](README.md)

Antes de pedir um app para a IA, descubra as regras de segurança que ele precisa ter. Depois, confira se ele cumpre.

A entrevista está em [usealinhavo.vercel.app](https://usealinhavo.vercel.app), e a verificação roda com `npx alinhavo`.

Hoje qualquer pessoa consegue colocar um app no ar descrevendo o que quer para o Lovable, Bolt, Cursor ou ferramentas do tipo. O problema é que essas ferramentas fazem o que foi pedido, e quase ninguém pede segurança, porque quem não é da área não sabe o que pedir. O resultado são apps repletos de vulnerabilidades. As pesquisas que motivaram o projeto estão em [docs/fundamentacao.md](docs/fundamentacao.md).

O Alinhavo funciona em três passos. No site, a pessoa responde uma entrevista curta sobre o app que quer construir, em linguagem de negócio, sem termo técnico. As respostas viram uma lista de requisitos mínimos, cada um com o motivo, a fonte (OWASP ASVS, CWE ou LGPD) e um texto pronto para entregar à ferramenta que vai construir o app. Depois que o app existe, a verificação roda no projeto, pelo terminal ou no GitHub, e mostra o que foi cumprido, o que falta e o pedido exato para corrigir cada falha.

O nome vem da costura. Alinhavo é o ponto provisório que marca por onde a costura definitiva vai passar. A entrevista faz esse papel antes de construir, e a verificação confere se a costura seguiu a marcação.

## O que ele não faz

O Alinhavo não diz que um app está seguro. Ele confere um conjunto de requisitos mínimos e deixa claro o que ficou de fora. Também não guarda nada: a entrevista roda inteira no navegador, sem conta e sem servidor, porque as respostas descrevem exatamente onde um app é frágil e não deveriam ficar em lugar nenhum além do computador de quem respondeu.

## Estado do projeto

Em desenvolvimento. A base de regras tem as 13 perguntas da entrevista e 39 requisitos, com as fontes conferidas no ASVS 5.0 e na lista da CWE. A verificação já roda pelo terminal, com `npx alinhavo`, e pela GitHub Action: lê o código atrás de chaves expostas, tabelas sem Row Level Security, colunas que guardam número de cartão e regras abertas do Firebase, e roda os testes de acesso do banco em projetos Supabase. Ela também acusa respostas da entrevista que o código contradiz, como um app que diz não ter contas e tem login. O que não dá para conferir de forma automática passa por um roteiro guiado no terminal, e o resultado pode ser gravado no `SEGURANCA.md`, com o que foi conferido, o que falhou e o que falta conferir. Ela foi testada com apps reais gerados pelo Lovable e pelo Bolt. Por enquanto, o Alinhavo cobre projetos em Next.js com Supabase e em Next.js ou React com Firebase.

O caminho inteiro, da entrevista à verificação, está no [manual de uso](docs/manual.md). O site, a linha de comando e as regras existem também em inglês.

## Como o repositório está organizado

É um monorepo com pnpm. Tudo gira em torno do motor: o site, a linha de comando e a GitHub Action são jeitos diferentes de usar o mesmo código, então uma regra corrigida vale nos três lugares.

| Pacote | O que faz |
| --- | --- |
| `packages/regras` | As perguntas e os requisitos, em YAML, validados por um esquema JSON, com a tradução para o inglês em `traducoes/en` |
| `packages/motor` | Recebe as respostas e devolve os requisitos. Sem rede e sem estado |
| `packages/web` | O site da entrevista, exportado como páginas estáticas |
| `packages/cli` | O comando `alinhavo`, com `init`, `verificar`, `roteiro` e `relatorio` |
| `packages/action` | A verificação rodando no GitHub a cada mudança |

Fora dos pacotes, `exemplos/` guarda projetos pequenos usados para testar a verificação. O primeiro é um app de agendamento com Supabase, e o README dele explica como os testes de acesso do banco são conferidos.

Uma decisão que vale explicar: o motor tem testes de propriedade. Um deles gera bases de regras e respostas aleatórias e confere que trocar qualquer resposta por "Não sei" nunca diminui a lista de requisitos. Na dúvida, a ferramenta sempre erra para o lado de pedir mais cuidado.

## Rodando localmente

Precisa de Node 22.18 ou mais novo e do pnpm.

```bash
pnpm install
pnpm build
pnpm test
```

Para abrir o site em modo de desenvolvimento, rode `pnpm --filter @alinhavo/web dev`.

## Contribuindo

As regras são dados, então dá para propor um requisito novo ou corrigir um existente sem mexer no código. Cada requisito precisa citar a fonte e ter um teste que prove que a base continua válida (`pnpm --filter @alinhavo/regras test`).

O português é a língua de origem. Mudar um texto em português faz os testes falharem até alguém revisar o inglês. Se você só puder escrever uma das duas línguas, abra o pull request assim mesmo e avise: a outra fica por nossa conta.

## Licença

O código está sob a licença MIT. O conteúdo das regras, em `packages/regras`, está sob CC BY-SA 4.0, porque deriva do [OWASP ASVS](https://github.com/OWASP/ASVS), que usa essa licença. O projeto não tem nenhuma relação com a OWASP e não é endossado por ela.
