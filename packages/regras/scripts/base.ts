import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Base, Condicao, Pergunta, Requisito } from "@alinhavo/motor";
import { Ajv2020 } from "ajv/dist/2020.js";
import { parse } from "yaml";

export const VERSAO = "2026.12";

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

  const conferirCondicoes = (dono: string, condicoes: Condicao[], perguntas: Pergunta[]) => {
    for (const condicao of condicoes) {
      const pergunta = perguntas.find((p) => p.id === condicao.pergunta);
      if (!pergunta) {
        erros.push(`${dono} depende da pergunta "${condicao.pergunta}", que não existe.`);
        continue;
      }
      for (const opcao of condicao.em) {
        if (!pergunta.opcoes.some((o) => o.id === opcao)) {
          erros.push(`${dono} usa a opção "${opcao}", que a pergunta "${pergunta.id}" não tem.`);
        }
      }
    }
  };

  // Uma pergunta só pode depender de perguntas que vêm antes dela. Isso
  // mantém a ordem da entrevista e impede ciclos.
  base.perguntas.forEach((pergunta, i) => {
    conferirCondicoes(
      `A pergunta "${pergunta.id}"`,
      pergunta.quando ?? [],
      base.perguntas.slice(0, i),
    );
  });
  for (const requisito of base.requisitos) {
    conferirCondicoes(requisito.id, requisito.quando ?? [], base.perguntas);
  }
  return erros;
}

/** "agents.md.modelo" vira o modelo "agents". */
function lerModelos(pasta: string): Record<string, string> {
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

export function carregarBase(raiz: string): Base {
  const base: Base = {
    versao: VERSAO,
    perguntas: lerYaml<Pergunta>(join(raiz, "perguntas")),
    requisitos: lerYaml<Requisito>(join(raiz, "requisitos")),
    modelos: lerModelos(join(raiz, "modelos")),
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
