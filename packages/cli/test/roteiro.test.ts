import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  type Base,
  dependeDeConferenciaManual,
  gerarRequisitos,
  NAO_SEI,
  type Requisito,
  type Respostas,
} from "@alinhavo/motor";
import { afterEach, describe, expect, it } from "vitest";
import { conferirProjeto } from "../src/conferencia.js";
import {
  type ConferenciasManuais,
  dataDeHoje,
  gravarProjeto,
  lerConferenciasManuais,
  lerProjeto,
} from "../src/projeto.js";
import { percorrerRoteiro } from "../src/roteiro.js";

const base = createRequire(import.meta.url)("@alinhavo/regras/base.json") as Base;
const tudoNaoSei: Respostas = Object.fromEntries(base.perguntas.map((p) => [p.id, NAO_SEI]));
const manuais = gerarRequisitos(base, tudoNaoSei).filter((r) => dependeDeConferenciaManual(r.id));
const [primeiro, segundo, terceiro] = manuais as [Requisito, Requisito, Requisito, ...Requisito[]];

function roteiro(
  respostas: (string | undefined)[],
  marcacoes: ConferenciasManuais = {},
  tudo = false,
) {
  const fila = [...respostas];
  const saida: string[] = [];
  const salvas: ConferenciasManuais[] = [];
  const resumo = percorrerRoteiro({
    requisitos: manuais.slice(0, 3),
    marcacoes,
    tudo,
    hoje: "2026-12-08",
    perguntar: async () => fila.shift(),
    escrever: (texto) => saida.push(texto),
    salvar: (m) => salvas.push(m),
  });
  return { resumo, saida, salvas };
}

const pastas: string[] = [];
afterEach(() => {
  for (const pasta of pastas.splice(0)) rmSync(pasta, { recursive: true, force: true });
});

describe("roteiro guiado", () => {
  it("só passa pelos requisitos que a verificação automática não cobre", () => {
    const ids = manuais.map((r) => r.id);
    for (const id of ["AC-01", "AC-02", "AC-03", "SEG-01"]) expect(ids).not.toContain(id);
    expect(ids).toContain("AUT-01");
  });

  it("guarda sim e não com a data, pula sem guardar e mostra o pedido do que falta", async () => {
    const { resumo, saida, salvas } = roteiro(["s", "n", "p"]);
    expect(await resumo).toEqual({ conferidos: 1, falta: 1, pulados: 1, restantes: 0 });
    expect(salvas.at(-1)).toEqual({
      [primeiro.id]: { resultado: "conferido", data: "2026-12-08" },
      [segundo.id]: { resultado: "falta", data: "2026-12-08" },
    });
    expect(saida.join("\n")).toContain(segundo.pedidoDeCorrecao);
    expect(saida.join("\n")).not.toContain(terceiro.pedidoDeCorrecao);
  });

  it("salva a cada resposta e para quando a pessoa pede ou a entrada acaba", async () => {
    const parou = roteiro(["s", "q"]);
    expect(await parou.resumo).toMatchObject({ conferidos: 1, restantes: 2 });
    expect(parou.salvas).toHaveLength(1);

    const acabou = roteiro(["s", undefined]);
    expect(await acabou.resumo).toMatchObject({ conferidos: 1, restantes: 2 });
  });

  it("pergunta de novo quando a resposta não é válida", async () => {
    const { resumo, saida } = roteiro(["talvez", "SIM", "não", "pular"]);
    expect(await resumo).toMatchObject({ conferidos: 1, falta: 1, pulados: 1 });
    expect(saida).toContain("Responda s, n, p ou q.");
  });

  it("não pergunta de novo o que já foi conferido, a menos que peça tudo", async () => {
    const marcacoes: ConferenciasManuais = {
      [primeiro.id]: { resultado: "conferido", data: "2026-12-01" },
      [segundo.id]: { resultado: "falta", data: "2026-12-01" },
    };
    const sem = roteiro(["s", "s"], marcacoes);
    expect(await sem.resumo).toMatchObject({ conferidos: 2, restantes: 0 });
    expect(sem.saida.join("\n")).not.toContain(`] ${primeiro.id}.`);
    expect(sem.saida.join("\n")).toContain("Da última vez, em 01/12/2026: falta fazer.");

    const com = roteiro(["s", "s", "s"], marcacoes, true);
    expect(await com.resumo).toMatchObject({ conferidos: 3 });
  });

  it("avisa quando não sobrou nada para conferir", async () => {
    const todos = Object.fromEntries(
      manuais
        .slice(0, 3)
        .map((r) => [r.id, { resultado: "conferido" as const, data: "2026-12-01" }]),
    );
    const { resumo, saida } = roteiro([], todos);
    expect(await resumo).toEqual({ conferidos: 0, falta: 0, pulados: 0, restantes: 0 });
    expect(saida[0]).toContain("--tudo");
  });
});

describe("marcações no seguranca.json", () => {
  const pasta = () => {
    const raiz = mkdtempSync(join(tmpdir(), "alinhavo-"));
    pastas.push(raiz);
    return raiz;
  };

  it("ficam junto das respostas e somem do arquivo quando não há nenhuma", () => {
    const raiz = pasta();
    gravarProjeto(raiz, { versao: base.versao, respostas: tudoNaoSei, conferenciasManuais: {} });
    expect(readFileSync(join(raiz, "seguranca.json"), "utf8")).not.toContain("conferenciasManuais");

    const marcacoes = { "AUT-01": { resultado: "conferido" as const, data: "2026-12-08" } };
    gravarProjeto(raiz, {
      versao: base.versao,
      respostas: tudoNaoSei,
      conferenciasManuais: marcacoes,
    });
    expect(lerProjeto(raiz, base)?.conferenciasManuais).toEqual(marcacoes);
    expect(lerConferenciasManuais(raiz)).toEqual(marcacoes);
  });

  it("recusa marcação num formato desconhecido", () => {
    const raiz = pasta();
    writeFileSync(
      join(raiz, "seguranca.json"),
      JSON.stringify({
        versao: base.versao,
        respostas: tudoNaoSei,
        conferenciasManuais: { "AUT-01": { resultado: "talvez", data: "ontem" } },
      }),
    );
    expect(() => lerProjeto(raiz, base)).toThrow(/conferenciasManuais/);
    expect(lerConferenciasManuais(raiz)).toEqual({});
  });

  it("entram na conferência, mas problema achado no código vale mais", async () => {
    const raiz = pasta();
    writeFileSync(join(raiz, "package.json"), JSON.stringify({ dependencies: { next: "15.1.0" } }));
    const conferencia = await conferirProjeto(raiz, base, tudoNaoSei, {
      "AUT-01": { resultado: "conferido", data: "2026-12-08" },
      "AUT-02": { resultado: "falta", data: "2026-12-07" },
      "GER-01": { resultado: "conferido", data: "2026-12-08" },
    });
    const situacao = (id: string) => conferencia.situacoes.find((s) => s.requisito.id === id);
    expect(situacao("AUT-01")).toMatchObject({ situacao: "conferido à mão", data: "2026-12-08" });
    expect(situacao("AUT-02")).toMatchObject({ situacao: "falta fazer", data: "2026-12-07" });
    expect(situacao("GER-01")?.situacao).toBe("falhou");
  });

  it("a data de hoje sai no formato do arquivo", () => {
    expect(dataDeHoje(new Date(2026, 0, 5))).toBe("2026-01-05");
  });
});
