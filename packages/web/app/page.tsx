import { gerarRequisitos } from "@alinhavo/motor";
import Link from "next/link";
import { Cabecalho, Rodape } from "../componentes/Cabecalho";
import { base } from "../lib/base";
import { BARBEARIA } from "../lib/exemplo";

export default function Inicio() {
  const exemplo = gerarRequisitos(base, BARBEARIA);
  const amostra = ["AC-01", "SEG-01", "AUT-01"].flatMap((id) => exemplo.filter((r) => r.id === id));

  return (
    <>
      <Cabecalho />
      <main>
        <section
          className="conteudo colunas"
          style={{ padding: "56px 32px 72px", alignItems: "center", gap: 56 }}
        >
          <div className="principal">
            <p className="chapeu">
              Para quem constrói apps com Lovable, Bolt, Cursor ou Claude Code
            </p>
            <h1 className="titulo-grande">
              Antes de pedir o app para a IA, descubra as regras de segurança que ele precisa ter.
            </h1>
            <p className="intro" style={{ fontSize: 19 }}>
              Depois, confira se ele cumpre. São {base.perguntas.length} perguntas sobre o seu
              negócio, sem termo técnico, que viram regras no formato que a sua ferramenta lê.
            </p>
            <div className="acoes">
              <Link href="/ferramenta/" className="botao">
                Começar a entrevista
              </Link>
              <Link href="#como" className="botao-secundario">
                Ver como funciona
              </Link>
            </div>
            <p className="miudo">Sem conta e sem cadastro. Suas respostas não saem do navegador.</p>
          </div>
          <section className="lateral cartao-alinhavo" aria-label="Exemplo de regras">
            <div className="painel">
              <div className="topo">
                <h2>Regras do seu app</h2>
                <span className="miudo">{exemplo.length} regras</span>
              </div>
            </div>
            {amostra.map((r) => (
              <div
                key={r.id}
                style={{
                  display: "flex",
                  gap: 12,
                  alignItems: "flex-start",
                  padding: 12,
                  borderRadius: 10,
                  background: "var(--fundo)",
                }}
              >
                <span className={`etiqueta ${r.nivel}`}>
                  {r.nivel === "critico"
                    ? "Crítica"
                    : r.nivel === "importante"
                      ? "Importante"
                      : "Básica"}
                </span>
                <span style={{ fontSize: 15, lineHeight: 1.4 }}>{r.titulo}</span>
              </div>
            ))}
            <p className="miudo">Exemplo: uma barbearia com agendamento online.</p>
          </section>
        </section>

        <div className="conteudo">
          <hr className="costura" />
        </div>

        <section
          id="como"
          className="conteudo"
          style={{ padding: "64px 32px", display: "flex", flexDirection: "column", gap: 32 }}
        >
          <h2 className="titulo-secao">Como funciona</h2>
          <div className="grade">
            <div className="cartao">
              <span className="mono" style={{ color: "var(--azul)" }}>
                1
              </span>
              <h3 style={{ fontSize: 20, fontWeight: 600 }}>Responda</h3>
              <p style={{ color: "var(--texto-2)" }}>
                Uma pergunta por tela, sobre quem usa o app e o que ele guarda. Toda pergunta aceita
                "Não sei", e na dúvida a regra entra.
              </p>
            </div>
            <div className="cartao">
              <span className="mono" style={{ color: "var(--azul)" }}>
                2
              </span>
              <h3 style={{ fontSize: 20, fontWeight: 600 }}>Leve para a sua ferramenta</h3>
              <p style={{ color: "var(--texto-2)" }}>
                As regras saem no formato que a ferramenta lê: o Knowledge do Lovable, as instruções
                do Bolt, as regras do Cursor, o CLAUDE.md ou o AGENTS.md.
              </p>
            </div>
            <div className="cartao">
              <span className="mono" style={{ color: "var(--azul)" }}>
                3
              </span>
              <h3 style={{ fontSize: 20, fontWeight: 600 }}>Confira</h3>
              <p style={{ color: "var(--texto-2)" }}>
                No terminal ou no GitHub, a verificação testa as regras de acesso do banco e procura
                chaves expostas. Cada falha traz um pedido pronto para colar na IA.
              </p>
            </div>
          </div>
        </section>

        <section className="conteudo grade" style={{ paddingBottom: 64 }}>
          <div id="privacidade" className="cartao">
            <h2 style={{ fontSize: 22, fontWeight: 600 }}>Onde ficam suas respostas</h2>
            <p style={{ color: "var(--texto-2)", lineHeight: 1.6 }}>
              As respostas descrevem onde o seu app pode ser frágil, então não vão para servidor
              nenhum. Não existe conta, banco de dados nem cookie de rastreamento. Elas ficam no
              endereço da página, depois do #, e só saem do seu computador se você mandar o link
              para alguém.
            </p>
          </div>
          <div className="cartao">
            <h2 style={{ fontSize: 22, fontWeight: 600 }}>O que o Alinhavo não promete</h2>
            <p style={{ color: "var(--texto-2)", lineHeight: 1.6 }}>
              Ele não diz que o seu app está seguro. Ele define requisitos mínimos e mostra, um por
              um, o que foi conferido de forma automática, o que você conferiu à mão e o que ainda
              falta conferir.
            </p>
          </div>
        </section>

        <section className="conteudo">
          <div
            className="destaque"
            style={{ display: "flex", flexWrap: "wrap", gap: 24, alignItems: "center" }}
          >
            <div
              style={{
                flex: "999 1 480px",
                minWidth: 0,
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              <h2 className="titulo-secao" style={{ fontSize: 28 }}>
                Por que alinhavo
              </h2>
              <p style={{ fontSize: 17, lineHeight: 1.6, color: "#2B3140" }}>
                Alinhavo é o ponto provisório da costura, que marca por onde a costura definitiva
                vai passar. A entrevista marca as regras antes de construir. A verificação confere
                se a costura seguiu a marcação.
              </p>
            </div>
            <svg
              width="220"
              height="60"
              viewBox="0 0 220 60"
              fill="none"
              aria-hidden="true"
              style={{ flex: "1 1 200px", maxWidth: 260 }}
            >
              <path
                d="M8 40c40-30 80-30 120-10s60 10 84-14"
                stroke="#2A43C6"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray="8 8"
              />
              <path
                d="M8 50c40-30 80-30 120-10s60 10 84-14"
                stroke="#15181D"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </section>
      </main>
      <Rodape />
    </>
  );
}
