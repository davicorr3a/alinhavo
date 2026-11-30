import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { codificarRespostas, decodificarRespostas } from "../src/codificacao.js";

describe("codificação das respostas", () => {
  it("volta exatamente ao que entrou, inclusive com acentos", () => {
    fc.assert(
      fc.property(fc.string(), fc.dictionary(fc.string(), fc.string()), (versao, respostas) => {
        expect(decodificarRespostas(codificarRespostas(versao, respostas))).toEqual({
          versao,
          respostas,
        });
      }),
    );
  });

  it("gera um código seguro para URL", () => {
    const codigo = codificarRespostas("2026.11", {
      tipo: "agendamento",
      observacao: "não sei??//",
    });
    expect(codigo).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it("recusa código alterado", () => {
    expect(() => decodificarRespostas("isso-nao-e-um-codigo")).toThrow();
  });
});
