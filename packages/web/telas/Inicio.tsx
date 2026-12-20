import { gerarRequisitos } from "@alinhavo/motor";
import Link from "next/link";
import { BARBEARIA } from "../lib/exemplo";
import type { Site } from "../lib/site";

export function Inicio({ site: { base, t, rotas } }: { site: Site }) {
  const exemplo = gerarRequisitos(base, BARBEARIA);
  const amostra = ["AC-01", "SEG-01", "AUT-01"].flatMap((id) => exemplo.filter((r) => r.id === id));

  return (
    <main>
      <section
        className="conteudo colunas"
        style={{ padding: "56px 32px 72px", alignItems: "center", gap: 56 }}
      >
        <div className="principal">
          <p className="chapeu">{t.inicio.chapeu}</p>
          <h1 className="titulo-grande">{t.inicio.titulo}</h1>
          <p className="intro" style={{ fontSize: 19 }}>
            {t.inicio.intro(base.perguntas.length)}
          </p>
          <div className="acoes">
            <Link href={rotas.ferramenta} className="botao">
              {t.geral.comecar}
            </Link>
            <Link href="#como" className="botao-secundario">
              {t.inicio.verComo}
            </Link>
          </div>
          <p className="miudo">{t.inicio.semConta}</p>
        </div>
        <section className="lateral cartao-alinhavo" aria-label={t.inicio.exemploDeRegras}>
          <div className="painel">
            <div className="topo">
              <h2>{t.geral.regrasDoApp}</h2>
              <span className="miudo">{t.inicio.regras(exemplo.length)}</span>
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
              <span className={`etiqueta ${r.nivel}`}>{t.nivel[r.nivel].singular}</span>
              <span style={{ fontSize: 15, lineHeight: 1.4 }}>{r.titulo}</span>
            </div>
          ))}
          <p className="miudo">{t.inicio.exemplo}</p>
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
        <h2 className="titulo-secao">{t.inicio.como}</h2>
        <div className="grade">
          {t.inicio.passos.map((passo, i) => (
            <div key={passo.titulo} className="cartao">
              <span className="mono" style={{ color: "var(--azul)" }}>
                {i + 1}
              </span>
              <h3 style={{ fontSize: 20, fontWeight: 600 }}>{passo.titulo}</h3>
              <p style={{ color: "var(--texto-2)" }}>{passo.texto}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="conteudo grade" style={{ paddingBottom: 64 }}>
        <div id="privacidade" className="cartao">
          <h2 style={{ fontSize: 22, fontWeight: 600 }}>{t.inicio.privacidade.titulo}</h2>
          <p style={{ color: "var(--texto-2)", lineHeight: 1.6 }}>{t.inicio.privacidade.texto}</p>
        </div>
        <div className="cartao">
          <h2 style={{ fontSize: 22, fontWeight: 600 }}>{t.inicio.naoPromete.titulo}</h2>
          <p style={{ color: "var(--texto-2)", lineHeight: 1.6 }}>{t.inicio.naoPromete.texto}</p>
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
              {t.inicio.nome.titulo}
            </h2>
            <p style={{ fontSize: 17, lineHeight: 1.6, color: "#2B3140" }}>{t.inicio.nome.texto}</p>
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
  );
}
