import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { codificarRespostas, decodificarRespostas } from "../src/codificacao.js";
import { arquivoDaEntrega, descreverRespostas, gerarEntrega } from "../src/entrega.js";
import { validarRespostas } from "../src/requisitos.js";
import type { Base } from "../src/tipos.js";

const base: Base = {
  versao: "2026.12",
  idioma: "en",
  perguntas: [
    {
      id: "contas",
      texto: "Do people sign in?",
      porque: "",
      opcoes: [
        { id: "sim", texto: "Yes" },
        { id: "nao", texto: "No" },
      ],
    },
  ],
  requisitos: [
    {
      id: "AC-01",
      titulo: "Own records only",
      porque: "",
      nivel: "critico",
      fontes: [],
      verificacao: { camada: "testes-de-acesso", como: "" },
      pedidoDeCorrecao: "Fix it.",
      revisadoEm: "2026-12-20",
    },
  ],
  modelos: { corpo: "{{perfil}}\n\n{{regras}}\n{{codigo}}", skill: "{{corpo}}" },
};

describe("idioma", () => {
  it("o código em português é o mesmo de antes de existir o idioma", () => {
    const codigo = codificarRespostas("2026.12", { contas: "sim" });
    expect(codigo).toBe("eyJ2IjoiMjAyNi4xMiIsInIiOnsiY29udGFzIjoic2ltIn19");
    expect(codificarRespostas("2026.12", { contas: "sim" }, "pt")).toBe(codigo);
    expect(decodificarRespostas(codigo).idioma).toBeUndefined();
  });

  it("o idioma viaja no código sem mexer nas respostas", () => {
    fc.assert(
      fc.property(fc.dictionary(fc.string(), fc.string()), (respostas) => {
        expect(decodificarRespostas(codificarRespostas("v", respostas, "en"))).toEqual({
          versao: "v",
          respostas,
          idioma: "en",
        });
      }),
    );
  });

  it("ignora um idioma que não conhece", () => {
    const codigo = btoa(JSON.stringify({ v: "1", r: {}, l: "xx" })).replace(/=+$/, "");
    expect(decodificarRespostas(codigo)).toEqual({ versao: "1", respostas: {} });
  });

  it("os erros saem na língua pedida", () => {
    expect(() => decodificarRespostas("???", "en")).toThrow("The answers code is incomplete");
    expect(() => validarRespostas(base, { cor: "azul" })).toThrow('Question "cor" doesn\'t exist');
    expect(() => validarRespostas(base, { contas: "talvez" })).toThrow("isn't an option");
  });

  it("a entrega em inglês traz títulos, respostas, arquivo e código em inglês", () => {
    const { texto, arquivo } = gerarEntrega(base, { contas: "nao_sei" }, "skill");
    expect(arquivo).toBe(".claude/skills/security-rules/SKILL.md");
    expect(texto).toContain("- Do people sign in? I'm not sure.");
    expect(texto).toContain("## Critical rules");
    expect(decodificarRespostas(texto.trim().split("\n").at(-1) ?? "").idioma).toBe("en");
    expect(descreverRespostas(base, {})[0]?.resposta).toBe("Not answered.");
  });

  it("só a skill muda de caminho com o idioma", () => {
    expect(arquivoDaEntrega("skill")).toBe(".claude/skills/regras-de-seguranca/SKILL.md");
    expect(arquivoDaEntrega("claude", "en")).toBe("CLAUDE.md");
    expect(arquivoDaEntrega("lovable", "en")).toBeUndefined();
  });
});
