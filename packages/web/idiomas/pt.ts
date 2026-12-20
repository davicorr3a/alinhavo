import type { Base } from "@alinhavo/motor";
import dados from "@alinhavo/regras/base.json";
import { ROTAS, type Site } from "../lib/site";
import { pt } from "../textos/pt";

export const site: Site = { idioma: "pt", base: dados as Base, t: pt, rotas: ROTAS.pt };
