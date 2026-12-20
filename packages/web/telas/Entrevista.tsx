"use client";

import { type Base, NAO_SEI } from "@alinhavo/motor";
import { useEffect, useRef, useState } from "react";
import { SemRespostas } from "../componentes/SemRespostas";
import { useSite } from "../lib/contexto";
import { BARBEARIA } from "../lib/exemplo";
import {
  contarPorNivel,
  NIVEIS,
  ondeParou,
  perguntasVisiveis,
  proximaPergunta,
  regrasQueJaValem,
  situacaoNaEntrevista,
} from "../lib/painel";
import { useEstado } from "../lib/useEstado";

const FIM = "fim";

/** A pergunta pedida pelo endereço (vinda do "Mudar" do resumo), se existir. */
function perguntaDoEndereco(base: Base): string | undefined {
  const p = /(?:^#|&)p=([\w-]+)/.exec(window.location.hash)?.[1];
  return p && base.perguntas.some((q) => q.id === p) ? p : undefined;
}

export function Entrevista() {
  const { base, t } = useSite();
  const { estado, mudar, link } = useEstado();
  const [atual, setAtual] = useState<string>();
  const [novas, setNovas] = useState<string[]>([]);
  // Quem veio do "Mudar" do resumo já respondeu o resto: depois da resposta,
  // a entrevista só passa pelas perguntas que ficaram sem resposta.
  const [doResumo, setDoResumo] = useState(false);
  const titulo = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (estado && atual === undefined) {
      const pedida = perguntaDoEndereco(base);
      setDoResumo(pedida !== undefined);
      setAtual(pedida ?? ondeParou(base, estado.respostas) ?? FIM);
    }
  }, [estado, atual, base]);

  // Leva o foco para a pergunta nova, para quem usa leitor de tela ou teclado.
  useEffect(() => {
    if (atual) titulo.current?.focus();
  }, [atual]);

  if (!estado || atual === undefined) return null;
  if (estado.erro) {
    return (
      <main className="conteudo pagina">
        <SemRespostas erro={estado.erro} />
      </main>
    );
  }

  const respostas = estado.respostas;
  const visiveis = perguntasVisiveis(base, respostas);
  const fim = atual === FIM;
  const indice = fim
    ? visiveis.length
    : Math.max(
        0,
        visiveis.findIndex((p) => p.id === atual),
      );
  const pergunta = fim ? undefined : visiveis[indice];
  const valem = regrasQueJaValem(base, respostas);
  const pendentes = base.requisitos.filter(
    (r) => situacaoNaEntrevista(base, r, respostas) === "pendente",
  ).length;

  const responder = (opcao: string) => {
    if (!pergunta) return;
    const novasRespostas = { ...respostas, [pergunta.id]: opcao };
    const antes = new Set(valem.map((r) => r.id));
    setNovas(
      regrasQueJaValem(base, novasRespostas)
        .map((r) => r.id)
        .filter((id) => !antes.has(id)),
    );
    mudar({ ...estado, respostas: novasRespostas });
    setAtual(
      (doResumo
        ? ondeParou(base, novasRespostas)
        : proximaPergunta(base, novasRespostas, pergunta.id)) ?? FIM,
    );
  };

  const voltar = () => {
    const alvo = visiveis[indice - 1];
    if (alvo) {
      setNovas([]);
      setAtual(alvo.id);
    }
  };

  return (
    <main className="conteudo pagina">
      <div className="progresso">
        <span className="miudo">
          {fim ? t.entrevista.todas : t.entrevista.pergunta(indice + 1, visiveis.length)}
        </span>
        <div className="pontos" aria-hidden="true">
          {visiveis.map((p, k) => (
            <span
              key={p.id}
              className={
                fim || (respostas[p.id] !== undefined && k !== indice)
                  ? "feito"
                  : k === indice
                    ? "atual"
                    : ""
              }
            />
          ))}
        </div>
      </div>

      <div className="colunas">
        <section className="principal">
          {pergunta ? (
            <div className="pergunta" style={{ display: "flex", flexDirection: "column", gap: 24 }}>
              <div>
                <h1 ref={titulo} tabIndex={-1}>
                  {pergunta.texto}
                </h1>
                {pergunta.ajuda && <p className="ajuda">{pergunta.ajuda}</p>}
              </div>
              <fieldset className="opcoes">
                <legend className="so-leitor">{pergunta.texto}</legend>
                {[...pergunta.opcoes, { id: NAO_SEI, texto: t.geral.naoSei }].map((opcao) => (
                  <button
                    key={opcao.id}
                    type="button"
                    aria-pressed={respostas[pergunta.id] === opcao.id}
                    className={`opcao${opcao.id === NAO_SEI ? " nao-sei" : ""}`}
                    onClick={() => responder(opcao.id)}
                  >
                    <span className="bolinha" aria-hidden="true" />
                    <span>{opcao.texto}</span>
                  </button>
                ))}
              </fieldset>
              <details className="porque">
                <summary>{t.entrevista.porque}</summary>
                <p>{pergunta.porque}</p>
              </details>
              <div className="acoes">
                {indice > 0 && (
                  <button type="button" className="botao-secundario" onClick={voltar}>
                    {t.geral.voltar}
                  </button>
                )}
                <span className="miudo">{t.entrevista.naDuvida}</span>
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <h1 ref={titulo} tabIndex={-1} className="titulo-pagina">
                {t.entrevista.pronto(valem.length)}
              </h1>
              <p className="intro">
                {t.entrevista.resumo(contarPorNivel(valem))} {t.entrevista.antes}
              </p>
              <div className="acoes">
                <a href={link("regras")} className="botao">
                  {t.geral.verRegras}
                </a>
                <a href={link("resumo")} className="botao-secundario">
                  {t.geral.revisar}
                </a>
              </div>
              <div className="acoes">
                <button
                  type="button"
                  className="botao-texto"
                  onClick={() => {
                    setNovas([]);
                    setAtual(visiveis.at(-1)?.id ?? FIM);
                  }}
                >
                  {t.entrevista.ultima}
                </button>
                <button
                  type="button"
                  className="botao-texto"
                  onClick={() => {
                    setNovas([]);
                    mudar({ ...estado, respostas: {}, marcacoes: {} });
                    setAtual(base.perguntas[0]?.id ?? FIM);
                  }}
                >
                  {t.entrevista.deNovo}
                </button>
              </div>
            </div>
          )}
          {Object.keys(respostas).length === 0 && (
            <div>
              <button
                type="button"
                className="botao-texto"
                onClick={() => {
                  mudar({ ...estado, respostas: BARBEARIA });
                  setAtual(FIM);
                }}
              >
                {t.entrevista.exemplo}
              </button>
            </div>
          )}
        </section>

        <aside className="lateral fixa cartao-alinhavo painel" aria-label={t.geral.regrasDoApp}>
          <div className="topo">
            <h2>{t.geral.regrasDoApp}</h2>
            <span className="miudo" aria-live="polite">
              {valem.length}
            </span>
          </div>
          {novas.length > 0 && (
            <p className="novas" aria-live="polite">
              {t.entrevista.novas(novas.length)}
            </p>
          )}
          {NIVEIS.map((nivel) => {
            const doNivel = valem.filter((r) => r.nivel === nivel);
            if (doNivel.length === 0) return null;
            return (
              <div key={nivel} className="grupo">
                <span className={`etiqueta ${nivel}`}>
                  {t.nivel[nivel].nome} ({doNivel.length})
                </span>
                {doNivel.map((r) => (
                  <div key={r.id} className={`regra${novas.includes(r.id) ? " nova" : ""}`}>
                    <span className="id-regra">{r.id}</span>
                    <span>{r.titulo}</span>
                  </div>
                ))}
              </div>
            );
          })}
          <p className="miudo">{t.entrevista.pendentes(pendentes)}</p>
        </aside>
      </div>
    </main>
  );
}
