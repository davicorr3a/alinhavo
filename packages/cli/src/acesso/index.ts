import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import type { ArquivoDeTeste } from "./verificacao.js";

export { BancoIndisponivel, bancoDoSupabaseLocal } from "./banco.js";
export { type Problema, type ResultadoAcesso, verificarAcesso } from "./verificacao.js";

export function ehProjetoSupabase(raiz: string): boolean {
  return existsSync(join(raiz, "supabase", "config.toml"));
}

export function lerArquivosDeTeste(raiz: string): ArquivoDeTeste[] {
  const pasta = join(raiz, "supabase", "tests");
  if (!existsSync(pasta)) return [];
  return readdirSync(pasta, { recursive: true, encoding: "utf8" })
    .filter((arquivo) => arquivo.endsWith(".sql"))
    .sort()
    .map((arquivo) => ({
      caminho: relative(raiz, join(pasta, arquivo)).replaceAll("\\", "/"),
      sql: readFileSync(join(pasta, arquivo), "utf8"),
    }));
}
