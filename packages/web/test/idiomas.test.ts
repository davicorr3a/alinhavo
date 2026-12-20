import { codificarRespostas } from "@alinhavo/motor";
import { Children, isValidElement, type ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { site as ingles } from "../idiomas/en";
import { site as portugues } from "../idiomas/pt";
import { escreverEstado, lerEstado } from "../lib/estado";
import { ROTAS } from "../lib/site";
import { en } from "../textos/en";
import { pt } from "../textos/pt";

// Palavras que só existem em português, para achar texto que ficou sem traduzir.
const PORTUGUES =
  /[ãõçáéíóúâêôà]|\b(?:de|da|das|dos|que|para|uma|não|você|ou|foi|seu|sua|rode|arquivo|tabela)\b/i;

/** Só o texto de um trecho com marcação. */
function semMarcacao(no: ReactNode): string {
  return Children.toArray(no)
    .map((filho) =>
      isValidElement<{ children?: ReactNode }>(filho)
        ? semMarcacao(filho.props.children)
        : String(filho),
    )
    .join("");
}

/** Cada texto do dicionário, com as funções chamadas. */
function textos(valor: unknown, caminho: string): [string, string][] {
  if (typeof valor === "string") return [[caminho, valor]];
  if (typeof valor === "function") {
    if (caminho.endsWith("entrega.passos")) {
      return ["lovable", "bolt", "claude"].flatMap((f) => textos(valor(f, "X.md"), caminho));
    }
    if (caminho.endsWith("resumo.porNivel")) return textos(valor("critico", 2), caminho);
    if (caminho.endsWith("entrevista.resumo")) {
      return textos(valor({ critico: 1, importante: 2, basico: 3 }), caminho);
    }
    return [1, 2].flatMap((n) => textos(valor(n, n + 1), caminho));
  }
  if (isValidElement(valor)) return [[caminho, semMarcacao(valor)]];
  return Object.entries(valor as object).flatMap(([k, v]) => textos(v, `${caminho}.${k}`));
}

describe("site em inglês", () => {
  it("não tem português sobrando, fora o nome do Alinhavo", () => {
    expect(textos(en, "en").filter(([, texto]) => PORTUGUES.test(texto))).toEqual([]);
    // Confere que a busca acha português onde ele existe.
    expect(textos(pt, "pt").filter(([, t]) => PORTUGUES.test(t)).length).toBeGreaterThan(60);
  });

  it("tem todos os textos preenchidos, nas duas línguas", () => {
    const vazios = [...textos(pt, "pt"), ...textos(en, "en")].filter(([, t]) => t.trim() === "");
    expect(vazios).toEqual([]);
  });

  it("nunca promete que o app está seguro", () => {
    const promessas = textos(en, "en").filter(
      ([, texto]) =>
        /\b(?:is|are) (?:secure|safe)\b/i.test(texto) && !/doesn't say|never says/.test(texto),
    );
    expect(promessas).toEqual([]);
  });

  it("lê as respostas do endereço da outra língua", () => {
    const estado = { respostas: { contas: "sim" }, marcacoes: {} };
    const fragmento = escreverEstado(estado, portugues.base);
    expect(escreverEstado(estado, ingles.base)).toBe(fragmento);
    expect(lerEstado(fragmento, ingles)).toEqual(estado);
  });

  it("explica em inglês por que não leu as respostas", () => {
    const antigo = codificarRespostas("2000.01", { contas: "sim" });
    for (const fragmento of [`#r=${antigo}`, "#r=@@@"]) {
      const { erro } = lerEstado(fragmento, ingles);
      expect(erro).toBeTruthy();
      expect(erro).not.toMatch(PORTUGUES);
    }
  });

  it("não repete nenhum endereço, e os do português continuam na raiz", () => {
    const enderecos = Object.values(ROTAS).flatMap((rotas) => Object.values(rotas));
    expect(new Set(enderecos).size).toBe(enderecos.length);
    expect(Object.values(ROTAS.en).every((r) => r.startsWith("/en/"))).toBe(true);
    expect(Object.values(ROTAS.pt).some((r) => r.startsWith("/en/"))).toBe(false);
  });
});
