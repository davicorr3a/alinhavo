"use client";

import { dependeDeConferenciaManual, FORMATOS, gerarRequisitos } from "@alinhavo/motor";
import { EtiquetaDeConferencia, Fontes } from "../componentes/Regra";
import { SemRespostas } from "../componentes/SemRespostas";
import { useSite } from "../lib/contexto";
import { NIVEIS } from "../lib/painel";
import { useEstado } from "../lib/useEstado";

export function Regras() {
  const { base, t } = useSite();
  const { estado, link } = useEstado();
  if (!estado) return null;
  if (estado.erro || Object.keys(estado.respostas).length === 0) {
    return (
      <main className="conteudo pagina">
        <SemRespostas erro={estado.erro} />
      </main>
    );
  }

  const requisitos = gerarRequisitos(base, estado.respostas);
  const automaticas = requisitos.filter((r) => !dependeDeConferenciaManual(r.id)).length;
  const destino = estado.ferramenta ? FORMATOS[estado.ferramenta].nome : undefined;

  return (
    <main className="conteudo pagina">
      <div
        className="acoes"
        style={{ justifyContent: "space-between", alignItems: "flex-end", gap: 24 }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 12, flex: "999 1 480px" }}>
          <h1 className="titulo-pagina">{t.regras.titulo(requisitos.length)}</h1>
          <p className="intro">{t.regras.intro}</p>
        </div>
        <a href={link("entrega")} className="botao">
          {t.regras.levar(destino)}
        </a>
      </div>
      <p className="miudo">{t.regras.contagem(automaticas, requisitos.length - automaticas)}</p>

      {NIVEIS.map((nivel) => {
        const doNivel = requisitos.filter((r) => r.nivel === nivel);
        if (doNivel.length === 0) return null;
        return (
          <section key={nivel} className="secao-nivel" aria-labelledby={`nivel-${nivel}`}>
            <header>
              <h2 id={`nivel-${nivel}`} className="titulo-secao" style={{ fontSize: 26 }}>
                {t.nivel[nivel].nome}
              </h2>
              <span className={`etiqueta ${nivel}`}>{doNivel.length}</span>
              <p className="miudo" style={{ flexBasis: "100%" }}>
                {t.nivel[nivel].explicacao}
              </p>
            </header>
            <div className="grade">
              {doNivel.map((r) => (
                <article key={r.id} className="cartao cartao-regra">
                  <header>
                    <span className="id-regra">{r.id}</span>
                    <EtiquetaDeConferencia requisito={r} />
                  </header>
                  <h3>{r.titulo}</h3>
                  <p>{r.porque}</p>
                  <Fontes requisito={r} />
                </article>
              ))}
            </div>
          </section>
        );
      })}

      <div className="acoes">
        <a href={link("entrega")} className="botao">
          {t.regras.levar(destino)}
        </a>
        <a href={link("resumo")} className="botao-secundario">
          {t.geral.revisar}
        </a>
      </div>
    </main>
  );
}
