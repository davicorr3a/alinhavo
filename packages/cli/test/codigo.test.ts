import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { verificarCodigo } from "../src/codigo/index.js";

const pastas: string[] = [];

function projetoCom(arquivos: Record<string, string>): string {
  const raiz = mkdtempSync(join(tmpdir(), "alinhavo-codigo-"));
  pastas.push(raiz);
  for (const [caminho, conteudo] of Object.entries(arquivos)) {
    mkdirSync(dirname(join(raiz, caminho)), { recursive: true });
    writeFileSync(join(raiz, caminho), conteudo);
  }
  return raiz;
}

afterEach(() => {
  for (const pasta of pastas.splice(0)) rmSync(pasta, { recursive: true, force: true });
});

// Montadas aqui, e não escritas por extenso, para nenhum texto com cara de
// chave real ir para o repositório.
function jwt(role: string): string {
  const parte = (objeto: object) => Buffer.from(JSON.stringify(objeto)).toString("base64url");
  return `${parte({ alg: "HS256", typ: "JWT" })}.${parte({ iss: "supabase", role })}.${"x".repeat(43)}`;
}
const STRIPE = `${"sk"}_${"live"}_${"a1B2c3D4".repeat(3)}`;

function problemas(raiz: string) {
  return verificarCodigo(raiz).map((p) => ({
    requisito: p.requisito,
    onde: p.linha ? `${p.arquivo}:${p.linha}` : p.arquivo,
  }));
}

describe("chaves secretas (SEG-01)", () => {
  it("acusa variável com prefixo público e nome de segredo", () => {
    const raiz = projetoCom({
      "src/ia.ts": 'import x from "y";\nconst chave = import.meta.env.VITE_OPENAI_API_KEY;\n',
    });
    expect(problemas(raiz)).toEqual([{ requisito: "SEG-01", onde: "src/ia.ts:2" }]);
  });

  it("acusa a chave service_role escrita no código, sem mostrá-la inteira", () => {
    const chave = jwt("service_role");
    const raiz = projetoCom({ "src/supabase.ts": `export const chave = "${chave}";\n` });
    const [problema, ...resto] = verificarCodigo(raiz);
    expect(resto).toEqual([]);
    expect(problema?.mensagem).toContain("service_role");
    expect(problema?.mensagem).not.toContain(chave);
    expect(problema?.pedidoDeCorrecao).not.toContain(chave);
  });

  it("não acusa as chaves feitas para o navegador", () => {
    const raiz = projetoCom({
      "src/supabase.ts": `export const chave = "${jwt("anon")}";\n`,
      // O .env que o Lovable gera e não coloca no .gitignore.
      ".env": [
        'SUPABASE_PUBLISHABLE_KEY="sb_publishable_abcdefghijklmnopqrstuv"',
        'VITE_SUPABASE_PUBLISHABLE_KEY="sb_publishable_abcdefghijklmnopqrstuv"',
        'VITE_STRIPE_PUBLISHABLE_KEY="pk_live_abcdefghijklmnop"',
      ].join("\n"),
    });
    expect(problemas(raiz)).toEqual([]);
  });

  it("aceita a chave secreta num .env ignorado, mas não num que vai para o repositório", () => {
    const linha = `SUPABASE_SERVICE_ROLE_KEY=${jwt("service_role")}\nSTRIPE_SECRET_KEY=${STRIPE}\n`;
    expect(problemas(projetoCom({ ".gitignore": "node_modules\n.env*\n", ".env": linha }))).toEqual(
      [],
    );
    expect(problemas(projetoCom({ ".gitignore": "node_modules\n", ".env": linha }))).toEqual([
      { requisito: "SEG-01", onde: ".env:1" },
      { requisito: "SEG-01", onde: ".env:2" },
    ]);
  });

  it("acusa chave secreta guardada numa variável pública, mesmo num .env ignorado", () => {
    const raiz = projetoCom({
      ".gitignore": ".env\n",
      ".env": `VITE_SUPABASE_URL=https://abc.supabase.co\nVITE_SUPABASE_ANON_KEY=${jwt("service_role")}\n`,
    });
    const [problema] = verificarCodigo(raiz);
    expect(problema?.linha).toBe(2);
    expect(problema?.mensagem).toContain("VITE_SUPABASE_ANON_KEY");
  });

  it("não acusa nome de variável citado na documentação", () => {
    const raiz = projetoCom({
      "README.md": "Nunca use NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY.\n",
      "AGENTS.md": "Não crie VITE_OPENAI_API_KEY.\n",
    });
    expect(problemas(raiz)).toEqual([]);
  });

  it("com git, olha o que está no repositório e não o que está ignorado", () => {
    const raiz = projetoCom({
      ".gitignore": ".env.local\n",
      ".env.local": `STRIPE_SECRET_KEY=${STRIPE}\n`,
      ".env.production": `STRIPE_SECRET_KEY=${STRIPE}\n`,
      "rascunho/chave.txt": `${STRIPE}\n`,
    });
    execFileSync("git", ["init", "-q"], { cwd: raiz });
    execFileSync("git", ["add", ".env.production"], { cwd: raiz });
    expect(problemas(raiz)).toEqual([
      { requisito: "SEG-01", onde: ".env.production:1" },
      { requisito: "SEG-01", onde: "rascunho/chave.txt:1" },
    ]);
  });
});

