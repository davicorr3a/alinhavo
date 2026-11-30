import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export interface Execucao {
  saida: string;
  erros: string;
}

/** O que a verificação precisa de um banco: rodar um SQL e devolver o que o psql escreveu. */
export interface Banco {
  executar(sql: string): Promise<Execucao>;
}

function rodar(
  comando: string,
  argumentos: string[],
  entrada?: string,
): Promise<Execucao & { codigo: number }> {
  return new Promise((resolver, rejeitar) => {
    const processo = spawn(comando, argumentos, { stdio: ["pipe", "pipe", "pipe"] });
    let saida = "";
    let erros = "";
    processo.stdout.setEncoding("utf8").on("data", (pedaco: string) => {
      saida += pedaco;
    });
    processo.stderr.setEncoding("utf8").on("data", (pedaco: string) => {
      erros += pedaco;
    });
    processo.on("error", rejeitar);
    processo.on("close", (codigo) => resolver({ saida, erros, codigo: codigo ?? 1 }));
    processo.stdin.end(entrada ?? "");
  });
}

export function lerIdDoProjeto(raiz: string): string | undefined {
  const config = join(raiz, "supabase", "config.toml");
  if (!existsSync(config)) return undefined;
  return /^\s*project_id\s*=\s*"([^"]+)"/m.exec(readFileSync(config, "utf8"))?.[1];
}

export class BancoIndisponivel extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "BancoIndisponivel";
  }
}

/**
 * Usa o banco que o `supabase start` (ou `supabase db start`) sobe no Docker.
 * O psql roda dentro do contêiner, então quem usa o Alinhavo não precisa ter
 * o cliente do Postgres instalado.
 */
export async function bancoDoSupabaseLocal(raiz: string): Promise<Banco> {
  const idDoProjeto = lerIdDoProjeto(raiz);
  if (!idDoProjeto) {
    throw new BancoIndisponivel("Não achei o project_id em supabase/config.toml.");
  }
  const conteiner = `supabase_db_${idDoProjeto}`;

  let estado: Execucao & { codigo: number };
  try {
    estado = await rodar("docker", ["inspect", "-f", "{{.State.Running}}", conteiner]);
  } catch {
    throw new BancoIndisponivel("Não consegui chamar o Docker. Ele está instalado e aberto?");
  }
  if (estado.codigo !== 0 || estado.saida.trim() !== "true") {
    throw new BancoIndisponivel(
      `O banco local do Supabase não está rodando (contêiner ${conteiner}). Rode "supabase start" e tente de novo.`,
    );
  }

  return {
    executar: (sql) =>
      rodar(
        "docker",
        [
          "exec",
          "-i",
          "-e",
          "PGPASSWORD=postgres",
          conteiner,
          "psql",
          "-h",
          "127.0.0.1",
          "-U",
          "postgres",
          "-d",
          "postgres",
          "-X",
          "-q",
          "-t",
          "-A",
          "-v",
          "ON_ERROR_STOP=0",
        ],
        sql,
      ),
  };
}
