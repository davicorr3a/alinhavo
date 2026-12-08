import { createRequire } from "node:module";
import { type Base, gerarRequisitos, type Respostas } from "@alinhavo/motor";
import { describe, expect, it } from "vitest";
import type { Conferencia, Situacao } from "../src/conferencia.js";
import { gerarRelatorio } from "../src/relatorio.js";

const base = createRequire(import.meta.url)("@alinhavo/regras/base.json") as Base;

const barbearia: Respostas = {
  publico: "clientes",
  contas: "sim",
  forma_de_entrar: "senha",
  dados_de_cada_um: "nao",
  papeis: "sim",
  outros_negocios: "nao",
  dados_pessoais: "sim",
  dados_sensiveis: "nao",
  pagamento: "nao",
  arquivos: "nao",
  texto_visivel: "nao",
  formulario_aberto: "nao",
  servicos_externos: "sim",
};

const SITUACAO: Record<string, Situacao> = {
  "AC-01": "não conferido",
  "AC-02": "não conferido",
  "AC-03": "falhou",
  "SEG-01": "conferido",
};

function conferencia(extra: Partial<Conferencia> = {}): Conferencia {
  return {
    situacoes: gerarRequisitos(base, barbearia).map((requisito) => ({
      requisito,
      situacao: SITUACAO[requisito.id] ?? "a conferir",
    })),
    problemasNoCodigo: [],
    problemasDeAcesso: [],
    ...extra,
  };
}

const data = new Date(2026, 11, 8);

describe("relatório", () => {
  it("diz quando foi a verificação, com qual base, e conta as situações", () => {
    const texto = gerarRelatorio(base, barbearia, conferencia(), data);
    expect(texto).toContain(
      `Última verificação em 8 de dezembro de 2026, com a base de regras ${base.versao}.`,
    );
    expect(texto).toContain("| Conferido | 1 |");
    expect(texto).toContain("| Falhou | 1 |");
    expect(texto).toContain("| Não conferido | 2 |");
    expect(texto).toContain("| A conferir | 16 |");
  });

  it("lista todos os requisitos do app com a situação de cada um", () => {
    const texto = gerarRelatorio(base, barbearia, conferencia(), data);
    for (const r of gerarRequisitos(base, barbearia)) {
      expect(texto).toMatch(
        new RegExp(`\\| ${r.id}\\. .+ \\| ${SITUACAO[r.id] ?? "a conferir"} \\|`),
      );
    }
  });

  it("mostra onde falhou e o pedido de correção, agrupado por requisito", () => {
    const texto = gerarRelatorio(
      base,
      barbearia,
      conferencia({
        problemasNoCodigo: [
          {
            requisito: "AC-03",
            arquivo: "supabase/migrations/1_inicio.sql",
            linha: 3,
            mensagem: 'A tabela "agendamentos" é criada sem Row Level Security.',
            pedidoDeCorrecao: "Ligue a Row Level Security.",
          },
        ],
        problemasDeAcesso: [
          { mensagem: "Nenhum teste marcado.", pedidoDeCorrecao: "Escreva os testes.\nRode tudo." },
        ],
      }),
      data,
    );
    expect(texto).toContain("## O que falhou");
    expect(texto).toContain(
      "### AC-03. Toda tabela do banco tem regra de acesso ligada\n\nNo arquivo `supabase/migrations/1_inicio.sql`, linha 3. A tabela",
    );
    expect(texto).toContain("> Ligue a Row Level Security.");
    expect(texto).toContain(
      "### Testes de acesso do banco\n\nNenhum teste marcado.\n\n> Escreva os testes.\n> Rode tudo.",
    );
  });

  it("sem problemas, não tem a seção do que falhou", () => {
    expect(gerarRelatorio(base, barbearia, conferencia(), data)).not.toContain("## O que falhou");
  });

  it("diz como conferir o que falta e por que os testes de acesso não rodaram", () => {
    const texto = gerarRelatorio(
      base,
      barbearia,
      conferencia({ acessoNaoConferido: "O banco local não está no ar." }),
      data,
    );
    const falta = texto.slice(texto.indexOf("## O que falta conferir"));
    expect(falta).toContain(
      "Os testes de acesso do banco não rodaram. O banco local não está no ar.",
    );
    expect(falta).toContain("### AC-01.");
    expect(falta).toContain("Como conferir:");
    expect(falta).not.toContain("### SEG-01.");
    expect(falta).not.toContain("### AC-03.");
  });

  it("traz as respostas da entrevista e nunca diz que o app está seguro", () => {
    const texto = gerarRelatorio(base, barbearia, conferencia(), data);
    expect(texto).toContain("## Respostas da entrevista\n\n- Quem vai usar o app");
    expect(texto).toContain("Como as pessoas entram? Com e-mail e senha que a pessoa cria.");
    expect(texto.match(/seguro/g)).toEqual(["seguro"]);
    expect(texto).toContain("Ele não diz que o app está seguro");
    expect(texto).not.toContain("—");
  });
});
