import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { carregarBase } from "../scripts/base.ts";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");

describe("base de regras", () => {
  const base = carregarBase(raiz);

  it("passa no esquema e nas referências cruzadas", () => {
    expect(base.requisitos.length).toBeGreaterThan(0);
  });

  it("todo requisito crítico tem um pedido de correção pronto", () => {
    for (const requisito of base.requisitos.filter((r) => r.nivel === "critico")) {
      expect(requisito.pedidoDeCorrecao.length, requisito.id).toBeGreaterThan(40);
    }
  });

  // Os ids foram conferidos no CSV oficial do ASVS 5.0.0. Aqui fica só o
  // formato, para pegar erro de digitação e citação de versão antiga (V4.x.x
  // do ASVS 4 tinha outro significado).
  it("cita o ASVS no formato da versão 5.0.0", () => {
    for (const requisito of base.requisitos) {
      for (const fonte of requisito.fontes.filter((f) => f.tipo === "asvs")) {
        expect(fonte.id, requisito.id).toMatch(/^V(1[0-7]|[1-9])\.\d+\.\d+$/);
      }
    }
  });

  it("todo requisito cita ao menos uma fonte do ASVS ou da LGPD", () => {
    for (const requisito of base.requisitos) {
      const temFontePrincipal = requisito.fontes.some(
        (f) => f.tipo === "asvs" || f.tipo === "lgpd",
      );
      expect(temFontePrincipal, requisito.id).toBe(true);
    }
  });
});
