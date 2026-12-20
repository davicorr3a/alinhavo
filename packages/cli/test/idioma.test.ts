import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  type Base,
  codificarRespostas,
  decodificarRespostas,
  dependeDeConferenciaManual,
  gerarEntrega,
  gerarRequisitos,
  NAO_SEI,
  type Respostas,
} from "@alinhavo/motor";
import { afterEach, describe, expect, it } from "vitest";
import { lerMarcacao } from "../src/acesso/tap.js";
import { conferirProjeto } from "../src/conferencia.js";
import { ASSINATURAS, FIM, gravarEntrega } from "../src/entrega.js";
import { idiomaDaExecucao, traduzirArgumentos } from "../src/idioma.js";
import { gravarProjeto, lerIdioma, lerProjeto } from "../src/projeto.js";
import { gerarRelatorio } from "../src/relatorio.js";
import { percorrerRoteiro } from "../src/roteiro.js";
import { en } from "../src/textos/en.js";
import { pt } from "../src/textos/pt.js";

const require = createRequire(import.meta.url);
const basePt = require("@alinhavo/regras/base.json") as Base;
const baseEn = require("@alinhavo/regras/base.en.json") as Base;
const tudoNaoSei: Respostas = Object.fromEntries(basePt.perguntas.map((p) => [p.id, NAO_SEI]));

// Palavras que só existem em português, para achar texto que ficou sem traduzir.
const PORTUGUES =
  /[ãõçáéíóúâêôà]|\b(?:de|da|das|dos|que|para|uma|não|você|ou|foi|seu|sua|rode|arquivo|tabela)\b/i;

const pastas: string[] = [];
const pasta = () => {
  const raiz = mkdtempSync(join(tmpdir(), "alinhavo-"));
  pastas.push(raiz);
  return raiz;
};
afterEach(() => {
  for (const raiz of pastas.splice(0)) rmSync(raiz, { recursive: true, force: true });
});

describe("escolha da língua", () => {
  const codigoPt = codificarRespostas(basePt.versao, tudoNaoSei);
  const codigoEn = codificarRespostas(basePt.versao, tudoNaoSei, "en");

  it("é o português quando nada indica outra coisa", () => {
    for (const args of [[], ["--help"], ["verificar"], ["verificar", "--estrito"], ["init"]]) {
      expect(idiomaDaExecucao(args, undefined)).toBe("pt");
    }
  });

  it("segue o código da entrevista no init, mesmo num projeto da outra língua", () => {
    expect(idiomaDaExecucao(["init", codigoEn], "pt")).toBe("en");
    expect(idiomaDaExecucao(["init", codigoPt], "en")).toBe("pt");
    expect(idiomaDaExecucao(["init", "--formato", "claude", codigoEn], undefined)).toBe("en");
    expect(idiomaDaExecucao(["init", "quebrado"], undefined)).toBe("pt");
  });

  it("segue o projeto antes do nome do comando", () => {
    expect(idiomaDaExecucao(["check"], undefined)).toBe("en");
    expect(idiomaDaExecucao(["check"], "pt")).toBe("pt");
    expect(idiomaDaExecucao(["verificar"], "en")).toBe("en");
  });

  it("obedece ao --lang acima de tudo e recusa língua que não existe", () => {
    expect(idiomaDaExecucao(["--lang", "en", "verificar"], "pt")).toBe("en");
    expect(idiomaDaExecucao(["init", codigoEn, "--lang=pt"], "en")).toBe("pt");
    expect(() => idiomaDaExecucao(["--lang", "fr"], undefined)).toThrow('"fr"');
    expect(() => idiomaDaExecucao(["check", "--lang"], undefined)).toThrow(/pt ou en/);
  });
});

describe("nomes dos comandos", () => {
  it("valem nas duas línguas, junto com as opções", () => {
    expect(traduzirArgumentos(["check", "--strict"], "pt")).toEqual(["verificar", "--estrito"]);
    expect(traduzirArgumentos(["roteiro", "--tudo"], "en")).toEqual(["review", "--all"]);
    expect(traduzirArgumentos(["--lang", "en", "relatorio"], "en")).toEqual([
      "--lang",
      "en",
      "report",
    ]);
    expect(traduzirArgumentos(["help", "verificar"], "en")).toEqual(["help", "check"]);
    expect(traduzirArgumentos(["init", "abc", "--format=claude"], "pt")).toEqual([
      "init",
      "abc",
      "--formato=claude",
    ]);
  });

  it("não troca um argumento que por acaso tem o nome de um comando", () => {
    expect(traduzirArgumentos(["init", "check"], "pt")).toEqual(["init", "check"]);
  });
});

