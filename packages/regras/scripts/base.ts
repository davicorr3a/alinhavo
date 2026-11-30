import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Base, Pergunta, Requisito } from "@alinhavo/motor";
import { Ajv2020 } from "ajv/dist/2020.js";
import { parse } from "yaml";

export const VERSAO = "2026.11";

function lerYaml<T>(pasta: string): T[] {
  return readdirSync(pasta)
    .filter((arquivo) => arquivo.endsWith(".yaml"))
    .sort()
    .flatMap((arquivo) => {
      const conteudo: unknown = parse(readFileSync(join(pasta, arquivo), "utf8"));
      if (!Array.isArray(conteudo)) {
        throw new Error(`${arquivo} precisa ser uma lista.`);
      }
      return conteudo as T[];
    });
}

/**
 * O esquema garante o formato de cada item. O que ele não alcança, como uma
 * condição apontando para uma pergunta que não existe, é conferido aqui.
 */
function conferirReferencias(base: Base): string[] {
  const erros: string[] = [];
  const repetidos = (ids: string[]) => ids.filter((id, i) => ids.indexOf(id) !== i);

  for (const id of repetidos(base.perguntas.map((p) => p.id)))
    erros.push(`Pergunta repetida: ${id}`);
  for (const id of repetidos(base.requisitos.map((r) => r.id)))
    erros.push(`Requisito repetido: ${id}`);

  for (const requisito of base.requisitos) {
    for (const condicao of requisito.quando ?? []) {
      const pergunta = base.perguntas.find((p) => p.id === condicao.pergunta);
      if (!pergunta) {
        erros.push(`${requisito.id} depende da pergunta "${condicao.pergunta}", que não existe.`);
        continue;
      }
      for (const opcao of condicao.em) {
        if (!pergunta.opcoes.some((o) => o.id === opcao)) {
          erros.push(
            `${requisito.id} usa a opção "${opcao}", que a pergunta "${pergunta.id}" não tem.`,
          );
        }
      }
    }
  }
  return erros;
}

export function carregarBase(raiz: string): Base {
  const base: Base = {
    versao: VERSAO,
    perguntas: lerYaml<Pergunta>(join(raiz, "perguntas")),
    requisitos: lerYaml<Requisito>(join(raiz, "requisitos")),
  };

  const esquema: unknown = JSON.parse(
    readFileSync(join(raiz, "esquema", "base.schema.json"), "utf8"),
  );
  const validar = new Ajv2020({ allErrors: true }).compile(esquema as object);
  const erros = validar(base)
    ? []
    : (validar.errors ?? []).map((e) => `${e.instancePath || "/"} ${e.message ?? ""}`);
  erros.push(...conferirReferencias(base));

  if (erros.length > 0) {
    throw new Error(`A base de regras tem ${erros.length} problema(s):\n${erros.join("\n")}`);
  }
  return base;
}
