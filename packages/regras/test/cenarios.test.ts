import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gerarRequisitos, NAO_SEI, type Respostas, validarRespostas } from "@alinhavo/motor";
import { describe, expect, it } from "vitest";
import { carregarBase } from "../scripts/base.ts";

const base = carregarBase(join(dirname(fileURLToPath(import.meta.url)), ".."));
const ids = (respostas: Respostas) => gerarRequisitos(base, respostas).map((r) => r.id);

// Os cinco apps fictícios usados para revisar as perguntas, um por arquétipo,
// com as respostas certas de cada um.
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

const loja: Respostas = {
  ...barbearia,
  forma_de_entrar: "social",
  dados_de_cada_um: "parte",
  pagamento: "plataforma",
  arquivos: "sim",
  texto_visivel: "sim",
  formulario_aberto: "sim",
};

const estoque: Respostas = {
  ...barbearia,
  publico: "equipe",
  dados_de_cada_um: "sim",
  texto_visivel: "sim",
  servicos_externos: "nao",
};

const clinica: Respostas = {
  publico: "clientes",
  contas: "nao",
  dados_pessoais: "sim",
  dados_sensiveis: "sim",
  pagamento: "nao",
  arquivos: "nao",
  texto_visivel: "nao",
  formulario_aberto: "sim",
  servicos_externos: "sim",
};

const SEMPRE = ["AC-03", "SEG-01", "GER-01", "GER-02", "GER-03"];
const LGPD = ["LGPD-01", "LGPD-02", "LGPD-03", "LGPD-04", "LGPD-05"];

describe("cenários", () => {
  it("as respostas dos cenários são válidas na base", () => {
    for (const respostas of [barbearia, loja, estoque, clinica]) {
      expect(() => validarRespostas(base, respostas)).not.toThrow();
    }
  });

  it("barbearia: acesso por dono, senha e LGPD, sem pagamento nem arquivos", () => {
    expect(ids(barbearia).sort()).toEqual(
      [
        ...SEMPRE,
        ...LGPD,
        "AC-01",
        "AC-02",
        "AC-04",
        "AC-05",
        "AUT-01",
        "AUT-02",
        "AUT-03",
        "AUT-06",
        "SEG-02",
        "SEG-03",
      ].sort(),
    );
  });

  it("loja: pagamento, arquivos, texto visível, formulário e login social", () => {
    const lista = ids(loja);
    for (const id of ["PAG-01", "PAG-02", "PAG-03", "ARQ-01", "TXT-01", "FORM-01", "AUT-05"]) {
      expect(lista, id).toContain(id);
    }
    for (const id of ["AUT-01", "AUT-04", "AC-07", "AC-08"]) expect(lista, id).not.toContain(id);
  });

  it("estoque: cadastro fechado e saída da equipe, sem acesso por dono", () => {
    const lista = ids(estoque);
    for (const id of ["AC-07", "AC-08", "AC-05", "TXT-01"]) expect(lista, id).toContain(id);
    for (const id of ["AC-01", "SEG-02", "PAG-01"]) expect(lista, id).not.toContain(id);
  });

  it("clínica: sem contas, mas com formulário aberto e dado de saúde", () => {
    expect(ids(clinica).sort()).toEqual(
      [...SEMPRE, ...LGPD, "LGPD-06", "FORM-01", "FORM-02", "FORM-03", "SEG-02", "SEG-03"].sort(),
    );
  });

  it("sem contas, nenhum requisito de login aparece, mesmo com respostas antigas guardadas", () => {
    const lista = ids({ ...clinica, forma_de_entrar: "senha", papeis: "sim" });
    expect(lista.filter((id) => id.startsWith("AUT-") || id === "AC-05")).toEqual([]);
  });

  it('tudo "Não sei" ativa todos os requisitos', () => {
    const tudoNaoSei = Object.fromEntries(base.perguntas.map((p) => [p.id, NAO_SEI]));
    expect(ids(tudoNaoSei)).toHaveLength(base.requisitos.length);
  });

  it("toda pergunta controla ao menos um requisito", () => {
    const usadas = new Set(base.requisitos.flatMap((r) => (r.quando ?? []).map((c) => c.pergunta)));
    const controlamOutras = new Set(
      base.perguntas.flatMap((p) => (p.quando ?? []).map((c) => c.pergunta)),
    );
    for (const pergunta of base.perguntas) {
      expect(usadas.has(pergunta.id) || controlamOutras.has(pergunta.id), pergunta.id).toBe(true);
    }
  });
});
