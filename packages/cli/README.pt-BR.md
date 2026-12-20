# alinhavo

[Read in English](README.md)

Linha de comando do [Alinhavo](https://github.com/davicorr3a/alinhavo), que ajuda quem constrói apps web com IA a definir e conferir os requisitos mínimos de segurança do app.

O caminho começa na entrevista, em [usealinhavo.vercel.app](https://usealinhavo.vercel.app). No fim dela, o site mostra um comando com um código que guarda as suas respostas. A partir daí, tudo acontece na pasta do projeto:

```bash
npx alinhavo init <codigo>                    # grava as respostas em seguranca.json
npx alinhavo init <codigo> --formato agents   # e também as regras no AGENTS.md
npx alinhavo verificar                        # confere o projeto contra os requisitos
npx alinhavo roteiro                          # passa pelo que só dá para conferir à mão
npx alinhavo relatorio                        # grava o SEGURANCA.md
```

O `--formato` aceita `agents`, `claude`, `cursor` e `skill`, conforme o arquivo que a sua ferramenta de IA lê.

O `verificar` lê os arquivos do projeto atrás de chaves secretas expostas, tabelas sem Row Level Security, colunas que guardam número de cartão, regras abertas do Firebase e versões do Next.js afetadas pela CVE-2025-29927. Em projetos Supabase, ele também roda os testes de acesso no banco local, que precisa estar no ar (`npx supabase start`, que usa o Docker). Ele ainda acusa respostas da entrevista que o código contradiz. Cada falha vem com um pedido pronto para colar na ferramenta de IA, e o comando sai com erro quando algo falha, o que serve para a CI.

As mensagens seguem a língua da entrevista. Para trocar num comando só, use `--lang pt` ou `--lang en`. Os comandos também atendem pelos nomes em inglês: `check`, `review` e `report`.

Nada disso diz que o app está seguro. A verificação confere um conjunto de requisitos mínimos e lista o que ficou de fora.

Precisa do Node 22.12 ou mais novo. O manual completo, com a entrevista e a GitHub Action, está em [docs/manual.md](https://github.com/davicorr3a/alinhavo/blob/main/docs/manual.md).

## Licença

O código é MIT. A base de regras que vai dentro do pacote (`dist/regras`) deriva do OWASP ASVS e é distribuída sob a CC BY-SA 4.0, com o texto da licença em `dist/regras/LICENSE`.
