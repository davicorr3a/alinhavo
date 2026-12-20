import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { IDIOMA_PADRAO, IDIOMAS } from "@alinhavo/motor";
import { carregarBase } from "./base.ts";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
mkdirSync(join(raiz, "dist"), { recursive: true });
for (const idioma of IDIOMAS) {
  const base = carregarBase(raiz, idioma);
  const arquivo = idioma === IDIOMA_PADRAO ? "base.json" : `base.${idioma}.json`;
  writeFileSync(join(raiz, "dist", arquivo), `${JSON.stringify(base, null, 2)}\n`);
  console.log(
    `Base ${base.versao} (${idioma}): ${base.perguntas.length} perguntas e ${base.requisitos.length} requisitos.`,
  );
}
