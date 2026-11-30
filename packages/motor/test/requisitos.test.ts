import { describe, expect, it } from "vitest";
import { gerarRequisitos, RespostaInvalida, validarRespostas } from "../src/requisitos.js";
import type { Base, Requisito } from "../src/tipos.js";

function requisito(parcial: Partial<Requisito> & Pick<Requisito, "id">): Requisito {
  return {
    titulo: parcial.id,
    porque: "",
    nivel: "importante",
    fontes: [],
    verificacao: { camada: "guiada", como: "" },
    pedidoDeCorrecao: "",
    revisadoEm: "2026-11-27",
    ...parcial,
  };
}

const base: Base = {
  versao: "teste",
  perguntas: [
    {
      id: "contas",
      texto: "As pessoas criam conta?",
      porque: "",
      opcoes: [
        { id: "sim", texto: "Sim" },
        { id: "nao", texto: "Não" },
      ],
    },
    {
      id: "pagamento",
      texto: "O app recebe pagamento?",
      porque: "",
      opcoes: [
        { id: "sim", texto: "Sim" },
        { id: "nao", texto: "Não" },
      ],
    },
  ],
  requisitos: [
    requisito({ id: "BASE-01", nivel: "basico" }),
    requisito({ id: "AC-01", nivel: "critico", quando: [{ pergunta: "contas", em: ["sim"] }] }),
    requisito({
      id: "PG-01",
      quando: [
        { pergunta: "contas", em: ["sim"] },
        { pergunta: "pagamento", em: ["sim"] },
      ],
    }),
  ],
};

const ids = (lista: Requisito[]) => lista.map((r) => r.id);

describe("gerarRequisitos", () => {
  it("inclui só os requisitos sem condição quando nada se aplica", () => {
    expect(ids(gerarRequisitos(base, { contas: "nao", pagamento: "nao" }))).toEqual(["BASE-01"]);
  });

  it("exige todas as condições de um requisito", () => {
    expect(ids(gerarRequisitos(base, { contas: "sim", pagamento: "nao" }))).toEqual([
      "AC-01",
      "BASE-01",
    ]);
  });

  it("ordena por nível e depois por id", () => {
    expect(ids(gerarRequisitos(base, { contas: "sim", pagamento: "sim" }))).toEqual([
      "AC-01",
      "PG-01",
      "BASE-01",
    ]);
  });

  it("trata pergunta sem resposta como Não sei", () => {
    expect(gerarRequisitos(base, {})).toEqual(
      gerarRequisitos(base, { contas: "nao_sei", pagamento: "nao_sei" }),
    );
  });
});

describe("validarRespostas", () => {
  it("aceita opções conhecidas e Não sei", () => {
    expect(() => validarRespostas(base, { contas: "sim", pagamento: "nao_sei" })).not.toThrow();
  });

  it("recusa pergunta desconhecida", () => {
    expect(() => validarRespostas(base, { cor: "azul" })).toThrow(RespostaInvalida);
  });

  it("recusa opção desconhecida", () => {
    expect(() => validarRespostas(base, { contas: "talvez" })).toThrow(RespostaInvalida);
  });
});
