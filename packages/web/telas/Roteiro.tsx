"use client";

import { dependeDeConferenciaManual, gerarRequisitos } from "@alinhavo/motor";
import { BotaoCopiar } from "../componentes/BotaoCopiar";
import { EtiquetaDeNivel } from "../componentes/Regra";
import { SemRespostas } from "../componentes/SemRespostas";
import { useSite } from "../lib/contexto";
import type { Marcacao } from "../lib/estado";
import { useEstado } from "../lib/useEstado";

export function Roteiro() {
  const { base, t } = useSite();
  const { estado, mudar, link } = useEstado();
  if (!estado) return null;
  if (estado.erro || Object.keys(estado.respostas).length === 0) {
    return (
      <main className="conteudo pagina">
        <SemRespostas erro={estado.erro} />
      </main>
    );
  }

  const itens = gerarRequisitos(base, estado.respostas).filter((r) =>
    dependeDeConferenciaManual(r.id),
  );
  const marcados = itens.filter((r) => estado.marcacoes[r.id]).length;
  const faltando = itens.filter((r) => estado.marcacoes[r.id] === "falta").length;

  const marcar = (id: string, marcacao: Marcacao) => {
    const marcacoes = { ...estado.marcacoes };
    if (marcacoes[id] === marcacao) delete marcacoes[id];
    else marcacoes[id] = marcacao;
    mudar({ ...estado, marcacoes });
  };

  return (
    <main className="conteudo pagina" style={{ maxWidth: 880 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <h1 className="titulo-pagina">{t.roteiro.titulo}</h1>
        <p className="intro">{t.roteiro.intro}</p>
      </div>

      <div className="progresso">
        <div className="acoes" style={{ justifyContent: "space-between" }}>
          <span className="miudo" aria-live="polite">
            {t.roteiro.respondidas(marcados, itens.length)}
          </span>
          {faltando > 0 && <span className="miudo">{t.roteiro.faltando(faltando)}</span>}
        </div>
        <div className="pontos" aria-hidden="true">
          {itens.map((r) => (
            <span key={r.id} className={estado.marcacoes[r.id] ? "feito" : ""} />
          ))}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {itens.map((r) => {
          const marcacao = estado.marcacoes[r.id];
          return (
            <article key={r.id} className="cartao cartao-regra">
              <header>
                <span className="id-regra">{r.id}</span>
                <EtiquetaDeNivel requisito={r} />
              </header>
              <h2 style={{ fontSize: 20, fontWeight: 600, lineHeight: 1.3 }}>{r.titulo}</h2>
              <div>
                <span className="miudo" style={{ fontWeight: 600 }}>
                  {t.roteiro.oQueOlhar}
                </span>
                <p>{r.verificacao.como}</p>
              </div>
              <fieldset className="acoes">
                <legend className="so-leitor">{t.roteiro.situacao(r.id)}</legend>
                <button
                  type="button"
                  className="aba"
                  aria-pressed={marcacao === "conferido"}
                  onClick={() => marcar(r.id, "conferido")}
                >
                  {t.roteiro.conferi}
                </button>
                <button
                  type="button"
                  className="aba"
                  aria-pressed={marcacao === "falta"}
                  onClick={() => marcar(r.id, "falta")}
                >
                  {t.roteiro.falta}
                </button>
              </fieldset>
              {marcacao === "falta" && (
                <div className="bloco-texto">
                  <div className="barra">
                    <span>{t.roteiro.pedido}</span>
                    <BotaoCopiar texto={r.pedidoDeCorrecao} rotulo={t.roteiro.copiarPedido} />
                  </div>
                  <pre style={{ fontFamily: "inherit", fontSize: 15 }}>{r.pedidoDeCorrecao}</pre>
                </div>
              )}
            </article>
          );
        })}
      </div>

      <p className="miudo">{t.roteiro.noTerminal}</p>
      <div className="acoes">
        <a href={link("regras")} className="botao-secundario">
          {t.roteiro.voltar}
        </a>
      </div>
    </main>
  );
}
