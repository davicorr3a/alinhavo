import type { Base, Idioma } from "@alinhavo/motor";
import type { Textos } from "../textos/pt";

export type Pagina =
  | "inicio"
  | "ferramenta"
  | "entrevista"
  | "resumo"
  | "regras"
  | "entrega"
  | "roteiro"
  | "conferir";

/** O endereço de cada página. Os do português não mudam: há links salvos com respostas. */
export const ROTAS: Readonly<Record<Idioma, Readonly<Record<Pagina, string>>>> = {
  pt: {
    inicio: "/",
    ferramenta: "/ferramenta/",
    entrevista: "/entrevista/",
    resumo: "/resumo/",
    regras: "/regras/",
    entrega: "/entrega/",
    roteiro: "/roteiro/",
    conferir: "/conferir/",
  },
  en: {
    inicio: "/en/",
    ferramenta: "/en/tool/",
    entrevista: "/en/interview/",
    resumo: "/en/answers/",
    regras: "/en/rules/",
    entrega: "/en/export/",
    roteiro: "/en/review/",
    conferir: "/en/check/",
  },
};

/** O que muda de uma versão do site para a outra. */
export interface Site {
  idioma: Idioma;
  base: Base;
  t: Textos;
  rotas: Readonly<Record<Pagina, string>>;
}
