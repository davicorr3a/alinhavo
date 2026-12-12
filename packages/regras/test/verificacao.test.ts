import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CONFERIDO_POR, dependeDeConferenciaManual } from "@alinhavo/motor";
import { describe, expect, it } from "vitest";
import { carregarBase } from "../scripts/base.ts";

const base = carregarBase(join(dirname(fileURLToPath(import.meta.url)), ".."));

describe("o que a verificação confere sozinha", () => {
  it("só cita requisitos que existem, na camada que corresponde", () => {
    const CAMADA = { acesso: "testes-de-acesso", codigo: "codigo" } as const;
    for (const [id, parte] of Object.entries(CONFERIDO_POR)) {
      const requisito = base.requisitos.find((r) => r.id === id);
      expect(requisito, id).toBeDefined();
      expect(requisito?.verificacao.camada, id).toBe(CAMADA[parte]);
    }
  });

  it("todo o resto vai para o roteiro guiado", () => {
    const manuais = base.requisitos.filter((r) => dependeDeConferenciaManual(r.id));
    expect(manuais.length + Object.keys(CONFERIDO_POR).length).toBe(base.requisitos.length);
    expect(dependeDeConferenciaManual("toString")).toBe(true);
  });
});
