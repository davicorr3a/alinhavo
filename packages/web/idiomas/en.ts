import type { Base } from "@alinhavo/motor";
import dados from "@alinhavo/regras/base.en.json";
import { ROTAS, type Site } from "../lib/site";
import { en } from "../textos/en";

export const site: Site = { idioma: "en", base: dados as Base, t: en, rotas: ROTAS.en };
