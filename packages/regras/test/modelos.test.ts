import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  decodificarRespostas,
  FORMATOS,
  type Formato,
  gerarEntrega,
  gerarRequisitos,
  NAO_SEI,
  type Respostas,
} from "@alinhavo/motor";
import { describe, expect, it } from "vitest";
import { carregarBase } from "../scripts/base.ts";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const base = carregarBase(raiz);
const formatos = Object.keys(FORMATOS) as Formato[];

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

// Uma página de divulgação sem contas e sem formulário.
const vitrine: Respostas = {
  publico: "clientes",
  contas: "nao",
  dados_pessoais: "nao",
  pagamento: "nao",
  arquivos: "nao",
  texto_visivel: "nao",
  formulario_aberto: "nao",
  servicos_externos: "nao",
};

const tudoNaoSei: Respostas = Object.fromEntries(base.perguntas.map((p) => [p.id, NAO_SEI]));

describe("modelos de entrega", () => {
  it("existe um modelo para cada formato", () => {
    for (const formato of formatos) expect(base.modelos?.[formato], formato).toBeDefined();
  });

  it("todo formato sai completo para os apps de exemplo", () => {
    for (const respostas of [barbearia, vitrine, tudoNaoSei]) {
      const ids = gerarRequisitos(base, respostas).map((r) => r.id);
      for (const formato of formatos) {
        const { texto } = gerarEntrega(base, respostas, formato);
        expect(texto, formato).not.toContain("{{");
        for (const id of ids) expect(texto, `${formato} ${id}`).toContain(`### ${id}.`);
        // Título colado no parágrafo anterior vira texto comum em alguns leitores de Markdown.
        const linhas = texto.split("\n");
        linhas.forEach((linha, i) => {
          if (linha.startsWith("#") && i > 0 && linhas[i - 1] !== "---") {
            expect(linhas[i - 1], `${formato}: ${linha}`).toBe("");
          }
        });
      }
    }
  });

  it("pede os testes de acesso marcados só quando há regra de acesso que depende das respostas", () => {
    const comContas = gerarEntrega(base, barbearia, "lovable").texto;
    expect(comContas).toContain("## Testes de acesso do banco");
    expect(comContas).toContain('"alinhavo: <tabela> negado"');
    expect(gerarEntrega(base, vitrine, "lovable").texto).not.toContain("Testes de acesso");
  });

  it("só fala do terminal para as ferramentas que têm um, com o código das respostas", () => {
    expect(gerarEntrega(base, barbearia, "lovable").texto).not.toContain("npx alinhavo");
    expect(gerarEntrega(base, barbearia, "bolt").texto).not.toContain("npx alinhavo");
    for (const formato of ["agents", "claude", "cursor", "skill"] as const) {
      const { texto } = gerarEntrega(base, barbearia, formato);
      const codigo = /npx alinhavo init (\S+)/.exec(texto)?.[1] ?? "";
      expect(decodificarRespostas(codigo).respostas, formato).toEqual(barbearia);
    }
  });

  it("o Cursor e a skill começam com o cabeçalho que cada um exige", () => {
    expect(gerarEntrega(base, barbearia, "cursor").texto).toMatch(
      /^---\ndescription: .+\nalwaysApply: true\n---\n/,
    );
    const skill = gerarEntrega(base, barbearia, "skill").texto;
    const nome = /^---\nname: (.+)\ndescription: (.+)\n---\n/.exec(skill);
    expect(nome?.[1]).toMatch(/^[a-z0-9-]{1,64}$/);
    expect(nome?.[2]?.length).toBeLessThanOrEqual(1024);
  });

  it("os modelos seguem as regras de escrita do projeto", () => {
    const pasta = join(raiz, "modelos");
    for (const arquivo of readdirSync(pasta)) {
      expect(readFileSync(join(pasta, arquivo), "utf8"), arquivo).not.toContain("—");
    }
  });
});
