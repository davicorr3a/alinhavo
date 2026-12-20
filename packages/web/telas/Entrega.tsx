"use client";

import { codificarRespostas, type Formato, gerarEntrega, gerarRequisitos } from "@alinhavo/motor";
import { BotaoBaixar, BotaoCopiar } from "../componentes/BotaoCopiar";
import { SemRespostas } from "../componentes/SemRespostas";
import { useSite } from "../lib/contexto";
import { useEstado } from "../lib/useEstado";

const ORDEM: Formato[] = ["lovable", "bolt", "cursor", "claude", "agents", "skill"];

const NOME_DA_ABA: Record<Formato, string> = {
  lovable: "Lovable",
  bolt: "Bolt",
  cursor: "Cursor",
  claude: "Claude Code",
  agents: "AGENTS.md",
  skill: "Skill (SKILL.md)",
};

export function Entrega() {
  const { idioma, base, t } = useSite();
  const { estado, mudar, link } = useEstado();
  if (!estado) return null;
  if (estado.erro || Object.keys(estado.respostas).length === 0) {
    return (
      <main className="conteudo pagina">
        <SemRespostas erro={estado.erro} />
      </main>
    );
  }

  const formato = estado.ferramenta ?? "lovable";
  const entrega = gerarEntrega(base, estado.respostas, formato);
  const total = gerarRequisitos(base, estado.respostas).length;
  const codigo = codificarRespostas(base.versao, estado.respostas, idioma);
  const comando = `npx alinhavo init ${codigo}${entrega.arquivo ? ` ${t.entrega.opcaoDoFormato} ${formato}` : ""}`;
  const nomeDoArquivo = entrega.arquivo?.split("/").at(-1) ?? t.entrega.arquivoParaBaixar(formato);

  return (
    <main className="conteudo pagina">
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <h1 className="titulo-pagina">{t.entrega.titulo(NOME_DA_ABA[formato])}</h1>
        <p className="intro">{t.entrega.intro}</p>
      </div>
      <fieldset className="abas">
        <legend className="so-leitor">{t.entrega.legenda}</legend>
        {ORDEM.map((f) => (
          <button
            key={f}
            type="button"
            className="aba"
            aria-pressed={f === formato}
            onClick={() => mudar({ ...estado, ferramenta: f })}
          >
            {NOME_DA_ABA[f]}
          </button>
        ))}
      </fieldset>

      <div className="colunas">
        <section className="principal">
          <ol
            style={{
              margin: 0,
              paddingLeft: 22,
              display: "flex",
              flexDirection: "column",
              gap: 8,
              fontSize: 17,
            }}
          >
            {t.entrega.passos(formato, entrega.arquivo).map((passo, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a lista é fixa para cada formato
              <li key={i}>{passo}</li>
            ))}
          </ol>
          {entrega.arquivo && (
            <div className="linha-comando">
              <p className="comando">{comando}</p>
              <BotaoCopiar texto={comando} rotulo={t.entrega.copiarComando} classe="botao" />
            </div>
          )}
          <div className="bloco-texto">
            <div className="barra">
              <span>{t.entrega.barra(entrega.arquivo ?? t.entrega.textoParaColar, total)}</span>
              <div className="acoes" style={{ gap: 8 }}>
                <BotaoBaixar texto={entrega.texto} arquivo={nomeDoArquivo} />
                <BotaoCopiar texto={entrega.texto} rotulo={t.entrega.copiarTexto} classe="botao" />
              </div>
            </div>
            <pre>{entrega.texto}</pre>
          </div>
        </section>
        <aside className="lateral fixa">
          <div className="cartao">
            <h2 style={{ fontSize: 20, fontWeight: 600 }}>{t.entrega.depois}</h2>
            <p style={{ color: "var(--texto-2)" }}>
              {entrega.arquivo ? t.entrega.mesmoComando : t.entrega.outroComando}
            </p>
            {!entrega.arquivo && <p className="comando">{comando}</p>}
            <div className="acoes">
              {!entrega.arquivo && <BotaoCopiar texto={comando} rotulo={t.entrega.copiarComando} />}
              <a href={link("conferir")}>{t.entrega.comoFunciona}</a>
            </div>
          </div>
          <div className="cartao">
            <h2 style={{ fontSize: 20, fontWeight: 600 }}>{t.entrega.jaExiste}</h2>
            <p style={{ color: "var(--texto-2)" }}>{t.entrega.jaExisteTexto}</p>
          </div>
          <div className="cartao">
            <h2 style={{ fontSize: 20, fontWeight: 600 }}>{t.entrega.construido}</h2>
            <p style={{ color: "var(--texto-2)" }}>{t.entrega.construidoTexto}</p>
            <a href={link("roteiro")} className="botao-secundario">
              {t.geral.abrirRoteiro}
            </a>
          </div>
        </aside>
      </div>
    </main>
  );
}
