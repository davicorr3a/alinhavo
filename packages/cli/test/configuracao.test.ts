import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { lerIdDoProjeto, temConfiguracaoDoSupabase } from "../src/acesso/index.js";

const pastas: string[] = [];

function projetoCom(arquivos: Record<string, string>): string {
  const raiz = mkdtempSync(join(tmpdir(), "alinhavo-"));
  pastas.push(raiz);
  mkdirSync(join(raiz, "supabase"));
  for (const [nome, conteudo] of Object.entries(arquivos)) {
    writeFileSync(join(raiz, "supabase", nome), conteudo);
  }
  return raiz;
}

afterEach(() => {
  for (const pasta of pastas.splice(0)) rmSync(pasta, { recursive: true, force: true });
});

describe("configuração do Supabase", () => {
  it("lê o project_id do config.toml", () => {
    const raiz = projetoCom({ "config.toml": 'project_id = "barbearia"\n\n[api]\nport = 54321\n' });
    expect(temConfiguracaoDoSupabase(raiz)).toBe(true);
    expect(lerIdDoProjeto(raiz)).toBe("barbearia");
  });

  it("lê o project_id do config.jsonc e ignora o que está comentado", () => {
    const raiz = projetoCom({
      "config.jsonc":
        '{\n  // nome do projeto\n  "project_id": "barbearia-bolt",\n  "auth": {\n    // "project_id": "outro"\n  }\n}\n',
    });
    expect(lerIdDoProjeto(raiz)).toBe("barbearia-bolt");
  });

  it("aceita config.json", () => {
    const raiz = projetoCom({ "config.json": '{ "project_id": "loja" }\n' });
    expect(lerIdDoProjeto(raiz)).toBe("loja");
  });

  it("reconhece a pasta supabase sem configuração, como vem do Bolt", () => {
    const raiz = projetoCom({});
    expect(temConfiguracaoDoSupabase(raiz)).toBe(false);
    expect(lerIdDoProjeto(raiz)).toBeUndefined();
  });
});
