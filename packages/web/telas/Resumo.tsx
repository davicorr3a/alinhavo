"use client";

import { descreverRespostas, gerarRequisitos } from "@alinhavo/motor";
import { BotaoCopiar } from "../componentes/BotaoCopiar";
import { SemRespostas } from "../componentes/SemRespostas";
import { useSite } from "../lib/contexto";
import { contarPorNivel, NIVEIS, perguntasVisiveis } from "../lib/painel";
import { useEstado } from "../lib/useEstado";

export function Resumo() {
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

  const respostas = estado.respostas;
  const descricoes = descreverRespostas(base, respostas);
  const visiveis = perguntasVisiveis(base, respostas);
  const requisitos = gerarRequisitos(base, respostas);
  const porNivel = contarPorNivel(requisitos);
  const endereco = `${window.location.origin}${link("resumo")}`;

  return (
    <main className="conteudo pagina">
      <div className="colunas">
        <section className="principal">
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <h1 className="titulo-pagina">{t.resumo.titulo}</h1>
            <p className="intro">{t.resumo.intro}</p>
          </div>
          <div>
            {visiveis.map((pergunta, i) => (
              <div key={pergunta.id} className="linha-resposta">
                <p style={{ color: "var(--texto-2)" }}>{pergunta.texto}</p>
                <a href={link("entrevista", `p=${pergunta.id}`)}>{t.resumo.mudar}</a>
                <p className="resposta">{descricoes[i]?.resposta}</p>
              </div>
            ))}
          </div>
        </section>
        <aside className="lateral fixa">
          <div className="cartao-alinhavo">
            <span className="numero-grande">{requisitos.length}</span>
            <span>{t.resumo.regras}</span>
            <div className="acoes" style={{ gap: 8 }}>
              {NIVEIS.map((nivel) => (
                <span key={nivel} className={`etiqueta ${nivel}`}>
                  {t.resumo.porNivel(nivel, porNivel[nivel])}
                </span>
              ))}
            </div>
            <a href={link("regras")} className="botao">
              {t.geral.verRegras}
            </a>
          </div>
          <div className="cartao">
            <h2 style={{ fontSize: 20, fontWeight: 600 }}>{t.resumo.guarde}</h2>
            <p style={{ color: "var(--texto-2)" }}>{t.resumo.guardeTexto}</p>
            <p className="comando">{endereco}</p>
            <div className="acoes">
              <BotaoCopiar texto={endereco} rotulo={t.resumo.copiar} />
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
