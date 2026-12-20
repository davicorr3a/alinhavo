import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  type Base,
  decodificarRespostas,
  FORMATOS,
  type Formato,
  gerarEntrega,
  gerarRequisitos,
  NAO_SEI,
  type Respostas,
} from "@alinhavo/motor";
import { describe, expect, it } from "vitest";
import { carregarBase } from "../scripts/base.ts";
import { traducoesAtrasadas } from "../scripts/traducao.ts";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const pt = carregarBase(raiz);
const en = carregarBase(raiz, "en");
const formatos = Object.keys(FORMATOS) as Formato[];
const tudoNaoSei: Respostas = Object.fromEntries(en.perguntas.map((p) => [p.id, NAO_SEI]));

/** A base sem os textos: o que decide quais regras valem e de onde elas vêm. */
const estrutura = (base: Base) => ({
  versao: base.versao,
  perguntas: base.perguntas.map((p) => [p.id, p.quando, p.opcoes.map((o) => o.id)]),
  requisitos: base.requisitos.map((r) => [
    r.id,
    r.nivel,
    r.quando,
    r.verificacao.camada,
    r.revisadoEm,
    r.fontes.map((f) => [f.tipo, f.url]),
  ]),
  modelos: Object.keys(base.modelos ?? {}),
});

const textosDe = (base: Base) => [
  ...base.perguntas.flatMap((p) => [
    p.texto,
    p.ajuda ?? "",
    p.porque,
    ...p.opcoes.flatMap((o) => [o.texto, o.exemplo ?? ""]),
  ]),
  ...base.requisitos.flatMap((r) => [
    r.titulo,
    r.porque,
    r.verificacao.como,
    r.pedidoDeCorrecao,
    ...r.fontes.map((f) => f.id),
  ]),
];

describe("tradução em inglês", () => {
  it("tem a mesma estrutura do português", () => {
    expect(estrutura(en)).toEqual(estrutura(pt));
  });

  it("gera a mesma lista de regras para qualquer resposta", () => {
    let semente = 1;
    const sortear = (n: number) => {
      semente = (semente * 1103515245 + 12345) % 2147483648;
      return Math.floor((semente / 2147483648) * n);
    };
    for (let i = 0; i < 300; i++) {
      const respostas: Respostas = {};
      for (const p of pt.perguntas) {
        const opcoes = [...p.opcoes.map((o) => o.id), NAO_SEI, undefined];
        const valor = opcoes[sortear(opcoes.length)];
        if (valor !== undefined) respostas[p.id] = valor;
      }
      const ids = (base: Base) => gerarRequisitos(base, respostas).map((r) => r.id);
      expect(ids(en)).toEqual(ids(pt));
    }
  });

  it("está em dia com o português", () => {
    // Se falhar: revise a tradução dos itens listados e rode
    // "node scripts/marcar-traducao.ts en <itens>" em packages/regras.
    expect(traducoesAtrasadas(raiz, pt, "en")).toEqual([]);
  });

  it("não deixa texto em português", () => {
    for (const texto of [...textosDe(en), ...Object.values(en.modelos ?? {})]) {
      const semPlaceholders = texto.replace(/\{\{[^}]*\}\}/g, "");
      expect(semPlaceholders, texto).not.toMatch(/[àáâãçéêíóôõú]/i);
      expect(semPlaceholders, texto).not.toMatch(/\b(?:não|com|para|uma|você|dados|permitido)\b/i);
    }
  });

  it("mantém nomes técnicos e limites dos pedidos de correção", () => {
    // O que precisa sair igual nas duas línguas para a IA fazer a mesma coisa.
    const tecnicos =
      /auth\.uid\(\)|request\.auth(?:\.uid)?|allowed_mime_types|file_size_limit|service_role|supabase\.auth\.signOut\(\)|npm audit|CVE-[\d-]+|DOMPurify|EXIF|\.env|\.gitignore|dangerouslySetInnerHTML|Strict-Transport-Security|Row Level Security|Edge Function|webhook|Turnstile|hCaptcha|\b\d+\b/g;
    const achados = (texto: string) => [...new Set(texto.match(tecnicos) ?? [])].sort();
    for (const r of pt.requisitos) {
      const traduzido = en.requisitos.find((x) => x.id === r.id);
      expect(achados(traduzido?.pedidoDeCorrecao ?? ""), r.id).toEqual(achados(r.pedidoDeCorrecao));
    }
  });

  it("todo formato sai completo, assinado e com o código em inglês", () => {
    for (const formato of formatos) {
      const { texto } = gerarEntrega(en, tudoNaoSei, formato);
      expect(texto, formato).not.toContain("{{");
      expect(texto, formato).toContain("defined with Alinhavo");
      for (const r of en.requisitos) expect(texto, `${formato} ${r.id}`).toContain(`### ${r.id}.`);
      const codigo = /npx alinhavo init (\S+)/.exec(texto)?.[1];
      expect(codigo !== undefined, formato).toBe(FORMATOS[formato].terminal);
      if (codigo) expect(decodificarRespostas(codigo).idioma, formato).toBe("en");
    }
    expect(gerarEntrega(en, tudoNaoSei, "claude").texto).toContain('"alinhavo: <table> denied"');
  });

  it("segue as regras de escrita do projeto", () => {
    const arquivos = readdirSync(join(raiz, "traducoes"), { recursive: true, encoding: "utf8" });
    for (const arquivo of arquivos.filter((a) => /\.(?:yaml|modelo)$/.test(a))) {
      const texto = readFileSync(join(raiz, "traducoes", arquivo), "utf8");
      expect(texto, arquivo).not.toContain("—");
      expect(texto, arquivo).not.toMatch(/\b(?:seamless|robust|powerful|effortless|leverage)\b/i);
    }
  });
});