describe("textos em inglês", () => {
  /** Cada mensagem já preenchida, com "X0", "X1" no lugar de cada argumento. */
  function mensagens(valor: unknown, caminho: string): [string, string][] {
    if (typeof valor === "string") return [[caminho, valor]];
    if (typeof valor === "function") {
      // Cada argumento serve de texto, de número, de lista e de data.
      const argumentos = Array.from({ length: valor.length }, (_, i) => ({
        toString: () => `X${i}`,
        toLocaleDateString: () => `X${i}`,
        join: (meio: string) => [`X${i}`, `Y${i}`].join(meio),
      }));
      // O 1 pega o singular; o número vira "X0" para a comparação entre as línguas.
      const singular = argumentos.map((a, i) => (i === 0 ? 1 : a));
      const textos = [valor(...argumentos)];
      if (!/\.(?:dataCurta|dataPorExtenso)$/.test(caminho)) textos.push(valor(...singular));
      return textos.map((texto) => [caminho, String(texto).replace(/\b1\b/g, "X0")]);
    }
    return Object.entries(valor as object).flatMap(([chave, v]) =>
      mensagens(v, `${caminho}.${chave}`),
    );
  }

  it("não têm português sobrando, fora a linha que aponta para a outra língua", () => {
    const sobras = mensagens(en, "en").filter(
      ([caminho, texto]) => caminho !== "en.comandos.outroIdioma" && PORTUGUES.test(texto),
    );
    expect(sobras).toEqual([]);
    // Confere que a busca acha português onde ele existe.
    expect(mensagens(pt, "pt").filter(([, texto]) => PORTUGUES.test(texto)).length).toBeGreaterThan(
      80,
    );
  });

  it("usam os mesmos dados que o português em cada mensagem", () => {
    const usados = (textos: unknown) =>
      mensagens(textos, "").map(([caminho, texto]) => [
        caminho,
        [...new Set(texto.match(/\b[XY]\d\b/g))].sort(),
      ]);
    expect(usados(en.acesso)).toEqual(usados(pt.acesso));
    expect(usados(en.segredos)).toEqual(usados(pt.segredos));
    expect(usados(en.firebase)).toEqual(usados(pt.firebase));
    expect(usados(en.cartao)).toEqual(usados(pt.cartao));
  });

  it("nunca prometem que o app está seguro", () => {
    const promessas = mensagens(en, "en").filter(
      ([, texto]) => /\b(?:is|are) (?:secure|safe)\b/i.test(texto) && !/doesn't say/.test(texto),
    );
    expect(promessas).toEqual([]);
  });
});

describe("marcação dos testes do banco", () => {
  it("aceita allowed e denied em qualquer projeto", () => {
    expect(lerMarcacao("alinhavo: bookings allowed, Ana sees her own booking")).toEqual({
      tabela: "bookings",
      caso: "permitido",
    });
    expect(lerMarcacao("Alinhavo: public.bookings DENIED")).toEqual({
      tabela: "bookings",
      caso: "negado",
    });
  });
});

