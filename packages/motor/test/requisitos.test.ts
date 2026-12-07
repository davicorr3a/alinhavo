import { describe, expect, it } from "vitest";
import {
  gerarRequisitos,
  perguntaVisivel,
  RespostaInvalida,
  validarRespostas,
} from "../src/requisitos.js";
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

describe("ramificação", () => {
  const comRamificacao: Base = {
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
        id: "forma",
        texto: "Como entram?",
        porque: "",
        quando: [{ pergunta: "contas", em: ["sim"] }],
        opcoes: [
          { id: "senha", texto: "Senha" },
          { id: "link", texto: "Link" },
        ],
      },
      {
        id: "recuperacao",
        texto: "Recuperam a senha pelo e-mail?",
        porque: "",
        quando: [{ pergunta: "forma", em: ["senha"] }],
        opcoes: [
          { id: "sim", texto: "Sim" },
          { id: "nao", texto: "Não" },
        ],
      },
    ],
    requisitos: [
      requisito({ id: "SEN-01", quando: [{ pergunta: "forma", em: ["senha"] }] }),
      requisito({ id: "REC-01", quando: [{ pergunta: "recuperacao", em: ["sim"] }] }),
    ],
  };

  it("pergunta escondida não ativa requisito, mesmo sem resposta", () => {
    expect(ids(gerarRequisitos(comRamificacao, { contas: "nao" }))).toEqual([]);
  });

  it("resposta guardada de uma pergunta que ficou escondida não conta", () => {
    expect(
      ids(gerarRequisitos(comRamificacao, { contas: "nao", forma: "senha", recuperacao: "sim" })),
    ).toEqual([]);
  });

  it("esconde em cascata", () => {
    expect(perguntaVisivel(comRamificacao, "recuperacao", { contas: "nao" })).toBe(false);
    expect(perguntaVisivel(comRamificacao, "recuperacao", { contas: "sim", forma: "link" })).toBe(
      false,
    );
  });

  it("Não sei na pergunta de cima mostra a de baixo e ativa os requisitos", () => {
    expect(perguntaVisivel(comRamificacao, "forma", { contas: "nao_sei" })).toBe(true);
    expect(ids(gerarRequisitos(comRamificacao, { contas: "nao_sei" }))).toEqual([
      "REC-01",
      "SEN-01",
    ]);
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