describe("tabelas sem Row Level Security nas migrações (AC-03)", () => {
  it("acusa a tabela criada sem Row Level Security, com a linha", () => {
    const raiz = projetoCom({
      "supabase/migrations/001_inicio.sql": [
        "create table public.servicos (id uuid primary key);",
        "alter table public.servicos enable row level security;",
        "",
        "create table agendamentos (",
        "  id uuid primary key",
        ");",
      ].join("\n"),
    });
    expect(problemas(raiz)).toEqual([
      { requisito: "AC-03", onde: "supabase/migrations/001_inicio.sql:4" },
    ]);
  });

  it("segue as migrações em ordem, com Drizzle, aspas e outra migração ligando depois", () => {
    const raiz = projetoCom({
      "drizzle/migrations/0000_inicio.sql":
        'CREATE TABLE "Clientes" (\n\t"id" uuid PRIMARY KEY\n);\n--> statement-breakpoint\nCREATE TABLE IF NOT EXISTS "public"."pedidos" ("id" uuid);\n',
      "drizzle/migrations/0001_rls.sql":
        'ALTER TABLE "Clientes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint\nALTER TABLE ONLY public.pedidos ENABLE ROW LEVEL SECURITY, FORCE ROW LEVEL SECURITY;\n',
    });
    expect(problemas(raiz)).toEqual([]);
  });

  it("ignora comentários, corpo de função, tabelas temporárias e outros esquemas", () => {
    const raiz = projetoCom({
      "supabase/migrations/001.sql": [
        "-- create table public.comentada (id int);",
        "/* create table public.bloco (id int); */",
        "create function f() returns void as $$ begin create table public.dentro (id int); end $$ language plpgsql;",
        "create temporary table rascunho (id int);",
        "create table private.segredos (id int);",
        "select 'create table public.texto (id int)';",
      ].join("\n"),
    });
    expect(problemas(raiz)).toEqual([]);
  });

  it("acompanha disable, rename e drop", () => {
    const raiz = projetoCom({
      "supabase/migrations/001.sql":
        "create table a (id int);\nalter table a enable row level security;\ncreate table b (id int);\ncreate table c (id int);\nalter table c enable row level security;\n",
      "supabase/migrations/002.sql":
        "alter table a disable row level security;\nalter table b rename to b2;\ndrop table if exists c cascade;\n",
    });
    expect(
      verificarCodigo(raiz)
        .map((p) => p.mensagem.split(" ")[2])
        .sort(),
    ).toEqual(["public.a", "public.b2"]);
  });
});

describe("regras do Firebase (AC-03)", () => {
  const firestore = (corpo: string) =>
    `rules_version = '2';\nservice cloud.firestore {\n  match /databases/{database}/documents {\n${corpo}\n  }\n}\n`;

  it("acusa o modo de teste e a escrita liberada para todos", () => {
    const raiz = projetoCom({
      "firestore.rules": firestore(
        [
          "    match /{document=**} {",
          "      allow read, write: if request.time < timestamp.date(2027, 1, 1);",
          "    }",
          "    match /pedidos/{id} {",
          "      allow write;",
          "    }",
        ].join("\n"),
      ),
    });
    expect(problemas(raiz)).toEqual([
      { requisito: "AC-03", onde: "firestore.rules:5" },
      { requisito: "AC-03", onde: "firestore.rules:8" },
    ]);
  });

  it("aceita leitura aberta de uma coleção e criação aberta, e acusa leitura de tudo", () => {
    const raiz = projetoCom({
      "firestore.rules": firestore(
        [
          "    match /servicos/{id} {",
          "      allow read: if true;",
          "      allow write: if request.auth != null;",
          "    }",
          "    match /contatos/{id} {",
          "      allow create: if true; // formulário público",
          "    }",
          "    match /{caminho=**} {",
          "      allow read: if true;",
          "    }",
        ].join("\n"),
      ),
    });
    expect(problemas(raiz)).toEqual([{ requisito: "AC-03", onde: "firestore.rules:12" }]);
  });

  it("acusa escrita aberta no Realtime Database", () => {
    const raiz = projetoCom({
      "database.rules.json":
        '{\n  "rules": {\n    ".read": "auth != null",\n    ".write": true\n  }\n}\n',
    });
    expect(problemas(raiz)).toEqual([{ requisito: "AC-03", onde: "database.rules.json:4" }]);
  });
});

