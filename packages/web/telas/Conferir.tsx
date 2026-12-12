"use client";

import Link from "next/link";
import { linkPara, useEstado } from "../lib/useEstado";

const SAIDA = `$ npx alinhavo verificar
[conferido]     AC-01    Cada pessoa só vê e altera os próprios registros
[conferido]     AC-02    As permissões são checadas no servidor, não só na tela
[falhou]        AC-03    Toda tabela do banco tem regra de acesso ligada
[a conferir]    AC-04    Quem não entrou não lê nem grava os dados de quem tem conta
[conferido]     SEG-01   Nenhuma chave secreta fica exposta no navegador ou no repositório
[a conferir]    AUT-01   Tentativas de entrar com senha errada têm limite
[a conferir]    AUT-02   Senhas têm pelo menos 8 caracteres e não podem ser senhas vazadas
...

1 problema(s) no código:

1. [AC-03] supabase/migrations/20261127000000_agendamentos.sql:42
   A tabela public.lembretes é criada aqui e nenhuma migração liga a Row Level Security nela.
   Pedido para colar na IA:
   A tabela public.lembretes, criada em supabase/migrations/20261127000000_agendamentos.sql,
   está sem Row Level Security, e com a chave pública do app qualquer pessoa consegue ler e
   apagar o que está nela. Crie uma migração nova (não edite as que já rodaram) com "alter
   table public.lembretes enable row level security;" e com políticas que liberem só o que
   cada tipo de visitante precisa. Uma tabela sem política nenhuma fica fechada, o que é
   melhor do que aberta.

13 requisito(s) ainda precisam ser conferidos à mão. Rode "npx alinhavo roteiro" para passar por eles.`;

const ACTION = `name: Alinhavo
on: [push, pull_request]
jobs:
  verificar:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: davicorr3a/alinhavo/packages/action@main`;

function Linha({ texto }: { texto: string }) {
  const classe = texto.startsWith("[falhou]")
    ? "falhou"
    : texto.startsWith("[conferido")
      ? "conferido"
      : texto.startsWith("[a conferir]") || texto === "..."
        ? "apagado"
        : undefined;
  return <span className={classe}>{`${texto}\n`}</span>;
}

export function Conferir() {
  const { estado } = useEstado();

  return (
    <main className="conteudo pagina">
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <h1 className="titulo-pagina">Confira se o app cumpre as regras</h1>
        <p className="intro">
          A verificação roda no seu projeto, não num servidor nosso. Ela confere sozinha o que dá
          para conferir, mostra cada problema com um pedido pronto para colar na IA e lista o que
          ainda depende de você.
        </p>
      </div>

      <section style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div className="acoes" style={{ justifyContent: "space-between" }}>
          <h2 className="titulo-secao" style={{ fontSize: 24 }}>
            No terminal
          </h2>
          <span className="miudo">Na pasta do projeto, com o Node instalado</span>
        </div>
        <pre className="terminal">
          {SAIDA.split("\n").map((linha, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: o texto é fixo
            <Linha key={i} texto={linha} />
          ))}
        </pre>
        <p style={{ color: "var(--texto-2)" }}>
          A verificação lê o código atrás de chaves secretas expostas, tabelas sem Row Level
          Security, colunas que guardam número de cartão, regras abertas do Firebase e respostas da
          entrevista que o código contradiz. Em projetos Supabase, ela também roda os testes de
          acesso no banco local (<code className="mono">supabase start</code>, que usa o Docker) e
          confere se eles falham quando a regra de acesso é removida. Sem o banco, essas regras
          aparecem como "não conferido", e o resto roda do mesmo jeito.
        </p>
      </section>

      <div className="grade">
        <section className="cartao">
          <h2 style={{ fontSize: 22, fontWeight: 600 }}>No GitHub</h2>
          <p style={{ color: "var(--texto-2)" }}>
            A cada mudança no repositório, a GitHub Action sobe o banco, roda a mesma verificação e
            marca o commit com um check vermelho quando algo falha. Crie o arquivo{" "}
            <code className="mono">.github/workflows/alinhavo.yml</code>:
          </p>
          <pre className="terminal">{ACTION}</pre>
        </section>
        <section className="cartao">
          <h2 style={{ fontSize: 22, fontWeight: 600 }}>O que não dá para conferir sozinho</h2>
          <p style={{ color: "var(--texto-2)" }}>
            Parte das regras depende de olhar a configuração ou usar o app, como o limite de
            tentativas de login ou a página de privacidade. Para essas, o roteiro guiado diz o que
            olhar, regra por regra, aqui no site ou com{" "}
            <code className="mono">npx alinhavo roteiro</code> no terminal.
          </p>
          <p style={{ color: "var(--texto-2)" }}>
            Com <code className="mono">npx alinhavo relatorio</code>, o resultado vai para o arquivo
            SEGURANCA.md: o que foi conferido, o que falhou e o que falta conferir. Ele nunca diz
            que o app está seguro.
          </p>
          <div className="acoes">
            <Link href={linkPara("/roteiro/", estado)} className="botao-secundario">
              Abrir o roteiro guiado
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
