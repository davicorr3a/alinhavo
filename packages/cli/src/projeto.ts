import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  type Base,
  ehIdioma,
  IDIOMA_PADRAO,
  type Idioma,
  type Respostas,
  validarRespostas,
} from "@alinhavo/motor";
import { pt, type Textos, textosDaBase } from "./textos/index.js";

export const ARQUIVO_RESPOSTAS = "seguranca.json";

/** O que a pessoa marcou no roteiro guiado para um requisito, e quando. */
export interface ConferenciaManual {
  resultado: "conferido" | "falta";
  /** Data local, no formato AAAA-MM-DD. */
  data: string;
}

export type ConferenciasManuais = Record<string, ConferenciaManual>;

export interface ArquivoDoProjeto {
  versao: string;
  /** Só aparece no arquivo quando não é o português. */
  idioma?: Idioma;
  respostas: Respostas;
  conferenciasManuais?: ConferenciasManuais;
}

function validarConferencias(valor: unknown, t: Textos = pt): ConferenciasManuais {
  if (valor === undefined) return {};
  const invalido = () => new Error(t.projeto.conferenciasInvalidas(ARQUIVO_RESPOSTAS));
  if (typeof valor !== "object" || valor === null || Array.isArray(valor)) throw invalido();
  for (const marcacao of Object.values(valor)) {
    const { resultado, data } = (marcacao ?? {}) as Partial<ConferenciaManual>;
    if ((resultado !== "conferido" && resultado !== "falta") || typeof data !== "string") {
      throw invalido();
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) throw invalido();
  }
  return valor as ConferenciasManuais;
}

export function lerProjeto(raiz: string, base: Base): ArquivoDoProjeto | undefined {
  const caminho = join(raiz, ARQUIVO_RESPOSTAS);
  if (!existsSync(caminho)) return undefined;
  const conteudo = JSON.parse(readFileSync(caminho, "utf8")) as ArquivoDoProjeto;
  validarRespostas(base, conteudo.respostas);
  return {
    ...conteudo,
    conferenciasManuais: validarConferencias(conteudo.conferenciasManuais, textosDaBase(base)),
  };
}

/** A língua em que o projeto foi criado, ou undefined se ainda não há respostas nele. */
export function lerIdioma(raiz: string): Idioma | undefined {
  const caminho = join(raiz, ARQUIVO_RESPOSTAS);
  if (!existsSync(caminho)) return undefined;
  try {
    const { idioma } = JSON.parse(readFileSync(caminho, "utf8")) as { idioma?: unknown };
    return ehIdioma(idioma) ? idioma : IDIOMA_PADRAO;
  } catch {
    return IDIOMA_PADRAO;
  }
}

/**
 * As marcações do roteiro que já estão no projeto. O `init` usa para não
 * perdê-las quando grava respostas novas, mesmo que as antigas não valham
 * mais na base atual.
 */
export function lerConferenciasManuais(raiz: string): ConferenciasManuais {
  const caminho = join(raiz, ARQUIVO_RESPOSTAS);
  if (!existsSync(caminho)) return {};
  try {
    const conteudo = JSON.parse(readFileSync(caminho, "utf8")) as { conferenciasManuais?: unknown };
    return validarConferencias(conteudo.conferenciasManuais);
  } catch {
    return {};
  }
}

export function gravarProjeto(raiz: string, arquivo: ArquivoDoProjeto): void {
  const { versao, idioma, conferenciasManuais, ...outros } = arquivo;
  const resto = {
    versao,
    ...(idioma && idioma !== IDIOMA_PADRAO && { idioma }),
    ...outros,
  };
  const conteudo =
    conferenciasManuais && Object.keys(conferenciasManuais).length > 0
      ? { ...resto, conferenciasManuais }
      : resto;
  writeFileSync(join(raiz, ARQUIVO_RESPOSTAS), `${JSON.stringify(conteudo, null, 2)}\n`);
}

export function dataDeHoje(agora = new Date()): string {
  const doisDigitos = (n: number) => String(n).padStart(2, "0");
  return `${agora.getFullYear()}-${doisDigitos(agora.getMonth() + 1)}-${doisDigitos(agora.getDate())}`;
}

/** "2026-12-08" vira a data local correspondente, sem o fuso deslocar o dia. */
export function dataDoArquivo(data: string): Date {
  const [ano, mes, dia] = data.split("-").map(Number);
  return new Date(ano ?? 0, (mes ?? 1) - 1, dia ?? 1);
}