describe("Next.js afetado pela CVE-2025-29927 (GER-01)", () => {
  const lock = (versao: string) =>
    JSON.stringify({ packages: { "node_modules/next": { version: versao } } });

  it("acusa a versão afetada e diz para qual atualizar", () => {
    const [problema] = verificarCodigo(projetoCom({ "package-lock.json": lock("14.2.10") }));
    expect(problema?.requisito).toBe("GER-01");
    expect(problema?.pedidoDeCorrecao).toContain("14.2.25");
  });

  it("não acusa versões corrigidas nem fora das faixas", () => {
    for (const versao of ["11.1.4", "12.3.5", "13.5.9", "14.2.25", "15.2.3", "16.0.0"]) {
      expect(verificarCodigo(projetoCom({ "package-lock.json": lock(versao) }))).toEqual([]);
    }
  });

  it("lê o pnpm-lock sem confundir com outros pacotes", () => {
    const pnpm = (linhas: string[]) =>
      `lockfileVersion: '9.0'\n\npackages:\n\n${linhas.join("\n")}\n`;
    expect(
      verificarCodigo(
        projetoCom({
          "pnpm-lock.yaml": pnpm(["  '@next/env@15.0.0':", "  eslint-config-next@15.0.0:"]),
        }),
      ),
    ).toEqual([]);
    expect(
      problemas(projetoCom({ "pnpm-lock.yaml": pnpm(["  next@15.1.0(react@19.0.0):"]) })),
    ).toEqual([{ requisito: "GER-01", onde: "pnpm-lock.yaml" }]);
  });

  it("sem arquivo de trava, só acusa versão exata no package.json", () => {
    const pacote = (next: string) => JSON.stringify({ dependencies: { next } });
    expect(verificarCodigo(projetoCom({ "package.json": pacote("^14.1.0") }))).toEqual([]);
    expect(problemas(projetoCom({ "package.json": pacote("15.1.0") }))).toEqual([
      { requisito: "GER-01", onde: "package.json" },
    ]);
  });
});

describe("dado de cartão guardado pelo app (PAG-03)", () => {
  const pag03 = (arquivos: Record<string, string>) =>
    verificarCodigo(projetoCom(arquivos)).filter((p) => p.requisito === "PAG-03");

  it("acusa número, código de segurança e senha de banco nas migrações, com a linha", () => {
    const problemas = pag03({
      "supabase/migrations/20261201000000_pedidos.sql": [
        "create table public.pedidos (",
        "  id uuid primary key,",
        "  card_number text,",
        '  "CVV" text,',
        "  total numeric",
        ");",
        "alter table public.clientes add column senha_bancaria text;",
      ].join("\n"),
    });
    expect(problemas.map((p) => `${p.linha} ${p.mensagem}`)).toEqual([
      "3 A coluna public.pedidos.card_number guarda o número do cartão.",
      "4 A coluna public.pedidos.cvv guarda o código de segurança do cartão.",
      "7 A coluna public.clientes.senha_bancaria guarda uma senha de cartão ou de banco.",
    ]);
    expect(problemas[0]?.pedidoDeCorrecao).toContain("Crie uma migração nova");
  });

  it("não acusa o que a plataforma devolve e pode ser guardado", () => {
    const problemas = pag03({
      "supabase/migrations/20261201000000_pagamentos.sql":
        "create table public.pagamentos (id uuid, card_last4 text, card_brand text, card_exp_month int, card_token text, stripe_payment_method_id text, numero int);",
    });
    expect(problemas).toEqual([]);
  });

  it("acusa o número numa tabela de cartões, e não em outras tabelas", () => {
    const problemas = pag03({
      "supabase/migrations/20261201000000_cartoes.sql":
        "create table public.cartoes (id uuid, numero text, titular text);\ncreate table public.mesas (id uuid, numero int);",
    });
    expect(problemas.map((p) => p.mensagem)).toEqual([
      "A coluna public.cartoes.numero guarda o número do cartão.",
    ]);
  });

  it("lê os esquemas do Prisma e do Drizzle, sem repetir a coluna que já está na migração", () => {
    const problemas = pag03({
      "prisma/schema.prisma": [
        "model Pagamento {",
        "  id         String @id",
        '  numeroCartao String @map("numero_cartao")',
        "  // cvv String",
        '  @@map("pagamentos")',
        "}",
      ].join("\n"),
      "src/db/schema.ts": [
        'import { pgTable, text, uuid } from "drizzle-orm/pg-core";',
        'export const assinaturas = pgTable("assinaturas", {',
        '  id: uuid("id").primaryKey(),',
        '  cvc: text("card_cvc"),',
        "  cardPin: text(),",
        "});",
      ].join("\n"),
      "drizzle/0000_inicio.sql": "create table assinaturas (id uuid, card_cvc text);",
    });
    expect(problemas.map((p) => `${p.arquivo}:${p.linha} ${p.mensagem}`)).toEqual([
      "drizzle/0000_inicio.sql:1 A coluna public.assinaturas.card_cvc guarda o código de segurança do cartão.",
      "prisma/schema.prisma:3 A coluna public.pagamentos.numero_cartao guarda o número do cartão.",
      "src/db/schema.ts:5 A coluna public.assinaturas.cardPin guarda uma senha de cartão ou de banco.",
    ]);
    expect(problemas[1]?.pedidoDeCorrecao).toContain("Tire o campo numero_cartao do esquema");
  });

  it("não lê como esquema do Drizzle um arquivo que não importa o Drizzle", () => {
    const problemas = pag03({
      "src/formulario.ts": 'const campos = { cvv: text("cvv") };',
    });
    expect(problemas).toEqual([]);
  });
});
