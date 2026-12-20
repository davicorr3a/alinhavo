import { type Base, IDIOMA_PADRAO, type Idioma } from "@alinhavo/motor";
import { en } from "./en.js";
import { pt, type Textos } from "./pt.js";

export { pt, type Textos } from "./pt.js";

export const TEXTOS_DA_CLI: Readonly<Record<Idioma, Textos>> = { pt, en };

export function textosDaBase(base: Base): Textos {
  return TEXTOS_DA_CLI[base.idioma ?? IDIOMA_PADRAO];
}
