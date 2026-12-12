"use client";

import { dependeDeConferenciaManual, gerarRequisitos } from "@alinhavo/motor";
import Link from "next/link";
import { BotaoCopiar } from "../componentes/BotaoCopiar";
import { EtiquetaDeNivel } from "../componentes/Regra";
import { SemRespostas } from "../componentes/SemRespostas";
import { base } from "../lib/base";
import type { Marcacao } from "../lib/estado";
import { linkPara, useEstado } from "../lib/useEstado";

export function Roteiro() {
  const { estado, mudar } = useEstado();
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
        <h1 className="titulo-pagina">Roteiro guiado</h1>
        <p className="intro">
          Estas regras dependem de olhar a configuração ou usar o app. Para cada uma, o roteiro diz
          o que olhar. Se faltar alguma coisa, marque "Falta fazer" e cole o pedido na sua
          ferramenta. Suas marcações ficam só no endereço desta página.
        </p>
      </div>

      <div className="progresso">
        <div className="acoes" style={{ justifyContent: "space-between" }}>
          <span className="miudo" aria-live="polite">
            {marcados} de {itens.length} respondidas
          </span>
          {faltando > 0 && (
            <span className="miudo">
              {faltando === 1 ? "1 falta fazer" : `${faltando} faltam fazer`}
            </span>
          )}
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
                  O que olhar
                </span>
                <p>{r.verificacao.como}</p>
              </div>
              <fieldset className="acoes">
                <legend className="so-leitor">Situação de {r.id}</legend>
                <button
                  type="button"
                  className="aba"
                  aria-pressed={marcacao === "conferido"}
                  onClick={() => marcar(r.id, "conferido")}
                >
                  Conferi
                </button>
                <button
                  type="button"
                  className="aba"
                  aria-pressed={marcacao === "falta"}
                  onClick={() => marcar(r.id, "falta")}
                >
                  Falta fazer
                </button>
              </fieldset>
              {marcacao === "falta" && (
                <div className="bloco-texto">
                  <div className="barra">
                    <span>Pedido para colar na IA</span>
                    <BotaoCopiar texto={r.pedidoDeCorrecao} rotulo="Copiar pedido" />
                  </div>
                  <pre style={{ fontFamily: "inherit", fontSize: 15 }}>{r.pedidoDeCorrecao}</pre>
                </div>
              )}
            </article>
          );
        })}
      </div>

      <p className="miudo">
        As regras que a verificação automática confere sozinha não entram aqui. Elas aparecem no
        resultado do terminal ou da GitHub Action. No terminal, o mesmo roteiro roda com{" "}
        <code className="mono">npx alinhavo roteiro</code> e guarda as marcações no seguranca.json.
      </p>
      <div className="acoes">
        <Link href={linkPara("/regras/", estado)} className="botao-secundario">
          Voltar às regras
        </Link>
      </div>
    </main>
  );
}
