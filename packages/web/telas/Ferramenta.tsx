"use client";

import type { Formato } from "@alinhavo/motor";
import Link from "next/link";
import type { Banco } from "../lib/estado";
import { linkPara, useEstado } from "../lib/useEstado";

const FERRAMENTAS: { id: Formato | undefined; nome: string; descricao: string }[] = [
  { id: "lovable", nome: "Lovable", descricao: "As regras vão para o Knowledge do projeto." },
  { id: "bolt", nome: "Bolt", descricao: "As regras vão para as instruções do projeto." },
  { id: "cursor", nome: "Cursor", descricao: "As regras vão para a pasta .cursor/rules." },
  { id: "claude", nome: "Claude Code", descricao: "As regras vão para o CLAUDE.md." },
  { id: "agents", nome: "Outro agente", descricao: "Qualquer ferramenta que leia o AGENTS.md." },
  { id: undefined, nome: "Ainda não escolhi", descricao: "Você escolhe o formato no final." },
];

const BANCOS: { id: Banco; nome: string }[] = [
  { id: "supabase", nome: "Supabase" },
  { id: "firebase", nome: "Firebase" },
  { id: "nao_sei", nome: "Não sei" },
];

export function Ferramenta() {
  const { estado, mudar } = useEstado();
  if (!estado) return null;

  return (
    <main className="conteudo pagina" style={{ maxWidth: 880 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <h1 className="titulo-pagina">Onde você está construindo o app?</h1>
        <p className="intro">
          Isso só muda o formato da entrega no final. As perguntas são as mesmas para todo mundo.
        </p>
      </div>
      <fieldset className="escolhas">
        <legend className="so-leitor">Ferramenta</legend>
        {FERRAMENTAS.map((f) => (
          <button
            key={f.nome}
            type="button"
            className="escolha"
            aria-pressed={estado.ferramenta === f.id}
            onClick={() => {
              const { ferramenta: _, ...resto } = estado;
              mudar(f.id ? { ...resto, ferramenta: f.id } : resto);
            }}
          >
            <strong>{f.nome}</strong>
            <span>{f.descricao}</span>
          </button>
        ))}
      </fieldset>

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <h2 style={{ fontSize: 22, fontWeight: 600 }}>E o banco de dados?</h2>
          <p style={{ color: "var(--texto-2)" }}>
            O Lovable e o Bolt costumam usar o Supabase. Se não souber, siga em frente: dá para
            mudar depois.
          </p>
        </div>
        <fieldset className="abas">
          <legend className="so-leitor">Banco de dados</legend>
          {BANCOS.map((b) => (
            <button
              key={b.id}
              type="button"
              className="aba"
              aria-pressed={estado.banco === b.id}
              onClick={() => mudar({ ...estado, banco: b.id })}
            >
              {b.nome}
            </button>
          ))}
        </fieldset>
        {estado.banco === "firebase" && (
          <p className="aviso">
            Com o Firebase, a verificação automática por enquanto confere as regras de acesso pelo
            texto delas. Os testes de acesso rodando no banco existem só para o Supabase.
          </p>
        )}
      </div>

      <div className="acoes">
        <Link href="/" className="botao-secundario">
          Voltar
        </Link>
        <Link href={linkPara("/entrevista/", estado)} className="botao">
          Ir para as perguntas
        </Link>
      </div>
    </main>
  );
}
