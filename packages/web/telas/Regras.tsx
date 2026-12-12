"use client";

import { dependeDeConferenciaManual, FORMATOS, gerarRequisitos } from "@alinhavo/motor";
import Link from "next/link";
import { EtiquetaDeConferencia, Fontes } from "../componentes/Regra";
import { SemRespostas } from "../componentes/SemRespostas";
import { base } from "../lib/base";
import { NIVEIS } from "../lib/painel";
import { linkPara, useEstado } from "../lib/useEstado";

export function Regras() {
  const { estado } = useEstado();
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
  const destino = estado.ferramenta ? FORMATOS[estado.ferramenta].nome : "a sua ferramenta";

  return (
    <main className="conteudo pagina">
      <div
        className="acoes"
        style={{ justifyContent: "space-between", alignItems: "flex-end", gap: 24 }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 12, flex: "999 1 480px" }}>
          <h1 className="titulo-pagina">As {requisitos.length} regras do seu app</h1>
          <p className="intro">
            Cada regra vem do OWASP ASVS, o padrão de requisitos de segurança para aplicações web,
            ou da LGPD. Na dúvida, mais cuidado: toda resposta "Não sei" manteve a regra.
          </p>
        </div>
        <Link href={linkPara("/entrega/", estado)} className="botao">
          Levar para {destino}
        </Link>
      </div>
      <p className="miudo">
        A verificação confere sozinha {automaticas} delas. As outras{" "}
        {requisitos.length - automaticas} você confere com o roteiro guiado, e algumas também passam
        por checagens automáticas que podem achar um problema, mas não bastam para dar a regra como
        cumprida.
      </p>

      {NIVEIS.map((nivel) => {
        const doNivel = requisitos.filter((r) => r.nivel === nivel.id);
        if (doNivel.length === 0) return null;
        return (
          <section key={nivel.id} className="secao-nivel" aria-labelledby={`nivel-${nivel.id}`}>
            <header>
              <h2 id={`nivel-${nivel.id}`} className="titulo-secao" style={{ fontSize: 26 }}>
                {nivel.nome}
              </h2>
              <span className={`etiqueta ${nivel.id}`}>{doNivel.length}</span>
              <p className="miudo" style={{ flexBasis: "100%" }}>
                {nivel.explicacao}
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
        <Link href={linkPara("/entrega/", estado)} className="botao">
          Levar para {destino}
        </Link>
        <Link href={linkPara("/resumo/", estado)} className="botao-secundario">
          Revisar as respostas
        </Link>
      </div>
    </main>
  );
}
