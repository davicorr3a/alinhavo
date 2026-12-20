import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";

export function lerYaml<T>(pasta: string, nome = /\.yaml$/): T[] {
  return readdirSync(pasta)
    .filter((arquivo) => nome.test(arquivo))
    .sort()
    .flatMap((arquivo) => {
      const conteudo: unknown = parse(readFileSync(join(pasta, arquivo), "utf8"));
      if (!Array.isArray(conteudo)) {
        throw new Error(`${arquivo} precisa ser uma lista.`);
      }
      return conteudo as T[];
    });
}

/** "agents.md.modelo" vira o modelo "agents". */
export function lerModelos(pasta: string): Record<string, string> {
  return Object.fromEntries(
    readdirSync(pasta)
      .filter((arquivo) => arquivo.endsWith(".modelo"))
      .sort()
      .map((arquivo) => [
        arquivo.slice(0, arquivo.indexOf(".")),
        readFileSync(join(pasta, arquivo), "utf8").replace(/\r\n/g, "\n"),
      ]),
  );
}
