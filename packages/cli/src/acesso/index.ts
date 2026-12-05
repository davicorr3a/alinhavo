import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import type { ArquivoDeTeste } from "./verificacao.js";

export {
  BancoIndisponivel,
  bancoDoSupabaseLocal,
  lerIdDoProjeto,
  temConfiguracaoDoSupabase,
} from "./banco.js";
export { type Problema, type ResultadoAcesso, verificarAcesso } from "./verificacao.js";

export function ehProjetoSupabase(raiz: string): boolean {
  return existsSync(join(raiz, "supabase"));
}

function arquivosSql(pasta: string): string[] {
  if (!existsSync(pasta)) return [];
  return readdirSync(pasta)
    .filter((arquivo) => arquivo.endsWith(".sql"))
    .sort();
}

/**
 * O `supabase start` só aplica o que está em supabase/migrations. O Lovable
 * passou a gerar as migrações com Drizzle, em drizzle/migrations, e o banco
 * local sobe vazio. Nesse caso a verificação aplica essas migrações dentro da
 * própria transação de cada rodada, que é desfeita no fim.
 */
export function lerMigracoesForaDoSupabase(
  raiz: string,
): { pasta: string; sql: string } | undefined {
  if (arquivosSql(join(raiz, "supabase", "migrations")).length > 0) return undefined;
  const pasta = join(raiz, "drizzle", "migrations");
  const arquivos = arquivosSql(pasta);
  if (arquivos.length === 0) return undefined;
  return {
    pasta: "drizzle/migrations",
    sql: arquivos.map((arquivo) => readFileSync(join(pasta, arquivo), "utf8")).join("\n;\n"),
  };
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
