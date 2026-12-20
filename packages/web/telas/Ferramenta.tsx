"use client";

import type { Formato } from "@alinhavo/motor";
import Link from "next/link";
import { useSite } from "../lib/contexto";
import type { Banco } from "../lib/estado";
import { useEstado } from "../lib/useEstado";
import type { Textos } from "../textos/pt";

const ferramentas = (t: Textos["ferramenta"]) => [
  { id: "lovable" as Formato, nome: "Lovable", descricao: t.descricao.lovable },
  { id: "bolt" as Formato, nome: "Bolt", descricao: t.descricao.bolt },
  { id: "cursor" as Formato, nome: "Cursor", descricao: t.descricao.cursor },
  { id: "claude" as Formato, nome: "Claude Code", descricao: t.descricao.claude },
  { id: "agents" as Formato, nome: t.outroAgente, descricao: t.descricao.agents },
  { id: undefined, nome: t.naoEscolhi, descricao: t.noFinal },
];

const BANCOS: readonly Banco[] = ["supabase", "firebase", "nao_sei"];

export function Ferramenta() {
  const { t, rotas } = useSite();
  const { estado, mudar, link } = useEstado();
  if (!estado) return null;

  return (
    <main className="conteudo pagina" style={{ maxWidth: 880 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <h1 className="titulo-pagina">{t.ferramenta.titulo}</h1>
        <p className="intro">{t.ferramenta.intro}</p>
      </div>
      <fieldset className="escolhas">
        <legend className="so-leitor">{t.ferramenta.legenda}</legend>
        {ferramentas(t.ferramenta).map((f) => (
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
          <h2 style={{ fontSize: 22, fontWeight: 600 }}>{t.ferramenta.banco}</h2>
          <p style={{ color: "var(--texto-2)" }}>{t.ferramenta.bancoTexto}</p>
        </div>
        <fieldset className="abas">
          <legend className="so-leitor">{t.ferramenta.bancoLegenda}</legend>
          {BANCOS.map((b) => (
            <button
              key={b}
              type="button"
              className="aba"
              aria-pressed={estado.banco === b}
              onClick={() => mudar({ ...estado, banco: b })}
            >
              {{ supabase: "Supabase", firebase: "Firebase", nao_sei: t.geral.naoSei }[b]}
            </button>
          ))}
        </fieldset>
        {estado.banco === "firebase" && <p className="aviso">{t.ferramenta.firebase}</p>}
      </div>

      <div className="acoes">
        <Link href={rotas.inicio} className="botao-secundario">
          {t.geral.voltar}
        </Link>
        <a href={link("entrevista")} className="botao">
          {t.ferramenta.seguir}
        </a>
      </div>
    </main>
  );
}
