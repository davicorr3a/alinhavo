"use client";

import { useSite } from "../lib/contexto";
import { useEstado } from "../lib/useEstado";

const actionCom = (job: string) => `name: Alinhavo
on: [push, pull_request]
jobs:
  ${job}:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: davicorr3a/alinhavo/packages/action@main`;

function Linha({ texto }: { texto: string }) {
  const { situacao } = useSite().t.conferir;
  const classe = texto.startsWith(situacao.falhou)
    ? "falhou"
    : texto.startsWith(situacao.conferido)
      ? "conferido"
      : texto.startsWith(situacao.aConferir) || texto === "..."
        ? "apagado"
        : undefined;
  return <span className={classe}>{`${texto}\n`}</span>;
}

export function Conferir() {
  const t = useSite().t.conferir;
  const { t: geral } = useSite();
  const { link } = useEstado();

  return (
    <main className="conteudo pagina">
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <h1 className="titulo-pagina">{t.titulo}</h1>
        <p className="intro">{t.intro}</p>
      </div>

      <section style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div className="acoes" style={{ justifyContent: "space-between" }}>
          <h2 className="titulo-secao" style={{ fontSize: 24 }}>
            {t.terminal}
          </h2>
          <span className="miudo">{t.ondeRodar}</span>
        </div>
        <pre className="terminal">
          {t.saida.split("\n").map((linha, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: o texto é fixo
            <Linha key={i} texto={linha} />
          ))}
        </pre>
        <p style={{ color: "var(--texto-2)" }}>{t.oQueFaz}</p>
      </section>

      <div className="grade">
        <section className="cartao">
          <h2 style={{ fontSize: 22, fontWeight: 600 }}>{t.github}</h2>
          <p style={{ color: "var(--texto-2)" }}>{t.githubTexto}</p>
          <pre className="terminal">{actionCom(t.job)}</pre>
        </section>
        <section className="cartao">
          <h2 style={{ fontSize: 22, fontWeight: 600 }}>{t.sozinho}</h2>
          <p style={{ color: "var(--texto-2)" }}>{t.sozinhoTexto}</p>
          <p style={{ color: "var(--texto-2)" }}>{t.relatorio}</p>
          <div className="acoes">
            <a href={link("roteiro")} className="botao-secundario">
              {geral.geral.abrirRoteiro}
            </a>
          </div>
        </section>
      </div>
    </main>
  );
}
