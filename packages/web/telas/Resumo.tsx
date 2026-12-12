"use client";

import { descreverRespostas, gerarRequisitos } from "@alinhavo/motor";
import Link from "next/link";
import { BotaoCopiar } from "../componentes/BotaoCopiar";
import { SemRespostas } from "../componentes/SemRespostas";
import { base } from "../lib/base";
import { contarPorNivel, perguntasVisiveis } from "../lib/painel";
import { linkPara, useEstado } from "../lib/useEstado";

export function Resumo() {
  const { estado } = useEstado();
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
  const endereco = `${window.location.origin}${linkPara("/resumo/", estado)}`;

  return (
    <main className="conteudo pagina">
      <div className="colunas">
        <section className="principal">
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <h1 className="titulo-pagina">Confira suas respostas</h1>
            <p className="intro">
              Mudar uma resposta pode tirar ou trazer regras. As outras respostas ficam como estão.
            </p>
          </div>
          <div>
            {visiveis.map((pergunta, i) => (
              <div key={pergunta.id} className="linha-resposta">
                <p style={{ color: "var(--texto-2)" }}>{pergunta.texto}</p>
                <Link href={linkPara("/entrevista/", estado, `p=${pergunta.id}`)}>Mudar</Link>
                <p className="resposta">{descricoes[i]?.resposta}</p>
              </div>
            ))}
          </div>
        </section>
        <aside className="lateral fixa">
          <div className="cartao-alinhavo">
            <span className="numero-grande">{requisitos.length}</span>
            <span>regras para o seu app</span>
            <div className="acoes" style={{ gap: 8 }}>
              <span className="etiqueta critico">{porNivel.critico} críticas</span>
              <span className="etiqueta importante">{porNivel.importante} importantes</span>
              <span className="etiqueta basico">{porNivel.basico} básicas</span>
            </div>
            <Link href={linkPara("/regras/", estado)} className="botao">
              Ver as regras
            </Link>
          </div>
          <div className="cartao">
            <h2 style={{ fontSize: 20, fontWeight: 600 }}>Guarde este link</h2>
            <p style={{ color: "var(--texto-2)" }}>
              O endereço desta página tem as suas respostas e mais nada. Salve para voltar depois ou
              mande para quem vai construir o app com você.
            </p>
            <p className="comando">{endereco}</p>
            <div className="acoes">
              <BotaoCopiar texto={endereco} rotulo="Copiar link" />
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
