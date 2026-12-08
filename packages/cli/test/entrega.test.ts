import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import {
  type Base,
  FORMATOS,
  type Formato,
  gerarEntrega,
  NAO_SEI,
  type Respostas,
} from "@alinhavo/motor";
import { afterEach, describe, expect, it } from "vitest";
import { ASSINATURA, FIM, gravarEntrega, INICIO } from "../src/entrega.js";

const base = createRequire(import.meta.url)("@alinhavo/regras/base.json") as Base;
const tudoNaoSei: Respostas = Object.fromEntries(base.perguntas.map((p) => [p.id, NAO_SEI]));
const comContas: Respostas = { ...tudoNaoSei, contas: "sim", pagamento: "nao" };

const pastas: string[] = [];

function projeto(arquivos: Record<string, string> = {}): string {
  const raiz = mkdtempSync(join(tmpdir(), "alinhavo-"));
  pastas.push(raiz);
  for (const [nome, conteudo] of Object.entries(arquivos)) {
    mkdirSync(dirname(join(raiz, nome)), { recursive: true });
    writeFileSync(join(raiz, nome), conteudo);
  }
  return raiz;
}

const ler = (raiz: string, arquivo: string) => readFileSync(join(raiz, arquivo), "utf8");

afterEach(() => {
  for (const pasta of pastas.splice(0)) rmSync(pasta, { recursive: true, force: true });
});

describe("gravar as regras no projeto", () => {
  it("todo texto gerado tem a frase que identifica um arquivo do Alinhavo", () => {
    for (const formato of Object.keys(FORMATOS) as Formato[]) {
      expect(gerarEntrega(base, tudoNaoSei, formato).texto, formato).toContain(ASSINATURA);
    }
  });

  it("cria o AGENTS.md com as regras entre marcadores", () => {
    const raiz = projeto();
    const entrega = gerarEntrega(base, tudoNaoSei, "agents");
    expect(gravarEntrega(raiz, entrega)).toEqual({ arquivo: "AGENTS.md", resultado: "criado" });
    expect(ler(raiz, "AGENTS.md")).toBe(`${INICIO}\n\n${entrega.texto}\n${FIM}\n`);
  });

  it("acrescenta ao fim de um CLAUDE.md que já existe sem apagar nada", () => {
    const raiz = projeto({ "CLAUDE.md": "# Meu projeto\n\nUse pnpm." });
    const entrega = gerarEntrega(base, tudoNaoSei, "claude");
    expect(gravarEntrega(raiz, entrega).resultado).toBe("acrescentado");
    const texto = ler(raiz, "CLAUDE.md");
    expect(texto.startsWith(`# Meu projeto\n\nUse pnpm.\n\n${INICIO}\n`)).toBe(true);
    expect(texto.endsWith(`${FIM}\n`)).toBe(true);
  });

  it("na segunda vez troca só o trecho entre os marcadores", () => {
    const raiz = projeto({ "AGENTS.md": "# Antes\n" });
    gravarEntrega(raiz, gerarEntrega(base, tudoNaoSei, "agents"));
    writeFileSync(join(raiz, "AGENTS.md"), `${ler(raiz, "AGENTS.md")}\n# Depois\n`);

    const nova = gerarEntrega(base, comContas, "agents");
    expect(gravarEntrega(raiz, nova).resultado).toBe("atualizado");
    expect(ler(raiz, "AGENTS.md")).toBe(
      `# Antes\n\n${INICIO}\n\n${nova.texto}\n${FIM}\n\n# Depois\n`,
    );

    // Rodar de novo com as mesmas respostas não muda o arquivo.
    const antes = ler(raiz, "AGENTS.md");
    gravarEntrega(raiz, nova);
    expect(ler(raiz, "AGENTS.md")).toBe(antes);
  });

  it("mantém a quebra de linha do Windows num arquivo que já a usa", () => {
    const raiz = projeto({ "AGENTS.md": "# Meu projeto\r\n" });
    gravarEntrega(raiz, gerarEntrega(base, tudoNaoSei, "agents"));
    const texto = ler(raiz, "AGENTS.md");
    expect(texto).toContain("\r\n");
    expect(texto.replace(/\r\n/g, "")).not.toContain("\n");
  });

  it("não mexe no arquivo quando os marcadores estão quebrados", () => {
    const original = `# Meu projeto\n\n${INICIO}\n\nregras antigas\n`;
    const raiz = projeto({ "AGENTS.md": original });
    expect(() => gravarEntrega(raiz, gerarEntrega(base, tudoNaoSei, "agents"))).toThrow(
      /marcadores/,
    );
    expect(ler(raiz, "AGENTS.md")).toBe(original);
  });

  it("cria as pastas do Cursor e da skill e substitui o arquivo inteiro quando é do Alinhavo", () => {
    const raiz = projeto();
    for (const formato of ["cursor", "skill"] as const) {
      const primeira = gerarEntrega(base, tudoNaoSei, formato);
      expect(gravarEntrega(raiz, primeira).resultado).toBe("criado");
      const segunda = gerarEntrega(base, comContas, formato);
      const { arquivo, resultado } = gravarEntrega(raiz, segunda);
      expect(resultado).toBe("atualizado");
      expect(ler(raiz, arquivo)).toBe(segunda.texto);
    }
  });

  it("não substitui uma regra do Cursor que outra pessoa escreveu", () => {
    const raiz = projeto({ ".cursor/rules/alinhavo.mdc": "Regras minhas.\n" });
    expect(() => gravarEntrega(raiz, gerarEntrega(base, tudoNaoSei, "cursor"))).toThrow(
      /não foi gerado pelo Alinhavo/,
    );
    expect(ler(raiz, ".cursor/rules/alinhavo.mdc")).toBe("Regras minhas.\n");
  });

  it("explica que Lovable e Bolt recebem as regras coladas", () => {
    const raiz = projeto();
    for (const formato of ["lovable", "bolt"] as const) {
      expect(() => gravarEntrega(raiz, gerarEntrega(base, tudoNaoSei, formato))).toThrow(
        /Copie o texto no site/,
      );
    }
  });
});
