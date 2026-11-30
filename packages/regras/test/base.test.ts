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

  it("todo requisito cita ao menos uma fonte do ASVS ou da LGPD", () => {
    for (const requisito of base.requisitos) {
      const temFontePrincipal = requisito.fontes.some(
        (f) => f.tipo === "asvs" || f.tipo === "lgpd",
      );
      expect(temFontePrincipal, requisito.id).toBe(true);
    }
  });
});
