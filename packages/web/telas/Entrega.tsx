"use client";

import { codificarRespostas, type Formato, gerarEntrega, gerarRequisitos } from "@alinhavo/motor";
import Link from "next/link";
import type { ReactNode } from "react";
import { BotaoBaixar, BotaoCopiar } from "../componentes/BotaoCopiar";
import { SemRespostas } from "../componentes/SemRespostas";
import { base } from "../lib/base";
import { linkPara, useEstado } from "../lib/useEstado";

const ORDEM: Formato[] = ["lovable", "bolt", "cursor", "claude", "agents", "skill"];

const NOME_DA_ABA: Record<Formato, string> = {
  lovable: "Lovable",
  bolt: "Bolt",
  cursor: "Cursor",
  claude: "Claude Code",
  agents: "AGENTS.md",
  skill: "Skill (SKILL.md)",
};

function passos(formato: Formato, arquivo?: string): ReactNode[] {
  switch (formato) {
    case "lovable":
      return [
        "Abra o projeto no Lovable e entre nas configurações do projeto.",
        "Em Knowledge, cole o texto abaixo e salve.",
        "Peça o app normalmente. O Lovable passa a seguir as regras em cada mudança.",
      ];
    case "bolt":
      return [
        "Abra o projeto no Bolt e entre nas configurações do projeto.",
        "Nas instruções do projeto, cole o texto abaixo e salve.",
        "Peça o app normalmente. O Bolt passa a seguir as regras em cada mudança.",
      ];
    default:
      return [
        <>
          Na pasta do projeto, rode o comando abaixo. Ele grava as respostas no seguranca.json e as
          regras em <code className="mono">{arquivo}</code>, sem apagar o que já estiver no arquivo.
        </>,
        <>
          Se preferir, baixe o texto abaixo e salve em <code className="mono">{arquivo}</code>.
        </>,
        "Peça o app normalmente. A ferramenta lê o arquivo em cada pedido.",
      ];
  }
}

export function Entrega() {
  const { estado, mudar } = useEstado();
  if (!estado) return null;
  if (estado.erro || Object.keys(estado.respostas).length === 0) {
    return (
      <main className="conteudo pagina">
        <SemRespostas erro={estado.erro} />
      </main>
    );
  }

  const formato = estado.ferramenta ?? "lovable";
  const entrega = gerarEntrega(base, estado.respostas, formato);
  const total = gerarRequisitos(base, estado.respostas).length;
  const codigo = codificarRespostas(base.versao, estado.respostas);
  const comando = `npx alinhavo init ${codigo}${entrega.arquivo ? ` --formato ${formato}` : ""}`;
  const nomeDoArquivo = entrega.arquivo?.split("/").at(-1) ?? `regras-${formato}.md`;

  return (
    <main className="conteudo pagina">
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <h1 className="titulo-pagina">Leve as regras para {NOME_DA_ABA[formato]}</h1>
        <p className="intro">
          O texto abaixo é escrito para a IA, não para você. Colado no lugar certo, ele vale para
          todo pedido que você fizer no projeto, sem precisar repetir.
        </p>
      </div>
      <fieldset className="abas">
        <legend className="so-leitor">Formato</legend>
        {ORDEM.map((f) => (
          <button
            key={f}
            type="button"
            className="aba"
            aria-pressed={f === formato}
            onClick={() => mudar({ ...estado, ferramenta: f })}
          >
            {NOME_DA_ABA[f]}
          </button>
        ))}
      </fieldset>

      <div className="colunas">
        <section className="principal">
          <ol
            style={{
              margin: 0,
              paddingLeft: 22,
              display: "flex",
              flexDirection: "column",
              gap: 8,
              fontSize: 17,
            }}
          >
            {passos(formato, entrega.arquivo).map((passo, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a lista é fixa para cada formato
              <li key={i}>{passo}</li>
            ))}
          </ol>
          {entrega.arquivo && (
            <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
              <p className="comando" style={{ flex: 1 }}>
                {comando}
              </p>
              <BotaoCopiar texto={comando} rotulo="Copiar comando" classe="botao" />
            </div>
          )}
          <div className="bloco-texto">
            <div className="barra">
              <span>
                {entrega.arquivo ? entrega.arquivo : "Texto para colar"}, {total} regras
              </span>
              <div className="acoes" style={{ gap: 8 }}>
                <BotaoBaixar texto={entrega.texto} arquivo={nomeDoArquivo} />
                <BotaoCopiar texto={entrega.texto} rotulo="Copiar texto" classe="botao" />
              </div>
            </div>
            <pre>{entrega.texto}</pre>
          </div>
        </section>
        <aside className="lateral fixa">
          <div className="cartao">
            <h2 style={{ fontSize: 20, fontWeight: 600 }}>Para conferir depois</h2>
            <p style={{ color: "var(--texto-2)" }}>
              {entrega.arquivo
                ? "O mesmo comando dos passos grava as respostas no arquivo seguranca.json, que é o que a verificação lê."
                : "Quando o código estiver no GitHub ou no seu computador, rode este comando na pasta do projeto. Ele grava as respostas no arquivo seguranca.json, que é o que a verificação lê."}
            </p>
            {!entrega.arquivo && <p className="comando">{comando}</p>}
            <div className="acoes">
              {!entrega.arquivo && <BotaoCopiar texto={comando} rotulo="Copiar comando" />}
              <Link href={linkPara("/conferir/", estado)}>Como funciona a verificação</Link>
            </div>
          </div>
          <div className="cartao">
            <h2 style={{ fontSize: 20, fontWeight: 600 }}>O app já existe?</h2>
            <p style={{ color: "var(--texto-2)" }}>
              Cole o texto do mesmo jeito e peça para a IA revisar o que já foi feito contra as
              regras críticas, uma de cada vez.
            </p>
          </div>
          <div className="cartao">
            <h2 style={{ fontSize: 20, fontWeight: 600 }}>Depois de construir</h2>
            <p style={{ color: "var(--texto-2)" }}>
              Parte das regras você confere olhando a configuração ou usando o app. O roteiro guiado
              diz o que olhar em cada uma.
            </p>
            <Link href={linkPara("/roteiro/", estado)} className="botao-secundario">
              Abrir o roteiro guiado
            </Link>
          </div>
        </aside>
      </div>
    </main>
  );
}