describe("projeto em inglês", () => {
  it("guarda a língua no seguranca.json, e o projeto em português fica sem o campo", () => {
    const raiz = pasta();
    expect(lerIdioma(raiz)).toBeUndefined();
    gravarProjeto(raiz, { versao: baseEn.versao, idioma: "en", respostas: tudoNaoSei });
    expect(lerIdioma(raiz)).toBe("en");
    const projeto = lerProjeto(raiz, baseEn);
    if (projeto) gravarProjeto(raiz, projeto);
    expect(lerIdioma(raiz)).toBe("en");

    gravarProjeto(raiz, { versao: basePt.versao, idioma: "pt", respostas: tudoNaoSei });
    expect(readFileSync(join(raiz, "seguranca.json"), "utf8")).not.toContain("idioma");
    expect(lerIdioma(raiz)).toBe("pt");
  });

  it("guarda os campos do seguranca.json que não conhece", () => {
    const raiz = pasta();
    const caminho = join(raiz, "seguranca.json");
    writeFileSync(
      caminho,
      JSON.stringify({ versao: basePt.versao, respostas: tudoNaoSei, futuro: 1 }),
    );
    const projeto = lerProjeto(raiz, basePt);
    if (projeto) gravarProjeto(raiz, projeto);
    expect(JSON.parse(readFileSync(caminho, "utf8"))).toHaveProperty("futuro", 1);
  });

  it("passa pelo roteiro com y, n, s e q, e o s quer dizer pular", async () => {
    const requisitos = gerarRequisitos(baseEn, tudoNaoSei)
      .filter((r) => dependeDeConferenciaManual(r.id))
      .slice(0, 4);
    const fila = ["y", "no", "s", "quit"];
    const saida: string[] = [];
    const resumo = await percorrerRoteiro({
      requisitos,
      marcacoes: { [requisitos[1]?.id ?? ""]: { resultado: "falta", data: "2026-12-01" } },
      tudo: false,
      hoje: "2026-12-08",
      textos: en,
      perguntar: async () => fila.shift(),
      escrever: (texto) => saida.push(texto),
      salvar: () => {},
    });
    expect(resumo).toEqual({ conferidos: 1, falta: 1, pulados: 1, restantes: 1 });
    expect(saida.join("\n")).toContain("Last time, on Dec 1, 2026: to do.");
    expect(saida.join("\n")).not.toMatch(PORTUGUES);
  });

  it("gera o relatório e a divergência inteiros em inglês", async () => {
    const raiz = pasta();
    mkdirSync(join(raiz, "supabase", "migrations"), { recursive: true });
    writeFileSync(
      join(raiz, "supabase", "migrations", "1_start.sql"),
      "create table public.clients (id uuid primary key, ssn text, national_id text);\n",
    );
    const respostas: Respostas = { ...tudoNaoSei, dados_pessoais: "nao" };
    const conferencia = await conferirProjeto(raiz, baseEn, respostas, {});
    expect(conferencia.divergencias.map((d) => d.pergunta)).toContain("dados_pessoais");
    expect(decodificarRespostas(conferencia.codigoCorrigido ?? "").idioma).toBe("en");

    const texto = gerarRelatorio(baseEn, respostas, conferencia, new Date(2026, 11, 8));
    expect(texto).toContain("Last checked on December 8, 2026");
    expect(texto).toContain("| Not checked yet |");
    // O código do init é base64 e pode formar uma palavra por acaso.
    expect(texto.replace(/npx alinhavo init \S+/g, "")).not.toMatch(PORTUGUES);
  });
});

describe("regras gravadas nas duas línguas", () => {
  const entrega = (base: Base, formato: "claude" | "cursor" | "skill") =>
    gerarEntrega(base, tudoNaoSei, formato);

  it("todo texto gerado em inglês contém a assinatura", () => {
    for (const formato of ["claude", "cursor", "skill"] as const) {
      expect(entrega(baseEn, formato).texto).toContain(ASSINATURAS.en);
    }
  });

  it("trocam o mesmo trecho e o mesmo arquivo ao mudar de língua", () => {
    const raiz = pasta();
    writeFileSync(join(raiz, "CLAUDE.md"), "# My app\n");
    gravarEntrega(raiz, entrega(basePt, "claude"));
    expect(gravarEntrega(raiz, entrega(baseEn, "claude"), "en")).toEqual({
      arquivo: "CLAUDE.md",
      resultado: "atualizado",
    });
    const texto = readFileSync(join(raiz, "CLAUDE.md"), "utf8");
    expect(texto.startsWith("# My app\n")).toBe(true);
    expect(texto.split(FIM)).toHaveLength(2);
    expect(texto).toContain(en.entrega.avisoDoTrecho);
    expect(texto).not.toContain(ASSINATURAS.pt);

    gravarEntrega(raiz, entrega(basePt, "cursor"));
    expect(gravarEntrega(raiz, entrega(baseEn, "cursor"), "en").resultado).toBe("atualizado");
  });

  it("avisam da skill que ficou na pasta da outra língua, sem apagar nada", () => {
    const raiz = pasta();
    const antiga = gravarEntrega(raiz, entrega(basePt, "skill")).arquivo;
    const nova = gravarEntrega(raiz, entrega(baseEn, "skill"), "en");
    expect(nova.arquivo).not.toBe(antiga);
    expect(nova.outraLingua).toBe(antiga);
    expect(readFileSync(join(raiz, antiga), "utf8")).toContain(ASSINATURAS.pt);
  });
});
