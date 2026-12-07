import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { gerarRequisitos } from "../src/requisitos.js";
import { type Base, type Condicao, NAO_SEI, type Requisito, type Respostas } from "../src/tipos.js";

/*
 * A propriedade central do motor: na dúvida, a pessoa nunca recebe menos
 * requisitos. Trocar qualquer resposta por "Não sei" só pode manter ou aumentar
 * a lista, seja qual for a base de regras.
 */

const OPCOES = ["a", "b", "c"];

const arbBase: fc.Arbitrary<Base> = fc.integer({ min: 1, max: 6 }).chain((totalPerguntas) => {
  const idsPerguntas = Array.from({ length: totalPerguntas }, (_, i) => `p${i}`);
  const arbCondicao = fc.record({
    pergunta: fc.constantFrom(...idsPerguntas),
    em: fc.subarray(OPCOES, { minLength: 1 }),
  });
  const arbRequisito = fc.record({
    quando: fc.array(arbCondicao, { maxLength: 3 }),
    nivel: fc.constantFrom("critico" as const, "importante" as const, "basico" as const),
  });
  // Cada pergunta pode depender só de perguntas anteriores, como na base real.
  const arbRamificacao = fc.tuple(
    ...idsPerguntas.map((_, i) =>
      i === 0
        ? fc.constant<Condicao[]>([])
        : fc.array(
            fc.record({
              pergunta: fc.constantFrom(...idsPerguntas.slice(0, i)),
              em: fc.subarray(OPCOES, { minLength: 1 }),
            }),
            { maxLength: 2 },
          ),
    ),
  );
  return fc.tuple(fc.array(arbRequisito, { maxLength: 15 }), arbRamificacao).map(
    ([lista, ramificacao]): Base => ({
      versao: "propriedade",
      perguntas: idsPerguntas.map((id, i) => ({
        id,
        texto: id,
        porque: "",
        opcoes: OPCOES.map((o) => ({ id: o, texto: o })),
        quando: ramificacao[i] ?? [],
      })),
      requisitos: lista.map(
        (r, i): Requisito => ({
          id: `R${String(i).padStart(2, "0")}`,
          titulo: "",
          porque: "",
          nivel: r.nivel,
          fontes: [],
          quando: r.quando,
          verificacao: { camada: "guiada", como: "" },
          pedidoDeCorrecao: "",
          revisadoEm: "2026-11-27",
        }),
      ),
    }),
  );
});

const arbCenario = arbBase.chain((base) =>
  fc.tuple(...base.perguntas.map(() => fc.constantFrom(...OPCOES, NAO_SEI))).chain((valores) =>
    fc.record({
      base: fc.constant(base),
      respostas: fc.constant(
        Object.fromEntries(base.perguntas.map((p, i) => [p.id, valores[i] as string])) as Respostas,
      ),
      trocada: fc.constantFrom(...base.perguntas.map((p) => p.id)),
    }),
  ),
);

const ids = (lista: Requisito[]) => new Set(lista.map((r) => r.id));

describe("propriedades do motor", () => {
  it('trocar uma resposta por "Não sei" nunca remove requisitos', () => {
    fc.assert(
      fc.property(arbCenario, ({ base, respostas, trocada }) => {
        const antes = ids(gerarRequisitos(base, respostas));
        const depois = ids(gerarRequisitos(base, { ...respostas, [trocada]: NAO_SEI }));
        for (const id of antes) expect(depois.has(id)).toBe(true);
      }),
    );
  });

  it("responder tudo com Não sei gera a lista mais longa possível", () => {
    fc.assert(
      fc.property(arbCenario, ({ base, respostas }) => {
        const tudoNaoSei = Object.fromEntries(base.perguntas.map((p) => [p.id, NAO_SEI]));
        expect(gerarRequisitos(base, tudoNaoSei).length).toBeGreaterThanOrEqual(
          gerarRequisitos(base, respostas).length,
        );
      }),
    );
  });
});
